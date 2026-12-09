'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
test('rutas de seguimiento administrativo protegidas por rol',()=>{
 const s=read('backend/src/routes/pagos.routes.js');
 for(const route of ["router.get('/revision-admin',soloAdministracion","router.get('/revision-admin/:id',soloAdministracion","router.post('/revision-admin/:id/reintentar',soloAdministracion"])assert.ok(s.includes(route));
});
test('OCR pendiente se recupera y las solicitudes concurrentes se deduplican',()=>{
 assert.match(read('backend/src/services/banco-correo-worker.service.js'),/programarRelectura\(pago\.id\)/);
 assert.match(read('backend/src/services/pagos-relectura-ocr.service.js'),/relecturasEnCurso\.has\(key\)/);
});
test('revisión visual no acredita pagos ni sustituye el saldo',()=>{
 const s=read('docs/assets/js/analisis-cuotas.js');
 assert.match(s,/pendingBankFor\(h\)\.length/);assert.match(s,/if\(await load\(\)\)bankNeedsFinanceRefresh=false/);
 const ctrl=read('backend/src/controllers/pagos-revision-admin.controller.js');
 assert.doesNotMatch(ctrl,/confirmarPagoDesdeBanco|\.create\(|\.destroy\(/);
});

test('la falla de consulta bancaria no se oculta detrás de los estados contables',()=>{
 const js=read('docs/assets/js/analisis-cuotas.js');const html=read('docs/analisis-cuotas.html');
 assert.match(js,/bankSyncStatus\.hidden=false/);assert.match(html,/id="financeBankSyncStatus"/);
});
