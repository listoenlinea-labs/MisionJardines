'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {prepararReporte}=require('../../docs/assets/js/analisis-excel');
const js=fs.readFileSync(path.resolve(__dirname,'../../docs/assets/js/analisis-cuotas.js'),'utf8');
function render(data){
 const start=js.indexOf(' function renderMaintenanceDashboard(){');
 const end=js.indexOf(' function renderProjectDashboard(',start);
 assert.ok(start>=0&&end>start);
 const nodes=new Map();
 const $=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',style:{setProperty(k,v){this[k]=v;}}});return nodes.get(id);};
 vm.runInNewContext(js.slice(start,end)+'\nrenderMaintenanceDashboard();',{data,$,fmt:String,esc:String,downloadableFinancialCard:(n,v)=>n+':'+v,financialCard:()=>'',bar:(n,p,m,c,label)=>label,document:{querySelector:$}});
 return $;
}
const calles=[['Atotonilco',0,1],['Gardenias',15,32],['Guadalajara',0,1],['Jardines',38,83],['Lirios',25,39],['Magnolias',19,32],['Rosas',28,42],['Valle de México',1,1]].map(([calle,pagadas,total])=>({calle,pagadas,total}));
const viviendas=calles.flatMap(c=>Array.from({length:c.total},(_,i)=>({calle:c.calle,numero:String(i+1),estatus:i<c.pagadas?'PAGADO':'PENDIENTE',pagada:i<c.pagadas,montoPagado:i<c.pagadas?300:0}))).map((h,i)=>({...h,casaId:i+1}));
const parcial=viviendas.find(h=>h.estatus==='PENDIENTE');Object.assign(parcial,{estatus:'PAGO_PARCIAL',pagada:true,montoPagado:150});
const prueba={casaId:999,calle:'Prueba',numero:'TEST-001',estatus:'PAGADO',pagada:true,esPrueba:true,montoPagado:300};
const data={casas:231,pagadas:126,conPagoRegistrado:127,ingresosReportados:{mantenimiento:37950},ingresosMantenimientoCalles:{mes:37950},calles,viviendas:[...viviendas,prueba],cuotasPeriodoDetalle:[{casaId:parcial.casaId,montoPagado:150},{casaId:999,montoPagado:300}],pagosPeriodoDetalle:[{casaId:999,monto:300}],manualesConceptoPeriodoDetalle:[{casaId:999,monto:300}]};
test('tarjetas, dona y desglose usan 126 de 231, no 127; importe monetario intacto',()=>{
 const $=render(data);
 assert.equal(calles.reduce((n,c)=>n+c.pagadas,0),126);
 assert.equal(calles.reduce((n,c)=>n+c.total,0),231);
 assert.match($('financialSummary').innerHTML,/Cuotas pagadas:126 · 54\.55%/);
 assert.match($('financialSummary').innerHTML,/Cuotas pendientes:105 · 45\.45%/);
 assert.match($('financialSummary').innerHTML,/Total de cuotas recaudadas:37950/);
 assert.equal($('financeDonut').style['--percent'],'54.55%');
 assert.match($('financeLegend').innerHTML,/Pagadas <b>126<\/b>/);
 assert.match($('financeLegend').innerHTML,/Pendientes <b>105<\/b>/);
 assert.match($('financeLegend').innerHTML,/Total <b>231<\/b>/);
});
test('los cuatro Excel usan padrón oficial y clasifican abonos en pendientes',()=>{
 for(const tipo of ['padron','pagadas','pendientes','historicas']){
  const r=prepararReporte(data,tipo),summary=Object.fromEntries(r.resumen);
  assert.equal(summary['Viviendas en padrón'],231);assert.equal(summary['Cuotas pagadas'],126);assert.equal(summary['Cuotas pendientes'],105);
  assert.equal(summary['Porcentaje de cuotas pagadas'],'54.55%');
  const pagadas=r.hojas.find(h=>h.nombre==='Pagadas');if(pagadas){assert.equal(pagadas.filas.length,126);assert.ok(pagadas.filas.every(h=>h[4]==='PAGADO'));}
  const pendientes=r.hojas.find(h=>h.nombre==='Sin Pagar');if(pendientes){assert.equal(pendientes.filas.length,105);assert.ok(pendientes.filas.some(h=>h[0]===parcial.casaId));}
  if(r.dashboard){assert.deepEqual(r.dashboard.status,[['Pagado completo',126],['Sin pago completo',105]]);assert.equal(r.dashboard.calles.reduce((n,c)=>n+c[1],0),126);}
  if(tipo==='historicas'){assert.equal(r.hojas.find(h=>h.nombre==='Cuotas del período').filas.length,1);assert.equal(r.hojas.find(h=>h.nombre==='Bancos validados').filas.length,0);}
 }
});
test('cero viviendas y otro período con todos pagados no usan valores fijos',()=>{
 for(const [casas,pagadas,expected] of [[0,0,'0%'],[231,0,'0%'],[12,12,'100%']]){
  const $=render({...data,casas,pagadas,conPagoRegistrado:99,calles:[]});
  assert.equal($('financeDonut').style['--percent'],expected);
 }
});

test('tres viviendas con abonos no convierten 126 pagadas en 129; ingresos no se pierden',()=>{
 const lista=viviendas.map(h=>({...h}));
 const otros=lista.filter(h=>h.estatus==='PENDIENTE').slice(0,2);
 for(const h of otros)Object.assign(h,{pagada:true,estatus:'PAGO_PARCIAL',montoPagado:300});
 const snapshot={...data,conPagoRegistrado:129,viviendas:[...lista,prueba],ingresosMantenimientoCalles:{mes:38550}};
 const $=render(snapshot);assert.match($('financialSummary').innerHTML,/Cuotas pagadas:126 · 54\.55%/);assert.match($('financialSummary').innerHTML,/Total de cuotas recaudadas:38550/);
 assert.equal(Object.fromEntries(prepararReporte(snapshot,'padron').resumen)['Cuotas pagadas'],126);
});

test('mantenimiento oculta el aviso auxiliar sin modificar los indicadores oficiales',()=>{
 const $=render({...data,avisoPadron:'El porcentaje de cumplimiento excluye 3 registros auxiliares y de prueba. TEST-001 puede verse en esta tabla para pruebas.'});
 assert.equal($('financePadronNote').hidden,true);
 assert.equal($('financePadronNote').textContent,'');
 assert.match($('financialSummary').innerHTML,/Cuotas pagadas:126/);
});
