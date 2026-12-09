'use strict';
// Diagnóstico trazable sin incluir datos de cuenta, correo, claves o capturas en la respuesta.
// Solo un aviso de REMITENTE AUTORIZADO y enlazado por identificador del MISMO tipo puede causar
// un rechazo automático por discrepancia material. La falta de correo NO es prueba de fraude.
const banco=require('./banco-correo.service');
const rastreoCompleto=require('./banco-rastreo-completo.service');
const destinoAviso=require('./banco-destino-aviso.service');
const ids=require('./identificadores-bancarios.service');
const {equivaleFechaSpei}=require('./fecha-operativa-spei.service');
const centavos=n=>Math.round(Number(n||0)*100);
const fecha=p=>String(p?.fechaOperacion||'').slice(0,10);
const coincideFecha=(p,a)=>Boolean(a.fecha&&(a.fecha===fecha(p)
  ||equivaleFechaSpei(fecha(p),a.fecha,p.horaOperacion)
  ||equivaleFechaSpei(a.fecha,fecha(p),p.horaOperacion)));
const cuentaCorrecta=(p,a)=>destinoAviso.evidenciaDestino(p,a).ok;
function evidencia(pago,aviso){
 return {
  identificador:ids.coinciden(pago,aviso),
  importe:Number.isFinite(aviso?.monto)&&centavos(pago.monto)===centavos(aviso.monto),
  fecha:coincideFecha(pago,aviso),
  destino:cuentaCorrecta(pago,aviso)
 };
}
function resultado(etapa,detalle,extra={}){
 return {version:1,etapa,detalle,fechaRevision:new Date().toISOString(),
    avisosConsultados:0,avisosAutenticados:0,coincidencias:0, ...extra};
}
// Una relación por identificador NO basta para validar: se exige una sola
// notificación que también cumpla importe, fecha y cuenta destino.
function coincidenciasCompletas(pago,autenticados=[]){
 return autenticados.filter(a=>banco.corresponde(pago,a));
}
function evaluar(pago,avisos,autenticados){
 const base={avisosConsultados:avisos.length,avisosAutenticados:autenticados.length};
 // Un rastreo explícito permite consultar el banco aun si OCR quedó pendiente.
 if(rastreoCompleto.elegible(pago)){
  const completos=coincidenciasCompletas(pago,autenticados);
  const exactos=completos.filter(a=>rastreoCompleto.evaluar(pago,a).ok);
  if(exactos.length&&completos.length>1)return resultado('COINCIDENCIA_AMBIGUA','Más de un aviso cumple las verificaciones. No se reutilizará un depósito.',{...base,coincidencias:completos.length});
  if(exactos.length===1)return resultado('COINCIDENCIA_VERIFICADA',
   'Se cotejó el rastreo SPEI completo con un aviso único del remitente autorizado: importe, cuenta destino, titular y fecha compatibles. No fue necesario repetir el OCR.',
   {...base,coincidencias:1,metodoVinculo:'RASTREO_COMPLETO_TITAN',metodoDestino:'TERMINACION_Y_TITULAR',
    verificaciones:rastreoCompleto.evaluar(pago,exactos[0]).checks,
    fechaAviso:exactos[0].fecha,fechaReporte:fecha(pago)});
  if(pago?.identificadoresVerificados?.revisionManual===true&&autenticados.length){
   const relacionados=autenticados.filter(a=>rastreoCompleto.clave(a.tracking)===rastreoCompleto.clave(pago.folioOperacion));
   if(relacionados.length===1){
    const checks=rastreoCompleto.evaluar(pago,relacionados[0]).checks;
    const motivos=Object.entries(checks).filter(([,v])=>!v).map(([k])=>({identificador:'rastreo',importe:'importe',fecha:'fecha u hora de carga',destino:'cuenta destino o titular'}[k]));
    return resultado('DATOS_INCOMPLETOS','Se encontró el rastreo completo en Titan, pero falta comprobar: '+(motivos.join(', ')||'identidad del aviso')+'. No se acreditó el depósito.',{...base,coincidencias:1,verificaciones:checks});
   }
   if(relacionados.length>1)return resultado('COINCIDENCIA_AMBIGUA','Hay varios avisos con el mismo rastreo; no se acreditó.',{...base,coincidencias:relacionados.length});
   return resultado('SIN_COINCIDENCIA','Se consultó Titan a pesar del OCR inconcluso, pero ningún aviso reciente del remitente autorizado contiene el rastreo completo reportado.',{...base,codigoError:'CORREO_NO_ENCONTRADO'});
  }
 }
 if(pago?.identificadoresVerificados?.revisionManual===true&&!rastreoCompleto.elegible(pago))return resultado('DATOS_INCOMPLETOS','El comprobante está guardado. La lectura requiere revisión; no se acreditará automáticamente hasta comprobar los datos.',base);
 if(!avisos.length)return resultado('BUZON_SIN_AVISOS',
  'Se consultó Titan, pero todavía no hay notificaciones bancarias recientes para cotejar este comprobante.',base);
 if(!autenticados.length)return resultado('SIN_AUTENTICACION',
  'Titan respondió, pero ninguna notificación reciente superó las comprobaciones de remitente y asunto. No se puede confirmar ni rechazar el depósito.',base);
 const comprobante=ids.identificadoresPago(pago);
 const tiposComprobante=ids.disponibles(comprobante);
 const nombres={claveRastreo:'clave de rastreo',referencia:'referencia',folio:'folio de operación'};
 const referenciaFormulario=ids.referencia(pago?.folioOperacion);
 const referenciaOcr=comprobante.referencia||'';
 // No revelar al residente si una referencia existe en pagos de OTRA
 // vivienda: solo comparar contra avisos que ya cumplen importe, cuenta
 // receptora y fecha del comprobante (sin exigir aún el identificador).
 const avisosConCuenta=autenticados.filter(a=>banco.chequeosAviso(pago,a).cuenta);
 // Diagnóstico paralelo: se comprueban los demás campos aun cuando no se
 // pueda leer la cuenta. Solo conteos agregados, no datos de otros vecinos.
 const independientes=autenticados.map(a=>({a,c:banco.chequeosAviso(pago,a)}));
 const porOperacion=independientes.filter(x=>x.c.importe&&x.c.fecha);
 const independientesResumen={importe:independientes.filter(x=>x.c.importe).length,fecha:independientes.filter(x=>x.c.fecha).length,
  avisosConImporteYFechaLegibles:independientes.filter(x=>Number.isFinite(x.a.monto)&&Boolean(x.a.fecha)).length,
  identificadorGlobal:independientes.filter(x=>ids.coinciden(pago,x.a)).length,
  viviendaGlobal:independientes.filter(x=>banco.viviendaEnConcepto(pago,x.a)).length,
  importeYFecha:porOperacion.length,identificador:porOperacion.filter(x=>ids.coinciden(pago,x.a)).length,
  vivienda:porOperacion.filter(x=>banco.viviendaEnConcepto(pago,x.a)).length,
  hora:porOperacion.filter(x=>String(pago.horaOperacion||'').slice(0,5)===x.a.hora&&Boolean(x.a.hora)).length};
 // Diagnóstico secundario, independiente del filtro por importe: se verifica
 // si el correo auténtico de esta CUENTA contiene el MISMO identificador y la
 // MISMA fecha antes de mostrar la causa del bloqueo. Estos indicios
 // NUNCA saltan o relajan la validación del importe.
 const avisosPorReferencia=avisosConCuenta.filter(a=>ids.coinciden(pago,a));
 const avisosPorFecha=avisosPorReferencia.filter(a=>banco.chequeosAviso(pago,a).fecha);
 const importesLeidosRelacionados=avisosPorFecha.filter(a=>Number.isFinite(a.monto));
 const avisosImporteLegible=avisosConCuenta.filter(a=>Number.isFinite(a.monto));
 const avisosConMonto=avisosConCuenta.filter(a=>banco.chequeosAviso(pago,a).importe);
 const avisosConFecha=avisosConMonto.filter(a=>banco.chequeosAviso(pago,a).fecha);
 const avisosRelacionados=avisosConFecha;
 // Cotejar primero datos ya comprobados (cuenta/importe/fecha). El mensaje
 // al residente no revela referencias de correos de otras viviendas.
 const avisosRastreoCpo=avisosRelacionados.filter(a=>/^CPO\d{10,17}$/.test(ids.identificadoresAviso(a).claveRastreo));
 const avisosIdRelacionados=avisosRelacionados.filter(a=>ids.coinciden(pago,a));
 const filtroBloqueante=!avisosConCuenta.length?'DESTINO':!avisosConMonto.length?'IMPORTE':!avisosConFecha.length?'FECHA':'IDENTIFICADOR';
 const tiposAviso=Array.from(new Set(avisosRelacionados.flatMap(a=>ids.disponibles(ids.identificadoresAviso(a)))));
 const tiposEnAmbas=tiposComprobante.filter(t=>tiposAviso.includes(t));
 const avisoConReferencia=avisosRelacionados.filter(a=>ids.identificadoresAviso(a).referencia);
 // Comparaciones booleanas únicamente: no copiar números de referencia ni
 // claves de rastreo del buzón a las respuestas visibles del residente.
 const auditoria={...base,
   cotejoIndependiente:independientesResumen,
   cotejoAvisos:{
     cuenta:avisosConCuenta.length,importeLegible:avisosImporteLegible.length,
     destinosNoLeidos:autenticados.filter(a=>a.estadoDestino==='NO_LEIDA'||(!a.cuenta&&!a.estadoDestino)).length,
     destinosDistintos:autenticados.filter(a=>a.estadoDestino==='DISTINTA').length,
     destinosAmbiguos:autenticados.filter(a=>a.estadoDestino==='AMBIGUA').length,
     importe:avisosConMonto.length,fecha:avisosConFecha.length,
     filtroBloqueante,
     referenciaMismaCuenta:avisosPorReferencia.length,
     referenciaFechaCompatible:avisosPorFecha.length,
     importeLegibleReferencia:importesLeidosRelacionados.length,
     avisosRastreoCpo:avisosRastreoCpo.length,
     avisosIdentificadorComparable:avisosIdRelacionados.length,
     fasePendiente:'COMPARACION_BANCARIA'
   },
   tiposComprobante:tiposComprobante.map(t=>nombres[t]),
   tiposAviso:tiposAviso.map(t=>nombres[t]),
   diagnosticoReferencia:{
     capturadaComoReferencia:!!referenciaFormulario,
     reconocidaEnOcr:!!referenciaOcr,
     extraidaDelAvisoRelacionado:avisoConReferencia.length>0,
     coincideFormularioOcr:!!(referenciaFormulario&&referenciaOcr&&referenciaFormulario===referenciaOcr),
     coincideOcrAviso:!!(referenciaOcr&&avisoConReferencia.some(a=>ids.identificadoresAviso(a).referencia===referenciaOcr)),
     coincideFormularioAviso:!!(referenciaFormulario&&avisoConReferencia.some(a=>ids.identificadoresAviso(a).referencia===referenciaFormulario))
   }
 };
 const completas=coincidenciasCompletas(pago,autenticados);
 if(completas.length>1)return resultado('COINCIDENCIA_AMBIGUA',
  'Hay más de una notificación compatible con los datos del depósito. Se mantiene en revisión para evitar acreditaciones duplicadas.',
  {...auditoria,coincidencias:completas.length});
 if(completas.length===1){
  const aviso=completas[0],porIdentificador=ids.coinciden(pago,aviso);
  const porVivienda=!porIdentificador&&banco.viviendaEnConcepto(pago,aviso);
  const porHora=!porIdentificador&&!porVivienda&&banco.coincideHoraOperacion(pago,aviso);
  return resultado('COINCIDENCIA_VERIFICADA',
   porIdentificador
    ? (destinoAviso.evidenciaDestino(pago,aviso).metodo==='OCR_DESTINO_Y_DATOS_OPERACION'?'Se comprobó el destino en la imagen original y se cotejó un aviso único por identificador completo, importe, fecha, hora y vivienda.':'Se encontró una notificación compatible en identificador, importe, fecha y destino.')
    : porVivienda
      ? 'Se encontró una única notificación compatible con la vivienda, el importe, la fecha y la cuenta destino.'
      : 'El aviso de Titan coincide con el importe, la cuenta y el día operativo del depósito, además de la hora y minuto de la transferencia. El OCR no necesita leer el folio.',
   {...auditoria,coincidencias:1,
    metodoDestino:destinoAviso.evidenciaDestino(pago,aviso).metodo,
    metodoVinculo:porIdentificador?'IDENTIFICADOR':porVivienda?'VIVIENDA_CONCEPTO':'HORA_OPERACION_UNICA',
    verificaciones:{...evidencia(pago,aviso),vivienda:porVivienda,hora:porHora}});
 }
 const vinculados=autenticados.filter(a=>ids.coinciden(pago,a));
 if(!vinculados.length){
  const problemas={DESTINO:'Ningún aviso de remitente autorizado pasó la comprobación de cuenta destino. '+auditoria.cotejoAvisos.destinosNoLeidos+' sin destino legible; '+auditoria.cotejoAvisos.destinosDistintos+' con destino distinto; '+auditoria.cotejoAvisos.destinosAmbiguos+' ambiguos. No se acredita por coincidencias aisladas.',IMPORTE:!avisosImporteLegible.length
   ? 'No se pudo extraer un importe recibido verificable del correo bancario con cuenta destino correcta. Revisa el formato del aviso de Titan.'
   : avisosPorFecha.length===1 && importesLeidosRelacionados.length===1
     ? 'Se localizó un aviso de remitente autorizado con referencia, cuenta y fecha compatibles, pero el importe INTERPRETADO del correo es distinto al de este comprobante. La lectura del monto requiere una revisión; no se ha acreditado ni rechazado el pago.'
     : avisosPorReferencia.length===0
       ? 'El aviso de remitente autorizado con cuenta destino correcta contiene un importe, pero no tiene un identificador que coincida con este comprobante. Podría tratarse de otro movimiento.'
         : 'El importe leído en el correo no coincide con el comprobante o no hay evidencia suficiente para vincular el aviso con la misma fecha.',FECHA:'No hay fecha bancaria compatible en los avisos con importe y cuenta coincidentes.'};
  const diagnostico=filtroBloqueante!=='IDENTIFICADOR'
   ? problemas[filtroBloqueante]+(filtroBloqueante==='DESTINO'?' Cotejo paralelo: '+independientesResumen.importeYFecha+' aviso(s) coinciden en importe y fecha; '+independientesResumen.identificador+' también en identificador; '+independientesResumen.vivienda+' en vivienda; '+independientesResumen.hora+' en hora.':' Todavía no se ha comparado la referencia con un aviso de este pago.')
   : tiposEnAmbas.length
   ? 'Ambas fuentes contienen '+tiposEnAmbas.map(t=>nombres[t]).join(' y ')+
     ', pero el OCR y el aviso de remitente autorizado no aportaron exactamente el mismo valor normalizado. Revisa la lectura, sin cambiar la referencia del depósito.'
   : tiposComprobante.length&&!tiposAviso.length
     ? 'El OCR identificó '+tiposComprobante.map(t=>nombres[t]).join(' y ')+
       ', pero no se pudieron extraer identificadores del correo bancario de remitente autorizado.'
     : avisosRastreoCpo.length
       ? 'Titan tiene una o más claves de rastreo con prefijo CPO entre los avisos compatibles por cuenta, importe y fecha, pero todavía no se identificó el mismo número completo en el OCR guardado. Se revisaron las variantes del prefijo sin reiniciar los pasos anteriores. El depósito sigue en revisión.'
       : !tiposComprobante.length
         ? 'No se recuperó un identificador completo del OCR guardado para cotejar el aviso bancario. No significa que el depósito haya fallado.'
         : 'Ninguno de los avisos con cuenta, importe y fecha compatibles coincidió con el identificador del comprobante. Se mantiene en revisión hasta localizar la operación correcta.';
  return resultado('SIN_COINCIDENCIA',diagnostico+
   ' El reporte continúa En revisión hasta obtener una coincidencia bancaria segura.',auditoria);
 }
 if(vinculados.length!==1)return resultado('COINCIDENCIA_AMBIGUA',
  'Existen varios avisos con identificador relacionado, pero ninguno cumple todas las verificaciones. Continúa en revisión.',
  {...auditoria,coincidencias:vinculados.length});
 const aviso=vinculados[0];
 const checks=evidencia(pago,aviso);
 const causas=[];
 if(!checks.importe)causas.push(Number.isFinite(aviso?.monto)
  ? 'El importe interpretado del aviso bancario no coincide con el importe reportado.'
  : 'No se pudo extraer del aviso bancario un importe recibido verificable.');
 if(!checks.destino)causas.push(aviso.estadoDestino==='NO_LEIDA'||!aviso.cuenta?'No se pudo comprobar el destino en el aviso bancario.':'La cuenta destinataria del aviso bancario no corresponde a la cuenta oficial o es ambigua.');
 if(!checks.fecha)causas.push('La fecha del aviso no coincide con la fecha reportada ni con una equivalencia SPEI verificable.');
 const seguroParaRechazar=(checks.importe===false && Number.isFinite(aviso?.monto))
   ||(checks.destino===false && /^\d{3,4}$/.test(String(aviso?.cuenta||'')));
 return resultado(seguroParaRechazar?'FALLIDO':'DATOS_INCOMPLETOS',causas.join(' ') ||
  'La notificación no contiene todos los datos necesarios para confirmar el pago.',
  {...auditoria,coincidencias:1,verificaciones:checks});
}
module.exports={evaluar,evidencia,resultado,coincidenciasCompletas};
