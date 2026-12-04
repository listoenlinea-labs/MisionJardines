'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const dashboard = read('docs/assets/js/home-dashboard.js');
const sidebar = read('docs/assets/js/site-sidebar.js');
const controller = read('backend/src/controllers/dashboard.controller.js');

test('Dashboard financiero conserva sintaxis válida y expone datos existentes de MySQL', () => {
  assert.doesNotThrow(() => new Function(dashboard));
  for (const field of ['cuotas', 'ingresosAdicionales', 'saldoInicial', 'egresos', 'disponible']) {
    assert.match(controller, new RegExp('\\b' + field + '\\b'));
    assert.match(dashboard, new RegExp('\\b' + field + '\\b'));
  }
  assert.match(dashboard, /<h2>Ingresos, egresos y disponible<\/h2>/);
  assert.doesNotMatch(dashboard, /name: 'Total de recursos'/);
});

test('Filtros, áreas de interacción y tooltip superpuesto pertenecen al SVG financiero', () => {
  const start = dashboard.indexOf('function chartSvg(');
  const end = dashboard.indexOf('function financeSummary(', start);
  assert.ok(start >= 0 && end > start);
  const ctx = {
    money: new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }),
    escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
    compactMoney: value => '$' + Math.round(Number(value) / 1000) + 'k'
  };
  vm.runInNewContext(dashboard.slice(start, end) + '\nthis.buildChart = chartSvg;', ctx);
  const rows = [
    { etiqueta: 'Sep 2026', ingresos: 61250, egresos: 56999, disponible: -12000 },
    { etiqueta: 'Oct 2026', ingresos: 56450, egresos: 5926, disponible: 28524 }
  ];
  const all = ctx.buildChart(rows);
  assert.match(all, /data-hl-finance-filter="todas"/);
  assert.match(all, /data-hl-finance-filter="ingresos"/);
  assert.match(all, /data-hl-finance-filter="egresos"/);
  assert.match(all, /data-hl-finance-filter="disponible"/);
  assert.equal((all.match(/class="hl-chart-hit"/g) || []).length, 6);
  assert.match(all, /pointer-events="none"/);
  assert.match(all, /data-index="1" data-series="disponible"/);
  assert.match(all, /role="status" aria-live="polite"/);
  assert.match(all, /Ingresos:.*56/);
  const onlyExpenses = ctx.buildChart(rows, 'egresos');
  assert.equal((onlyExpenses.match(/class="hl-chart-hit"/g) || []).length, 2);
  assert.doesNotMatch(onlyExpenses, /data-series="ingresos"/);
  assert.doesNotMatch(onlyExpenses, /data-series="disponible"/);
});

test('La tarjeta abre con el resumen y puede girar a Agenda con accesibilidad', () => {
  assert.match(dashboard, /hl-card-flipper/);
  assert.match(dashboard, /class="hl-flip-face hl-finance-face"/);
  assert.match(dashboard, /class="hl-flip-face hl-agenda-face" aria-label="Próximos eventos" aria-hidden="true" inert/);
  assert.match(dashboard, /setupFinancePanel\(data\)/);
  assert.match(dashboard, /front\.inert = agenda/);
  assert.match(dashboard, /back\.inert = !agenda/);
  assert.match(dashboard, /showFace\(false\)/);
  assert.match(dashboard, /Ver agenda ↻/);
  assert.match(dashboard, /Ver resumen ↻/);
  assert.match(dashboard, /event\.key === 'Enter'/);
  assert.match(dashboard, /event\.key === ' '/);
  assert.match(dashboard, /prefers-reduced-motion:reduce/);
  assert.match(sidebar, /home-dashboard\.js\?v=20261204-month-highlight/);
});

