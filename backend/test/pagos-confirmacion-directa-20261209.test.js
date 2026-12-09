'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const directo=require('../src/services/pagos-confirmacion-directa.service');
const pago={tipoPago:'MANTENIMIENTO',estatus:'PENDIENTE_VALIDACION',fechaOperacion:'2026-12-08',monto:300,folioOperacion:'123456789012',aplicacionCuotas:{version:2,aplicado:false}};
const entrada={claveRastreo:'CPO123456789012',fechaOperacion:'2026-12-08',monto:'300',motivo:'Abono verificado en estado de cuenta oficial',confirmadoEnBanco:true};
test('confirma evidencia explícita y normaliza CPO sin modificar el original',()=>{
 const before=JSON.stringify(pago),v=directo.validar(pago,entrada,7);
 assert.equal(v.hash,directo.huella('123456789012'));assert.equal(JSON.stringify(pago),before);
});
test('rechaza un clic ciego, cuenta distinta, monto/fecha, clave ajena, pago acreditado o actor ausente',()=>{
 for(const change of [{confirmadoEnBanco:false},{motivo:''},{claveRastreo:'123456789013'},{monto:301},{fechaOperacion:'2026-12-09'}])assert.throws(()=>directo.validar(pago,{...entrada,...change},7));
 for(const change of [{estatus:'VALIDADO'},{tipoPago:'CASA_CLUB'},{fechaValidacion:new Date()},{aplicacionCuotas:{aplicado:true}}])assert.throws(()=>directo.validar({...pago,...change},entrada,7));
 assert.throws(()=>directo.validar(pago,entrada,0));
});
test('ruta administrativa separada y misma operación única para confirmación automática y directa',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
 assert.match(read('backend/src/routes/pagos.routes.js'),/router.post\('\/revision-admin\/:id\/confirmar-directo',soloAdministracion/);
 assert.match(read('backend/src/services/pagos-schema.service.js'),/uq_pago_operacion_bancaria_hash/);
 assert.match(read('backend/src/controllers/pagos.controller.js'),/operacionBancariaHash:evidencia.hash,validadoPorUsuarioId:usuarioId/);
 assert.match(read('backend/src/services/banco-correo-worker.service.js'),/confirmarPagoDesdeBanco\(pago.id,hash,aviso.tracking/);
});
