'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {fechaLimite,vencido,vigenciaEfectiva}=require('../src/services/corte-mantenimiento.service');
const {fechaMexico}=require('../src/services/vigencia-calculo');
const calc=require('../src/services/cuotas-mantenimiento-calculo');
const pricing=require('../src/services/mensualidades-mantenimiento');
const {adeudoVencido}=require('../src/services/morosidad-corte-seguridad.service');
const {prepararPlan}=require('../src/services/pago-manual-analisis.service');
const {adeudosExigibles}=require('../src/services/zkteco-adeudos.service');
const {candidato,ventana}=require('../src/services/prorroga-tags-diciembre-2026.service');
const pago=(mes,anio=2026)=>({anio,mes,estatusPago:'PAGADO',montoPagado:300,montoCuota:300});
const cuotas=[pago('NOVIEMBRE')];
test('prórroga única con medianoche México y retorno a regla normal',()=>{
 assert.equal(fechaLimite('2026-12'),'2026-12-11');
 assert.equal(fechaLimite('2027-12'),'2027-12-10');
 assert.equal(vencido('2026-12',fechaMexico(new Date('2026-12-12T05:59:59.999Z'))),false);
 assert.equal(vencido('2026-12',fechaMexico(new Date('2026-12-12T06:00:00Z'))),true);
 for(const p of ['2026-11','2027-01','2027-12']){
  assert.equal(vencido(p,p+'-10'),false);assert.equal(vencido(p,p+'-11'),true);
 }
});
test('cuotas, reporte bancario y plan manual: $300 hasta el 11, $350 desde el 12',()=>{
 for(const dia of ['10','11','12']){
  const hoy='2026-12-'+dia, recargo=dia==='12'?50:0;
  assert.equal(calc.contextoCuotas(cuotas,hoy,300).adeudoTotal,300+recargo);
  const plan=calc.planificar(cuotas,hoy,300+recargo,300);
  assert.equal(plan.recargo,recargo);assert.equal(plan.meses,1);
  assert.equal(plan.fechaFinalObjetivo,'2027-01-10');
  assert.equal(prepararPlan({anio:2026,mes:12,meses:1,hoy}).total,300+recargo);
  assert.deepEqual(pricing.cortesVencidos('2026-12-10',hoy),recargo?['2026-12-10']:[]);
  assert.equal(adeudoVencido(cuotas,hoy,300).saldoPendiente,recargo?350:0);
 }
});
test('deudas previas no reciben prórroga y TAG monitor solo considera mantenimiento',()=>{
 assert.equal(adeudoVencido([pago('OCTUBRE')],'2026-12-11',300).saldoPendiente,350);
 const data={tipos:{MANTENIMIENTO:[{periodo:'2026-11',monto:350},{periodo:'2026-12',monto:300}],EXTRAORDINARIO:[{periodo:'2026-11',monto:999}]}};
 assert.equal(adeudosExigibles(data,'2026-12-11').total,350);
 assert.equal(adeudosExigibles(data,'2026-12-12').total,650);
 assert.equal(calc.contextoCuotas([pago('DICIEMBRE')],'2027-01-11',300).adeudoTotal,350);
});
test('C3: solo vencimiento exacto, con respaldo, permisos existentes y sin bloqueo',()=>{
 const tag={enControlador:true,bloqueado:false,fechaFin:'2026-12-10',pinDispositivo:'123'};
 const actual={fechaFinal:'2026-12-10',pin:'123',autorizaciones:'[[["door","1"]]]'};
 assert.equal(candidato({tag,cuotas,actual}),true);
 for(const cambio of [{bloqueado:true},{enControlador:false},{fechaFinOriginal:'2026-12-10'},{fechaFin:'2027-01-10'}]){
  assert.equal(candidato({tag:{...tag,...cambio},cuotas,actual}),false);
 }
 assert.equal(candidato({tag,cuotas:[pago('OCTUBRE')],actual}),false);
 assert.equal(candidato({tag,cuotas,actual:{...actual,autorizaciones:'[]'}}),false);
 assert.equal(candidato({tag,cuotas,actual:{...actual,pin:'456'}}),false);
 assert.equal(candidato({tag,cuotas,actual:{...actual,fechaFinal:'2026-12-11'}}),false);
 assert.equal(vigenciaEfectiva('2026-12-10'),'2026-12-11');
 assert.equal(vigenciaEfectiva('2027-01-10'),'2027-01-10');
 assert.equal(ventana('2026-12-11'),true);assert.equal(ventana('2026-12-12'),false);
});
