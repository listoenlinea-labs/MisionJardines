'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
test('Selector de Seguridad: sin escritura, solo padrón de mantenimiento y modal',()=>{
 const html=read('docs/seguridad.html'),js=read('docs/assets/js/seguridad-cuotas.js');
 assert.doesNotMatch(html,/id="segCuotas(?:Calle|Numero|Prev|Next)"/);
 assert.match(html,/id="segCuotasStreets"/);
 assert.match(html,/id="segCuotasDialog"/);
 assert.match(js,/vista=selector/);
 assert.match(js,/showModal\(\)/);
 assert.doesNotMatch(js,/conmutador\/|telefonos|nombrePropietario/);
 assert.doesNotThrow(()=>new Function(js));
});
test('El endpoint devuelve el padrón completo y limita los campos de Seguridad',async()=>{
 const source=read('backend/src/controllers/seguridad-cuotas.controller.js');
 const casas=Array.from({length:13},(_,i)=>({id:i+1,calle:'Gardenias',numero:String(i+1),cuotaPorCobrar:300,nombre:'PRIVADO',telefono:'PRIVADO'}));
 const mod={exports:{}};
 new Function('require','module',source)(name=>{
  if(name==='../models')return {Casa:{findAll:async()=>casas},Cuota:{findAll:async()=>[]}};
  return require(path.resolve(__dirname,'../src/controllers',name));
 },mod);
 for(const rol of ['SEGURIDAD','ADMINISTRADOR']){
  let result;
  const req={usuario:{rol},query:{vista:'selector'}};
  const res={setHeader(){},json(v){result=v;},status(n){throw Error('HTTP '+n);}};
  await mod.exports.consultar(req,res);
  assert.equal(result.viviendas.length,13);
  assert.equal(result.total,13);
  for(const row of result.viviendas){
   const keys=['casaId','calle','numero','estado'];
   if(rol==='ADMINISTRADOR')keys.push('ultimaFechaPago','ultimoMesPagado');
   assert.deepEqual(Object.keys(row).sort(),keys.sort());
   assert.doesNotMatch(JSON.stringify(row),/PRIVADO/);
  }
 }
});
