'use strict';
// Admisión de una imagen != acreditación. Este módulo no consulta bancos ni aplica cuotas.
const crypto=require('node:crypto');
const lector=require('./comprobante-lector.service');
const ids=require('./identificadores-bancarios.service');
const {validarDia}=require('./fecha-operativa-spei.service');
const horaValida=h=>/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(String(h||''));
const fail=(status,message)=>Object.assign(new Error(message),{status});
function imagenValida(data){
 const match=/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(String(data||''));
 if(!match)throw fail(400,'Adjunta una imagen JPG, PNG o WEBP válida.');
 const bytes=Buffer.from(match[2],'base64');
 if(!bytes.length||bytes.length>1125000)throw fail(413,'El comprobante excede el tamaño permitido.');
 const mime=match[1].toLowerCase();
 const jpg=bytes.length>=4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const png=bytes.length>=24&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 const webp=bytes.length>=16&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
 if(!((mime==='jpeg'||mime==='jpg')?jpg:mime==='png'?png:webp))throw fail(400,'El contenido no corresponde a una imagen admitida.');
 return bytes;
}
function revisionManual(meta){return meta?.revisionManual===true;}
function evaluarLectura(datos,extraido,texto){
 const horaNoVerificada=!extraido.time||!datos.horaOperacion;
 const comparable={...extraido,time:horaNoVerificada?'00:00:00':extraido.time};
 const entrada={...datos,horaOperacion:horaNoVerificada?'00:00:00':datos.horaOperacion};
 try{
  lector.validarCamposExtraidos(entrada,comparable,true);
  if(horaNoVerificada&&extraido.date!==datos.fechaOperacion)throw fail(422,'Fecha sin hora verificable.');
  const meta=ids.almacenarVerificados(extraido,datos.folioOperacion,texto);
  if(horaNoVerificada&&!['claveRastreo','referencia','folio'].includes(meta.tipo))throw fail(422,'Falta un identificador explícito o una hora verificable.');
  return {...meta,horaNoVerificada,horaNoInformada:!datos.horaOperacion};
 }catch(e){
  if(e.status!==422)throw e;
  return {version:2,origen:'OCR_PENDIENTE',revisionManual:true,horaNoVerificada:true,horaNoInformada:!datos.horaOperacion,
   motivo:e.code||'LECTURA_NO_CONCLUYENTE'};
 }
}
async function prepararReporte(datos,{leer=lector.reconocerImagen,parser=require('./comprobante-parser')}={}){
 const bytes=imagenValida(datos.comprobanteData);
 if(!validarDia(datos.fechaOperacion)||!Number.isFinite(Number(datos.monto))||Number(datos.monto)<=0)throw fail(400,'Indica la fecha real y el monto del depósito.');
 if(datos.horaOperacion&&!horaValida(datos.horaOperacion))throw fail(400,'La hora debe ser válida o quedar sin indicar.');
 const folioInterno='SINREF-'+crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase().slice(0,40);
 let folioOperacion=datos.folioOperacion&&!/^SINREF-/i.test(datos.folioOperacion)?datos.folioOperacion:folioInterno;
 let texto='',extraido={},meta;
 try{
  texto=await leer(datos.comprobanteData);
  extraido={...parser.extract(texto),candidatos:parser.candidatosOperacion(texto)};
  if(folioOperacion===folioInterno)folioOperacion=extraido.claveRastreo||extraido.referencia||extraido.folio||extraido.candidatos[0]||folioInterno;
  meta=evaluarLectura({...datos,folioOperacion},extraido,texto);
 }catch(e){
  if(e.status!==503)throw e;
  meta={version:2,origen:'OCR_PENDIENTE',revisionManual:true,horaNoVerificada:true,horaNoInformada:!datos.horaOperacion,motivo:'OCR_NO_DISPONIBLE'};
 }
 return {folioOperacion,texto:texto.slice(0,12000),extraido,meta};
}
module.exports={prepararReporte,evaluarLectura,revisionManual,imagenValida,horaValida};
