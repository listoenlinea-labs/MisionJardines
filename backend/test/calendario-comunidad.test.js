'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const calendar=require('../../docs/assets/js/calendario-comunidad');
const roles=require('../src/middlewares/roles.middleware');
function controller(model,iconsReady=true){const m={exports:{}};const Op={between:Symbol('between'),or:Symbol('or')};vm.runInNewContext(read('backend/src/controllers/eventos.controller.js'),{module:m,require:p=>p==='sequelize'?{Op}:p.includes('calendario-iconos-schema')?{iconosDisponibles:()=>iconsReady}:{Evento:model},Date,Object,console,process});return m.exports;}
function res(){return {code:200,body:null,status(n){this.code=n;return this;},set(){return this;},json(v){this.body=v;return this;},send(){return this;}};}
test('recolección lunes miércoles viernes sin sábados y calendario lunes-domingo',()=>{for(const [d,v] of [['2026-12-06',false],['2026-12-07',true],['2026-12-08',false],['2026-12-09',true],['2026-12-10',false],['2026-12-11',true],['2026-12-12',false]])assert.equal(!!calendar.fixed(d),v);assert.equal(calendar.days('2026-12').filter(Boolean).length,31);assert.equal(calendar.days('2026-12')[1],'2026-12-01');assert.equal(calendar.shift('2026-12',1),'2027-01');assert.equal(calendar.valid('2027-02-30'),false);});
test('una edición pública sustituye la ocurrencia, no borra otros eventos',()=>{const date='2026-12-07',r={id:'10',date,type:'basura',community:true,time:'09:00'};assert.deepEqual(calendar.forDay(calendar.byDay([r]),date),[r]);assert.equal(calendar.forDay(calendar.byDay([{...r,community:false}]),date).length,2);assert.equal(calendar.forDay(calendar.byDay([{...r,date:'2026-12-12'}]),'2026-12-12').length,0);assert.equal(calendar.forDay(calendar.byDay([]),date)[0].time,'08:00');});
test('servidor valida fecha, hora, contenido y días de recolección',()=>{const c=controller({});const raw={title:'Actividad de prueba',date:'2026-12-07',time:'08:00',type:'basura',location:'Área común',description:''};assert.equal(c.validarEvento(raw).tipoEvento,'RECOLECCION');for(const update of [{date:'2026-12-12'},{date:'2027-02-30'},{time:'25:01'},{type:'otro'},{title:' '},{location:' '}])assert.equal(c.validarEvento({...raw,...update}),null);assert.equal(c.validarEvento({...raw,type:'evento',date:'2026-12-12'}).tipoEvento,'SOCIAL');});
test('lectura condómino limitada a eventos públicos, no devuelve sábados de basura',async()=>{let query;const fake={findAll:async q=>{query=q;return [{id:1,titulo:'Recolección',fechaInicio:new Date(2026,11,12,8),tipoEvento:'RECOLECCION',visibilidad:'TODOS'},{id:2,titulo:'Actividad',fechaInicio:new Date(2026,11,12,8),tipoEvento:'SOCIAL',visibilidad:'TODOS'}]}};const c=controller(fake),r=res();await c.obtenerEventos({usuario:{rol:'CONDOMINO',casaId:7},query:{desde:'2026-12-01',hasta:'2026-12-31'}},r);assert.equal(query.where.visibilidad,'TODOS');assert.equal(r.body.canManage,false);assert.equal(r.body.data.length,1);assert.equal(r.body.data[0].type,'evento');});
test('edición conserva visibilidad y no inventa identificadores',async()=>{let call;const c=controller({update:async(...a)=>{call=a;return [1];}}),r=res(),payload={title:'Evento de prueba',date:'2026-12-12',time:'',type:'evento',location:'Área común'};await c.actualizarEvento({body:payload,params:{id:'9'}},r);assert.equal(r.body.ok,true);assert.equal(call[1].where.id,'9');assert.equal(call[0].visibilidad,undefined);assert.equal(call[0].casaId,undefined);});
test('POST PUT DELETE requieren rol administrativo real, residentes solo lectura',()=>{const guard=roles.autorizarRoles('SUPER_ADMIN','ADMINISTRADOR');for(const rol of ['CONDOMINO','MESA_DIRECTIVA','SEGURIDAD','MANTENIMIENTO']){const r=res();guard({usuario:{rol}},r,()=>assert.fail('mutación permitida'));assert.equal(r.code,403);}for(const rol of ['SUPER_ADMIN','ADMINISTRADOR']){let next=false;guard({usuario:{rol}},res(),()=>next=true);assert.equal(next,true);}const routes=read('backend/src/routes/eventos.routes.js');assert.equal((routes.match(/autorizarRoles\('SUPER_ADMIN', 'ADMINISTRADOR'\)/g)||[]).length,3);assert.match(routes,/router.put\(/);});
test('interfaz modular, modal por fecha y navegación comunitaria',()=>{const html=read('docs/calendario.html'),js=read('docs/assets/js/calendario-comunidad.js'),sidebar=read('docs/assets/js/site-sidebar.js');assert.match(html,/<dialog id="mcDialog"/);assert.doesNotMatch(html,/id="eventTitle"|onclick=/);assert.match(js,/await window.MJAccessReady/);assert.match(js,/data.canManage===true/);assert.match(js,/MJVerifiedRole/);assert.match(js,/controller\?\.abort/);assert.match(js,/mj:shell-deactivated/);assert.match(sidebar,/item.page === 'calendario.html' \|\|/);assert.doesNotMatch(read('docs/app.html'),/calendario-comunidad\.js/);});

test('encabezados aislados de la regla global header fijo; calendario en una columna',()=>{const html=read('docs/calendario.html'),css=read('docs/assets/css/calendario-comunidad.css'),global=read('docs/assets/css/style.css');assert.match(global,/header\s*\{\s*position:\s*fixed\s*!important/);assert.doesNotMatch(html,/<\/?header(?:\s|>)/i);assert.match(html,/<section class="mc-hero" aria-labelledby="mcPageTitle">/);assert.match(html,/<div class="mc-dialog-head">/);assert.match(css,/\.mc-main\{[^}]*grid-template-columns:minmax\(0,1fr\)/);assert.match(css,/\.mc-hero\{position:static;inset:auto;z-index:auto;width:100%;min-width:0;height:auto/);assert.match(css,/\.page-calendario \.mc-hero h1\{font-size:[^;]+!important/);assert.match(css,/\.mc-dialog>\.mc-dialog-head\{position:sticky;inset:0 0 auto;width:100%;height:auto/);assert.doesNotMatch(css,/\.mc-dialog>header/);assert.match(html,/calendario-comunidad\.css\?v=20261208-iconos/);assert.match(read('docs/assets/js/app-shell.js'),/calendario-comunidad-20261208-actividades/);});

test('paridad de geometría de Casa Club sin mezclar estados ni funciones',()=>{
 const html=read('docs/calendario.html'),css=read('docs/assets/css/calendario-comunidad.css'),club=read('docs/assets/css/casa-club.css'),product=read('docs/assets/css/product-ui.css'),js=read('docs/assets/js/calendario-comunidad.js');
 const nav=html.match(/<div class="mc-nav calendar-nav">([\s\S]*?)<\/div>/)[1];
 assert.equal((nav.match(/<button/g)||[]).length,2);assert.match(nav,/<strong id="mcMonth"/);assert.doesNotMatch(nav,/mcToday/);assert.match(html,/class="mc-grid calendar-days"/);assert.match(html,/class="mc-weekdays weekdays"/);assert.match(html,/class="mc-card club-card mc-month-card"/);
 assert.match(club,/calendar-nav button\{height:32px;width:36px/);assert.match(css,/width:36px;height:32px/);assert.match(club,/grid-template-columns:repeat\(7,minmax\(0,1fr\)\);gap:5px/);assert.match(css,/grid-template-columns:repeat\(7,minmax\(0,1fr\)\);gap:5px/);
 assert.match(club,/min-height:64px;border-radius:11px/);assert.match(css,/min-height:64px;min-width:0;border-radius:11px/);assert.match(club,/min-height:53px/);assert.match(css,/min-height:53px/);assert.match(club,/min-height:44px;border-radius:7px/);assert.match(css,/min-height:44px;border-radius:7px/);
 assert.match(product,/\.calendar-days button\{min-height:44px!important\}/);assert.match(product,/\.calendar-days button\{min-height:39px!important;padding:4px!important\}/);assert.match(css,/min-height:39px!important;padding:4px!important/);
 assert.match(css,/font-size:14px!important;font-weight:850!important/);assert.match(css,/outline:2px solid #88c5e9;outline-offset:-3px/);assert.match(css,/\.mc-day-indicators\{position:static;flex:none/);assert.match(js,/mc-day-indicators" aria-hidden="true"/);assert.match(js,/mc-blank calendar-blank/);assert.ok(js.includes(" $('mcToday').onclick")||js.includes(";$('mcToday').onclick"));
 assert.doesNotMatch(html,/casa-club\.css|casa-club\.js/);
});

test('iconos: catálogo permitido, valor automático y camión fijo',()=>{
 const c=controller({}),raw={title:'Aviso de prueba',date:'2026-12-07',type:'evento',location:'Área común'};
 assert.equal(c.validarEvento({...raw,icon:'water'}).icono,'water');
 assert.equal(c.validarEvento(raw).icono,null);
 assert.equal(c.validarEvento({...raw,icon:'<svg onload=alert(1)>'}),null);
 assert.equal(c.validarEvento({...raw,icon:['water']}),null);
 assert.equal(c.validarEvento({...raw,type:'basura',icon:'star'}).icono,'truck');
 assert.equal(c.iconoEvento('asamblea',null),'users');
 assert.equal(c.iconoEvento('evento','invalid'),'calendar');
});
test('icono persistido al crear, editar y consultar; cliente anterior no lo borra',async()=>{
 let row,change;const c=controller({create:async v=>{row={...v,id:1};return row;},update:async v=>{change=v;return [1];},findAll:async()=>[row]});
 const raw={title:'Aviso de prueba',date:'2026-12-07',type:'evento',location:'Área común',icon:'water'};
 let r=res();await c.crearEvento({body:raw,usuario:{usuarioId:1}},r);assert.equal(r.code,201);assert.equal(row.icono,'water');assert.equal(r.body.data.icon,'water');
 r=res();await c.actualizarEvento({body:{...raw,icon:'bell'},params:{id:'1'}},r);assert.equal(change.icono,'bell');
 const {icon,...old}=raw;r=res();await c.actualizarEvento({body:old,params:{id:'1'}},r);assert.equal(Object.hasOwn(change,'icono'),false);
 r=res();await c.obtenerEventos({query:{},usuario:{rol:'CONDOMINO'}},r);assert.equal(r.body.data[0].icon,'water');assert.equal(r.body.canManage,false);assert.equal(r.body.iconsAvailable,true);
});
test('sin columna, calendario legado sigue disponible y no pierde elección personalizada',async()=>{
 let query,inserted;const c=controller({findAll:async q=>{query=q;return [];},create:async v=>{inserted=v;return {...v,id:1};}},false);
 let r=res();await c.obtenerEventos({query:{},usuario:{rol:'CONDOMINO'}},r);assert.equal(query.attributes.exclude[0],'icono');assert.equal(r.body.iconsAvailable,false);
 const raw={title:'Aviso de prueba',date:'2026-12-07',type:'evento',location:'Área común'};
 r=res();await c.crearEvento({body:{...raw,icon:'star'},usuario:{usuarioId:1}},r);assert.equal(r.code,503);assert.equal(inserted,undefined);
 r=res();await c.crearEvento({body:raw,usuario:{usuarioId:1}},r);assert.equal(r.code,201);assert.equal(Object.hasOwn(inserted,'icono'),false);
});
test('migración aditiva idempotente y tolerante a arranque concurrente',async()=>{
 const m=require('../src/services/calendario-iconos-schema.service');let columns={},count=0;
 const qi={describeTable:async()=>columns,addColumn:async(table,name,def)=>{assert.equal(table,'calendario');assert.equal(name,'icono');assert.equal(def.allowNull,true);count++;columns={icono:{}};}};
 const dt={STRING:n=>n};await m.asegurarIconosCalendario(qi,dt);await m.asegurarIconosCalendario(qi,dt);assert.equal(count,1);assert.equal(m.iconosDisponibles(),true);
 columns={};await assert.rejects(m.asegurarIconosCalendario({...qi,addColumn:async()=>{throw Error('ALTER denegado');}},dt));assert.equal(m.iconosDisponibles(),false);
});

test('iconografía del calendario: símbolos seguros, límite visual y agrupación',()=>{
 assert.equal(Object.keys(calendar.iconOptions).length,12);
 assert.equal(calendar.eventIcon({type:'basura',icon:'star'}),'truck');
 assert.equal(calendar.eventIcon({type:'asamblea'}),'users');
 for(const icon of ['toString','__proto__','<svg>'])assert.equal(calendar.eventIcon({type:'evento',icon}),'calendar');
 assert.deepEqual(calendar.indicators([{type:'evento',icon:'water'},{type:'basura'}]),{icons:['truck','water'],extra:0});
 assert.deepEqual(calendar.indicators([{type:'evento',icon:'water'},{type:'evento',icon:'water'}]),{icons:['water'],extra:0});
 assert.deepEqual(calendar.indicators([{type:'evento',icon:'water'},{type:'basura'},{type:'evento',icon:'star'}]),{icons:['truck'],extra:2});
});
test('ancho móvil y selector administrativo, sin iconos flotantes en las esquinas',()=>{
 const css=read('docs/assets/css/calendario-comunidad.css'),js=read('docs/assets/js/calendario-comunidad.js');
 assert.match(css,/padding-inline:6px!important;margin-inline:0!important/);
 assert.match(css,/padding-inline:4px!important/);
 assert.match(css,/grid-auto-rows:minmax\(46px,auto\)/);
 assert.match(css,/grid-auto-rows:minmax\(54px,auto\)/);
 assert.match(css,/\.mc-day\{flex-direction:column;gap:2px/);
 assert.match(css,/\.mc-day\{display:flex;flex-direction:row;align-items:center;justify-content:center/);
 assert.match(css,/\.mc-day-indicators\{position:static;flex:none/);
 assert.match(css,/\.mc-icon-option input:checked\+span/);
 assert.match(js,/function edit\(event\)\{\s*if\(!admin\(\)\)return/);
 assert.match(js,/iconsAvailable=data.iconsAvailable===true/);
 assert.match(js,/name="icon"/);
 assert.match(js,/icon\(model.eventIcon\(r\)\)/);
});

test('actividades mensuales excluyen toda recolección sin modificar calendario ni detalles',()=>{
 const date='2026-12-07',assembly={id:'21',date,type:'asamblea',time:'09:00',title:'Asamblea de prueba'},notice={id:'22',date,type:'evento',icon:'truck',time:'10:00',title:'Aviso de prueba'},override={id:'23',date,type:'basura',community:true,time:'11:00',title:'Horario especial'};
 const normal=calendar.forDay(calendar.byDay([assembly,notice]),date);
 assert.equal(normal.length,3);assert.equal(normal[0].type,'basura');
 assert.deepEqual(calendar.monthlyActivities(normal),[assembly,notice]);assert.equal(normal.length,3);
 const special=calendar.forDay(calendar.byDay([assembly,notice,override]),date);
 assert.deepEqual(calendar.monthlyActivities(special),[assembly,notice]);assert.ok(special.includes(override));
 const month=calendar.days('2026-12').filter(Boolean).flatMap(d=>calendar.forDay(calendar.byDay([]),d));
 assert.equal(month.length,13);assert.deepEqual(calendar.monthlyActivities(month),[]);
 assert.deepEqual(calendar.monthlyActivities([]),[]);
 const js=read('docs/assets/js/calendario-comunidad.js'),html=read('docs/calendario.html');
 assert.match(js,/activities=model.monthlyActivities\(all\)/);
 assert.match(js,/activities.length\?activities.map/);
 assert.match(js,/No hay actividades adicionales programadas para este mes/);
 assert.match(js,/No se pudieron consultar las actividades/);
 assert.match(html,/calendario-comunidad\.js\?v=20261208-actividades/);
});
