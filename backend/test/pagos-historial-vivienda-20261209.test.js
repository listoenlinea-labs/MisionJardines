'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {preparar}=require('../src/services/pagos-historial-vivienda.service');
const p={id:40,folioReporte:'MJ-40',reciboFolio:'ORIGINAL',tipoPago:'MANTENIMIENTO',monto:300,fechaOperacion:'2026-12-08',estatus:'PENDIENTE_VALIDACION',folioOperacion:'123456789012',aplicacionCuotas:{aplicaciones:[{anio:2026,mes:'DICIEMBRE'}]}};
const m={id:-4,reciboFolio:'ADMIN',tipoPago:'MANTENIMIENTO',monto:300,estatus:'VALIDADO',fechaOperacion:'2026-12-09',concepto:'Mantenimiento · DICIEMBRE 2026',origenRecibo:'REGISTRO_CONTABLE',formaPago:'EFECTIVO'};
test('un solo recibo existente de Jardines 241 se muestra una sola vez, sin inventar comprobante',()=>{
 const rows=preparar([],[m]);assert.equal(rows.length,1);assert.equal(rows[0].fuente,'ADMINISTRACION');assert.equal(rows[0].tieneComprobante,false);assert.equal(rows[0].posiblesDuplicados.length,0);
});
test('un registro manual y un reporte pendiente de igual mensualidad se muestran ambos con alertas, no se acreditan ni se ocultan',()=>{
 const rows=preparar([p],[m]);assert.equal(rows.length,2);assert.ok(rows.every(r=>r.posiblesDuplicados.length===1));assert.equal(rows.find(r=>r.id===40).estatus,'PENDIENTE_VALIDACION');assert.ok(rows.find(r=>r.id===40).tieneComprobante);
 assert.equal(preparar([p],[{...m,concepto:'Mantenimiento · NOVIEMBRE 2026'}]).filter(r=>r.posiblesDuplicados.length).length,0);
});
test('identificador CPO equivalente da alerta; dos meses distintos no se confunden',()=>{
 assert.equal(preparar([p,{...p,id:41,folioOperacion:'CPO123456789012',estatus:'VALIDADO'}],[]).filter(r=>r.posiblesDuplicados.length).length,2);
 assert.equal(preparar([p,{...p,id:41,folioOperacion:'123456789013',fechaOperacion:'2026-11-08',aplicacionCuotas:{aplicaciones:[{anio:2026,mes:'NOVIEMBRE'}]}}],[]).filter(r=>r.posiblesDuplicados.length).length,0);
});
test('rutas y archivos protegidos por casa y administración; modal separado sin operaciones de escritura',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
 const routes=read('backend/src/routes/pagos.routes.js'),ctrl=read('backend/src/controllers/pagos-historial-vivienda.controller.js');
 assert.equal((routes.match(/router.get\('\/historial-viviendas[^']*',soloAdministracion/g)||[]).length,4);
 assert.match(ctrl,/where:\{\.\.\.reparto.condicionCasa\(c.id\),id:Number\(req.params.id\)\}/);
 assert.doesNotMatch(ctrl,/\.(?:create|update|destroy)\(/);
 const html=read('docs/pagos.html'),js=read('docs/assets/js/pagos-historial-vivienda.js');
 assert.match(html,/<dialog id="houseHistoryModal"/);assert.match(js,/mobile.matches\?3:6/);assert.match(js,/URL.revokeObjectURL/);assert.doesNotMatch(js,/method:\s*['"](?:POST|DELETE|PATCH|PUT)/);
});

test('toolbar alineada con controles hermanos y modal centrado sin header global de sidebar',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
 const html=read('docs/pagos.html'),css=read('docs/assets/css/pagos-historial-vivienda.css'),js=read('docs/assets/js/pagos-historial-vivienda.js');
 const toolbar=html.slice(html.indexOf('class="history-toolbar"'),html.indexOf('<details id="historyCollapse"'));
 assert.match(toolbar,/id="houseHistoryOpen"[\s\S]*?<\/button>[\s\S]*?id="historyToggle"/);
 assert.match(toolbar,/aria-expanded="false"/);
 assert.match(html,/<details id="historyCollapse" class="history-collapse">/);
 const modal=html.slice(html.indexOf('<dialog id="houseHistoryModal"'),html.indexOf('</dialog>',html.indexOf('<dialog id="houseHistoryModal"')));
 assert.match(modal,/<div class="house-history-head">/);assert.doesNotMatch(modal,/<header\b/);
 assert.match(css,/#houseHistoryModal\.house-history-modal\[open\]\{\s*position:fixed!important;inset:0!important;margin:auto!important/);
 assert.match(css,/#houseHistoryModal:not\(\[open\]\)\{display:none!important\}/);
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) auto/);
 assert.match(css,/rotate\(180deg\)/);
 assert.match(js,/if\(!mobile.matches\).*focus\(\{preventScroll:true\}\)/);
});
