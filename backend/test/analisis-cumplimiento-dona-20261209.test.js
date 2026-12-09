'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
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
const sample={casas:231,pagadas:126,conPagoRegistrado:127,ingresosReportados:{mantenimiento:0},calles:[
 {calle:'Atotonilco',pagadas:0,total:1},{calle:'Gardenias',pagadas:15,total:32},{calle:'Guadalajara',pagadas:0,total:1},{calle:'Jardines',pagadas:38,total:83},{calle:'Lirios',pagadas:25,total:39},{calle:'Magnolias',pagadas:19,total:32},{calle:'Rosas',pagadas:28,total:42},{calle:'Valle de México',pagadas:1,total:1}
]};
test('126 pagadas de 231: la dona coincide con desglose, no incluye abonos parciales',()=>{
 const $=render(sample);
 assert.equal(sample.calles.reduce((n,c)=>n+c.pagadas,0),126);
 assert.equal(sample.calles.reduce((n,c)=>n+c.total,0),231);
 assert.equal($('financeDonut').style['--percent'],'54.55%');
 assert.match($('financeLegend').innerHTML,/Pagadas <b>126<\/b>/);
 assert.match($('financeLegend').innerHTML,/Pendientes <b>105<\/b>/);
 assert.match($('financeLegend').innerHTML,/Total <b>231<\/b>/);
 assert.match($('financialSummary').innerHTML,/Con pago registrado:127/);
});
test('sin viviendas o sin pagos, dona muestra cero sin NaN',()=>{
 for(const casas of [0,231]){
  const $=render({...sample,casas,pagadas:0,conPagoRegistrado:0,calles:[]});
  assert.equal($('financeDonut').style['--percent'],'0%');
  assert.match($('financeDonutText').innerHTML,/0\.00%/);
 }
});
test('todos pagados y cambio de período: no se hardcodean los conteos',()=>{
 const $=render({...sample,casas:12,pagadas:12,conPagoRegistrado:12,calles:[{calle:'Prueba',pagadas:12,total:12}]});
 assert.equal($('financeDonut').style['--percent'],'100%');
 assert.match($('financeLegend').innerHTML,/Pendientes <b>0<\/b>/);
});
