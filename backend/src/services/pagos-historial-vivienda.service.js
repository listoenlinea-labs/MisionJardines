'use strict';
// Solo presentación: una alerta no acredita, anula ni oculta un pago.
const months='ENERO FEBRERO MARZO ABRIL MAYO JUNIO JULIO AGOSTO SEPTIEMBRE OCTUBRE NOVIEMBRE DICIEMBRE'.split(' ');
const cents=x=>Math.round(Number(x||0)*100);
const asDate=x=>String(x||'').slice(0,10);
const norm=x=>String(x||'').trim().toUpperCase().replace(/[\s-]/g,'');
function periodos(p){
 const a=p.aplicacionCuotas?.aplicaciones;
 if(Array.isArray(a)&&a.length)return [...new Set(a.map(x=>x.anio+'-'+String(months.indexOf(String(x.mes).toUpperCase())+1).padStart(2,'0')).filter(x=>/^\d{4}-(0[1-9]|1[0-2])$/.test(x)))];
 // Los recibos contables contienen los períodos en el concepto generado.
 if(p.origenRecibo==='REGISTRO_CONTABLE'&&p.tipoPago==='MANTENIMIENTO'){
  return [...String(p.concepto||'').toUpperCase().matchAll(new RegExp('('+months.join('|')+')\\s+(\\d{4})','g'))].map(m=>m[2]+'-'+String(months.indexOf(m[1])+1).padStart(2,'0'));
 }
 return [];
}
function referenciaComparable(v){
 const s=norm(v);
 if(/^CPO\d{10,17}$/.test(s))return s.slice(3);
 return /^[A-Z0-9]{10,90}$/.test(s)&&!s.startsWith('SINREF')?s:'';
}
function detectar(rows){
 const out=new Map();
 const groups=new Map();
 for(const p of rows){
  if(p.estatus==='RECHAZADO')continue;
  const k=p.tipoPago+':'+cents(p.monto);
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(p);
 }
 for(const group of groups.values())for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
  const a=group[i],b=group[j],ma=a.origenRecibo==='REGISTRO_CONTABLE',mb=b.origenRecibo==='REGISTRO_CONTABLE';
  if(ma&&mb)continue;
  const ra=ma?'':referenciaComparable(a.folioOperacion),rb=mb?'':referenciaComparable(b.folioOperacion);
  const pa=periodos(a),pb=periodos(b),same=pa.length>0&&pb.length>0&&pa.some(x=>pb.includes(x));
  const sameDay=asDate(a.fechaOperacion)&&asDate(a.fechaOperacion)===asDate(b.fechaOperacion);
  const delta=Math.abs(Date.parse(asDate(a.fechaOperacion))-Date.parse(asDate(b.fechaOperacion)));
  const unoPendiente=a.estatus==='PENDIENTE_VALIDACION'||b.estatus==='PENDIENTE_VALIDACION';
  let motivo=null;
  if(ra&&ra===rb)motivo='Identificador bancario e importe coincidentes.';
  else if(unoPendiente&&same&&Number.isFinite(delta)&&delta<=8*86400000)motivo='Mismo importe y mensualidad compatible; hay un comprobante en revisión.';
  else if(unoPendiente&&sameDay&&(!pa.length||!pb.length||same))motivo='Mismo importe, concepto de pago y fecha; verificar si corresponde al mismo depósito.';
  if(!motivo)continue;
  for(const [p,q] of [[a,b],[b,a]]){
   if(!out.has(String(p.id)))out.set(String(p.id),[]);
   out.get(String(p.id)).push({id:q.id,folio:q.reciboFolio||q.folioReporte,motivo});
  }
 }
 return out;
}
function preparar(reportes,contables){
 const rows=[...reportes,...contables].sort((a,b)=>asDate(b.fechaOperacion).localeCompare(asDate(a.fechaOperacion))||Number(b.id)-Number(a.id));
 const alertas=detectar(rows);
 return rows.map(p=>({
  id:p.id,folio:p.reciboFolio||p.folioReporte,folioReporte:p.folioReporte,
  fechaOperacion:p.fechaOperacion,monto:Number(p.monto),recargo:Number(p.recargo||0),
  estatus:p.estatus,tipoPago:p.tipoPago,concepto:p.concepto,formaPago:p.formaPago||'TRANSFERENCIA',
  fuente:p.origenRecibo==='REGISTRO_CONTABLE'?'ADMINISTRACION':'PAGOS',
  conciliado:Boolean(p.aplicacionCuotas?.vinculoManual),
  tieneComprobante:p.origenRecibo!=='REGISTRO_CONTABLE'&&p.tieneComprobante!==false,
  periodos:periodos(p),posiblesDuplicados:alertas.get(String(p.id))||[],
  diagnostico:p.estatus==='PENDIENTE_VALIDACION'?String(p.verificacionBancaria?.detalle||'Sin diagnóstico guardado todavía.').slice(0,2200):null,
  depositoTotal:p.depositoTotal??null
 }));
}
module.exports={periodos,detectar,preparar};
