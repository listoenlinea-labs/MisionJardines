(function(root){
'use strict';
function parse(value){
 const tokens=String(value??'').split(/[,\r\n]+/).map(t=>t.trim()).filter(Boolean);
 if(tokens.length>4)throw Error('Registra máximo 4 números por vivienda.');
 const phones=tokens.map((token,i)=>{
  if(!/^[+()\d\s.-]{10,24}$/.test(token))throw Error('Opción '+(i+1)+': escribe un teléfono válido.');
  let digits=token.replace(/\D/g,'');
  if(/^521\d{10}$/.test(digits))digits=digits.slice(3);
  else if(/^52\d{10}$/.test(digits))digits=digits.slice(2);
  if(!/^[2-9]\d{9}$/.test(digits))throw Error('Opción '+(i+1)+': escribe 10 dígitos de México.');
  return digits;
 });
 if(new Set(phones).size!==phones.length)throw Error('No repitas números telefónicos.');
 return phones.length?phones:[''];
}
// Resumen solo de presentación: no cambia el arreglo ni el orden de marcación.
function resumen(telefonos){
 const registrados=Array.isArray(telefonos)?telefonos.filter(p=>typeof p==='string'&&p.trim()).map(p=>p.trim()):[];
 return {principal:registrados[0]||'',adicionales:Math.max(0,registrados.length-1)};
}
// Un teléfono compartido cuenta solo si pertenece a dos domicilios distintos.
function viviendasDuplicadas(records){
 const porTelefono=new Map(), duplicadas=new Set();
 for(const row of records||[]){
  const key=row.grupo+'|'+row.numero;
  for(const raw of Array.isArray(row.telefonos)?row.telefonos:[]){
   if(typeof raw!=='string'||!/^[+()\d\s.-]{10,24}$/.test(raw.trim()))continue;
   let phone;
   try{phone=parse(raw)[0];}catch(_){continue;}
   if(!phone)continue;
   if(!porTelefono.has(phone))porTelefono.set(phone,new Set());
   porTelefono.get(phone).add(key);
  }
 }
 for(const viviendas of porTelefono.values())if(viviendas.size>1)for(const key of viviendas)duplicadas.add(key);
 return duplicadas;
}
const api={parse,resumen,viviendasDuplicadas};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MJContactosFormato=api;
})(typeof window!=='undefined'?window:globalThis);
