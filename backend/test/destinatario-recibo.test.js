'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const destino=require('../src/services/destinatario-recibo.service');
const owner={nombre:'Propietario A',telefono:'3312345678',correo:'owner@example.com'};
const tenant={inquilinoNombre:'Inquilino B',inquilinoTelefono:'3398765432',inquilinoCorreo:'tenant@example.com'};
test('casa no rentada usa propietario aunque queden datos antiguos',()=>{assert.deepEqual(destino.datos({...owner,...tenant,enRenta:false,destinatarioRecibo:'INQUILINO'}),{tipo:'PROPIETARIO',...owner});});
test('renta usa inquilino por defecto y permite escoger propietario',()=>{assert.deepEqual(destino.datos({...owner,...tenant,enRenta:true}),{tipo:'INQUILINO',nombre:tenant.inquilinoNombre,telefono:tenant.inquilinoTelefono,correo:tenant.inquilinoCorreo});assert.deepEqual(destino.datos({...owner,...tenant,enRenta:true,destinatarioRecibo:'PROPIETARIO'}),{tipo:'PROPIETARIO',...owner});});
test('no mezcla contactos cuando falta información de la renta',()=>{assert.deepEqual(destino.datos({...owner,enRenta:true}),{tipo:'INQUILINO',nombre:'',telefono:'',correo:''});});
test('recibo conserva pagador histórico, monto y folio y añade destinatario actual',()=>{const result=destino.aplicar({casa:{...owner,...tenant,enRenta:true},recibo:{nombrePagador:'Pagador histórico',folio:'F',montoPagado:300},resumen:{nombre:'Pagador histórico',folio:'F',monto:300}});assert.equal(result.recibo.nombrePagador,'Pagador histórico');assert.equal(result.recibo.destinatarioReciboNombre,'Inquilino B');assert.equal(result.resumen.nombre,'Inquilino B');assert.equal(result.resumen.destinatarioRecibo,'INQUILINO');assert.equal(result.recibo.montoPagado,300);assert.equal(result.recibo.folio,'F');});
