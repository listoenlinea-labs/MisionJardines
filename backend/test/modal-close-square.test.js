'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../..',p),'utf8');
test('X cuadrada centrada: tamaño, radio y fondo compartido',()=>{
 const css=read('docs/assets/css/modal-close-ui.css');
 assert.match(css,/width:40px!important;min-width:40px!important;max-width:40px!important/);
 assert.match(css,/height:40px!important;min-height:40px!important;max-height:40px!important/);
 assert.match(css,/border-radius:11px!important/);
 assert.match(css,/background-position:center center!important/);
 assert.match(css,/background-size:20px 20px!important/);
 assert.match(css,/M5 5l10 10M15 5 5 15/);
 assert.match(css,/width:38px!important/);assert.match(css,/height:38px!important/);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/forced-colors:active/);
 assert.doesNotMatch(css,/border-radius:50%/);assert.doesNotMatch(css,/pointer-events\s*:/);
});
test('variantes explícitas, no se captura cancelar ni cerrar portón',()=>{
 const css=read('docs/assets/css/modal-close-ui.css');
 for(const s of ['button.mj-modal-close-control','button.mj-action-close','button.mj-search-close','button.mj-tour-close','button.fplan-close','button.xbtn','button.dialog-close','button#mcClose','button#eventosClose','button#closePendingPhotoZoom','button#closeDebtModal','button#segCuotasCloseIcon'])assert.ok(css.includes(s),s);
 for(const s of ['#closeGate','#closeBtn','.mj-action-cancel','.mj-action-accept','button[data-close]','[aria-label^='])assert.ok(!css.includes(s),s);
 assert.match(css,/:is\(:disabled,\[aria-disabled="true"\]\)/);
});
test('hoja compartida presente en shell y variantes con modales',()=>{
 for(const file of ['app','analisis-cuotas','casa-club','pagos','calendario','bases_datos','seguridad','zkteco','anuncios','verificacion-cuentas','eventos','reportes','tarjetas-rojas','visitas']){
  const expected=file==='analisis-cuotas'?/id="mjModalCloseStyles"[^>]*modal-close-ui\.css\?v=20261208-mobile-recipient-inline/:/id="mjModalCloseStyles"[^>]*modal-close-ui\.css\?v=20261208-square/;
  assert.match(read('docs/'+file+'.html'),expected,file);
 }
 assert.match(read('docs/assets/js/site-sidebar.js'),/modal-close-ui\.css\?v=20261208-square/);
 assert.match(read('docs/assets/js/app-shell.js'),/_mjCloseUI','20261208-square'/);
});
