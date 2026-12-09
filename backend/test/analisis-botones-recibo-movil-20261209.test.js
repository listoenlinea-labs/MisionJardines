'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.resolve(__dirname,'../../docs/analisis-cuotas.html'),'utf8');
test('Administrar y Generar recibo manualmente conservan sus IDs y orden horizontal',()=>{
 assert.match(html,/<div class="finance-plan-top-actions"><button type="button" id="financePlanOpen" class="soft">Administrar<\/button><button type="button" id="financeManualReceiptOpen" class="primary finance-manual-trigger">Generar recibo manualmente<\/button><\/div>/);
 for(const id of ['financePlanOpen','financeManualReceiptOpen'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
});
test('la cuadrícula de acciones solo se aplica en móvil y admite texto en varias líneas',()=>{
 const block=html.match(/@media\(max-width:670px\)\{\s*\/\* Solo móvil:[\s\S]*?(?=#manualReceiptsModal)/)?.[0];
 assert.ok(block);
 assert.match(block,/grid-template-columns:minmax\(0,4fr\) minmax\(0,6fr\)/);
 assert.match(block,/align-items:stretch/);
 assert.match(block,/min-width:0;min-height:45px/);
 assert.match(block,/white-space:normal;overflow-wrap:anywhere/);
 assert.equal((html.match(/\.finance-manual-heading > \.finance-plan-top-actions\{/g)||[]).length,1);
});
