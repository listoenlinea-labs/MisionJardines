const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'docs/assets/js/assistant-casa-club.js'),'utf8');
const modulePromise=import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('solo interpreta fechas exactas y no adivina el viernes',async()=>{
 const {exactDate}=await modulePromise;
 for(const text of ['viernes','mañana','31/02/2027','18/12/2026 o 19/12/2026'])assert.equal(exactDate(text),null);
 for(const text of ['viernes 18/12/2026','2026-12-18','18 de diciembre de 2026'])assert.equal(exactDate(text),'2026-12-18');
});
test('no ofrece una fecha sin disponibilidad verificada',async()=>{
 const {availability}=await modulePromise,day='2026-12-18';
 assert.equal(availability({ok:true,disponibilidadVerificada:true,ocupadas:[]},day),'free');
 assert.equal(availability({ok:true,disponibilidadVerificada:true,ocupadas:[{fecha:day,estatus:'PENDIENTE'}]},day),'occupied');
 assert.equal(availability({ok:true,disponibilidadVerificada:false,ocupadas:[]},day),'unknown');
 assert.equal(availability({ok:true,ocupadas:[]},day),'unknown');
});
test('el asistente usa la ruta autenticada, sin cambiar la reserva directa administrativa',()=>{
 const routes=fs.readFileSync(path.join(root,'backend/src/routes/casa-club.routes.js'),'utf8');
 assert.ok(routes.indexOf("router.use(autorizarRoles('SUPER_ADMIN','ADMINISTRADOR','CONDOMINO'))")<routes.indexOf("router.post('/reservas/asistente'"));
 assert.match(routes,/router\.post\('\/reservas\/asistente',limiteSolicitudes,club\.solicitar\)/);
 assert.match(source,/aceptaReglamento:true/);
 assert.match(source,/if\(!article\|\|!article\.textContent\.trim\(\)\)/);
 assert.match(source,/confirm\.disabled=!end/);
 assert.match(source,/result\.data\?\.estatus!=='PENDIENTE'/);
});
