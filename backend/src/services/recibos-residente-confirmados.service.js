'use strict';
// Proyección documental: los registros contables son la fuente persistente.
// No insertar PagoReportado por efectivo: duplicaría los ingresos y la
// aplicación de cuotas. Los IDs negativos viven solo en la API de recibos.
const {createHash}=require('node:crypto');
const {historialMantenimiento}=require('./historial-pagos-vivienda.service');
const {componer}=require('./folio-recibo-mj.service');
const reparto=require('./pagos-reparto-datos');
function fechaLocal(value){
 if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
 const d=new Date(value);return value&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(d):null;
}
function idDocumento(id,clase){
 const n=Number(id)*4+clase;
 return Number.isSafeInteger(n)&&n>0?-n:null;
}
function recibo(casa,{id,clase,tipo,referencia,fecha,monto,recargo=0,formaPago,concepto,nombre}){
 const fechaOperacion=fechaLocal(fecha),key=idDocumento(id,clase);
 if(!fechaOperacion||!key||!Number.isFinite(Number(monto))||Number(monto)<=0||!referencia)return null;
 const aleatorio=createHash('sha256').update('RECIBO-CONTABLE:'+casa.id+':'+clase+':'+referencia).digest('hex').slice(0,10).toUpperCase();
 let folio;
 try{folio=componer({fechaOperacion,calle:casa.calleCorrecta||casa.calle,numero:casa.numero,tipoPago:tipo,aleatorio});}
 catch(_){folio='MJ-CONTABLE-'+aleatorio+'-'+Math.abs(key);}
 return {id:key,casaId:casa.id,estatus:'VALIDADO',tipoPago:tipo,folioReporte:folio,reciboFolio:folio,
  folioOperacion:referencia,fechaOperacion,fechaEmisionRecibo:fechaOperacion+'T12:00:00-06:00',
  horaOperacion:null,monto:Number(monto),recargo:Number(recargo)||0,concepto,
  calleSnapshot:casa.calleCorrecta||casa.calle,numeroCasaSnapshot:casa.numero,
  nombreReportante:nombre||casa.nombre||'Residente',formaPago:formaPago||'OTRO',
  origenRecibo:'REGISTRO_CONTABLE',tieneComprobante:false,tieneReciboPdf:true,
  verificacionBancaria:{etapa:'VALIDADO',metodoVinculo:'REGISTRO_CONTABLE',horaNoInformada:true,
   detalle:'Pago registrado y confirmado por Administración. No requiere comprobación de Titan.'}};
}
function proyectar(casa,cuotas=[],reportados=[],manuales=[],aportaciones=[]){
 const bancos=reparto.paraCasa(reportados,casa.id);
 const referenciasBanco=new Set(bancos.flatMap(p=>[p.folioOperacion,p.folioReporte,p.aplicacionCuotas?.vinculoManual?.referencia].filter(Boolean).map(v=>String(v).toUpperCase())));
 const isManual=c=>String(c.origenImportacion||'').startsWith('MANUAL_ANALISIS')||c.origenImportacion==='MANUAL_ABONO_ADEUDO';
 const rows=[];
 for(const m of historialMantenimiento(cuotas,bancos)){
  if(!['REGISTRO_MANUAL','ABONO_CON_ADEUDO'].includes(m.fuente)||!m.referencia||referenciasBanco.has(String(m.referencia).toUpperCase()))continue;
  const matching=cuotas.filter(c=>isManual(c)&&String(c.referencia||c.folio||'').trim().toLowerCase()===String(m.referencia).toLowerCase());
  if(!matching.length)continue;
  const original=matching.reduce((a,b)=>Number(a.id)<Number(b.id)?a:b);
  rows.push(recibo(casa,{id:original.id,clase:1,tipo:'MANTENIMIENTO',referencia:m.referencia,
   fecha:original.fechaPago||m.fecha,monto:m.monto,recargo:m.recargo,formaPago:m.formaPago,
   nombre:original.nombrePagador,concepto:'Mantenimiento · '+m.periodos.map(p=>p.mes+' '+p.anio).join(', ')}));
 }
 for(const m of manuales){
  if(!['EXTRAORDINARIO','CASA_CLUB'].includes(m.tipoPago)||referenciasBanco.has(String(m.referencia).toUpperCase()))continue;
  rows.push(recibo(casa,{id:m.id,clase:2,tipo:m.tipoPago,referencia:m.referencia,fecha:m.creadoEn,
   monto:m.monto,formaPago:m.formaPago,concepto:m.tipoPago==='CASA_CLUB'?'Pago de Casa Club':'Cuota extraordinaria'}));
 }
 const refsManuales=new Set(manuales.map(m=>String(m.referencia).toUpperCase()));
 for(const a of aportaciones){
  if(a.origen!=='ADMIN'||referenciasBanco.has(String(a.referencia).toUpperCase())||refsManuales.has(String(a.referencia).toUpperCase()))continue;
  rows.push(recibo(casa,{id:a.id,clase:3,tipo:'EXTRAORDINARIO',referencia:a.referencia,
   fecha:a.fecha,monto:a.monto,formaPago:a.formaPago,concepto:'Aportación a proyecto extraordinario'}));
 }
 return rows.filter(Boolean).sort((a,b)=>b.fechaOperacion.localeCompare(a.fechaOperacion)||b.id-a.id);
}
async function listar(casaId){
 if(!Number.isSafeInteger(Number(casaId))||Number(casaId)<=0)return [];
 const {Casa,Cuota,PagoReportado,PagoManualConcepto,AportacionExtraordinaria}=require('../models');
 const casa=await Casa.findByPk(casaId,{attributes:['id','calle','calleCorrecta','numero','nombre']});
 if(!casa)return [];
 const [cuotas,reportados,manuales,aportaciones]=await Promise.all([
  Cuota.findAll({where:{casaId,tipoPago:'MANTENIMIENTO'},attributes:['id','anio','mes','montoPagado','estatusPago','recargo','referencia','folio','fechaPago','fechaConfirmacion','formaPago','origenImportacion','nombrePagador']}),
  PagoReportado.findAll({where:{...require('./pagos-reparto.service').condicionCasa(casaId),estatus:'VALIDADO'},attributes:['id','casaId','tipoPago','estatus','folioOperacion','folioReporte','monto','recargo','fechaOperacion','aplicacionCuotas']}),
  PagoManualConcepto.findAll({where:{casaId}}),
  AportacionExtraordinaria.findAll({where:{casaId,origen:'ADMIN'}})
 ]);
 return proyectar(casa,cuotas,reportados,manuales,aportaciones);
}
module.exports={listar,proyectar,idDocumento};
