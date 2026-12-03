const test=require('node:test'),assert=require('node:assert/strict');
Object.assign(process.env,{DB_HOST:'localhost',DB_NAME:'test',DB_USER:'test',DB_PASSWORD:'test'});
const service=require('../src/services/residentes-fichas.service'),agenda=require('../src/services/conmutador-padron.service');
const casa={id:1,calle:'Rosas',numero:'3',nombre:'Persona',telefono:'3312345678',correo:'a@example.com',enRenta:false};
const row=service.ficha(casa);
test('version de vivienda cambia con renta y datos editables',()=>{assert.notEqual(row.version,service.ficha({...casa,enRenta:true}).version);assert.equal(row.version,service.ficha(casa).version);});
test('lote rechaza ID duplicado, renta inconsistente y versión inválida',()=>{assert.throws(()=>service.validarLote({confirmar:false,filas:[row,row]}),/duplicado/);assert.throws(()=>service.validarLote({confirmar:false,filas:[{...row,inquilino:'Persona'}]}),/En renta/);assert.throws(()=>service.validarLote({confirmar:false,filas:[{...row,version:''}]}),/versión/);});
test('lote válido y teléfono cambiado inválido',()=>{assert.equal(service.validarLote({confirmar:false,filas:[row]}).length,1);assert.throws(()=>service.validarCambios({...row,telefono:'123'},row),/Teléfono inválido/);});
test('guardia no puede guardar lote y agenda rechaza quinto número antes de consultar MySQL',async()=>{await assert.rejects(service.actualizar({confirmar:true,filas:[row]},{rol:'SEGURIDAD'}),{status:403});await assert.rejects(agenda.guardarContactosAdministrados({grupo:'Rosas',numero:'3'},['3311111111','3322222222','3333333333','3344444444','3355555555'],1),{status:400});});

test('limpiar datos no vuelve a mostrar un teléfono de la cuenta vinculada',()=>{const p={id:4,nombreCompleto:'Persona',telefono:'3312345678'};assert.equal(service.ficha({...casa,telefono:''},[p]).telefono,'');});

test('correo del inquilino es independiente y forma parte de la versión',()=>{const a=service.ficha({...casa,enRenta:true,inquilinoCorreo:'tenant@example.com'});assert.equal(a.correo,'a@example.com');assert.equal(a.correoInquilino,'tenant@example.com');assert.notEqual(a.version,service.ficha({...casa,enRenta:true}).version);assert.equal(service.ficha({...casa,enRenta:false,inquilinoCorreo:'tenant@example.com'}).correoInquilino,'');assert.throws(()=>service.validarCambios({...a,correoInquilino:'incorrecto'},a),/Correo del inquilino inválido/);assert.throws(()=>service.validarLote({confirmar:false,filas:[{...row,correoInquilino:'tenant@example.com'}]}),/En renta/);});
