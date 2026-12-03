(() => {
'use strict';
const $=id=>document.getElementById(id),api=window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const last=()=>new Date(Date.parse(today()+'T12:00:00Z')+365*86400000).toISOString().slice(0,10);
const fmt=date=>new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
let month=today().slice(0,7),sequence=0,detailSequence=0,active=false,wasVisible=false;
const dialog=$('eventosDetail'),grid=$('eventosDays');
// Disponibilidad: exactamente la misma fuente pública y sin credenciales que Casa Club.
async function get(path,privado=false){
 const res=await fetch(api+'/casa-club/'+path,{...(privado?{headers:{Authorization:'Bearer '+token}}:{}),cache:'no-store'});
 if(!res.ok)throw Object.assign(Error('Consulta fallida'),{status:res.status});
 const data=await res.json();if(data.ok!==true)throw Error('Respuesta inválida');return data;
}
function errorConsulta(err){
 if(err?.status===401||err?.status===403)return 'Sesión o permisos no válidos. Vuelve a iniciar sesión.';
 if(err?.status===404)return 'La ruta de consulta no está disponible. Administración debe revisar el despliegue.';
 if(err?.status===429)return 'Demasiadas consultas. Intenta nuevamente en unos minutos.';
 if(err?.status>=500)return 'El servidor no pudo completar la consulta. Intenta nuevamente.';
 return 'No se pudo consultar el calendario. Verifica la conexión e intenta nuevamente.';
}
function visible(){
 if(document.hidden||window.MJSectionActive===false)return false;
 try{return window.frameElement?.getAttribute('aria-hidden')!=='true';}catch(_){return true;}
}
function syncVisibility(force=false){
 if(!active)return;
 const now=visible();
 if(!now){if(wasVisible){++sequence;closeDetail();}wasVisible=false;return;}
 if(!wasVisible||force){wasVisible=true;void load();}
}
function setMonth(offset){if(!active)return;const [y,m]=month.split('-').map(Number),next=new Date(Date.UTC(y,m-1+offset,1)).toISOString().slice(0,7);if(next<today().slice(0,7)||next>last().slice(0,7))return;month=next;void load();}
function closeDetail(){++detailSequence;if(dialog.open)dialog.close();}
async function detail(date){const seq=++detailSequence;$('eventosDetailDate').textContent=fmt(date);$('eventosHouse').textContent='Consultando…';if(!dialog.open)dialog.showModal();try{const result=await get('eventos/fecha/'+encodeURIComponent(date),true);if(seq!==detailSequence||!dialog.open)return;const casa=result.data?.casa;$('eventosHouse').textContent=casa?.calle&&casa?.numero?casa.calle+' '+casa.numero:'Vivienda no disponible';}catch(_){if(seq===detailSequence&&dialog.open)$('eventosHouse').textContent='No se pudo consultar la vivienda. Intenta nuevamente.';}}
function paint(occupied,verified){const [y,m]=month.split('-').map(Number),offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7,days=new Date(Date.UTC(y,m,0)).getUTCDate();grid.replaceChildren();
 for(let i=0;i<offset;i++)grid.append(document.createElement('div'));
 for(let d=1;d<=days;d++){const date=month+'-'+String(d).padStart(2,'0'),status=occupied.get(date),past=date<today()||date>last(),busy=!past&&['APROBADA','PENDIENTE'].includes(status),type=past?'past':status==='APROBADA'?'booked':status==='PENDIENTE'?'waiting':verified?'available':'past';
 const b=document.createElement('button');b.type='button';b.className=type+(date===today()?' today':'');b.textContent=d;b.disabled=!busy;b.setAttribute('aria-label',fmt(date)+' · '+({past:'No disponible',booked:'Reservada',waiting:'En revisión',available:'Disponible'}[type]));if(date===today())b.setAttribute('aria-current','date');if(busy)b.addEventListener('click',()=>detail(date));grid.append(b);}
}
async function load(){const seq=++sequence;closeDetail();const [y,m]=month.split('-').map(Number),desde=month+'-01',hasta=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
 $('eventosMonth').textContent=new Intl.DateTimeFormat('es-MX',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(desde+'T12:00:00Z'));
 $('eventosPrev').disabled=month<=today().slice(0,7);$('eventosNext').disabled=month>=last().slice(0,7);
 $('eventosStatus').textContent='Consultando calendario…';$('eventosRetry').hidden=true;grid.setAttribute('aria-busy','true');paint(new Map(),false);
 try{const data=await get('publico/fechas?desde='+desde+'&hasta='+hasta);if(seq!==sequence)return;if(!Array.isArray(data.ocupadas))throw Error();const verified=data.disponibilidadVerificada!==false;const occupied=new Map(data.ocupadas.map(r=>[r.fecha,r.estatus]));paint(occupied,verified);$('eventosStatus').textContent=verified?'Selecciona una fecha reservada o en revisión para consultar su vivienda.':'Disponibilidad sin verificar. Se muestran las fechas ocupadas conocidas.';$('eventosRetry').hidden=verified;}
 catch(err){if(seq===sequence){paint(new Map(),false);$('eventosStatus').textContent=errorConsulta(err);$('eventosRetry').hidden=false;}}
 finally{if(seq===sequence)grid.removeAttribute('aria-busy');}}
 $('eventosPrev').onclick=()=>setMonth(-1);$('eventosNext').onclick=()=>setMonth(1);$('eventosRetry').onclick=()=>load();$('eventosClose').onclick=closeDetail;dialog.addEventListener('close',()=>{++detailSequence;});window.addEventListener('pagehide',()=>{++sequence;wasVisible=false;closeDetail();});
 window.addEventListener('mj:shell-activated',e=>syncVisibility(e.detail?.fromCache===true));
 window.addEventListener('mj:shell-deactivated',()=>syncVisibility());
 document.addEventListener('visibilitychange',()=>syncVisibility());
 window.addEventListener('pageshow',e=>syncVisibility(e.persisted===true));
 (async()=>{if(!token||!await window.MJAccessReady||!['SUPER_ADMIN','ADMINISTRADOR','SEGURIDAD'].includes(window.MJVerifiedRole))return;active=true;syncVisibility();})();
})();