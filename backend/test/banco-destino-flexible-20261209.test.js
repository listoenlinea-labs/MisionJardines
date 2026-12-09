'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const banco=require('../src/services/banco-correo.service');
const destino=require('../src/services/banco-destino-aviso.service');
const config={PAGOS_BANK_FORWARD_FROM_ADDRESS:'admin@example.test',PAGOS_DESTINO_ULTIMOS4:'4321',PAGOS_CUENTA:'111111114321',PAGOS_CLABE:'111111111111114321',PAGOS_TARJETA:'1111111111114321',PAGOS_TITULAR:'PERSONA RECEPTORA DE PRUEBA'};
const pago={monto:300,fechaOperacion:'2026-12-08',horaOperacion:'12:20:00',folioOperacion:'123456789012',casa:{calle:'Prueba',numero:'1'},identificadoresVerificados:{version:2,origen:'OCR_SERVIDOR',tipo:'folio',folio:'123456789012'},textoOcr:'Origen y destino\nPersona emisora\nCLABE: ****9999\nPERSONA RECEPTORA DE PRUEBA\nCLABE: ****4321\nComprobante\n#123456789012'};
function aviso(campo,resto=''){
 return banco.datosAviso({id:'test',receivedDateTime:new Date().toISOString(),from:{emailAddress:{address:'admin@example.test'}},subject:'Notificación Banco Azteca',body:{content:'Recibiste de otro banco $300 08/Dic/2026 a las 12:20 '+campo+'\nClave de rastreo: CPO123456789012\nConcepto: Prueba 1\n'+resto}},config);
}
test('acepta formatos de cuenta receptora en texto y HTML, sin modificar importe o fecha',()=>{
 for(const campo of ['A tu cuenta ****4321','A tu cuenta xxx4321','A tu cuenta •••• 4321','A tu cuenta &bull;&bull;4321','A tu cuenta terminación: 4321','Cuenta destino: 1111 1111 4321','CLABE receptora: 111111111111114321','A tu cuenta <br>***321','Tarjeta beneficiaria: 1111111111114321']){
  const n=aviso(campo);assert.equal(n.estadoDestino,'COINCIDE',campo);assert.equal(n.fecha,'2026-12-08',campo);assert.equal(banco.corresponde(pago,n,config),true,campo);
 }
});
test('cuenta distinta, cuenta completa con mismos cuatro dígitos pero ajena y valores ambiguos no pasan',()=>{
 for(const campo of ['A tu cuenta ****9999','CLABE destino: 999999999999994321','A tu cuenta ****4321\nCuenta destino: ****9999']){
  const n=aviso(campo);assert.equal(banco.corresponde(pago,n,config),false,campo);
 }
});
test('no toma cuenta de origen, concepto o clave como destino',()=>{
 const n=aviso('A tu cuenta\nDe la cuenta ****4321');
 assert.equal(n.estadoDestino,'NO_LEIDA');assert.equal(banco.corresponde(pago,n,config),false);
});
test('destino sin número: exige titular explícito, identificador largo exacto y OCR oficial',()=>{
 const n=aviso('A tu cuenta','Beneficiario: PERSONA RECEPTORA DE PRUEBA');
 assert.equal(n.estadoDestino,'NO_LEIDA');
 assert.equal(destino.evidenciaDestino(pago,n,config).ok,true);
 assert.equal(banco.corresponde(pago,n,config),true);
 for(const cambio of [{monto:301},{fecha:'2026-12-09'},{tracking:'CPO999999999999'},{titularDestinoCoincide:false},{autorizado:false}]){
  assert.equal(banco.corresponde(pago,{...n,...cambio},config),false);
 }
 assert.equal(banco.corresponde({...pago,textoOcr:''},n,config),false);
 assert.equal(banco.corresponde({...pago,identificadoresVerificados:{revisionManual:true}},n,config),false);
});
