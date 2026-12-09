'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const v=require('../src/services/pagos-vinculo-manual.service');
const {historialMantenimiento}=require('../src/services/historial-pagos-vivienda.service');
const {proyectar}=require('../src/services/recibos-residente-confirmados.service');
const referencia='MJMAN:2027-01-10:test',p={id:40,casaId:7,tipoPago:'MANTENIMIENTO',estatus:'PENDIENTE_VALIDACION',folioOperacion:'4123456789012',fechaOperacion:'2026-12-08',monto:300,recargo:0,aplicacionCuotas:{version:2,aplicado:false,meses:1,aplicaciones:[{anio:2026,mes:'DICIEMBRE',antesPagado:0,total:30000,abono:30000,abonoRecargo:0}]}};
const c={id:1,casaId:7,anio:2026,mes:'DICIEMBRE',referencia,estatusPago:'PAGADO',saldoPendiente:0,montoPagado:300,recargo:0,origenImportacion:'MANUAL_ANALISIS',formaPago:'TRANSFERENCIA',fechaPago:'2026-12-09'};
const e={id:12,casaId:7,referencia,origen:'CUOTA',estado:'COMPLETADO',montoOrigen:300,recargoOrigen:0,meses:1};
const entrada={claveRastreo:'CPO123456789012',fechaOperacion:p.fechaOperacion,monto:300,confirmadoEnBanco:true,mismoMovimiento:true,confirmarCorreccionOCR:true,motivo:'Se confirmó depósito y registro administrativo'};
test('exige mismo domicilio, importe, períodos y evento manual real; impide duplicar o aplicar otro mes',()=>{
 assert.equal(v.candidatos(p,[c],[e],[]).length,1);
 for(const cambio of [{casaId:8},{montoPagado:299},{mes:'NOVIEMBRE'},{estatusPago:'PAGO_PARCIAL'},{saldoPendiente:1}])assert.equal(v.candidatos(p,[{...c,...cambio}],[e],[]).length,0);
 assert.equal(v.candidatos(p,[c],[{...e,estado:'ANULADO'}],[]).length,0);
 assert.equal(v.candidatos(p,[c],[e],[{estatus:'VALIDADO',aplicacionCuotas:{...p.aplicacionCuotas,aplicado:true}}]).length,0);
});
test('corrige exclusivamente un dígito inicial con confirmación expresa, no una coincidencia arbitraria',()=>{
 assert.equal(v.validarClave(p,entrada).clave,'123456789012');
 for(const cambio of [{confirmarCorreccionOCR:false},{claveRastreo:'CPO123456789013'},{mismoMovimiento:false},{monto:301},{fechaOperacion:'2026-12-09'}])assert.throws(()=>v.validarClave(p,{...entrada,...cambio}));
});
test('tras vincular se conserva un solo ingreso de 300 y no se proyecta un segundo recibo',()=>{
 const confirmado={...p,estatus:'VALIDADO',aplicacionCuotas:{...p.aplicacionCuotas,aplicado:true,vinculoManual:{referencia,eventoId:12}}};
 const antes=historialMantenimiento([c],[]),despues=historialMantenimiento([c],[confirmado]);
 assert.equal(antes.length,1);assert.equal(despues.length,1);assert.equal(despues[0].monto,300);assert.equal(despues[0].referencia,referencia);
 assert.equal(proyectar({id:7,calle:'Jardines',numero:'1'},[c],[confirmado]).length,0);
});
test('rutas administrativas y paginación de 3 en móvil sin alterar escritorio',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
 assert.match(read('backend/src/routes/pagos.routes.js'),/router.post\('\/revision-admin\/:id\/vinculo-manual',soloAdministracion/);
 assert.match(read('backend/src/controllers/pagos-historial.controller.js'),/req.query.vista==='movil'\?3:50/);
 assert.match(read('docs/assets/js/pagos-historial.js'),/mobile\?\.matches\?'&vista=movil'/);
 assert.match(read('backend/src/services/reversion-pagos.service.js'),/vinculoManual\?\.referencia===referencia/);
});
