'use strict';
// Segunda lectura REAL desde la imagen persistida, independiente del OCR del navegador.
// Solo la conciliación de Titan puede acreditar el depósito y renovar vigencias.
const {PagoReportado}=require('../models');
const lector=require('./comprobante-lector.service');
const parser=require('./comprobante-parser');
const bancoWorker=require('./banco-correo-worker.service');
const admision=require('./pagos-admision-comprobante.service');
const STATUS='PENDIENTE_VALIDACION';
const rastreoCompleto=require('./banco-rastreo-completo.service');

function revision(raw){
  if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch{return {}}}
  return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
}
const limitar=x=>String(x||'').slice(0,480);

async function releerComprobante(pagoId){
  const pago=await PagoReportado.findByPk(pagoId,{
    attributes:['id','casaId','tipoPago','estatus','comprobanteData','folioOperacion',
      'fechaOperacion','horaOperacion','monto','verificacionBancaria','identificadoresVerificados']
  });
  if(!pago||pago.estatus!==STATUS)return;
  const previo=revision(pago.verificacionBancaria);
  if(previo.etapa!=='REINTENTO_OCR')return;
  try{
    if(!pago.comprobanteData)throw Error('No se encontró la imagen original del comprobante.');
    const texto=await lector.reconocerImagen(pago.comprobanteData);
    const extraido={...parser.extract(texto),candidatos:parser.candidatosOperacion(texto)};
    const folio=/^SINREF-/i.test(pago.folioOperacion)?extraido.claveRastreo||extraido.referencia||extraido.folio||pago.folioOperacion:pago.folioOperacion;
    const ids=admision.evaluarLectura({folioOperacion:folio,fechaOperacion:pago.fechaOperacion,horaOperacion:previo.horaNoInformada?'':pago.horaOperacion,monto:pago.monto},extraido,texto);
    if(admision.revisionManual(ids))throw Error('La nueva lectura no permite verificar los datos reportados.');
    const [updated]=await PagoReportado.update({
      textoOcr:texto.slice(0,12000),
      identificadoresVerificados:ids,
      verificacionBancaria:{
        ...previo,etapa:'REINTENTO_TITAN',fechaRevision:new Date().toISOString(),
        detalle:'OCR repetido: los datos se comprobaron sobre la imagen. Titan cotejará el depósito sin acreditar hasta verificarlo.',
        ocrReleido:true
      },
      actualizadoEn:new Date()
    },{where:{id:pagoId,estatus:STATUS}});
    if(updated)bancoWorker.programarRevision();
    return {ok:Boolean(updated),etapa:'REINTENTO_TITAN'};
  }catch(error){
    const message=limitar(error?.message||'Error de lectura');
    const cotejar=rastreoCompleto.elegible(pago);
    const updated=await require('./pagos-bitacora-validacion.service').actualizarPendiente(pagoId,{
      identificadoresVerificados:pago.identificadoresVerificados?.origen==='OCR_SERVIDOR'&&!admision.revisionManual(pago.identificadoresVerificados)
        ?pago.identificadoresVerificados:{version:2,origen:'OCR_PENDIENTE',revisionManual:true,horaNoVerificada:true,horaNoInformada:previo.horaNoInformada===true},
      verificacionBancaria:{
        ...previo,etapa:cotejar?'REINTENTO_TITAN':'DATOS_INCOMPLETOS',fechaRevision:new Date().toISOString(),
        detalle:cotejar?'OCR inconcluso; se consultará Titan con el rastreo completo guardado.':'No se pudo completar la nueva lectura OCR. Se conserva el comprobante en revisión: '+message
      },
      observacionesRevision:'OCR de reintento: '+message,
      actualizadoEn:new Date()
    },error?.status===503?'OCR_NO_DISPONIBLE':'OCR_NO_CONCLUYENTE','OCR_REINTENTO');
    console.warn('[Pagos][Reintento OCR] No concluyó la relectura para id='+Number(pagoId)+': '+message);
    if(cotejar&&updated)bancoWorker.programarRevision();
    return {ok:false,etapa:cotejar?'REINTENTO_TITAN':'DATOS_INCOMPLETOS'};
  }
}
const relecturasEnCurso=new Set();
function programarRelectura(pagoId){
  const key=String(pagoId);
  if(relecturasEnCurso.has(key))return;
  relecturasEnCurso.add(key);
  setImmediate(()=>{
    void releerComprobante(pagoId).catch(error=>{
      console.error('[Pagos][Reintento OCR] Error no controlado id='+Number(pagoId)+': '+(error?.message||'desconocido'));
    }).finally(()=>relecturasEnCurso.delete(key));
  });
}
module.exports={releerComprobante,programarRelectura};
