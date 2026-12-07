'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {reloj,ventana,elegible,mensaje,crearProcesador}=require('../src/services/casa-club-recordatorio-pago.service');
const fecha='2026-12-20',limite='2026-12-08';
const hora=iso=>new Date(iso);
const noche=hora('2026-12-09T02:00:00Z'); // 08-DIC 20:00 Guadalajara.
const plazo=r=>r.fechaLimitePago;
const email=c=>c==='residente@example.com';
const base=()=>({id:12,fecha,fechaBloqueada:fecha,fechaLimitePago:limite,estatus:'PENDIENTE',
 pagado:false,correo:'residente@example.com',recordatorioPagoEnviadoEn:null});
test('ventana local de 20:00 a 23:59, nunca madrugada, independientemente de UTC',()=>{
 assert.deepEqual(reloj(noche),{dia:limite,hora:20,minuto:0});
 assert.equal(ventana(hora('2026-12-09T01:59:00Z')),false);
 assert.equal(ventana(noche),true);
 assert.equal(ventana(hora('2026-12-09T05:59:00Z')),true);
 assert.equal(ventana(hora('2026-12-09T06:00:00Z')),false);
 assert.equal(ventana(hora('2026-12-09T10:59:00Z')),false);
});
test('solo apartado activo amarillo, sin pago, sin aviso, con plazo efectivo de hoy',()=>{
 assert.equal(elegible(base(),noche,plazo,email),true);
 for(const cambio of [{pagado:true},{estatus:'APROBADA'},{estatus:'CANCELADA'},{estatus:'RECHAZADA'},
  {fechaBloqueada:null},{fechaLimitePago:null},{fechaLimitePago:'2026-12-07'},{fechaLimitePago:'2026-12-09'},
  {correo:''},{recordatorioPagoEnviadoEn:noche}]){
  assert.equal(elegible({...base(),...cambio},noche,plazo,email),false,JSON.stringify(cambio));
 }
 assert.equal(elegible({...base(),fechaLimitePago:'2026-12-10'},noche,()=>limite,email),true);
});
test('correo identifica el evento, el día límite, las 23:59 y las alternativas de pago',()=>{
 const m=mensaje(base(),limite);
 assert.equal(m.destinatario,'residente@example.com');
 assert.match(m.texto,/20\/12\/2026/);
 assert.match(m.texto,/08\/12\/2026/);
 assert.match(m.texto,/23:59/);
 assert.match(m.texto,/efectivo con Administración/);
 assert.match(m.texto,/no realices otro pago/);
});
test('worker reintenta fallo SMTP, persiste aceptación y no duplica al reiniciar',async()=>{
 const row=base();let intentos=0,fallos=0;
 row.update=async patch=>Object.assign(row,patch);
 const deps={Reserva:{findAll:async()=>[{id:12}],findByPk:async()=>row},
  db:{transaction:async fn=>fn({LOCK:{UPDATE:'UPDATE'}})},Op:{ne:Symbol(),gte:Symbol()},
  plazoEfectivo:plazo,emailValido:email,ahora:()=>noche,
  enviar:async()=>{if(++intentos===1)throw Error('SMTP');},
  avisar:()=>fallos++};
 const ejecutar=crearProcesador(deps);
 await ejecutar();assert.equal(row.recordatorioPagoEnviadoEn,null);
 await ejecutar();assert.equal(row.recordatorioPagoEnviadoEn,noche);
 await crearProcesador(deps)();assert.equal(intentos,2);assert.equal(fallos,1);
});
test('worker no envía cuando se confirma el pago después de listar candidatos',async()=>{
 let envios=0;
 const ejecutar=crearProcesador({Reserva:{findAll:async()=>[{id:12}],findByPk:async()=>({...base(),pagado:true})},
  db:{transaction:async fn=>fn({LOCK:{UPDATE:'UPDATE'}})},Op:{ne:Symbol(),gte:Symbol()},
  plazoEfectivo:plazo,emailValido:email,ahora:()=>noche,enviar:async()=>envios++});
 await ejecutar();assert.equal(envios,0);
});
