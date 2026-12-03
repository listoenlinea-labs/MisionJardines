'use strict';
const {plazoEfectivo}=require('./casa-club-plazo-efectivo.service');
const hoy=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function fechaValida(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T12:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v;}
function ultimoDia(today=hoy()){return new Date(Date.parse(today+'T12:00:00Z')+365*86400000).toISOString().slice(0,10);}
function rangoValido(desde,hasta,today=hoy()){return fechaValida(desde)&&fechaValida(hasta)&&desde<=hasta&&Date.parse(hasta)-Date.parse(desde)<=31*86400000&&desde>=today.slice(0,7)+'-01'&&hasta<=ultimoDia(today).slice(0,7)+'-31';}
function bloquea(r,fecha,today=hoy()){
 if(!r||r.fecha!==fecha||r.fechaBloqueada!==fecha||!['APROBADA','PENDIENTE'].includes(r.estatus))return false;
 if(!r.pagado&&r.fechaLimitePago){const limite=r.estatus==='PENDIENTE'?plazoEfectivo(r):r.fechaLimitePago;if(limite&&limite<today)return false;}
 return true;
}
function domicilio(casa){if(!casa)return null;const calle=String(casa.calleCorrecta||casa.calle||'').trim(),numero=String(casa.numero??'').trim();return calle&&numero?{calle,numero}:null;}
module.exports={hoy,fechaValida,ultimoDia,rangoValido,bloquea,domicilio};