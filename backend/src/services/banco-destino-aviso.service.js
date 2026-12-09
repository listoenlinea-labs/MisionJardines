'use strict';
const oficial=require('./pagos-cuenta-oficial.service');
const ids=require('./identificadores-bancarios.service');
const parser=require('./comprobante-parser');
const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
const nombre=s=>normal(s).replace(/[^A-Z]+/g,' ').trim();
// Solo etiquetas inequívocas de recepción, nunca cuenta emisora o datos de retiro.
const ETIQUETA_DESTINO=String.raw`\b(?:A\s+TU\s+(?:CUENTA|CLABE|TARJETA)|(?:CUENTA|CLABE|TARJETA)\s+(?:DE\s+)?(?:DESTINO|RECEPTORA|BENEFICIARIA)|(?:CUENTA|CLABE|TARJETA)\s+DEL\s+BENEFICIARIO|ABONO\s+A\s+(?:TU\s+)?(?:CUENTA|CLABE|TARJETA))\b`;
const receptor=String.raw`(?:NOMBRE\s+DEL\s+BENEFICIARIO|BENEFICIARIO|DESTINATARIO|TITULAR\s+(?:DE\s+LA\s+)?CUENTA\s+(?:DESTINO|RECEPTORA))`;
function extraer(texto,config=process.env){
 const t=normal(texto).replace(/[\u00a0\u202f]/g,' ').replace(/[\u2022\u25cf\u25aa\u2027]/g,'*');
 const datos=oficial.obtener(config),sufijos=datos.destinosUltimos4;
 const completos=[datos.cuenta,datos.clabe,datos.tarjeta].map(x=>String(x||'').replace(/\D/g,'')).filter(x=>x.length>=10);
 const values=new Set();let etiquetas=0;
 for(const m of t.matchAll(new RegExp(ETIQUETA_DESTINO,'g'))){
  etiquetas++;
  // Tolerar celdas separadas, "termina en", símbolos de máscara y separadores.
  // No atravesar otro encabezado ni tomar números de referencia o concepto.
  const tail=t.slice(m.index+m[0].length,m.index+m[0].length+110);
  const value=tail.match(/^\s*[:#=(.-]?\s*(?:(?:NUMERO|N[ÚU]M\.?|TERMINACION|TERMINADA\s+EN|TERMINADO\s+EN|TERMINA\s+EN|ULTIMOS\s+(?:3|4|CUATRO|TRES)\s+DIGITOS)\s*[:#=-]?\s*)?(?:[*X•●·\s-]*)(\d(?:[\d -]*\d)?)(?!\d)/);
  if(!value)continue;
  const digits=value[1].replace(/\D/g,'');
  if(digits.length>=3&&digits.length<=22)values.add(digits);
 }
 const lista=[...values];
 const valido=v=>v.length>=10?completos.includes(v):/^\d{3,4}$/.test(v)&&sufijos.some(s=>s.endsWith(v));
 const correctos=lista.filter(valido);
 const estado=!lista.length?'NO_LEIDA':correctos.length===lista.length?'COINCIDE':correctos.length?'AMBIGUA':'DISTINTA';
 // Solo se conserva una terminación de un destino inequívoco; no registrar cuentas completas.
 const cuenta=estado==='COINCIDE'?correctos[0].slice(-4):estado==='DISTINTA'&&lista.length===1?lista[0].slice(-4):'';
 const titular=nombre(datos.titular);
 const beneficiarios=[...t.matchAll(new RegExp('(?:^|\\n)[ \\t]*'+receptor+'\\s*[:=-]?[ \\t]*(?:\\n[ \\t]*)?([^\\n]{2,120})','g'))].map(m=>nombre(m[1])).filter(v=>v&&!/^(?:CONCEPTO|CLAVE|REFERENCIA|FOLIO|CUENTA|CLABE|TARJETA|COMISION|SALDO)\b/.test(v));
 const titularCoincide=Boolean(titular&&beneficiarios.length&&beneficiarios.every(v=>v===titular));
 return {cuenta,estadoDestino:estado,titularDestinoCoincide:titularCoincide,titularDestinoDistinto:beneficiarios.length>0&&!titularCoincide,etiquetasDestino:etiquetas};
}
function evidenciaDestino(pago,aviso,config=process.env){
 const datos=oficial.obtener(config);
 const got=String(aviso?.cuenta||'');
 // Compatibilidad con avisos históricos/sintéticos; un destino explícitamente
 // distinto o ambiguo nunca puede convertirse en coincidencia por otro dato.
 if(['DISTINTA','AMBIGUA'].includes(aviso?.estadoDestino))return {ok:false,metodo:aviso.estadoDestino};
 if(/^\d{3,4}$/.test(got))return {ok:datos.destinosUltimos4.some(s=>s.endsWith(got)),metodo:'TERMINACION'};
 if(got||aviso?.estadoDestino!=='NO_LEIDA')return {ok:false,metodo:'NO_LEIDA'};
 // Respaldo para un aviso sin número legible: el correo debe identificar
 // explícitamente al titular oficial y la transferencia por identificador
 // largo completo; el OCR del servidor debe confirmar el destino original.
 // Importe, fecha y aviso único se siguen exigiendo en el cotejo normal.
 const meta=pago?.identificadoresVerificados;
 if(aviso.titularDestinoDistinto||meta?.origen!=='OCR_SERVIDOR'||meta?.revisionManual===true||
   String(pago?.fechaOperacion||'').slice(0,10)!==aviso.fecha)return {ok:false,metodo:'NO_LEIDA'};
 const a=ids.identificadoresPago(pago),b=ids.identificadoresAviso(aviso);
 const largo=v=>/^[A-Z0-9]{10,90}$/.test(v||'')&&/\d/.test(v);
 const exacto=['claveRastreo','folio','referencia'].some(k=>largo(a[k])&&a[k]===b[k])||
   /^CPO\d{10,17}$/.test(b.claveRastreo)&&[a.claveRastreo,a.folio,a.referencia].some(v=>v===b.claveRastreo.slice(3));
 if(!exacto||['claveRastreo','folio','referencia'].some(k=>a[k]&&b[k]&&a[k]!==b[k]))return {ok:false,metodo:'NO_LEIDA'};
 const ocr=parser.verifyDestination(pago.textoOcr||'',datos.titular,datos.destinosUltimos4);
 if(!ocr?.ok)return {ok:false,metodo:'NO_LEIDA'};
 if(aviso.titularDestinoCoincide)return {ok:true,metodo:'TITULAR_E_IDENTIFICADOR'};
 // Si el aviso omite tanto cuenta como titular, no exigir una etiqueta
 // inexistente. Corroborar el destino en el OCR original y cotejar un
 // identificador largo exacto, monto, fecha, minuto y vivienda del aviso.
 // No se admite solo un monto o una referencia corta.
 const texto=pago.textoOcr||'',extraido=parser.extract(texto);
 const hora=String(pago.horaOperacion||'').slice(0,5);
 const mismaHora=meta.horaNoVerificada!==true&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)&&aviso.hora===hora&&String(extraido.time||'').slice(0,5)===hora;
 const mismoMonto=Number.isFinite(aviso.monto)&&aviso.monto===Number(pago.monto)&&Number(extraido.amount)===Number(pago.monto)&&Number(pago.monto)>0;
 const mismaFecha=extraido.date===aviso.fecha;
 const vivienda=require('./banco-correo.service').viviendaEnConcepto(pago,aviso);
 const ok=Boolean(mismaHora&&mismoMonto&&mismaFecha&&vivienda);
 return {ok,metodo:ok?'OCR_DESTINO_Y_DATOS_OPERACION':'NO_LEIDA'};
}
module.exports={ETIQUETA_DESTINO,extraer,evidenciaDestino};
