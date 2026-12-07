'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function accountFixture(mutate,role='CONDOMINO'){
 const source=read('docs/assets/js/verificacion-cuentas.js');
 const start=source.indexOf('  async function review(action)'),end=source.indexOf("  $('approvalForm').addEventListener",start);
 const fields={};for(const k of ['reviewComment','identityConfirmed','verifiedHouse','approvalForm','assignedRole','approveAccount','rejectAccount','closeReview','searchHouse','reviewDialog'])fields[k]={value:'',checked:false,disabled:false,open:true,reportValidity:()=>true,focus(){},close(){this.open=false;}};
 fields.identityConfirmed.checked=true;fields.assignedRole.value=role;fields.verifiedHouse.value='101';fields.verifiedHouse.required=true;fields.verifiedHouse.selectedOptions=[{textContent:'Rosas · 10'}];
 const sent=[],messages=[],calls=[];
 const review=new Function('$','window','api','message','load','normalize',"let saving=false,active={id:55,calle:'Magnolias',numeroCasa:'1',tipoCuenta:'CONDOMINO'},page=1,houseVersion=0;"+source.slice(start,end)+';return review;')(
  k=>fields[k],{MJDialogs:{ask:async(key)=>{calls.push(key);return mutate?mutate(fields,key):true;}}},
  async(route,method,body)=>{sent.push({route,method,body});return {message:'OK'};},(...args)=>messages.push(args),async()=>{},x=>String(x).toLowerCase());
 return {review,fields,sent,messages,calls};
}
test('cuenta: cambio de vivienda durante la confirmación nunca genera PATCH',async()=>{
 const f=accountFixture(fields=>{fields.verifiedHouse.value='102';fields.identityConfirmed.checked=false;return true;});
 await f.review('APROBAR');assert.equal(f.sent.length,0);assert.match(f.messages.at(-1)[1],/datos de la solicitud cambiaron/);assert.equal(f.fields.approveAccount.disabled,false);
});
test('cuenta: conserva la vivienda, rol, identidad y ambas confirmaciones',async()=>{
 const f=accountFixture(null,'ADMINISTRADOR');await f.review('APROBAR');
 assert.deepEqual(f.calls,['verifyHouse','adminRole']);assert.equal(f.sent.length,1);
 assert.deepEqual(f.sent[0],{route:'/55',method:'PATCH',body:{accion:'APROBAR',rol:'ADMINISTRADOR',casaId:'101',identidadVerificada:true,comentario:''}});
});
test('cuenta: búsqueda pendiente bloquea aprobación; cancelar no escribe',async()=>{
 const f=accountFixture();f.fields.searchHouse.disabled=true;await f.review('APROBAR');assert.equal(f.sent.length,0);assert.equal(f.calls.length,0);
 const g=accountFixture(()=>false);await g.review('APROBAR');assert.equal(g.sent.length,0);assert.equal(g.fields.approveAccount.disabled,false);
});
function financeFixture(){
 const src=read('docs/assets/js/analisis-cuotas.js'),start=src.indexOf(' function financeStateUnchanged('),end=src.indexOf(' // Puente de lectura',start);
 let state=[{},'EXTRAORDINARIO',4,'2026','12'],active=true,mutator=null;const notices=[];
 const window={MJSectionActive:true,MJDialogs:{ask:async()=>{mutator?.();return true;},input:async()=>{mutator?.();return '350';},notice:async()=>true}};
 const f=new Function('financeDialogState','window','notice',src.slice(start,end)+';return {financeAsk,financeInput};')(()=>[...state],window,x=>notices.push(x));
 return {...f,notices,setMutator:fn=>mutator=fn,change:()=>state[2]=9,refresh:()=>state[0]={},leave:()=>window.MJSectionActive=false};
}
test('finanzas: cambio de proyecto cancela confirmación; actualización cancela captura',async()=>{
 const f=financeFixture();f.setMutator(f.change);assert.equal(await f.financeAsk('fee','Cuota'),false);assert.equal(f.notices.length,1);
 f.setMutator(f.refresh);assert.equal(await f.financeInput('amount','Importe','300'),null);
 f.setMutator(f.leave);assert.equal(await f.financeAsk('payment','Pago'),false);
});
test('finanzas: estado estable permite confirmar y conserva texto',async()=>{
 const f=financeFixture();assert.equal(await f.financeAsk('payment','Pago'),true);assert.equal(await f.financeInput('amount','Importe','300'),'350');assert.equal(f.notices.length,0);
});
test('finanzas: todas las confirmaciones y capturas usan la protección de contexto',()=>{
 const s=read('docs/assets/js/analisis-cuotas.js');
 assert.equal((s.match(/await window\.MJDialogs\.ask\(/g)||[]).length,1);
 assert.equal((s.match(/await window\.MJDialogs\.input\(/g)||[]).length,1);
 assert.equal((s.match(/await finance(?:Ask|Input)\(/g)||[]).length,26);
 assert.match(s,/request\('\/pagos-concepto',payload\)/);
 assert.match(s,/request\('\/pagos-vivienda\/abono-con-adeudo',payload\)/);
 assert.match(s,/request\('\/egresos\/total-mantenimiento',\{anio,mes,monto:next,montoAnterior:old\}/);
 assert.match(s,/request\('\/proyectos-extraordinarios\/'\+projectId\+'\/cuotas',payload,'PATCH'\)/);
});
