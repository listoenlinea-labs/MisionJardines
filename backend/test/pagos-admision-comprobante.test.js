'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const admision=require('../src/services/pagos-admision-comprobante.service');
const banco=require('../src/services/banco-correo.service');
const diagnostico=require('../src/services/banco-diagnostico.service');
const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jT1sAAAAASUVORK5CYII=';
const datos={comprobanteData:img,folioOperacion:'1234567',monto:300,fechaOperacion:'2026-11-11',horaOperacion:'12:49:00'};
const lectura={referencia:'1234567',folio:'',claveRastreo:'',amount:'300.00',date:'2026-11-11',time:'12:49:00'};
const texto='Monto transferido $300.00\nFecha de operación 11 nov 2026 12:49\nReferencia 1234567';
const aviso={id:'aviso-sintetico',autorizado:true,reciente:true,monto:300,fecha:'2026-11-11',cuenta:'4409',referencia:'1234567',hora:'12:49',concepto:'Rosas 10'};
const config={PAGOS_DESTINO_ULTIMOS4:'4409'};
const pago=(meta,body={})=>({...datos,identificadoresVerificados:meta,textoOcr:texto,casa:{calle:'Rosas',numero:'10'},...body});
test('formatos genéricos: lectura sin nombre de banco, beneficiario ni cuenta de captura se acepta',async()=>{
 const r=await admision.prepararReporte(datos,{leer:async()=>texto});
 assert.equal(r.meta.revisionManual,undefined);
 assert.equal(banco.corresponde(pago(r.meta),aviso,config),true);
});
test('OCR incompleto, discrepancia de importe, fecha, referencia u hora: se guarda pero no acredita',()=>{
 for(const fields of [{amount:''},{date:''},{amount:'350.00'},{date:'2026-11-10'},{referencia:'9999999'},{time:'12:50:00'}]){
  const m=admision.evaluarLectura(datos,{...lectura,...fields},texto);
  assert.equal(m.revisionManual,true,JSON.stringify(fields));
  assert.equal(banco.corresponde(pago(m),aviso,config),false);
  assert.equal(diagnostico.evaluar(pago(m),[aviso],[aviso]).etapa,'DATOS_INCOMPLETOS');
 }
});
test('no exige hora para un identificador explícito, pero no admite coincidencias por vivienda u hora declarada',()=>{
 const m=admision.evaluarLectura({...datos,horaOperacion:''},{...lectura,time:''},texto);
 assert.equal(m.revisionManual,undefined);assert.equal(m.horaNoVerificada,true);assert.equal(m.horaNoInformada,true);
 const p=pago(m,{horaOperacion:'00:00:00'});
 assert.equal(banco.corresponde(p,aviso,config),true);
 for(const a of [{...aviso,referencia:'9999999'},{...aviso,referencia:'',tracking:'CPO123456789012',hora:'00:00'},{...aviso,monto:301},{...aviso,cuenta:'9999'},{...aviso,fecha:'2026-11-12'},{...aviso,autorizado:false}]){
  assert.equal(banco.corresponde(p,a,config),false);
 }
});
test('sin referencia ni hora: guarda un folio interno estable y no acredita',async()=>{
 const req={...datos,folioOperacion:'',horaOperacion:''};
 const leer=async()=>'Transferencia exitosa\nMonto transferido $300.00';
 const a=await admision.prepararReporte(req,{leer}),b=await admision.prepararReporte(req,{leer});
 assert.match(a.folioOperacion,/^SINREF-[A-F0-9]{40}$/);assert.equal(a.folioOperacion,b.folioOperacion);
 assert.equal(a.meta.revisionManual,true);assert.equal(banco.corresponde(pago(a.meta),aviso,config),false);
});
test('lector ocupado o indisponible: reporte conservado; formatos falsos y datos inválidos no pasan',async()=>{
 const r=await admision.prepararReporte(datos,{leer:async()=>{throw Object.assign(new Error('OCR ocupado'),{status:503})}});
 assert.equal(r.meta.motivo,'OCR_NO_DISPONIBLE');assert.equal(r.meta.revisionManual,true);
 for(const x of [{comprobanteData:'data:image/png;base64,AAAA'},{fechaOperacion:'2026-02-30'},{monto:0},{horaOperacion:'29:00'}])await assert.rejects(admision.prepararReporte({...datos,...x},{leer:async()=>texto}),{status:400});
});
test('worker mantiene discrepancia en revisión, hash usado sigue rechazado; confirmación comprueba guardia',()=>{
 const read=p=>fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8');
 const worker=read('backend/src/services/banco-correo-worker.service.js'),ctl=read('backend/src/controllers/pagos.controller.js');
 assert.match(worker,/etapa:'DATOS_INCOMPLETOS',detalle:revision.detalle/);
 assert.match(worker,/notificación bancaria coincidente ya fue utilizada/);
 assert.match(ctl,/admision.revisionManual\(pago.identificadoresVerificados\)/);
 assert.match(ctl,/estatus: 'PENDIENTE_VALIDACION'/);
});
