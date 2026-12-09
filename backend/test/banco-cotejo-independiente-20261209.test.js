'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const banco=require('../src/services/banco-correo.service');
const diag=require('../src/services/banco-diagnostico.service');
const config={PAGOS_BANK_FORWARD_FROM_ADDRESS:'admin@example.test',PAGOS_DESTINO_ULTIMOS4:'4321',PAGOS_CUENTA:'111111114321',PAGOS_CLABE:'111111111111114321',PAGOS_TARJETA:'1111111111114321',PAGOS_TITULAR:'PERSONA RECEPTORA DE PRUEBA'};
const pago={monto:300,fechaOperacion:'2026-12-08',horaOperacion:'12:20:00',folioOperacion:'123456789012',casa:{calle:'Prueba',numero:'1'},identificadoresVerificados:{version:2,origen:'OCR_SERVIDOR',tipo:'folio',folio:'123456789012'},textoOcr:'Comprobante de transferencia\n8/diciembre/2026 a las 12:20.\n$ 300 MXN\nConcepto: PRUEBA 1\nOrigen y destino\nPersona emisora\nCLABE: ****9999\nPERSONA RECEPTORA DE PRUEBA\nCLABE: ****4321\nComprobante\n#123456789012'};
function aviso(content){return banco.datosAviso({id:'test',receivedDateTime:new Date().toISOString(),from:{emailAddress:{address:'admin@example.test'}},subject:'Notificación Banco Azteca',body:{content}},config);}
const body='Recibiste de otro banco $300 08/Dic/2026 a las 12:20\nConcepto: Prueba 1\nClave de rastreo: CPO123456789012';
test('aviso sin etiqueta destino conserva fecha y hora de abono y coteja todos los campos',()=>{
 const a=aviso(body);assert.equal(a.estadoDestino,'NO_LEIDA');assert.equal(a.fecha,'2026-12-08');assert.equal(a.hora,'12:20');assert.equal(banco.corresponde(pago,a,config),true);
});
test('sin destino legible no se acredita por monto aislado ni con contradicciones',()=>{
 const a=aviso(body);
 for(const c of [{monto:301},{fecha:'2026-12-09'},{hora:'12:21'},{concepto:'Prueba 2'},{tracking:'CPO999999999999'},{titularDestinoDistinto:true},{estadoDestino:'DISTINTA'},{estadoDestino:'AMBIGUA'},{autorizado:false},{reciente:false}]){
  assert.equal(banco.corresponde(pago,{...a,...c},config),false,JSON.stringify(c));
 }
 assert.equal(banco.corresponde({...pago,textoOcr:pago.textoOcr.replace('****4321','****8888')},a,config),false);
 assert.equal(banco.corresponde({...pago,identificadoresVerificados:{revisionManual:true}},a,config),false);
});
test('el diagnóstico coteja monto, fecha e identificador aun con destino ilegible',()=>{
 const a=aviso(body);const d=diag.evaluar(pago,[a],[a]);
 assert.equal(d.cotejoIndependiente.importeYFecha,1);assert.equal(d.cotejoIndependiente.identificador,1);assert.equal(d.cotejoIndependiente.vivienda,1);
});
test('no usa fecha de encabezado reenviado en ausencia de fecha de operación',()=>{
 const a=aviso('Enviado: 08/Dic/2026 12:20\nRecibiste de otro banco $300\nConcepto: Prueba 1\nClave de rastreo: CPO123456789012');
 assert.equal(a.fecha,'');assert.equal(banco.corresponde(pago,a,config),false);
});
