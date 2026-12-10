'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const v=require('../src/services/pagos-vinculo-manual.service');
const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
const p={id:40,casaId:7,tipoPago:'MANTENIMIENTO',estatus:'PENDIENTE_VALIDACION',monto:300,fechaOperacion:'2026-12-08',creadoEn:'2026-12-08T18:21:00Z'};
const c={referencia:'MJMAN:test',usuarioId:3,formas:['TRANSFERENCIA'],fechaRegistro:'2026-12-09T20:00:00Z'};
test('registro administrativo único y posterior se vincula; efectivo y operaciones ambiguas no se vinculan',()=>{
 assert.equal(v.opcionAutomatica(p,[c],[]),c);
 for(const cambio of [{formas:['EFECTIVO']},{usuarioId:null},{fechaRegistro:'2026-12-07T00:00:00Z'},{fechaRegistro:'2026-12-20T00:00:00Z'}])assert.equal(v.opcionAutomatica(p,[{...c,...cambio}],[]),null);
 assert.equal(v.opcionAutomatica(p,[c,{...c,referencia:'otro'}],[]),null);
 assert.equal(v.opcionAutomatica(p,[c],[{...p,id:41}]),null);
 assert.equal(v.opcionAutomatica(p,[c],[],'otro'),null);
});
function seguridad(){
 const source=read('backend/src/controllers/seguridad-cuotas.controller.js'),mod={exports:{}};
 new Function('require','module',source)(name=>name==='../models'?{Casa:{},Cuota:{}}:require(path.resolve(__dirname,'../src/controllers',name)),mod);
 return mod.exports.resumenVivienda;
}
const casa={id:752,calle:'Atotonilco',numero:'752',cuotaPorCobrar:150};
const cuota=(mes,anio=2026)=>({anio,mes,estatusPago:'PAGADO',montoPagado:150,montoCuota:150,fechaPago:'2026-11-06'});
test('Seguridad: diciembre 2026 días 9 a 11 al corriente; 12 deudor; deuda anterior no se perdona',()=>{
 const resumen=seguridad();
 for(const dia of [9,10,11,12]){
  const fecha=new Date('2026-12-'+String(dia).padStart(2,'0')+'T18:00:00Z');
  assert.equal(resumen(casa,[cuota('NOVIEMBRE')],fecha).estado,dia<=11?'AL_CORRIENTE':'DEUDOR');
  assert.equal(resumen(casa,[cuota('OCTUBRE')],fecha).estado,'DEUDOR');
  assert.equal(resumen(casa,[cuota('DICIEMBRE')],fecha).estado,'AL_CORRIENTE');
 }
 assert.equal(resumen(casa,[cuota('DICIEMBRE')],new Date('2027-01-10T23:00:00Z')).estado,'AL_CORRIENTE');
 assert.equal(resumen(casa,[cuota('DICIEMBRE')],new Date('2027-01-11T06:00:00Z')).estado,'DEUDOR');
});
test('Análisis conserva criterio mensual; historial cerrado y sin botón; exterior ancho',()=>{
 const {estadoPeriodoMantenimiento}=require('../src/services/estado-mantenimiento-tablas.service');
 assert.equal(estadoPeriodoMantenimiento(null,{fechaUltimoCortePagado:'2026-12-10'},2026,12),'PENDIENTE');
 const html=read('docs/pagos.html'),js=read('docs/assets/js/pagos-historial.js');
 assert.match(html,/<details id="historyCollapse" class="history-collapse">/);
 assert.doesNotMatch(js,/Vincular pago registrado|data-history-link/);
 assert.match(read('docs/seguridad.html'),/seg-home-exterior\{grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,132px\),1fr\)\)/);
 assert.match(read('backend/src/server.js'),/iniciarRecuperacion\(\)/);
 assert.match(read('backend/src/controllers/pagos-manuales-analisis.controller.js'),/conciliarCasa\(casaId,resultado.referencia\)/);
});
