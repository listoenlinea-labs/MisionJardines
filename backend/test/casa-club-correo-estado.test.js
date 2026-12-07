'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {asunto,encolar,vigente,mensaje,crearEntrega}=require('../src/services/casa-club-correo-estado.service');
const row={id:16,fecha:'2027-01-31',fechaBloqueada:'2027-01-31',fechaLimitePago:'2026-12-05',fechaPago:'2026-12-04',correo:'residente@example.test',solicitante:'<Vecina>',estatus:'APROBADA',pagado:true,cuotaRecuperacion:1000,depositoGarantia:700,limpieza:300,...encolar('CONFIRMADA')};
test('asuntos exactos con vivienda dinámica y prefijo solicitado',()=>{
 for(const estado of ['PENDIENTE','ALERTA','CONFIRMADA'])assert.equal(asunto(estado,'LIRIOS 32'),'Fwd: Misión Jardines | '+estado+' - Su reservación de Casa Club – Lirios 32');
 assert.match(asunto('ALERTA','ROSAS 5'),/Rosas 5$/);
});
test('confirmación no pide otro pago ni publica cuenta; alerta ofrece nueva solicitud con cuenta y motivo',()=>{
 const c=mensaje('CONFIRMADA',row,'LIRIOS 32',{cuenta:'NO_MOSTRAR'});
 assert.match(c.html,/TOTAL PAGADO/);assert.match(c.html,/&lt;Vecina&gt;/);assert.doesNotMatch(c.html,/NO_MOSTRAR|CUENTA OFICIAL DE DEPÓSITO/);
 const a=mensaje('ALERTA',{...row,pagado:false,...encolar('ALERTA','Venció el plazo sin confirmación del pago.')},'LIRIOS 32',{banco:'BANCO DE PRUEBA',cuenta:'1234567890'});
 assert.match(a.html,/1234567890/);assert.match(a.html,/Hacer nueva reservación/);assert.match(a.html,/31-ENE-2027/);assert.match(a.texto,/Venció el plazo/);assert.match(a.html,/https:\/\/listoenlinea-labs\.github\.io\/MisionJardines\/casa-club\.html/);
 assert.doesNotMatch(a.html,/#comprobante=/);
});
test('no confirma pago pendiente ni manda alerta de una reserva vigente',()=>{
 assert.equal(vigente(row),true);assert.equal(vigente({...row,pagado:false}),false);
 assert.equal(vigente({...row,...encolar('ALERTA')}),false);
 assert.equal(vigente({...row,estatus:'CANCELADA',fechaBloqueada:null,...encolar('ALERTA')}),true);
});
test('entrega bajo bloqueo, reintenta SMTP y no duplica tras reiniciar',async()=>{
 const actual={...row};let intentos=0;
 actual.update=async v=>Object.assign(actual,v);
 const deps={Reserva:{findByPk:async(id,o)=>{assert.equal(o.lock,'UPDATE');return actual;}},db:{transaction:async fn=>fn({LOCK:{UPDATE:'UPDATE'}})},domicilio:async()=> 'LIRIOS 32',cuenta:()=>({}),tarifas:async()=>row,enviar:async()=>{if(++intentos===1)throw Error('SMTP');}};
 await assert.rejects(crearEntrega(deps)(16));assert.equal(actual.avisoEstadoPendiente,'CONFIRMADA');
 assert.equal(await crearEntrega(deps)(16),true);assert.equal(actual.avisoEstadoPendiente,null);
 assert.equal(await crearEntrega(deps)(16),false);assert.equal(intentos,2);
});
