'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const banco=require('../src/services/banco-correo.service'),rastreo=require('../src/services/banco-rastreo-completo.service'),diag=require('../src/services/banco-diagnostico.service');
const config={PAGOS_BANK_FORWARD_FROM_ADDRESS:'admin@example.test',PAGOS_TITULAR:'PERSONA RECEPTORA DE PRUEBA',PAGOS_TARJETA:'1111111111114884',PAGOS_DESTINO_ULTIMOS4:'4409'};
const body='De: Banco Azteca notificaciones@bazdigital.com\nRecibiste de otro banco\n$300\n09/Dec/2026, 20:09:04\nCuenta origen\nMercado Pago W ***260\nCuenta destino\n***884\nBeneficiario\nPERSONA RECEPTORA DE PRUEBA\nDato no verificado por esta institución\nConcepto\nAprobado\nComisión\n$0\nClave de rastreo\nCPO123456789012';
const mensaje=(content=body,from='admin@example.test',subject='Recibiste dinero a otro banco')=>({id:'msg-1',receivedDateTime:new Date().toISOString(),from:{emailAddress:{address:from}},subject,body:{content}});
const pago={tipoPago:'MANTENIMIENTO',estatus:'PENDIENTE_VALIDACION',folioOperacion:'CP0123456789012',monto:300,fechaOperacion:'2026-12-08',horaOperacion:'00:00:00',creadoEn:'2026-12-09T02:10:00Z',identificadoresVerificados:{revisionManual:true,horaNoVerificada:true}};
test('aviso con Dec, destino de tarjeta y rastreo completo recupera OCR inconcluso del día anterior',()=>{
 const a=banco.datosAviso(mensaje(),config);assert.equal(a.autorizado,true);assert.equal(a.fecha,'2026-12-09');assert.equal(a.hora,'20:09');assert.equal(a.monto,300);assert.equal(a.cuenta,'884');assert.equal(a.titularDestinoCoincide,true);
 assert.equal(rastreo.evaluar(pago,a,config).ok,true);assert.equal(banco.corresponde(pago,a,config),true);
});
test('no acredita por importe solo, cuenta distinta, titular distinto, fecha sin respaldo o remitente no autorizado',()=>{
 const a=banco.datosAviso(mensaje(),config);
 for(const x of [{tracking:'CPO123456789013'},{monto:301},{cuenta:'885'},{titularDestinoCoincide:false},{estadoDestino:'AMBIGUA'},{fecha:'2026-12-10'},{hora:'10:09'},{autorizado:false},{reciente:false},{id:''}])assert.equal(banco.corresponde(pago,{...a,...x},config),false,JSON.stringify(x));
 for(const x of [{creadoEn:null},{creadoEn:'2026-12-09T04:10:00Z'},{folioOperacion:'123456789012'},{tipoPago:'CASA_CLUB'},{identificadoresVerificados:{origen:'OCR_SERVIDOR',version:2,tipo:'claveRastreo',claveRastreo:'CPO999999999999',revisionManual:true}}])assert.equal(banco.corresponde({...pago,...x},a,config),false,JSON.stringify(x));
 assert.equal(banco.datosAviso(mensaje(body,'otro@example.test'),config).autorizado,false);
 assert.equal(banco.datosAviso(mensaje(body.replace('notificaciones@bazdigital.com','otro@example.test')),config).autorizado,false);
});
test('diagnóstico llega a Titan y conserva bloqueo de avisos ambiguos',()=>{
 const original={...process.env};Object.assign(process.env,config);
 try{
  const a=banco.datosAviso(mensaje(),config);
  assert.equal(diag.evaluar(pago,[a],[a]).metodoVinculo,'RASTREO_COMPLETO_TITAN');
  assert.equal(diag.evaluar(pago,[a,{...a,id:'msg-2'}],[a,{...a,id:'msg-2'}]).etapa,'COINCIDENCIA_AMBIGUA');
  assert.match(diag.evaluar(pago,[{...a,monto:301}],[{...a,monto:301}]).detalle,/importe/);
  assert.equal(diag.evaluar(pago,[],[]).etapa,'BUZON_SIN_AVISOS');
 }finally{for(const k of Object.keys(config)){if(original[k]===undefined)delete process.env[k];else process.env[k]=original[k];}}
});

test('reenvío de texto plano con correo entre ángulos y variante HTML conserva el origen',()=>{
 for(const address of ['<notificaciones@bazdigital.com>','&lt;notificaciones@bazdigital.com&gt;','<a href="mailto:notificaciones@bazdigital.com">notificaciones@bazdigital.com</a>']){
  const a=banco.datosAviso(mensaje(body.replace('notificaciones@bazdigital.com',address)),config);
  assert.equal(a.autorizado,true);assert.equal(banco.corresponde(pago,a,config),true);
 }
});
