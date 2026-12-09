'use strict';
// Un RECHAZADO puede solicitar otra consulta bancaria usando el MISMO registro.
// No valida ni acredita pagos, no cambia cuotas y no altera la evidencia OCR.
const sequelize=require('../config/database');
const {PagoReportado}=require('../models');
const banco=require('./banco-correo.service');
const rastreoCompleto=require('./banco-rastreo-completo.service');

const MAX_REINTENTOS=3;
const ESPERA_MS=60*1000;
const fail=(status,message)=>Object.assign(new Error(message),{status});
function diagnosticoAnterior(raw){
  if(typeof raw==='string'){try{raw=JSON.parse(raw)}catch{return {}}}
  return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
}
function elegible(pago) {
  const aplicacion=diagnosticoAnterior(pago?.aplicacionCuotas);
  // El folio y PDF nacen al REPORTAR, antes de verificar Titan:
  // conservarlos en el reintento. Solo bloquear acreditaciones reales.
  return pago?.estatus==='RECHAZADO' &&
    !pago?.correoBancarioHash && !pago?.fechaValidacion &&
    !aplicacion.aplicado;
}
async function solicitarReintento({pagoId,casaId,usuarioId,reservaCasaClubId=null,ahora=new Date()}){
  if(!Number.isSafeInteger(pagoId)||pagoId<=0||!Number.isSafeInteger(casaId)||casaId<=0)
    throw fail(404,'Comprobante no encontrado.');
  if(!banco.configurado())
    throw fail(503,'La verificación bancaria no está disponible. Intenta más tarde.');
  const result=await sequelize.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
    const pago=await PagoReportado.findOne({
      where:reservaCasaClubId!=null
       ?{id:pagoId,casaId,reservaCasaClubId:Number(reservaCasaClubId),tipoPago:'CASA_CLUB',usuarioId:null}
       :{id:pagoId,...require('./pagos-reparto.service').condicionLectura(casaId,usuarioId)},
      transaction,lock:transaction.LOCK.UPDATE
    });
    if(!pago)throw fail(404,'Comprobante no encontrado.');
    if(!elegible(pago))throw fail(409,'Este pago no admite reintento: ya fue validado, está en revisión o tiene movimientos aplicados.');
    const anterior=diagnosticoAnterior(pago.verificacionBancaria);
    const numero=Math.max(0,Number(anterior.reintentos)||0);
    if(numero>=MAX_REINTENTOS)throw fail(429,'Se alcanzó el máximo de reintentos de este comprobante. Solicita revisión a Administración.');
    const ultimo=Date.parse(String(anterior.ultimoReintentoEn||''));
    if(Number.isFinite(ultimo)&&ahora.getTime()-ultimo<ESPERA_MS)
      throw fail(429,'La última validación se intentó recientemente. Espera un minuto antes de volver a solicitarla.');
    const historial=Array.isArray(anterior.historialReintentos)?anterior.historialReintentos.slice(-MAX_REINTENTOS):[];
    historial.push({
      etapa:String(anterior.etapa||'FALLIDO').slice(0,60),
      detalle:String(anterior.detalle||pago.observacionesRevision||'Validación fallida').slice(0,500),
      fechaRevision:anterior.fechaRevision||null
    });
    await pago.update({
      estatus:'PENDIENTE_VALIDACION',
      verificacionBancaria:{
        version:1,etapa:'REINTENTO_OCR',horaNoInformada:anterior.horaNoInformada===true||pago.identificadoresVerificados?.horaNoInformada===true,
        detalle:'Releyendo la imagen original mediante OCR antes de consultar el buzón bancario.',
        fechaRevision:null,avisosConsultados:0,avisosAutenticados:0,coincidencias:0,
        reintentos:numero+1,ultimoReintentoEn:ahora.toISOString(),
        historialReintentos:historial
      },
      observacionesRevision:'Reintento bancario solicitado; aún sin confirmar.',
      actualizadoEn:ahora
    },{transaction});
    return {id:pago.id,estatus:'PENDIENTE_VALIDACION',reintentos:numero+1};
  });
  // Se agenda solo tras COMMIT; no ejecutar IMAP hasta terminar de releer
  // la imagen original. El worker bancario conserva sus verificaciones.
  require('./pagos-relectura-ocr.service').programarRelectura(pagoId);
  return result;
}

