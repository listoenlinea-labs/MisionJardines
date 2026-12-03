'use strict';
const camposCasa=['enRenta','destinatarioRecibo','inquilinoNombre','inquilinoTelefono','inquilinoCorreo'];
// NULL significa automático: inquilino al rentar; propietario en otro caso.
function tipo(casa){return casa?.enRenta?(casa.destinatarioRecibo==='PROPIETARIO'?'PROPIETARIO':'INQUILINO'):'PROPIETARIO';}
function datos(casa){const t=tipo(casa),tenant=t==='INQUILINO';return {tipo:t,nombre:String((tenant?casa.inquilinoNombre:casa.nombre)||'').trim(),telefono:String((tenant?casa.inquilinoTelefono:casa.telefono)||'').trim(),correo:String((tenant?casa.inquilinoCorreo:casa.correo)||'').trim()};}
function aplicar(registro){const d=datos(registro.casa);return {...registro,recibo:{...registro.recibo,destinatarioReciboNombre:d.nombre||'Sin registrar',destinatarioReciboTipo:d.tipo},resumen:{...registro.resumen,nombre:d.nombre||'Sin registrar',destinatarioRecibo:d.tipo}};}
module.exports={tipo,datos,aplicar,camposCasa};
