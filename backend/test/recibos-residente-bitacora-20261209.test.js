'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const recibos=require('../src/services/recibos-residente-confirmados.service');
const b=require('../src/services/pagos-bitacora-validacion.service');
const casa={id:7,calle:'Jardines',numero:'12',nombre:'Persona'};
const c=(id,mes,extra={})=>({id,anio:2026,mes,montoPagado:300,estatusPago:'PAGADO',recargo:0,referencia:'MJMAN:uno',fechaPago:'2026-12-08',formaPago:'EFECTIVO',origenImportacion:'MANUAL_ANALISIS',...extra});
test('efectivo de dos meses: un recibo de 600, folio estable, sin prueba bancaria',()=>{
 const rows=[c(1,'NOVIEMBRE'),c(2,'DICIEMBRE')];
 const [r]=recibos.proyectar(casa,rows);
 assert.equal(recibos.proyectar(casa,rows).length,1);
 assert.equal(r.monto,600);assert.equal(r.estatus,'VALIDADO');assert.equal(r.formaPago,'EFECTIVO');assert.equal(r.tieneComprobante,false);assert.ok(r.id<0);
 assert.equal(recibos.proyectar(casa,rows.reverse())[0].reciboFolio,r.reciboFolio);
 assert.equal(recibos.proyectar(casa,[]).length,0);
});
test('no duplica un comprobante ya validado, no publica cuotas pendientes ni históricos sin cobro administrativo',()=>{
 const p={id:1,casaId:7,tipoPago:'MANTENIMIENTO',estatus:'VALIDADO',folioOperacion:'MJMAN:uno',monto:300,fechaOperacion:'2026-12-08'};
 assert.equal(recibos.proyectar(casa,[c(1,'DICIEMBRE')],[p]).length,0);
 assert.equal(recibos.proyectar(casa,[c(1,'DICIEMBRE',{estatusPago:'PENDIENTE'}),c(2,'NOVIEMBRE',{origenImportacion:'EXCEL_HISTORICO'})]).length,0);
});
test('manuales de casa club y extraordinarias usan sus fuentes contables y diferentes IDs',()=>{
 const rows=recibos.proyectar(casa,[],[],[{id:1,tipoPago:'CASA_CLUB',monto:1000,formaPago:'EFECTIVO',referencia:'club',creadoEn:'2026-12-08'}],[{id:1,origen:'ADMIN',monto:100,formaPago:'EFECTIVO',referencia:'extra',fecha:'2026-12-08'}]);
 assert.equal(rows.length,2);assert.notEqual(rows[0].id,rows[1].id);assert.ok(rows.every(r=>r.estatus==='VALIDADO'));
});
test('clasifica ausencia de aviso, falta de referencia, error de buzón y lectura ilegible sin atribuir fraude',()=>{
 const v={etapa:'SIN_COINCIDENCIA',cotejoAvisos:{filtroBloqueante:'DESTINO'},cotejoIndependiente:{avisosConImporteYFechaLegibles:1,importeYFecha:0,identificadorGlobal:0,viviendaGlobal:0}};
 assert.equal(b.causa(v),'CORREO_NO_ENCONTRADO');
 assert.equal(b.causa({...v,cotejoIndependiente:{...v.cotejoIndependiente,avisosConImporteYFechaLegibles:0}}),'CORREO_DATOS_ILEGIBLES');
 assert.equal(b.causa({...v,cotejoAvisos:{filtroBloqueante:'IDENTIFICADOR'},cotejoIndependiente:{...v.cotejoIndependiente,importeYFecha:1}}),'REFERENCIA_NO_COINCIDE');
 assert.equal(b.causa({etapa:'ERROR_BUZON'}),'BUZON_ERROR');
 assert.equal(b.causa({etapa:'COINCIDENCIA_VERIFICADA'}),null);
});
test('cuenta intentos y comprobantes distintos, conserva acumulado y limita el detalle',()=>{
 let log=null;for(let i=0;i<25;i++)log=b.agregar(log,'CORREO_NO_ENCONTRADO','TITAN');
 log=b.agregar(log,'OCR_NO_CONCLUYENTE','OCR_REINTENTO');
 const s=b.resumen([{estatus:'VALIDADO',bitacoraValidacion:log},{estatus:'PENDIENTE_VALIDACION',bitacoraValidacion:b.agregar(null,'CORREO_NO_ENCONTRADO','TITAN')}]);
 assert.equal(log.historial.length,20);assert.equal(s.intentos,27);assert.equal(s.comprobantes,2);assert.equal(s.enRevision,1);assert.equal(s.causas[0].comprobantes,2);
});
test('confirmación directa y bancaria regeneran PDF al commit; rutas de estadísticas privadas',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
 const ctrl=read('backend/src/controllers/pagos.controller.js');
 assert.equal((ctrl.match(/recibosConfirmacion\.programar\(pago.id,transaction\)/g)||[]).length,2);
 assert.match(ctrl,/recibosConfirmados\.listar\(req.usuario.casaId\)/);
 assert.match(read('backend/src/routes/pagos.routes.js'),/router.get\('\/revision-admin\/estadisticas',soloAdministracion/);
 assert.match(read('docs/assets/js/pagos.js'),/if\(p.tieneComprobante===false\)return/);
});

test('un acuse pendiente no puede sobrescribir el PDF final durante una confirmación concurrente',()=>{
 const ctrl=fs.readFileSync(path.resolve(__dirname,'../src/controllers/pagos.controller.js'),'utf8');
 assert.match(ctrl,/where:\{id:pago.id,estatus:pago.estatus\}/);assert.match(ctrl,/if\(!guardado\)return res.status\(409\)/);
 const worker=fs.readFileSync(path.resolve(__dirname,'../src/services/banco-correo-worker.service.js'),'utf8');assert.match(worker,/if\(!await persistir\(pago,revision\)\)continue/);
});
