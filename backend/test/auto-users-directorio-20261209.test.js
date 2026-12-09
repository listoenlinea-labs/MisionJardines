const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./helpers/auto-users-fixture');
test('directorio devuelve todas las cuentas y viviendas vinculadas antes de paginar en cliente, sin exponer observaciones',async()=>{
 const f=fixture();f.tables.Usuario.push(...Array.from({length:65},(_,i)=>({id:i+1,condominoId:i+1,casaId:10,nombre:'Persona '+i,cuentaAceptada:false,observaciones:'privado'})));
 f.tables.CondominoVivienda.push({condominoId:1,viviendaId:11,activo:true},{condominoId:2,viviendaId:10,activo:true});
 f.tables.Invitacion.push({usuarioId:1,envioEstado:'ENVIADO',tokenHash:'secreto'});
 const d=await f.service.listar(1,1,true);
 assert.equal(d.total,65);assert.equal(d.registros.length,65);assert.equal(d.registros[0].viviendas.length,2);assert.equal(d.registros[0].invitacion.envioEstado,'ENVIADO');
 assert.equal(d.registros[0].observaciones,undefined);assert.equal(d.registros[0].invitacion.tokenHash,undefined);
 assert.equal((await f.service.listar(1,1)).registros.length,50);
});
