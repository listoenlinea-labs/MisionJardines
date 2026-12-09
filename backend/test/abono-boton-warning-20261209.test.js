'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const quote={mostrarBoton:true,disponible:true,nombreMes:'DICIEMBRE',anio:2026,mes:12,importe:300};
function fixture({response=quote,approve=true,fail=false,mutate,delay}={}){
 const s=read('docs/assets/js/analisis-cuotas.js');
 const fields=new Map(),$=id=>{if(!fields.has(id))fields.set(id,{value:'',hidden:true,checked:false,disabled:false,focus(){}});return fields.get(id);};
 $('housePaymentType').value='MANTENIMIENTO';$('housePaymentMethod').value='EFECTIVO';$('housePaymentForm').hidden=false;
 const paymentModal={hidden:false},calls=[],notices=[],asks=[];
 const window={MJSectionActive:true,MJDialogs:{isOpen:()=>false,notice:async(k,m)=>{notices.push({k,m});}}};
 const request=async(...args)=>{calls.push(args);if(delay)await delay;if(fail)throw Error('offline');return {data:response};};
 const financeAsk=async(k,m)=>{asks.push({k,m});mutate?.($,window,paymentModal);return approve;};
 const code=s.slice(s.indexOf(' let currentAbonoAdeudo=null;'),s.indexOf(' async function saveAbonoAdeudo(event)'));
 const api=new Function('$','window','paymentModal','request','financeAsk','fmt',
  'let activePaymentHouse={casaId:18,calle:"Rosas",numero:"18"};'+code+';return {checkAbonoAdeudo,showAbonoAdeudo};')($,window,paymentModal,request,financeAsk,n=>'$'+n);
 return {...api,$,window,paymentModal,calls,notices,asks};
}
test('abono elegible: botón visible, modal primero, continuar solo abre formulario',async()=>{
 const f=fixture();await f.checkAbonoAdeudo();assert.equal(f.$('houseAbonoAdeudoOpen').hidden,false);
 await f.showAbonoAdeudo();assert.equal(f.asks[0].k,'abonoAdeudo');
 assert.match(f.asks[0].m,/adeudos de meses anteriores seguirán pendientes/);assert.match(f.asks[0].m,/no se ampliarán las vigencias/);
 assert.equal(f.$('houseAbonoAdeudoPanel').hidden,false);assert.equal(f.$('houseAbonoAdeudoAmount').value,'300');
 assert.equal(f.$('houseAbonoAdeudoSave').disabled,true);assert.equal(f.calls.length,1);
 assert.equal(f.calls[0].length,1);
});
test('abono existente o solo mes actual vencido: botón disponible, motivo real, sin cobro ni formulario',async()=>{
 for(const motivo of ['Existe un pago o movimiento para este mes. Revisa el historial antes de registrar otro','Solo está vencida la mensualidad actual. Utiliza el pago ordinario']){
  const f=fixture({response:{...quote,disponible:false,motivo}});await f.checkAbonoAdeudo();
  assert.equal(f.$('houseAbonoAdeudoOpen').hidden,false);await f.showAbonoAdeudo();
  assert.equal(f.notices[0].k,'warning');assert.ok(f.notices[0].m.includes(motivo));
  assert.equal(f.$('houseAbonoAdeudoPanel').hidden,true);assert.equal(f.asks.length,0);assert.equal(f.calls.length,1);
 }
});
test('cancelación y cambio de contexto durante confirmación no abren el formulario',async()=>{
 for(const options of [{approve:false},{mutate:$=>$('housePaymentType').value='CASA_CLUB'},{mutate:(_,w)=>w.MJSectionActive=false},{mutate:(_,w,m)=>m.hidden=true}]){
  const f=fixture(options);await f.checkAbonoAdeudo();await f.showAbonoAdeudo();
  assert.equal(f.$('houseAbonoAdeudoPanel').hidden,true);assert.equal(f.calls.length,1);
 }
});
test('consulta en curso se comparte; error de red no muestra el botón sin confirmar morosidad',async()=>{
 let resolve;const delay=new Promise(r=>resolve=r);const f=fixture({delay});
 const pending=f.checkAbonoAdeudo(),opening=f.showAbonoAdeudo();assert.equal(f.calls.length,1);
 resolve();await pending;await opening;assert.equal(f.calls.length,1);
 const g=fixture({fail:true});await g.checkAbonoAdeudo();assert.equal(g.$('houseAbonoAdeudoOpen').hidden,true);await g.showAbonoAdeudo();
 assert.equal(g.notices.length,0);assert.equal(g.$('houseAbonoAdeudoPanel').hidden,true);
});
test('otros conceptos conservan su flujo; backend sigue bloqueando duplicados',async()=>{
 const f=fixture();f.$('housePaymentType').value='EXTRAORDINARIO';await f.checkAbonoAdeudo();await f.showAbonoAdeudo();
 assert.equal(f.$('houseAbonoAdeudoOpen').hidden,true);assert.equal(f.calls.length,0);
 const backend=read('backend/src/controllers/abono-con-adeudo.controller.js');
 assert.match(backend,/no se duplicará/);assert.match(backend,/lock:transaction.LOCK.UPDATE/);
 const css=read('docs/assets/css/action-dialogs.css');assert.match(css,/position:fixed;inset:0;margin:auto/);
});

test('al corriente o en revisión: botón oculto y no abre advertencia ni registra',async()=>{
 const f=fixture({response:{...quote,mostrarBoton:false,disponible:false}});await f.checkAbonoAdeudo();
 assert.equal(f.$('houseAbonoAdeudoOpen').hidden,true);await f.showAbonoAdeudo();
 assert.equal(f.asks.length,0);assert.equal(f.notices.length,0);assert.equal(f.calls.length,1);
});