// Actualizar estado de un pago EN REVISIÓN debe solicitar una nueva lectura
// del buzón Titan. No se vuelve a cargar el archivo, ni se aplica la cuota aquí.
const ESPERA_CONSULTA_MANUAL_MS=8*1000;
async function solicitarActualizacionPendiente({pagoId,casaId,usuarioId,administracion=false,ahora=new Date()}){
 if(!Number.isSafeInteger(pagoId)||pagoId<=0||!Number.isSafeInteger(casaId)||casaId<=0)
  throw fail(404,'Comprobante no encontrado.');
 if(!banco.configurado())
  throw fail(503,'La consulta bancaria no está disponible. Se conserva tu comprobante en revisión.');
 const data=await sequelize.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
  const pago=await PagoReportado.findOne({
   where:{id:pagoId,...(administracion?{casaId,tipoPago:'MANTENIMIENTO'}:require('./pagos-reparto.service').condicionLectura(casaId,usuarioId))},
   attributes:['id','tipoPago','folioOperacion','estatus','verificacionBancaria','identificadoresVerificados','correoBancarioHash','fechaValidacion'],
   transaction,lock:transaction.LOCK.UPDATE
  });
  if(!pago)throw fail(404,'Comprobante no encontrado.');
  if(pago.estatus==='VALIDADO'||pago.fechaValidacion||pago.correoBancarioHash)
   return {id:pago.id,estatus:'VALIDADO',programada:false};
  if(pago.estatus!=='PENDIENTE_VALIDACION')
   throw fail(409,'Este pago no está en revisión. Si fue rechazado utiliza Reintentar validación.');
  const previo=diagnosticoAnterior(pago.verificacionBancaria);
  if(previo.etapa==='REINTENTO_OCR'&&!rastreoCompleto.elegible(pago))
   return {id:pago.id,estatus:pago.estatus,programada:false,reanudarOcr:true,
    mensaje:'Se recuperará la lectura OCR si está interrumpida; Titan se consultará después.'};
  const ultima=Date.parse(String(previo.ultimaConsultaManualEn||''));
  if(Number.isFinite(ultima)&&ahora.getTime()-ultima<ESPERA_CONSULTA_MANUAL_MS)
   return {id:pago.id,estatus:pago.estatus,programada:false,
    mensaje:'Ya se solicitó una consulta recientemente. El seguimiento se actualizará automáticamente.'};
  const releer=pago.identificadoresVerificados?.revisionManual===true&&!rastreoCompleto.elegible(pago);
  await pago.update({
   verificacionBancaria:{
    ...previo,version:1,etapa:releer?'REINTENTO_OCR':'REINTENTO_TITAN',
    detalle:releer?'Releyendo la imagen original sin volver a registrar el pago.':'Se conservan los datos originales. Consultando Titan directamente para cotejar el depósito por identificador disponible.',
    fasePendiente:'COMPARACION_BANCARIA',
    ultimaConsultaManualEn:ahora.toISOString()
   },
   actualizadoEn:ahora
  },{transaction});
  return {id:pago.id,estatus:pago.estatus,programada:true,releer};
 });
 if(data.releer||data.reanudarOcr)require('./pagos-relectura-ocr.service').programarRelectura(pagoId);
 else if(data.programada)require('./banco-correo-worker.service').programarRevision();
 return data;
}

module.exports={solicitarReintento,solicitarActualizacionPendiente,elegible,diagnosticoAnterior,MAX_REINTENTOS,ESPERA_MS};