test('La columna completa selecciona el mes y conserva una sola franja activa en móvil y escritorio',()=>{
 const snippet=dashboard.slice(dashboard.indexOf('function chartSvg('),dashboard.indexOf('function financeSummary('));
 const rows=Array.from({length:12},(_,i)=>({etiqueta:'Mes '+(i+1)+' 2026',cuotas:100*i,ingresos:100*i,egresos:0,disponible:-100*i}));
 for(const mobile of [false,true]){
  const ctx={window:{matchMedia:()=>({matches:mobile})},money:new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}),escapeHtml:String,compactMoney:String};
  vm.runInNewContext(snippet+';this.build=chartSvg;',ctx);
  for(const i of [0,5,11]){
   const html=ctx.build(rows,'todas',mobile?350:850,i);
   assert.equal((html.match(/class="hl-chart-month-hit"/g)||[]).length,12);
   assert.equal((html.match(/class="hl-chart-month-band" data-month-band="\d+" data-selected="true"/g)||[]).length,1);
   assert.match(html,new RegExp('data-month-band="'+i+'" data-selected="true"'));
   assert.match(html,new RegExp('data-month-label="'+i+'" data-selected="true"'));
   assert.match(html,new RegExp('<option value="'+i+'" selected>'));
   assert.doesNotMatch(html,/NaN|Infinity/);
   assert.ok(html.indexOf('class="hl-chart-month-band"')<html.indexOf('<polyline'));
   const filtered=ctx.build(rows,'egresos',mobile?350:850,i);
   assert.match(filtered,new RegExp('data-month-band="'+i+'" data-selected="true"'));
  }
 }
});
test('Cambiar el mes actualiza el resaltado, cuotas, selector y resumen sin redibujar',()=>{
 const snippet=dashboard.slice(dashboard.indexOf('function updateSelection()'),dashboard.indexOf('function redrawChart()'));
 const make=(key,index)=>({dataset:{[key]:String(index)},attrs:{},setAttribute(k,v){this.attrs[k]=v},classList:{toggle(){}}});
 const bands=[make('monthBand',0),make('monthBand',1)],labels=[make('monthLabel',0),make('monthLabel',1)],columns=[make('monthIndex',0),make('monthIndex',1)],selector={value:''},header={innerHTML:''},details={innerHTML:''};
 const chartWrap={closest:()=>({querySelector:()=>header}),querySelectorAll:k=>({'[data-month-band]':bands,'[data-month-label]':labels,'[data-month-index]':columns,'.hl-chart-hit':[]}[k]),querySelector:()=>selector};
 const series=[{anio:2026,mes:1,etiqueta:'Ene 2026',cuotas:100},{anio:2026,mes:2,etiqueta:'Feb 2026',cuotas:200}];
 const ctx={chartWrap,series,details,data:{periodo:{actual:{anio:2026,mes:2}},recaudacion:{totalMes:200,variacionPorcentaje:100}},money:{format:String},escapeHtml:String,deltaLabel:String,financeSummary:(r,i)=>r[i].etiqueta,showFace(){},hideTooltip(){}};
 vm.runInNewContext('let selectedIndex=1,selectedKey="ingresos";'+snippet+';this.select=selectMonth;',ctx);
 ctx.select(0);
 assert.equal(bands[0].attrs.fill,'#fce9d5');assert.equal(bands[1].attrs.fill,'transparent');
 assert.equal(columns[0].attrs['aria-pressed'],'true');assert.equal(labels[1].dataset.selected,'false');
 assert.equal(selector.value,'0');assert.equal(details.innerHTML,'Ene 2026');assert.match(header.innerHTML,/Ene 2026/);
 ctx.select(1);assert.equal(bands[1].attrs.fill,'#fce9d5');assert.equal(bands[0].attrs.fill,'transparent');assert.equal(selector.value,'1');assert.match(header.innerHTML,/Feb 2026/);
 ctx.select(99);assert.equal(selector.value,'1');
 assert.doesNotMatch(snippet,/redrawChart\(|\bload\(|location\./);
});
