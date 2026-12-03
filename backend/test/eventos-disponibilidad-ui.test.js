'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const docs=path.resolve(__dirname,'../../docs');
const source=fs.readFileSync(path.join(docs,'assets/js/eventos.js'),'utf8');
async function setup({embedded=false}={}){
 const calls=[],windowEvents={},docEvents={},nodes=new Map();
 const node=()=>({children:[],disabled:false,hidden:false,open:false,attrs:{},append(...x){this.children.push(...x)},replaceChildren(){this.children=[]},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},addEventListener(k,fn){this[k]=fn},showModal(){this.open=true},close(){this.open=false;this.closeEvent?.()}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const win={MJAccessReady:Promise.resolve(true),MJVerifiedRole:'SEGURIDAD',MJSectionActive:embedded?false:undefined,addEventListener:(k,fn)=>windowEvents[k]=fn};
 const doc={hidden:false,getElementById:get,createElement:node,addEventListener:(k,fn)=>docEvents[k]=fn};
 const storage={getItem:()=> 'test-token'};
 let availability={ok:true,ocupadas:[],disponibilidadVerificada:true};
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const future=new Date(Date.parse(today+'T12:00:00Z')+86400000).toISOString().slice(0,10);
 availability.ocupadas=[{fecha:today,estatus:'APROBADA'},{fecha:future,estatus:'PENDIENTE'}];
 let status=200;
 const fetch=async(url,opts)=>{calls.push({url,opts});return {ok:status===200,status,json:async()=>url.includes('/eventos/fecha/')?{ok:true,data:{casa:{calle:'Rosas',numero:'5'}}}:availability}};
 vm.runInNewContext(source,{window:win,document:doc,localStorage:storage,sessionStorage:storage,fetch,Intl,Date,Map,Error,encodeURIComponent});
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 await tick();return {calls,win,doc,windowEvents,docEvents,get,tick,today,setAvailability:v=>availability=v,setStatus:v=>status=v};
}
test('usa la misma disponibilidad de Casa Club, sin token; detalle permanece protegido',async()=>{
 const u=await setup(),club=fs.readFileSync(path.join(docs,'assets/js/casa-club.js'),'utf8');
 assert.match(club,/api\('\/publico\/fechas\?desde=/);
 assert.equal(u.calls.length,1);assert.match(u.calls[0].url,/\/casa-club\/publico\/fechas\?desde=/);
 assert.equal(u.calls[0].opts.headers,undefined);assert.equal(u.calls[0].opts.cache,'no-store');
 const busy=u.get('eventosDays').children.find(b=>String(b.className).includes('booked'));
 assert.ok(busy&&!busy.disabled);await busy.click();assert.match(u.calls[1].url,/\/casa-club\/eventos\/fecha\//);assert.equal(u.calls[1].opts.headers.Authorization,'Bearer test-token');assert.equal(u.get('eventosHouse').textContent,'Rosas 5');
});
test('primera entrada y reentrada desde caché refrescan; sección oculta no consulta',async()=>{
 const u=await setup({embedded:true});assert.equal(u.calls.length,0);
 u.win.MJSectionActive=true;u.windowEvents['mj:shell-activated']({detail:{fromCache:false}});await u.tick();assert.equal(u.calls.length,1);
 u.win.MJSectionActive=false;u.windowEvents['mj:shell-deactivated']();await u.tick();assert.equal(u.calls.length,1);
 u.setAvailability({ok:true,ocupadas:[],disponibilidadVerificada:true});
 u.win.MJSectionActive=true;u.windowEvents['mj:shell-activated']({detail:{fromCache:true}});await u.tick();assert.equal(u.calls.length,2);assert.ok(!u.get('eventosDays').children.some(b=>String(b.className).includes('booked')));
});
test('disponibilidad externa sin verificar conserva reservas y no pinta libres',async()=>{
 const u=await setup();u.setAvailability({ok:true,ocupadas:[{fecha:u.today,estatus:'APROBADA'}],disponibilidadVerificada:false});u.get('eventosRetry').onclick();await u.tick();
 assert.ok(u.get('eventosDays').children.some(b=>String(b.className).includes('booked')));assert.ok(!u.get('eventosDays').children.some(b=>String(b.className).includes('available')));assert.equal(u.get('eventosRetry').hidden,false);
 u.setStatus(503);u.get('eventosRetry').onclick();await u.tick();assert.match(u.get('eventosStatus').textContent,/servidor/);assert.ok(!u.get('eventosDays').children.some(b=>String(b.className).includes('available')));
});
