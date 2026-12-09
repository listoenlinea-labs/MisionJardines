function calendarModel(){
 const iso=d=>d.toISOString().slice(0,10);
 const date=s=>new Date(s+'T12:00:00Z');
 const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(date(s).getTime())&&iso(date(s))===s;
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function days(month){const d=date(month+'-01');const count=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate(),padding=(d.getUTCDay()+6)%7;return [...Array(padding).fill(null),...Array.from({length:count},(_,i)=>month+'-'+String(i+1).padStart(2,'0')),...Array((7-(padding+count)%7)%7).fill(null)];}
 function shift(month,n){const d=date(month+'-01');d.setUTCMonth(d.getUTCMonth()+n);return iso(d).slice(0,7);}
 const iconOptions=Object.freeze({calendar:'Calendario',truck:'Recolección',users:'Asamblea',shield:'Seguridad',wrench:'Mantenimiento',alert:'Aviso importante',home:'Comunidad',star:'Evento especial',water:'Agua',light:'Electricidad',tree:'Áreas verdes',bell:'Recordatorio'});
 const defaultIcons=Object.freeze({basura:'truck',mantenimiento:'wrench',asamblea:'users',seguridad:'shield',evento:'calendar'});
 const eventIcon=r=>r.type==='basura'?'truck':Object.hasOwn(iconOptions,r.icon||'')?r.icon:(defaultIcons[r.type]||'calendar');
 function indicators(rows){
  const sorted=[...rows.filter(r=>r.type==='basura'),...rows.filter(r=>r.type!=='basura')];
  const unique=[...new Set(sorted.map(eventIcon))];
  return {icons:unique.length>2?unique.slice(0,1):unique,extra:unique.length>2?unique.length-1:0};
 }
 const trashDay=s=>valid(s)&&[1,3,5].includes(date(s).getUTCDay());
 function fixed(s){return trashDay(s)?{id:'BASURA-'+s,title:'Recolección de basura',date:s,time:'08:00',type:'basura',location:'Todo el fraccionamiento',description:'Saca la basura antes de las 08:00 h.',fixed:true,community:true}:null;}
 function byDay(records){const map=new Map();for(const r of records){if(!valid(r.date)||r.status==='CANCELADO'||(r.type==='basura'&&!trashDay(r.date)))continue;if(!map.has(r.date))map.set(r.date,[]);map.get(r.date).push(r);}return map;}
 function forDay(map,s){const rows=map.get(s)||[],auto=fixed(s);return [...(auto&&!rows.some(r=>r.type==='basura'&&r.community===true)?[auto]:[]),...rows].sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99'));}
 // Only the monthly activity list excludes collection; day details retain every event.
 const monthlyActivities=rows=>rows.filter(r=>r.type!=='basura');
 return {valid,today,days,shift,trashDay,fixed,byDay,forDay,date,iconOptions,eventIcon,indicators,monthlyActivities};
}
const model=calendarModel();
if(typeof module!=='undefined'&&module.exports)module.exports=model;
else (async()=>{
 'use strict';
 if(!await window.MJAccessReady)return;
 const $=id=>document.getElementById(id),grid=$('mcGrid'),dialog=$('mcDialog'),body=$('mcDialogBody'),status=$('mcStatus');
 const apiBase=window.MISION_JARDINES_API_URL||window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
 const icons={calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2"/>',truck:'<path d="M3 6h11v12H3zM14 10h4l3 4v4h-7M16 10v4h5"/><circle cx="7" cy="18" r="2" fill="currentColor" stroke="none"/><circle cx="17" cy="18" r="2" fill="currentColor" stroke="none"/><path d="m6 9 2 3 2-3m-2 3v3"/>',left:'<path d="m14 6-6 6 6 6"/>',right:'<path d="m10 6 6 6-6 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/>',edit:'<path d="m4 16 12-12 4 4L8 20H4zM14 6l4 4"/>'};
 Object.assign(icons,{
  users:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',
  shield:'<path d="M12 3 4 6v6c0 5 4 8 8 10 4-2 8-5 8-10V6zM8 12l3 3 5-6"/>',
  wrench:'<path d="m14 6 4 4 4-4a7 7 0 0 1-9 9l-7 7-4-4 7-7a7 7 0 0 1 9-9z"/>',
  alert:'<path d="M12 3 2 20h20zM12 9v4m0 3v1"/>',
  home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',
  star:'<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z"/>',
  water:'<path d="M12 2c3 5 7 9 7 13a7 7 0 1 1-14 0c0-4 4-8 7-13zM8 15a4 4 0 0 0 4 4"/>',
  light:'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  tree:'<path d="M12 22v-6M8 18h8M12 2l6 7h-3l5 7H4l5-7H6z"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9M10 21h4"/>'
 });
 const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(Object.hasOwn(icons,n)?icons[n]:icons.calendar)+'</svg>';
 document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const label={basura:'Recolección',mantenimiento:'Mantenimiento',asamblea:'Asamblea',seguridad:'Seguridad',evento:'Evento vecinal'};
 const long=s=>new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(model.date(s));
 const monthName=s=>new Intl.DateTimeFormat('es-MX',{month:'long',year:'numeric',timeZone:'UTC'}).format(model.date(s+'-01'));
 const linked=new URLSearchParams(location.search).get('fecha'),initial=model.valid(linked)?linked:model.today();
 let month=initial.slice(0,7),records=[],map=new Map(),canManage=false,iconsAvailable=false,loaded=false,active=true,seq=0,controller=null,saving=false,chosen='',focusDate=null;
 const admin=()=>active&&loaded&&canManage&&['SUPER_ADMIN','ADMINISTRADOR'].includes(window.MJVerifiedRole);
 const token=()=>localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
 async function request(path,options={}){
  const res=await fetch(apiBase+'/eventos'+path,{...options,cache:'no-store',headers:{Authorization:'Bearer '+token(),...(options.body?{'Content-Type':'application/json'}:{})}});
  if(res.status===401){for(const s of [localStorage,sessionStorage]){s.removeItem('misionJardinesToken');s.removeItem('misionJardinesUsuario');}location.replace('login.html');throw Error('Tu sesión expiró.');}
  if(res.status===204)return {};
  const data=await res.json().catch(()=>({}));if(!res.ok||!data.ok)throw Error(data.message||'No fue posible completar la operación.');return data;
 }
 function setStatus(message='',retry=false){status.textContent=message;$('mcRetry').hidden=!retry;}
 function render(){
  $('mcMonth').textContent=monthName(month);$('mcHint').textContent=admin()?'Selecciona una fecha para agregar o editar eventos.':'Selecciona una fecha para consultar sus actividades.';
  const today=model.today(),days=model.days(month),all=[];
  grid.innerHTML=days.map(s=>{if(!s)return '<div class="mc-blank calendar-blank" aria-hidden="true"></div>';const rows=model.forDay(map,s);all.push(...rows);
   const hasTrash=rows.some(r=>r.type==='basura'),other=rows.filter(r=>r.type!=='basura').length;
   const marker=model.indicators(rows);
   return '<button type="button" class="mc-day'+(hasTrash?' has-trash':'')+(other?' has-event':'')+(s===today?' is-today today-mx':'')+'" data-date="'+s+'" '+(s===today?'aria-current="date" ':'')+'aria-label="'+esc(long(s)+'. '+rows.map(r=>r.title).join(', ')+(rows.length?'':'. Sin actividades'))+'"><span class="mc-day-number">'+Number(s.slice(-2))+'</span>'+(marker.icons.length?'<span class="mc-day-indicators" aria-hidden="true">'+marker.icons.map(n=>'<span class="mc-day-chip '+(n==='truck'?'trash':'other')+'">'+icon(n)+'</span>').join('')+(marker.extra?'<span class="mc-more">+'+marker.extra+'</span>':'')+'</span>':'')+'</button>';
  }).join('');
  const activities=model.monthlyActivities(all),count=all.length-activities.length;$('mcSummary').textContent=count+' recolecciones · '+activities.length+' actividades adicionales';
  $('mcList').innerHTML=!loaded?'<p class="mc-empty" role="status">Consultando actividades…</p>':activities.length?activities.map(r=>'<button type="button" class="mc-list-row" data-date="'+esc(r.date)+'"><span class="mc-list-date"><strong>'+Number(r.date.slice(-2))+'</strong><small>'+esc(new Intl.DateTimeFormat('es-MX',{weekday:'short',timeZone:'UTC'}).format(model.date(r.date)))+'</small></span><span class="mc-list-icon '+(r.type==='basura'?'trash':'other')+'">'+icon(model.eventIcon(r))+'</span><span class="mc-list-copy"><strong>'+esc(r.title)+'</strong><small>'+esc(r.time?r.time+' h · ':'')+esc(r.location||'')+'</small></span>'+icon('right')+'</button>').join(''):'<p class="mc-empty">No hay actividades adicionales programadas para este mes. Consulta los días de recolección en el calendario.</p>';
 }
 async function load(){
  const revision=++seq;controller?.abort();controller=new AbortController();loaded=false;canManage=false;records=[];map=new Map();render();setStatus('Consultando eventos…');
  const dates=model.days(month).filter(Boolean);
  try{const data=await request('?'+new URLSearchParams({desde:dates[0],hasta:dates.at(-1)}),{signal:controller.signal});if(revision!==seq||!active)return;
   records=Array.isArray(data.data)?data.data:[];map=model.byDay(records);canManage=data.canManage===true;iconsAvailable=data.iconsAvailable===true;loaded=true;render();setStatus();}
  catch(err){if(revision===seq&&active&&err.name!=='AbortError'){setStatus('No se pudieron consultar los eventos guardados. Se muestra el horario habitual.',true);$('mcList').innerHTML='<p class="mc-empty" role="status">No se pudieron consultar las actividades. Usa Reintentar en el calendario.</p>';}}
 }
 function close(){if(saving)return;dialog.close();}
 function show(s){if(!model.valid(s)||saving)return;chosen=s;focusDate=s;$('mcDialogTitle').textContent=long(s);const rows=model.forDay(map,s);
  if(!rows.length&&admin()){edit(null);return;}
  body.innerHTML=rows.length?rows.map((r,i)=>'<article class="mc-event-detail"><span class="mc-list-icon '+(r.type==='basura'?'trash':'other')+'">'+icon(model.eventIcon(r))+'</span><div><span class="mc-eyebrow">'+esc(label[r.type]||'Evento')+'</span><h3>'+esc(r.title)+'</h3><p>'+icon('clock')+' '+esc(r.time?r.time+' h':'Todo el día')+'</p><p>'+icon('pin')+' '+esc(r.location||'Sin ubicación')+'</p><p class="mc-description">'+esc(r.description||'Sin descripción.')+'</p>'+(r.fixed?'<small>Horario recurrente habitual</small>':'')+(admin()?'<button type="button" class="mc-btn mc-secondary" data-edit="'+i+'">'+icon('edit')+' '+(r.fixed?'Editar esta fecha':'Editar evento')+'</button>':'')+'</div></article>').join(''):'<p class="mc-empty">No hay actividades programadas para este día.</p>';
  if(admin())body.insertAdjacentHTML('beforeend','<button type="button" class="mc-btn mc-primary mc-full" data-new>'+icon('plus')+' Agregar evento</button>');
  if(!dialog.open)dialog.showModal();
 }
 function edit(event){
  if(!admin())return;
  $('mcDialogTitle').textContent=event?'Editar evento':'Nuevo evento';
  const override=!!event?.fixed,existing=event&&!override,day=event?.date||chosen;
  const lock=override?' readonly':'';
  const selectedIcon=event?model.eventIcon(event):'calendar';
  const picker=iconsAvailable?'<fieldset class="mc-icon-field"><legend>Icono del evento</legend><p>Elige un símbolo para identificar la actividad en el calendario.</p><div class="mc-icon-picker">'+Object.entries(model.iconOptions).map(([key,name])=>'<label class="mc-icon-option"><input type="radio" name="icon" value="'+key+'" '+(key===selectedIcon?'checked':'')+'><span>'+icon(key)+'<small>'+esc(name)+'</small></span></label>').join('')+'</div></fieldset>':'<p class="mc-form-intro">Se utilizará el icono automático según el tipo de evento.</p>';
  body.innerHTML='<p class="mc-form-intro">'+(override?'Este ajuste se guarda solo para la fecha seleccionada. El horario recurrente no cambia.':'Completa los datos de la actividad de la comunidad.')+'</p><form id="mcForm"><label>Título del evento<input name="title" required maxlength="200" value="'+esc(event?.title||'')+'" placeholder="Ej. Asamblea vecinal"></label><div class="mc-form-grid"><label>Fecha<input name="date" type="date" required value="'+esc(day)+'"'+lock+'></label><label>Hora (opcional)<input name="time" type="time" value="'+esc(event?.time||'')+'"></label><label>Tipo<select name="type" '+(override?'disabled':'')+'>'+Object.entries(label).map(([k,v])=>'<option value="'+k+'" '+(k===(event?.type||'evento')?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Ubicación<input name="location" required maxlength="250" value="'+esc(event?.location||'')+'" placeholder="Área común"></label></div>'+picker+'<label>Descripción<textarea name="description" maxlength="5000" rows="3">'+esc(event?.description||'')+'</textarea></label><p class="mc-error" role="alert" data-note></p><div class="mc-form-actions">'+(existing?'<button type="button" class="mc-btn mc-danger" data-remove>'+(event.type==='basura'&&event.community?'Restaurar horario habitual':'Eliminar')+'</button>':'')+'<button type="button" class="mc-btn mc-secondary" data-back>Volver</button><button type="submit" class="mc-btn mc-primary">Guardar evento</button></div><div data-confirm hidden class="mc-confirm"><p>¿Confirmas '+(event?.type==='basura'&&event?.community?'restaurar el horario habitual para esta fecha?':'eliminar este evento?')+'</p><button type="button" class="mc-btn mc-secondary" data-cancel-delete>Cancelar</button> <button type="button" class="mc-btn mc-danger" data-confirm-delete>Confirmar</button></div></form>';
  if(!dialog.open)dialog.showModal();
  const form=$('mcForm'),note=form.querySelector('[data-note]');
  const radios=[...form.querySelectorAll('[name="icon"]')],type=form.elements.namedItem('type');
  function syncPicker(reset=false){
   if(!radios.length)return;
   const trash=type.value==='basura';
   if(reset||trash){const value=model.eventIcon({type:type.value});radios.forEach(r=>r.checked=r.value===value);}
   radios.forEach(r=>r.disabled=trash&&r.value!=='truck');
  }
  syncPicker();type.addEventListener('change',()=>syncPicker(true));
  function busy(v){saving=v;form.querySelectorAll('button').forEach(b=>b.disabled=v);$('mcClose').disabled=v;}
  async function mutate(method,path,payload,dateValue){if(!admin()||saving)return;busy(true);note.textContent='Guardando…';try{await request(path,{method,...(payload?{body:JSON.stringify(payload)}:{})});if(!active)return;busy(false);dialog.close();month=dateValue.slice(0,7);await load();if(active&&loaded){const target=grid.querySelector('[data-date="'+dateValue+'"]');target?.focus();setStatus('Calendario actualizado.');}}catch(err){if(active)note.textContent=err.message;}finally{busy(false);}}
  form.onsubmit=ev=>{ev.preventDefault();const p=Object.fromEntries(new FormData(form));if(override)p.type='basura';if(iconsAvailable&&p.type==='basura')p.icon='truck';if(!model.valid(p.date)||p.type==='basura'&&!model.trashDay(p.date)){note.textContent='La recolección se programa lunes, miércoles y viernes.';return;}mutate(existing?'PUT':'POST',existing?'/'+encodeURIComponent(event.id):'',p,p.date);};
  form.querySelector('[data-back]').onclick=()=>{if(!saving){if(!model.forDay(map,chosen).length)close();else show(chosen);}};
  if(existing){const confirmation=form.querySelector('[data-confirm]');form.querySelector('[data-remove]').onclick=()=>confirmation.hidden=false;form.querySelector('[data-cancel-delete]').onclick=()=>confirmation.hidden=true;form.querySelector('[data-confirm-delete]').onclick=()=>mutate('DELETE','/'+encodeURIComponent(event.id),null,event.date);}
 }
 grid.addEventListener('click',ev=>{const b=ev.target.closest('[data-date]');if(b)show(b.dataset.date);});
 $('mcList').addEventListener('click',ev=>{const b=ev.target.closest('[data-date]');if(b)show(b.dataset.date);});
 body.addEventListener('click',ev=>{const b=ev.target.closest('[data-edit],[data-new]');if(!b||!admin())return;if(b.hasAttribute('data-new'))edit(null);else{const r=model.forDay(map,chosen)[Number(b.dataset.edit)];if(r)edit(r);}});
 $('mcClose').onclick=close;dialog.addEventListener('cancel',ev=>{if(saving)ev.preventDefault();});dialog.addEventListener('close',()=>{body.replaceChildren();if(active&&focusDate)grid.querySelector('[data-date="'+focusDate+'"]')?.focus({preventScroll:true});});
 $('mcPrev').onclick=()=>{month=model.shift(month,-1);load();};$('mcNext').onclick=()=>{month=model.shift(month,1);load();};$('mcToday').onclick=()=>{month=model.today().slice(0,7);load();};$('mcRetry').onclick=load;
 function deactivate(){active=false;seq++;controller?.abort();loaded=false;canManage=false;if(dialog.open)dialog.close();records=[];map=new Map();}
 window.addEventListener('mj:shell-deactivated',deactivate);window.addEventListener('pagehide',deactivate);window.addEventListener('mj:shell-activated',ev=>{active=true;if(ev.detail?.fromCache)load();});window.addEventListener('pageshow',ev=>{if(ev.persisted){active=true;load();}});
 await load();
})();
