'use strict';
const {createHash}=require('node:crypto');
const ids=require('./identificadores-bancarios.service');
const fail=(status,message)=>Object.assign(new Error(message),{status});
function claveNormal(raw){
 const v=String(raw||'').trim().toUpperCase().replace(/[\s-]/g,'');
 if(!/^(?:\d{10,17}|[A-Z0-9]{12,90})$/.test(v)||!/\d/.test(v)||/^SINREF/.test(v))return '';
 return /^CPO\d{10,17}$/.test(v)?v.slice(3):v;
}
function huella(raw){
 const clave=claveNormal(raw);
 return clave?createHash('sha256').update('OPERACION_BANCARIA:'+clave).digest('hex'):null;
}
function validar(pago,entrada,usuarioId){
 if(!Number.isSafeInteger(Number(usuarioId))||Number(usuarioId)<=0)throw fail(403,'Se requiere un administrador identificado.');
 if(pago.tipoPago!=='MANTENIMIENTO'||pago.estatus!=='PENDIENTE_VALIDACION'||pago.fechaValidacion||pago.correoBancarioHash||pago.operacionBancariaHash||pago.aplicacionCuotas?.aplicado)
  throw fail(409,'El comprobante no admite una nueva acreditación.');
 const clave=claveNormal(entrada.claveRastreo);
 const motivo=String(entrada.motivo||'').trim();
 if(entrada.confirmadoEnBanco!==true||!clave||motivo.length<12||motivo.length>300)
  throw fail(400,'Confirma el abono en el banco, introduce su clave de rastreo completa y explica la verificación.');
 if(String(entrada.fechaOperacion||'')!==String(pago.fechaOperacion).slice(0,10)||
    !Number.isFinite(Number(entrada.monto))||Math.round(Number(entrada.monto)*100)!==Math.round(Number(pago.monto)*100))
  throw fail(409,'La fecha o el importe del movimiento bancario no coincide con el reporte.');
 // No aceptar una clave arbitraria: debe enlazarse con el comprobante
 // original por el identificador completo, incluida la variante CPO.
 const a=ids.identificadoresPago(pago);
 const vinculada=[pago.folioOperacion,a.claveRastreo,a.folio,...(a.candidatos||[])].some(v=>claveNormal(v)===clave);
 if(!vinculada)throw fail(409,'La clave bancaria no se relaciona con el identificador completo del comprobante original. Revisa el movimiento y el folio.');
 return {clave,hash:huella(clave),motivo};
}
module.exports={claveNormal,huella,validar};
