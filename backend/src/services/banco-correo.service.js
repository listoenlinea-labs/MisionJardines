'use strict';
const destinoAviso=require('./banco-destino-aviso.service');
const rastreoCompleto=require('./banco-rastreo-completo.service');
// Solo lectura. El correo bancario es evidencia secundaria: la aprobación exige
// IMAP TLS, remitente autorizado, importe, fecha, destino y relación única.
// Si el OCR no leyó folio, puede relacionarse por hora/minuto de la operación.
const {createHash}=require('node:crypto');
const {leerBuzon}=require('./correo-bancario-mail.service');
const { equivaleFechaSpei }=require('./fecha-operativa-spei.service');
const idsBanco=require('./identificadores-bancarios.service');
const normal=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
const clave=value=>normal(value).replace(/[^A-Z0-9]/g,'');
const centavos=value=>Math.round(Number(value||0)*100);
function convertirTexto(html){
 return String(html||'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ')
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ')
  .replace(/<\/(?:p|div|tr|td|li)>|<br\s*\/?\s*>/gi,'\n')
  .replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ')
  .replace(/&amp;/gi,'&').replace(/&quot;/gi,'"')
  .replace(/&(?:bull|middot);/gi,'*').replace(/&#(?:0*42|0*8226|0*9679|0*183);|&#x(?:0*2a|0*2022|0*25cf|0*b7);/gi,'*')
  .replace(/&(?:ensp|emsp|thinsp);|&#(?:0*8239|0*8194|0*8195|0*8201);/gi,' ')
  .replace(/&#0*36;|&#x0*24;|&dollar;/gi,'$')
  .replace(/&[a-z]+;|&#(?:\d+|x[0-9a-f]+);/gi,' ')
  .replace(/\r/g,'').slice(0,200000);
}
// Identificar el bloque del abono aunque la cuenta no figure. No leer
// encabezados de reenvío ni fechas de otros campos.
function bloquesAbono(text){
 const s=normal(text);
 const intro=/\bRECIBISTE\s+DE\s+(?:OTRO\s+BANCO|OTRA\s+CUENTA)\b/g;
 const stop=new RegExp(destinoAviso.ETIQUETA_DESTINO+'|\\b(?:CONCEPTO|CLAVE\\s+DE\\s+RASTREO|REFERENCIA|FOLIO|COMISION|SALDO|DE\\s+LA\\s+CUENTA|BENEFICIARIO|DESTINATARIO|RECIBISTE\\s+DE)\\b');
 return [...s.matchAll(intro)].map(m=>{
  const tail=s.slice(m.index+m[0].length,m.index+m[0].length+600);
  const cut=tail.search(stop);return cut<0?tail:tail.slice(0,cut);
 });
}
const mesNumero={ENE:1,FEB:2,MAR:3,ABR:4,MAY:5,JUN:6,JUL:7,AGO:8,SEP:9,OCT:10,NOV:11,DIC:12,DEC:12};
function fechaDeAviso(text){
 const s=normal(text);
 let m=s.match(/\b(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(20\d{2})\b/);
 let day,month,year;
 if(m){day=+m[1];month=+m[2];year=+m[3];}
 else {
  m=s.match(/\b(\d{1,2})\s*(?:[\/.\-]|DE\s+|\s+)(ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|SET|OCT|NOV|DIC|DEC)[A-Z]*\s*(?:[\/.\-]|DE\s+|\s+)(20\d{2})\b/);
  if(!m)return '';
  day=+m[1];month=mesNumero[m[2]==='SET'?'SEP':m[2]];year=+m[3];
 }
 const date=new Date(Date.UTC(year,month-1,day));
 if(date.getUTCFullYear()!==year||date.getUTCMonth()+1!==month||date.getUTCDate()!==day)return '';
 return year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
}
// Leer la hora de LA OPERACIÓN en el bloque del abono, no la hora
// del correo reenviado. Para comparar, los segundos son opcionales.
function horaBancaria(text){
 const s=normal(text);
 const blocks=bloquesAbono(s);
 const found=new Set();
 for(const block of blocks){
  // Buscar únicamente la hora a continuación de la fecha de depósito.
  const m=block.match(/\b\d{1,2}\s*(?:[\/.-]|\s+DE\s+|\s+)(?:\d{1,2}|NOV(?:IEMBRE)?|ENE(?:RO)?|FEB(?:RERO)?|MAR(?:ZO)?|ABR(?:IL)?|MAY(?:O)?|JUN(?:IO)?|JUL(?:IO)?|AGO(?:STO)?|SEP(?:TIEMBRE)?|OCT(?:UBRE)?|DIC(?:IEMBRE)?|DEC(?:EMBER)?)\s*(?:[\/.-]|\s+DE\s+|\s+)20\d{2}\s*(?:,|A\s+LAS)?\s*(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\b/);
  if(m&&Number(m[1])<=23)found.add(String(Number(m[1])).padStart(2,'0')+':'+m[2]);
 }
 return found.size===1?[...found][0]:'';
}
function fechaBancaria(text){
 const s=normal(text);
 // El encabezado «Enviado» del reenvío no es la fecha del depósito.
 // Leer solo la sección entre el importe recibido y la cuenta receptora.
 if(!/\bRECIBISTE\s+DE\s+(?:OTRO\s+BANCO|OTRA\s+CUENTA)\b/.test(s))return '';
 const bloques=bloquesAbono(s);
 const fechas=bloques.map(m=>fechaDeAviso(m));
 if(!fechas.length||fechas.some(f=>!f))return '';
 const unicas=new Set(fechas);
 return unicas.size===1?[...unicas][0]:'';
}
// Extraer exclusivamente valores etiquetados; jamás inferir una referencia
// de los últimos dígitos de la cuenta, de la fecha o de la descripción.
function valorEtiquetado(texto,etiqueta,patron){
 const lines=String(texto||'').split(/\n/).map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
 const found=new Set();
 // Las palabras en leyendas genéricas no cuentan como campos: exigir que la
 // etiqueta sea el encabezado de la línea/celda del correo.
 const encabezado=new RegExp('^\\s*'+etiqueta.source,etiqueta.flags.replace('g',''));
 for(let i=0;i<lines.length;i++){
  const match=lines[i].match(encabezado);
  if(!match)continue;
  const rest=lines[i].slice(match[0].length).replace(/^\s*[:#=.-]\s*/,'');
  // Los templates de Titan pueden poner etiqueta y valor en celdas distintas.
  for(const candidate of [rest,lines[i+1]||'',lines[i+2]||'']){
   const m=candidate.match(patron);
   if(m){found.add(m[1]);break}
   // Nunca saltar a otra etiqueta (CLAVE, CONCEPTO, BANCO, etc.) buscando dígitos.
   if(candidate&&/[A-Z]/.test(candidate))break;
  }
 }
 return found.size===1?[...found][0]:'';
}
// Reconocer únicamente el importe recibido; nunca comisión, saldo o cuenta.
// Si hay más de un abono diferente, no interpretar un importe ambiguo.
function montoRecibido(texto){
 const s=normal(texto).replace(/\u00a0/g,' ');
 const intro=/\bRECIBISTE\s+DE\s+(?:OTRO\s+BANCO|OTRA\s+CUENTA)\s*(?:[:=-]\s*)?(?:\$\s*|MXN\s*\$?\s*)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?!\d)/g;
 const label=/(?:^|\n)\s*(?:MONTO|IMPORTE)\s+(?:RECIBIDO|DEPOSITADO|ABONADO)\s*[:=-]?\s*(?:\$\s*|MXN\s*\$?\s*)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?!\d)/gm;
 const cents=new Set();
 for(const re of [intro,label])for(const m of s.matchAll(re)){
  const n=Math.round(Number(m[1].replace(/,/g,''))*100)+Number((m[2]||'').padEnd(2,'0'));
  if(Number.isSafeInteger(n)&&n>0&&n<=10000000000)cents.add(n);
 }
 return cents.size===1?[...cents][0]/100:null;
}

// Los avisos pueden traer la clave en la celda/línea siguiente.
// No unir otras etiquetas, cuentas o fechas a un rastreo: solamente códigos
// explícitamente rotulados y no ambiguos se pueden conciliar.
function rastreoEtiquetado(texto){
 const lines=String(texto||'').split(/\n/).map(l=>l.trim().replace(/\s+/g,' ')).filter(Boolean);
 const label=/^(?:CLAVE\s+(?:DE\s+)?RASTREO|NUMERO\s+(?:DE\s+)?SEGUIMIENTO|ID\s+(?:DE\s+)?TRANSFERENCIA|CLAVE\s+SPEI)\b/;
 const encontrados=new Set();
 for(let i=0;i<lines.length;i++){
  const m=lines[i].match(label);
  if(!m)continue;
  const resto=lines[i].slice(m[0].length).replace(/^\s*[:#=.-]\s*/,'').trim();
  const candidato=resto||lines[i+1]||'';
  // HTML bancario puede separar el prefijo CPO y los dígitos con espacios
  // o incluso en dos celdas, aunque visualmente se vea una sola clave.
  // Sólo se admite cuando la etiqueta "CLAVE DE RASTREO" precede al valor.
  const cpo=candidato.match(/^CPO[\s-]*(\d{10,17})(?:\s|$)/);
  const cpoSeparado=candidato==='CPO'&&(lines[i+2]||'').match(/^(\d{10,17})$/);
  if(cpo||cpoSeparado){
   encontrados.add('CPO'+(cpo||cpoSeparado)[1]);
   continue;
  }
  // No extraer números sueltos de cuentas, fechas ni otras etiquetas.
  const match=candidato.match(/^([A-Z0-9][A-Z0-9-]{11,89})(?:\s|$)/);
  if(!match)continue;
  const value=clave(match[1]);
  if(value.length>=12&&value.length<=90&&/\d/.test(value))encontrados.add(value);
 }
 return encontrados.size===1?[...encontrados][0]:'';
}
function datosAviso(mensaje,config=process.env){
 const remitente=String(mensaje?.from?.emailAddress?.address||'').trim().toLowerCase();
 const administrador=String(config.PAGOS_BANK_FORWARD_FROM_ADDRESS||'').trim().toLowerCase();
 const asunto=normal(mensaje?.subject);
 const asuntoExigido=normal(config.PAGOS_BANK_MAIL_SUBJECT||'Notificación Banco Azteca');
 // Confianza explícita solicitada: solo From exacto del administrador.
 // No autentica la identidad; el remitente puede falsificarse.
 // Preservar direcciones entre ángulos de reenvíos de texto plano:
 // no son etiquetas HTML. Los vínculos HTML conservan su texto visible.
 const rawBody=String(mensaje?.body?.content||'').replace(/<([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]+)>/gi,' $1 ').replace(/&lt;([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]+)&gt;/gi,' $1 ');
 const body=convertirTexto(rawBody);
 // El asunto real del reenvío puede conservar el título del banco.
 // No autorizar a otro remitente ni usar esta variante en cotejos débiles.
 const asuntoAlternativo=/^(?:(?:RV|FW|FWD|RE):\s*)*RECIBISTE DINERO (?:A|DE) OTRO BANCO$/.test(asunto.trim());
 const origenBanco=String(config.PAGOS_BANK_FROM_ADDRESS||'notificaciones@bazdigital.com').trim().toLowerCase();
 const origenDeclarado=body.split(/\n/).some(line=>/^\s*(?:DE|FROM)\s*:/i.test(line)&&
  (line.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]+/ig)||[]).some(v=>v.toLowerCase()===origenBanco));
 const formatoReenvioAlternativo=asuntoAlternativo&&origenDeclarado;
 const autorizado=Boolean(administrador&&remitente===administrador&&(asunto.includes(asuntoExigido)||formatoReenvioAlternativo));
 const origen=autorizado?'ADMINISTRADOR':'';
 const upper=normal(body);
 const tracking=rastreoEtiquetado(upper);
 const referencia=valorEtiquetado(upper,/\b(?:REFERENCIA(?:\s+(?:NUMERICA|BANCARIA|SPEI))?|NUMERO\s+DE\s+REFERENCIA)\b/,/^\s*(\d{5,20})(?!\d)(?:\s|$)/);
 const folio=valorEtiquetado(upper,/\b(?:FOLIO(?:\s+DE\s+OPERACION)?|NUMERO\s+DE\s+(?:OPERACION|TRANSACCION)|ID\s+DE\s+(?:OPERACION|MOVIMIENTO)|CODIGO\s+DE\s+AUTORIZACION)\b/,/^\s*([A-Z0-9-]{5,90})(?:\s|$)/);
 // El encabezado y el importe viven en filas HTML distintas. Admitir
 // espacios/saltos entre ellos sin saltar a Comisión, Saldo u otro campo.
 const monto=montoRecibido(upper);
 const destino=destinoAviso.extraer(upper,config);
 const fecha=fechaBancaria(upper);
 const hora=horaBancaria(upper);
 const conceptoMatch=upper.match(/\bCONCEPTO\s*[:\-]?\s*([^\n]{2,150})/);
 const concepto=conceptoMatch?conceptoMatch[1].trim():'';
 const id=String(mensaje?.id||'');
 const limite=Number(config.PAGOS_BANK_MAIL_MAX_DIAS||7);
 const received=Date.parse(mensaje?.receivedDateTime||'');
 const reciente=Number.isFinite(received)&&Date.now()-received<=Math.min(14,Math.max(1,limite))*86400000
  &&received<=Date.now()+300000;
 return {autorizado,formatoReenvioAlternativo,origenVerificado:autorizado?origen:null,tracking:tracking.length>=12&&tracking.length<=90?tracking:'',referencia,folio,monto,...destino,fecha,hora,concepto,id,reciente};
}
function coincideCuenta(detectada,esperada){
 // Cuatro dígitos visibles deben coincidir completos; nunca reducir una
 // terminación distinta a tres. Solo se admite la máscara de 3/4 del aviso.
 return /^\d{4}$/.test(esperada)&&/^\d{3,4}$/.test(String(detectada||''))&&esperada.endsWith(detectada);
}
// Las comprobaciones de negocio son separadas para que el diagnóstico
// distinga un identificador ausente de una fecha/cuenta no coincidente.
// Solo devuelven booleanos: nunca valores bancarios ni datos personales.
function chequeosAviso(pago,noticia,config=process.env){
 const destino=destinoAviso.evidenciaDestino(pago,noticia,config);
 const fechaOperacion=String(pago?.fechaOperacion||'').slice(0,10);
 return {
  autenticado:Boolean(noticia?.autorizado),
  reciente:Boolean(noticia?.reciente),
  mensaje:Boolean(noticia?.id),
  cuenta:destino.ok,
  fecha:Boolean(noticia?.fecha&&(noticia.fecha===fechaOperacion
   ||equivaleFechaSpei(fechaOperacion,noticia.fecha,pago?.horaOperacion)
   ||equivaleFechaSpei(noticia.fecha,fechaOperacion,pago?.horaOperacion))),
  importe:Number.isFinite(noticia?.monto)&&centavos(noticia.monto)===centavos(pago?.monto)
 };
}
function coincideDatosBancarios(pago,noticia,config=process.env){
 return Object.values(chequeosAviso(pago,noticia,config)).every(Boolean);
}
// Conciliación alternativa sin folio: la propia NOTIFICACIÓN bancaria debe
// identificar sin ambigüedad a la vivienda, además de monto, fecha y cuenta.
// Nunca basta con que el remitente esté autorizado ni con que solo coincida $350.
const conceptoNormal=v=>normal(v).replace(/[^A-Z0-9]+/g,' ').trim();
function viviendaEnConcepto(pago,noticia){
 const casa=pago?.casa;
 const calle=conceptoNormal(casa?.calleCorrecta||casa?.calle);
 const numero=conceptoNormal(casa?.numero);
 const concepto=conceptoNormal(noticia?.concepto);
 if(!calle||!numero||!concepto||!/^[A-Z0-9]+$/.test(numero))return false;
 const escaped=calle.split(' ').join('\\s+');
 const exacto=new RegExp('(?:^|\\s)'+escaped+'\\s+(?:(?:CASA|NUMERO|NO)\\s+)?'+numero+'(?:\\s|$)');
 const invertido=new RegExp('(?:^|\\s)CASA\\s+'+numero+'\\s+'+escaped+'(?:\\s|$)');
 return exacto.test(concepto)||invertido.test(concepto);
}
// Respaldo automático cuando el OCR inicial verificó fecha/hora/importe
// pero no logró extraer el número de comprobante. Requiere una notificación
// auténtica de Titan con CPO y misma hora y minuto de la operación.
// El diagnóstico y el worker exigen además importe, fecha operativa, cuenta,
// aviso único, y que no haya más pagos candidatos ni aviso ya utilizado.
function coincideHoraOperacion(pago,noticia){
 const visible=String(noticia?.hora||'').trim();
 const capturada=String(pago?.horaOperacion||'').trim();
 const meta=pago?.identificadoresVerificados;
 return Boolean(meta&&meta.origen==='OCR_SERVIDOR'&&
  /^CPO\d{10,17}$/.test(String(noticia?.tracking||''))&&
  /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(visible)&&
  /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(capturada)&&
  capturada.slice(0,5)===visible);
}
function corresponde(pago,noticia,config=process.env){
 if(rastreoCompleto.evaluar(pago,noticia,config).ok)return true;
 if(noticia?.formatoReenvioAlternativo)return false;
 const meta=pago?.identificadoresVerificados;
 if(meta?.revisionManual===true)return false;
 if(!coincideDatosBancarios(pago,noticia,config))return false;
 if(meta?.horaNoVerificada===true){
  const typed=idsBanco.identificadoresPago(pago),aviso=idsBanco.identificadoresAviso(noticia);
  return String(pago.fechaOperacion||'').slice(0,10)===noticia.fecha&&(['claveRastreo','referencia','folio'].some(tipo=>typed[tipo]&&typed[tipo]===aviso[tipo])||(/^CPO\d{10,17}$/.test(aviso.claveRastreo)&&[typed.claveRastreo,typed.folio].some(v=>v===aviso.claveRastreo.slice(3))));
 }
 if(idsBanco.coinciden(pago,noticia))return true;
 const capturado=idsBanco.identificadoresPago(pago);
 const aviso=idsBanco.identificadoresAviso(noticia);
 // Un identificador del mismo tipo que contradice el aviso no se ignora.
 if(idsBanco.disponibles(capturado).some(tipo=>aviso[tipo]&&capturado[tipo]!==aviso[tipo]))return false;
 if(viviendaEnConcepto(pago,noticia))return true;
 return coincideHoraOperacion(pago,noticia);
}
function configurado(env=process.env){
 return env.PAGOS_BANK_AUTO_VALIDATE==='true'
  &&Boolean(env.PAGOS_IMAP_HOST&&env.PAGOS_IMAP_MAILBOX&&env.PAGOS_IMAP_PASSWORD
    &&String(env.PAGOS_BANK_FORWARD_FROM_ADDRESS||'').trim()&&env.PAGOS_DESTINO_ULTIMOS4);
}
async function obtenerAvisos(){
 if(!configurado())return [];
 const messages=await leerBuzon({
  mailbox:String(process.env.PAGOS_IMAP_MAILBOX||'').trim(),
  password:String(process.env.PAGOS_IMAP_PASSWORD||''),
  dias:Number(process.env.PAGOS_BANK_MAIL_MAX_DIAS)||7
 });
 return messages.map(msg=>datosAviso(msg));
}
function huellaMensaje(messageId,mailbox=process.env.PAGOS_IMAP_MAILBOX){
 return createHash('sha256').update(String(mailbox||'').toLowerCase()+':'+String(messageId)).digest('hex');
}
module.exports={datosAviso,montoRecibido,corresponde,viviendaEnConcepto,coincideDatosBancarios,chequeosAviso,configurado,obtenerAvisos,huellaMensaje,fechaDeAviso,horaBancaria,coincideHoraOperacion,rastreoEtiquetado};
