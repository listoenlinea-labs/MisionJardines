'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {adeudoVencido}=require('../src/services/morosidad-corte-seguridad.service');
const {fechaMexico}=require('../src/services/vigencia-calculo');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const casa={id:18,calle:'Rosas',numero:'18',cuotaPorCobrar:300};
const pago=(mes,anio=2026)=>({anio,mes,estatusPago:'PAGADO',montoPagado:300,montoCuota:300,fechaPago:'2026-11-06'});
const abono={anio:2026,mes:'DICIEMBRE',estatusPago:'PAGO_PARCIAL',montoPagado:300,montoCuota:300,origenImportacion:'MANUAL_ABONO_ADEUDO',referencia:'MJABONO:test'};
function setup(now,cuotas,banco=null){
 const src=read('backend/src/controllers/abono-con-adeudo.controller.js'),mod={exports:{}};
 new Function('require','module',src)(name=>{
  if(name==='../models')return {Casa:{findByPk:async()=>casa},Cuota:{findAll:async()=>cuotas},PagoReportado:{findOne:async()=>banco}};
  if(name==='../config/database')return {};
  if(name==='../services/vigencia-calculo')return {fechaMexico:()=>fechaMexico(now)};
  return require(name.startsWith('../')?path.resolve(root,'backend/src/controllers',name):name);
 },mod);
 let payload;const res={set(){},status(){return this;},json(p){payload=p;}};
 return async()=>{await mod.exports.consultar({params:{casaId:18}},res);assert.equal(payload.ok,true);return payload.data;};
}
test('prórroga de diciembre: 11 23:59:59.999 y 12 00:00:00',async()=>{
 const cuotas=[pago('NOVIEMBRE')];
 for(const [stamp,expected] of [['2026-12-09T18:00:00Z',false],['2026-12-11T05:59:59.999Z',false],['2026-12-11T06:00:00Z',false],['2026-12-12T05:59:59.999Z',false],['2026-12-12T06:00:00Z',true]]){
  const d=await setup(new Date(stamp),cuotas)();
  assert.equal(d.mostrarBoton,expected);assert.equal(d.disponible,false);
  assert.equal(Number(adeudoVencido(cuotas,fechaMexico(new Date(stamp)),300).saldoPendiente)>0,expected);
  if(expected)assert.match(d.motivo,/pago ordinario/);
 }
});
test('deuda anterior, abono previo y vivienda al corriente',async()=>{
 const now=new Date('2026-12-09T18:00:00Z');
 const d=await setup(now,[pago('OCTUBRE')])();assert.equal(d.mostrarBoton,true);assert.equal(d.disponible,true);
 const a=await setup(now,[pago('OCTUBRE'),abono])();assert.equal(a.mostrarBoton,true);assert.equal(a.disponible,false);assert.match(a.motivo,/Existe un pago/);
 const c=await setup(now,[pago('DICIEMBRE')])();assert.equal(c.mostrarBoton,false);
 const b=await setup(now,[pago('OCTUBRE')],{id:41})();assert.equal(b.mostrarBoton,false);assert.equal(b.disponible,false);
});
test('enero usa diciembre del año anterior y pagos anticipados no son morosos',async()=>{
 const cuotas=[pago('DICIEMBRE')];
 assert.equal((await setup(new Date('2027-01-11T05:59:59Z'),cuotas)()).mostrarBoton,false);
 assert.equal((await setup(new Date('2027-01-11T06:00:00Z'),cuotas)()).mostrarBoton,true);
 assert.equal((await setup(new Date('2027-01-11T06:00:00Z'),[...cuotas,pago('ENERO',2027)])()).mostrarBoton,false);
});
test('Seguridad y cotización usan la misma fuente de vencimiento, sin cambiar análisis',()=>{
 assert.match(read('backend/src/controllers/seguridad-cuotas.controller.js'),/adeudoVencido\(registros,hoy/);
 assert.match(read('backend/src/controllers/abono-con-adeudo.controller.js'),/adeudoVencido\(cuotas,hoy/);
 assert.match(read('docs/analisis-cuotas.html'),/min-height:38px;height:38px/);
});
