'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('docs/assets/js/action-dialogs.js');
function setup(native=true){
 const listeners={},doc={activeElement:null},els={};
 function node(){
  const attrs=new Map(),events={};
  const n={isConnected:true,hidden:false,disabled:false,inert:false,open:false,dataset:{},value:'',textContent:'',classList:{add(){},remove(){}},
   addEventListener(k,f){events[k]=f;},setAttribute(k,v){attrs.set(k,v);if(k==='open'&&native)n.open=true;},hasAttribute(k){return attrs.has(k);},removeAttribute(k){attrs.delete(k);if(k==='open')n.open=false;},
   querySelector(s){return els[s]??=node();},focus(){doc.activeElement=n;},select(){n.selected=true;},closest(){return null;},contains(x){return Object.values(els).includes(x);},
   fire(k,e={preventDefault(){},stopImmediatePropagation(){}}){events[k]?.(e);}};
  if(native){n.showModal=()=>n.setAttribute('open','');n.close=()=>{n.removeAttribute('open');n.fire('close');};}
  return n;
 }
 const opener=node();doc.activeElement=opener;doc.body=node();doc.body.children=[opener];doc.body.append=(...nodes)=>doc.body.children.push(...nodes);
 doc.createElement=()=>node();const window={addEventListener(k,f){listeners[k]=f;}};
 const timers=[];vm.runInNewContext(source,{window,document:doc,setTimeout:fn=>timers.push(fn)});return {api:window.MJDialogs,window,doc,els,opener,listeners,timers,dialog:()=>doc.body.children[2],backdrop:()=>doc.body.children[1]};
}
test('confirma solo al aceptar; cancelar, X, Escape y navegación no ejecutan mutaciones',async()=>{
 const {api,window,doc,els,opener,listeners,dialog}=setup();
 let result=api.ask('deleteTag','Eliminar registro <img src=x>');assert.equal(els['#mjActionTitle'].textContent,'¿Eliminar TAG?');
 assert.equal(els['#mjActionMessage'].textContent,'Eliminar registro <img src=x>');assert.equal(doc.activeElement,els['.mj-action-cancel']);assert.equal(dialog().dataset.kind,'danger');
 assert.equal(await api.ask('payment','Otra acción'),false);
 els['.mj-action-cancel'].fire('click');assert.equal(await result,false);assert.equal(doc.activeElement,opener);
 result=api.ask('send','Enviar recibo');els['.mj-action-form'].fire('submit');assert.equal(await result,true);
 result=api.ask('revoke','Revocar acceso');els['.mj-action-close'].fire('click');assert.equal(await result,false);
 result=api.ask('annul','Anular pago');listeners.keydown({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});assert.equal(await result,false);
 result=api.ask('delete','Eliminar');listeners['mj:shell-deactivated']();assert.equal(await result,false);
 window.MJSectionActive=false;assert.equal(await api.ask('payment','Oculto'),false);
});
test('input conserva string, valores predeterminados y null al cancelar; no aprueba código por sí solo',async()=>{
 const {api,els}=setup();let result=api.input('amount','Monto pagado:',300);
 assert.equal(els['.mj-action-field input'].value,'300');els['.mj-action-field input'].value='350';els['.mj-action-form'].fire('submit');assert.equal(await result,'350');
 result=api.input('annulCode','Escribe ANULAR');els['.mj-action-field input'].value='incorrecto';els['.mj-action-form'].fire('submit');assert.equal(await result,'incorrecto');
 result=api.input('reason','Motivo');els['.mj-action-cancel'].fire('click');assert.equal(await result,null);
 result=api.notice('error','Error');assert.equal(els['.mj-action-cancel'].hidden,true);els['.mj-action-form'].fire('submit');assert.equal(await result,true);
});
test('fallback sin showModal elimina capa, restaura inert y cancela correctamente',async()=>{
 const {api,els,opener,dialog,backdrop}=setup(false);
 const result=api.ask('delete','Eliminar');assert.equal(dialog().hasAttribute('open'),true);assert.equal(backdrop().hidden,false);assert.equal(opener.inert,true);
 els['.mj-action-close'].fire('click');assert.equal(await result,false);assert.equal(dialog().hasAttribute('open'),false);assert.equal(backdrop().hidden,true);assert.equal(opener.inert,false);
});
test('no quedan alertas, confirmaciones ni prompts nativos en HTML y JS propios',()=>{
 const native=/(?:^|[^\w$.])(?:window\s*\.\s*)?(?:alert|confirm|prompt)\s*\(/m;
 function walk(dir){for(const f of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,f.name);if(f.isDirectory()){if(f.name!=='vendor')walk(p);}else if(/\.(?:html|js)$/.test(f.name)){const code=fs.readFileSync(p,'utf8');assert.doesNotMatch(code,native,p);}}}
 walk(path.join(root,'docs'));walk(path.join(root,'backend/public'));
});
test('código de anulación y segunda confirmación de revocación se conservan',()=>{
 const analysis=read('docs/assets/js/analisis-cuotas.js'),accounts=read('docs/assets/js/verificacion-cuentas.js');
 assert.equal((analysis.match(/await financeInput\("annulCode",/g)||[]).length,2);
 assert.equal((analysis.match(/!==\s*'ANULAR'/g)||[]).length>=2,true);
 assert.match(accounts,/MJDialogs\.ask\("revoke",/);assert.match(accounts,/MJDialogs\.ask\("revokeAgain",/);
});

test('aviso simultáneo espera su turno; no confirma acciones ni pierde mensajes',async()=>{
 const {api,els,timers}=setup();
 const first=api.ask('payment','Pago');const warn=api.notice('warning','Aviso 1'),error=api.notice('error','Error 2');
 assert.equal(els['#mjActionMessage'].textContent,'Pago');assert.equal(await api.ask('delete','Competidor'),false);
 els['.mj-action-cancel'].fire('click');assert.equal(await first,false);
 assert.equal(timers.length,1);
 const next=api.input('annulCode','Escribe ANULAR');
 timers.shift()();assert.equal(els['#mjActionMessage'].textContent,'Escribe ANULAR');
 els['.mj-action-close'].fire('click');assert.equal(await next,null);
 timers.shift()();assert.equal(els['#mjActionMessage'].textContent,'Aviso 1');
 els['.mj-action-form'].fire('submit');assert.equal(await warn,true);
 timers.shift()();assert.equal(els['#mjActionMessage'].textContent,'Error 2');
 els['.mj-action-form'].fire('submit');assert.equal(await error,true);assert.equal(api.isOpen(),false);
});
test('un aviso abierto se conserva al navegar y reaparece al volver',async()=>{
 const {api,els,timers,listeners,window}=setup();
 const first=api.notice('error','Error pendiente');
 window.MJSectionActive=false;listeners['mj:shell-deactivated']();
 assert.equal(api.isOpen(),false);
 const second=api.notice('warning','Otro aviso');
 window.MJSectionActive=true;listeners['mj:shell-activated']();timers.shift()();
 assert.equal(els['#mjActionMessage'].textContent,'Error pendiente');els['.mj-action-form'].fire('submit');assert.equal(await first,true);
 timers.shift()();assert.equal(els['#mjActionMessage'].textContent,'Otro aviso');els['.mj-action-form'].fire('submit');assert.equal(await second,true);
});

test('aviso de entrada al abono usa modal warning y continuar no equivale a registrar',async()=>{
 const {api,els,dialog}=setup();
 let result=api.ask('abonoAdeudo','Los adeudos anteriores siguen pendientes.');
 assert.equal(els['#mjActionTitle'].textContent,'Abono con adeudo');
 assert.equal(els['.mj-action-accept'].textContent,'Continuar');
 assert.equal(dialog().dataset.kind,'warning');
 els['.mj-action-cancel'].fire('click');assert.equal(await result,false);
 result=api.ask('abonoAdeudo','Solo abre el formulario.');
 els['.mj-action-form'].fire('submit');assert.equal(await result,true);
});
