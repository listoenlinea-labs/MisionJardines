'use strict';
// Conciliación documental: nunca registra otra cuota ni solicita escrituras C3.
const directo=require('./pagos-confirmacion-directa.service');
const fail=(status,message)=>Object.assign(new Error(message),{status});
const cents=n=>Math.round(Number(n||0)*100);
const key=x=>Number(x.anio)+':'+String(x.mes).toUpperCase();
function planValido(p){
 const a=p.aplicacionCuotas;
 return p.tipoPago==='MANTENIMIENTO'&&p.estatus==='PENDIENTE_VALIDACION'&&!p.fechaValidacion&&!p.correoBancarioHash&&!p.operacionBancariaHash&&
  a&&[1,2].includes(a.version)&&!a.aplicado&&Array.isArray(a.aplicaciones)&&a.aplicaciones.length>0&&
  a.aplicaciones.every(x=>x.abono>0&&Number(x.antesPagado)===0&&x.abono===x.total)&&
  a.aplicaciones.reduce((s,x)=>s+x.abono,0)===cents(p.monto);
}
function candidatos(p,cuotas,eventos,reportes){
 if(!planValido(p))return [];
 const a=p.aplicacionCuotas,periodos=new Set(a.aplicaciones.map(key));
 if(reportes.some(q=>q.estatus==='VALIDADO'&&q.aplicacionCuotas?.aplicado&&
  (q.aplicacionCuotas.aplicaciones||[]).some(x=>periodos.has(key(x)))))return [];
 const grupos=new Map();
 for(const c of cuotas){
  const ref=String(c.referencia||'');
  if(!ref.startsWith('MJMAN:'))continue;
  if(!grupos.has(ref))grupos.set(ref,[]);
  grupos.get(ref).push(c);
 }
 const out=[];
 for(const [referencia,rows] of grupos){
  if(rows.length!==a.aplicaciones.length||new Set(rows.map(key)).size!==periodos.size||!rows.every(c=>String(c.casaId)===String(p.casaId)&&
    c.estatusPago==='PAGADO'&&Number(c.saldoPendiente)===0&&String(c.origenImportacion||'').startsWith('MANUAL_ANALISIS')&&
    a.aplicaciones.some(x=>key(x)===key(c)&&cents(c.montoPagado)===x.abono)))continue;
  if(rows.reduce((s,c)=>s+cents(c.montoPagado),0)!==cents(p.monto)||
     rows.reduce((s,c)=>s+cents(c.recargo),0)!==cents(p.recargo))continue;
  const es=eventos.filter(e=>String(e.casaId)===String(p.casaId)&&e.referencia===referencia&&e.origen==='CUOTA'&&
    e.estado!=='ANULADO'&&cents(e.montoOrigen)===cents(p.monto)&&cents(e.recargoOrigen)===cents(p.recargo)&&Number(e.meses)===rows.length);
  if(es.length!==1)continue;
  if(reportes.some(q=>q.estatus==='VALIDADO'&&q.aplicacionCuotas?.vinculoManual?.referencia===referencia))continue;
  out.push({referencia,eventoId:es[0].id,monto:Number(p.monto),fechaRegistro:rows[0].fechaConfirmacion||rows[0].fechaPago,
   periodos:rows.map(c=>c.mes+' '+c.anio),formas:[...new Set(rows.map(c=>c.formaPago))],usuarioId:es[0].usuarioId});
 }
 return out;
}
function validarClave(p,entrada){
 const real=directo.claveNormal(entrada.claveRastreo),anterior=directo.claveNormal(p.folioOperacion);
 const correccion=Boolean(real&&anterior&&/^\d{10,17}$/.test(real)&&/^\d+$/.test(anterior)&&
  anterior.length===real.length+1&&anterior.slice(1)===real);
 if(!real||!(real===anterior||correccion&&entrada.confirmarCorreccionOCR===true))throw fail(409,'La clave no coincide con el folio original. Solo se admite una corrección explícita de un dígito inicial adicional.');
 if(entrada.confirmadoEnBanco!==true||entrada.mismoMovimiento!==true||String(entrada.motivo||'').trim().length<12||String(entrada.motivo).length>300||
  String(entrada.fechaOperacion)!==String(p.fechaOperacion)||cents(entrada.monto)!==cents(p.monto))
  throw fail(400,'Confirma en el banco la fecha, importe, clave y que el registro administrativo corresponde al mismo depósito. Escribe el motivo.');
 return {clave:real,hash:directo.huella(real),correccion};
}
async function leer(id,transaction){
 const {PagoReportado,Cuota,Casa}=require('../models'),Evento=require('../models/PagoAccesoC3');
 const {Op}=require('sequelize'),lock=transaction?{transaction,lock:transaction.LOCK.UPDATE}:{};
 const p=await PagoReportado.findByPk(id,lock);if(!p)throw fail(404,'Comprobante no encontrado');
 if(!planValido(p))throw fail(409,'El reporte no es un pago pendiente de mensualidades completas sin abonos previos. Requiere revisión específica.');
 if(transaction&&!await Casa.findByPk(p.casaId,lock))throw fail(404,'Vivienda no encontrada');
 const cuotas=await Cuota.findAll({where:{casaId:p.casaId,tipoPago:'MANTENIMIENTO'},...lock});
 const eventos=await Evento.findAll({where:{casaId:p.casaId,origen:'CUOTA'},...lock});
 const reportes=await PagoReportado.findAll({where:{...require('./pagos-reparto.service').condicionCasa(p.casaId),estatus:'VALIDADO',id:{[Op.ne]:id}},attributes:['id','casaId','estatus','aplicacionCuotas'],...lock});
 const propios=require('./pagos-reparto-datos').paraCasa(reportes.map(x=>x.toJSON()),p.casaId);
 return {p,candidatos:candidatos(p,cuotas,eventos,propios)};
}
async function consultar(id){const x=await leer(id);return {id:x.p.id,folio:x.p.folioReporte,folioOperacion:x.p.folioOperacion,monto:Number(x.p.monto),fechaOperacion:x.p.fechaOperacion,candidatos:x.candidatos};}
async function vincular(id,entrada,usuarioId){
 if(!Number.isSafeInteger(usuarioId)||usuarioId<=0)throw fail(403,'Administrador no identificado');
 const db=require('../config/database'),{PagoReportado}=require('../models'),{Op}=require('sequelize');
 return db.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
  const {p,candidatos:opciones}=await leer(id,transaction);
  const e=validarClave(p,entrada),c=opciones.find(x=>x.referencia===entrada.referencia&&String(x.eventoId)===String(entrada.eventoId));
  if(!c)throw fail(409,'El movimiento seleccionado ya no coincide o ya fue conciliado. No se modificó ningún pago.');
  const repetidos=await PagoReportado.findAll({where:{id:{[Op.ne]:id},[Op.or]:[{operacionBancariaHash:e.hash},{folioOperacion:{[Op.in]:[e.clave,'CPO'+e.clave]}},{estatus:'VALIDADO',monto:p.monto}]},attributes:['id','folioOperacion','operacionBancariaHash','identificadoresVerificados','textoOcr'],transaction});
  const ids=require('./identificadores-bancarios.service');
  if(repetidos.some(x=>x.operacionBancariaHash===e.hash||[x.folioOperacion,ids.identificadoresPago(x).claveRastreo,ids.identificadoresPago(x).folio].some(v=>directo.claveNormal(v)===e.clave)))throw fail(409,'La operación bancaria ya está asociada a otro reporte.');
  return guardarVinculo(p,c,e,entrada,usuarioId,transaction);
 });
}
async function guardarVinculo(p,c,e,entrada,usuarioId,transaction,automatico=false){
  const now=new Date(),recibos=require('./recibos-confirmacion.service');
  const vinculoManual={referencia:c.referencia,eventoId:c.eventoId,usuarioId,fecha:now.toISOString(),folioAnterior:p.folioOperacion,
   motivo:String(entrada.motivo).trim(),correccionOCR:e.correccion,automatico,fechaRegistro:c.fechaRegistro};
  await p.update({...recibos.camposConfirmacion(p,now),estatus:'VALIDADO',...(automatico?{}:{folioOperacion:e.clave,operacionBancariaHash:e.hash}),validadoPorUsuarioId:usuarioId,fechaValidacion:now,actualizadoEn:now,
   aplicacionCuotas:{...p.aplicacionCuotas,aplicado:true,fechaAplicacion:now.toISOString(),vinculoManual},
   verificacionBancaria:{...(p.verificacionBancaria||{}),etapa:'VALIDADO',metodoVinculo:'CONFIRMACION_ADMINISTRATIVA_DIRECTA',
    fechaRevision:now.toISOString(),detalle:automatico?'Pago confirmado por registro administrativo compatible. Sin nueva acreditación ni validación bancaria por Titan.':'Comprobante conciliado con pago administrativo existente. Sin nuevo cobro ni actualización de TAGs.'},
   observacionesRevision:'Conciliado con movimiento administrativo existente; sin nueva aplicación contable.'},{transaction});
  recibos.programar(p.id,transaction);
  return {id:p.id,estatus:p.estatus,reciboFolio:p.reciboFolio};
}
// No se infiere una clave bancaria ni se marca Titan como verificado. La
// evidencia es el registro explícito de un administrador que recibió el pago.
function opcionAutomatica(p,opciones,otros,referencia){
 const fecha=Date.parse(p.fechaOperacion+'T00:00:00-06:00'),subido=new Date(p.creadoEn).getTime();
 if(!Number.isFinite(fecha)||!Number.isFinite(subido))return null;
 const validas=opciones.filter(c=>{
  const registro=new Date(c.fechaRegistro).getTime();
  return (!referencia||c.referencia===referencia)&&Number.isSafeInteger(Number(c.usuarioId))&&Number(c.usuarioId)>0&&
   c.formas.length===1&&['TRANSFERENCIA','DEPOSITO'].includes(c.formas[0])&&
   Number.isFinite(registro)&&registro>=subido&&registro>=fecha&&registro-fecha<8*86400000;
 });
 if(validas.length!==1)return null;
 // Si otro reporte de la misma vivienda puede representar ese movimiento,
 // no elegir por orden, OCR, o importe aislado.
 if(otros.some(q=>String(q.id)!==String(p.id)&&cents(q.monto)===cents(p.monto)&&
   ['PENDIENTE_VALIDACION','VALIDADO'].includes(q.estatus)&&
   Math.abs(Date.parse(q.fechaOperacion+'T00:00:00-06:00')-fecha)<8*86400000))return null;
 return validas[0];
}
async function automatico(id,referencia=null){
 const db=require('../config/database'),{PagoReportado}=require('../models'),{Op}=require('sequelize');
 return db.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
  let x;
  try{x=await leer(id,transaction);}catch(e){if([404,409].includes(e.status))return null;throw e;}
  const {p,candidatos:opciones}=x;
  const otros=await PagoReportado.findAll({where:{casaId:p.casaId,tipoPago:'MANTENIMIENTO',
   estatus:{[Op.in]:['PENDIENTE_VALIDACION','VALIDADO']},id:{[Op.ne]:id}},
   attributes:['id','estatus','monto','fechaOperacion'],transaction});
  const c=opcionAutomatica(p,opciones,otros,referencia);
  if(!c)return null;
  // Conservar el OCR y su bitácora para auditoría. No inventar un rastreo
  // corregido ni una huella de correo que nunca se encontró.
  return guardarVinculo(p,c,{correccion:false},{motivo:'Conciliación automática documental de registro administrativo único: vivienda, importe, recargo, períodos y fecha compatibles.'},Number(c.usuarioId),transaction,true);
 });
}
async function conciliarCasa(casaId,referencia){
 const {PagoReportado}=require('../models');
 const rows=await PagoReportado.findAll({where:{casaId,tipoPago:'MANTENIMIENTO',estatus:'PENDIENTE_VALIDACION'},attributes:['id'],order:[['id','ASC']]});
 let n=0;
 for(const row of rows){if(await automatico(row.id,referencia))n++;}
 return n;
}
// Revisa también reportes antiguos, independientemente del buzón Titan.
// Cursor rotativo: los casos ambiguos no bloquean los demás comprobantes.
let ocupado=false,timer=null,cursor=0;
async function recuperar(){
 if(ocupado)return;ocupado=true;
 try{
  const {PagoReportado}=require('../models'),{Op}=require('sequelize');
  const rows=await PagoReportado.findAll({where:{tipoPago:'MANTENIMIENTO',estatus:'PENDIENTE_VALIDACION',id:{[Op.gt]:cursor}},attributes:['id'],order:[['id','ASC']],limit:50});
  if(!rows.length){cursor=0;return;}
  for(const row of rows){cursor=row.id;try{await automatico(row.id);}catch(e){console.warn('[Conciliación documental] reporte '+row.id+': '+e.name);}}
 }catch(e){console.warn('[Conciliación documental] consulta no disponible: '+e.name);}
 finally{ocupado=false;}
}
function iniciarRecuperacion(){
 if(timer)return;
 void recuperar();
 timer=setInterval(()=>void recuperar(),60000);timer.unref?.();
}
module.exports={planValido,candidatos,validarClave,consultar,vincular,opcionAutomatica,automatico,conciliarCasa,iniciarRecuperacion};
