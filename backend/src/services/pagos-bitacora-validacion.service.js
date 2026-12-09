'use strict';
const etiquetas={
 OCR_NO_DISPONIBLE:'Error técnico del lector OCR',OCR_NO_CONCLUYENTE:'No se pudieron leer o verificar los datos de la imagen',
 BUZON_ERROR:'Error de conexión o consulta de Titan',CORREO_NO_ENCONTRADO:'No se localizó un aviso compatible con el depósito en el buzón consultado',
 REMITENTE_NO_AUTORIZADO:'Ningún aviso reciente del remitente/asunto autorizado',
 CORREO_DATOS_ILEGIBLES:'No se pudieron extraer importe o fecha de los avisos consultados',
 REFERENCIA_NO_COINCIDE:'Hay avisos compatibles por importe y fecha, pero no coincide la referencia, folio o rastreo',
 DESTINO_NO_LEGIBLE:'No se pudo verificar la cuenta destino del aviso',
 DESTINO_DISTINTO:'El aviso relacionado muestra una cuenta destino distinta o ambigua',
 IMPORTE_NO_COINCIDE:'El importe del aviso relacionado no coincide o no es legible',
 FECHA_NO_COINCIDE:'La fecha del aviso relacionado no coincide o no es legible',
 COINCIDENCIA_AMBIGUA:'Más de un aviso o comprobante compatible',
 AVISO_YA_UTILIZADO:'Aviso bancario ya acreditado',
 APLICACION_ERROR:'Error al aplicar el pago a las cuotas',SIN_COINCIDENCIA:'No se encontró evidencia bancaria suficiente'
};
function objeto(raw){if(typeof raw==='string'){try{return JSON.parse(raw)||{};}catch(_){return {};}}return raw&&typeof raw==='object'?raw:{};}
function causa(revision){
 const v=objeto(revision),c=objeto(v.cotejoAvisos),i=objeto(v.cotejoIndependiente),checks=objeto(v.verificaciones);
 if(v.etapa==='ERROR_BUZON')return 'BUZON_ERROR';
 if(v.etapa==='ERROR_PROCESO')return 'APLICACION_ERROR';
 if(v.etapa==='BUZON_SIN_AVISOS')return 'CORREO_NO_ENCONTRADO';
 if(v.etapa==='SIN_AUTENTICACION')return 'REMITENTE_NO_AUTORIZADO';
 if(v.etapa==='COINCIDENCIA_AMBIGUA')return 'COINCIDENCIA_AMBIGUA';
 if(['AVISO_YA_UTILIZADO','CORREO_NO_ENCONTRADO'].includes(v.codigoError))return v.codigoError;
 if(!['SIN_COINCIDENCIA','DATOS_INCOMPLETOS','FALLIDO'].includes(v.etapa))return null;
 if(checks.identificador===true){
  if(checks.importe===false)return 'IMPORTE_NO_COINCIDE';
  if(checks.fecha===false)return 'FECHA_NO_COINCIDE';
  if(checks.destino===false)return c.destinosDistintos||c.destinosAmbiguos?'DESTINO_DISTINTO':'DESTINO_NO_LEGIBLE';
 }
 if(!Object.keys(i).length)return null; // OCR se registra al ejecutar la lectura, no en cada consulta.
 if(!i.importeYFecha&&!i.identificadorGlobal&&!i.viviendaGlobal){
  return !i.avisosConImporteYFechaLegibles?'CORREO_DATOS_ILEGIBLES':'CORREO_NO_ENCONTRADO';
 }
 if(i.importeYFecha&&!i.identificador&&c.filtroBloqueante==='IDENTIFICADOR')return 'REFERENCIA_NO_COINCIDE';
 if(c.filtroBloqueante==='DESTINO')return c.destinosDistintos||c.destinosAmbiguos?'DESTINO_DISTINTO':'DESTINO_NO_LEGIBLE';
 if(c.filtroBloqueante==='IMPORTE')return 'IMPORTE_NO_COINCIDE';
 if(c.filtroBloqueante==='FECHA')return 'FECHA_NO_COINCIDE';
 if(c.filtroBloqueante==='IDENTIFICADOR')return 'REFERENCIA_NO_COINCIDE';
 return 'SIN_COINCIDENCIA';
}
function agregar(raw,codigo,origen,ahora=new Date()){
 const b=objeto(raw);
 if(!Object.hasOwn(etiquetas,codigo))return b;
 const fecha=ahora.toISOString(),porCausa={...objeto(b.porCausa)};
 porCausa[codigo]=Math.max(0,Number(porCausa[codigo])||0)+1;
 return {version:1,total:Math.max(0,Number(b.total)||0)+1,porCausa,primeroEn:b.primeroEn||fecha,ultimoEn:fecha,
  historial:[...(Array.isArray(b.historial)?b.historial:[]).slice(-19),{codigo,origen,fecha}]};
}
async function actualizarPendiente(id,cambios,codigo,origen){
 const db=require('../config/database'),{PagoReportado}=require('../models');
 return db.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
  const p=await PagoReportado.findByPk(id,{attributes:['id','estatus','bitacoraValidacion','verificacionBancaria'],transaction,lock:transaction.LOCK.UPDATE});
  if(!p||p.estatus!=='PENDIENTE_VALIDACION')return 0;
  // No sobrescribir una relectura iniciada mientras Titan consultaba.
  if(origen==='TITAN'&&objeto(p.verificacionBancaria).etapa==='REINTENTO_OCR')return 0;
  const actual=objeto(p.verificacionBancaria);
  const nueva=objeto(cambios.verificacionBancaria);
  const revision={...nueva};
  // Una consulta periódica nunca reinicia los contadores de solicitudes manuales.
  for(const k of ['ultimaConsultaManualEn','ultimoReintentoEn','reintentos','historialReintentos']){
   if(Object.hasOwn(actual,k))revision[k]=actual[k];
  }
  await p.update({...cambios,verificacionBancaria:revision,...(codigo?{bitacoraValidacion:agregar(p.bitacoraValidacion,codigo,origen)}:{})},{transaction});
  return 1;
 });
}
function resumen(rows){
 const causas={};let intentos=0,comprobantes=0,enRevision=0;
 for(const r of rows){
  const b=objeto(r.bitacoraValidacion),n=Number(b.total)||0;if(n<=0)continue;
  intentos+=n;comprobantes++;if(r.estatus==='PENDIENTE_VALIDACION')enRevision++;
  for(const [codigo,count] of Object.entries(objeto(b.porCausa))){
   if(!Object.hasOwn(etiquetas,codigo)||Number(count)<=0)continue;
   const item=causas[codigo]||{codigo,etiqueta:etiquetas[codigo],intentos:0,comprobantes:0};
   item.intentos+=Number(count);item.comprobantes++;causas[codigo]=item;
  }
 }
 return {intentos,comprobantes,enRevision,causas:Object.values(causas).sort((a,b)=>b.intentos-a.intentos)};
}
module.exports={etiquetas,causa,agregar,actualizarPendiente,resumen,objeto};
