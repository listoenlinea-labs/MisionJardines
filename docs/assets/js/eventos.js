(() => {
'use strict';
const $=id=>document.getElementById(id),api=window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const last=()=>new Date(Date.parse(today()+'T12:00:00Z')+365*86400000).toISOString().slice(0,10);
const fmt=date=>new Intl.DateTimeFormat('es-MX',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
let month=today().slice(0,7),sequence=0,detailSequence=0,active=false;
const dialog=$('eventosDetail'),grid=$('eventosDays');
async function get(path){const res=await fetch(api+'/casa-club/eventos/'+path,{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!res.ok)throw Error();const data=await res.json();if(data.ok!==true)throw Error();return data;}
function setMonth(offset){if(!active)return;const [y,m]=month.split('-').map(Number),next=new Date(Date.UTC(y,m-1+offset,1)).toISOString().slice(0,7);if(next<today().slice(0,7)||next>last().slice(0,7))return;month=next;void load();}
function closeDetail(){++detailSequence;if(dialog.open)dialog.close();}
async function detail(date){const seq=++detailSequence;$('eventosDetailDate').textContent=fmt(date);$('eventosHouse').textContent='Consultando…';if(!dialog.open)dialog.showModal();try{const result=await get('fecha/'+encodeURIComponent(date));if(seq!==detailSequence||!dialog.open)return;const casa=result.data?.casa;$('eventosHouse').textContent=casa?.calle&&casa?.numero?casa.calle+' '+casa.numero:'Vivienda no disponible';}catch(_){if(seq===detailSequence&&dialog.open)$('eventosHouse').textContent='No se pudo consultar la vivienda. Intenta nuevamente.';}}
function paint(occupied,verified){const [y,m]=month.split('-').map(Number),offset=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7,days=new Date(Date.UTC(y,m,0)).getUTCDate();grid.replaceChildren();
 for(let i=0;i<offset;i++)grid.append(document.createElement('div'));
 for(let d=1;d<=days;d++){const date=month+'-'+String(d).padStart(2,'0'),status=occupied.get(date),past=date<today()||date>last(),busy=!past&&['APROBADA','PENDIENTE'].includes(status),type=past?'past':status==='APROBADA'?'booked':status==='PENDIENTE'?'waiting':verified?'available':'past';
 const b=document.createElement('button');b.type='button';b.className=type+(date===today()?' today':'');b.textContent=d;b.disabled=!busy;b.setAttribute('aria-label',fmt(date)+' · '+({past:'No disponible',booked:'Reservada',waiting:'En revisión',available:'Disponible'}[type]));if(date===today())b.setAttribute('aria-current','date');if(busy)b.addEventListener('click',()=>detail(date));grid.append(b);}
}
async function load(){const seq=++sequence;closeDetail();const [y,m]=month.split('-').map(Number),desde=month+'-01',hasta=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
 $('eventosMonth').textContent=new Intl.DateTimeFormat('es-MX',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(desde+'T12:00:00Z'));
 $('eventosPrev').disabled=month<=today().slice(0,7);$('eventosNext').disabled=month>=last().slice(0,7);
 $('eventosStatus').textContent='Consultando calendario…';$('eventosRetry').hidden=true;grid.setAttribute('aria-busy','true');paint(new Map(),false);
 try{const data=await get('fechas?desde='+desde+'&hasta='+hasta);if(seq!==sequence)return;if(!Array.isArray(data.ocupadas))throw Error();const verified=data.disponibilidadVerificada===true;const occupied=new Map(data.ocupadas.map(r=>[r.fecha,r.estatus]));paint(occupied,verified);$('eventosStatus').textContent=verified?'Selecciona una fecha reservada o en revisión para consultar su vivienda.':'Disponibilidad sin verificar. Se muestran las fechas ocupadas conocidas.';$('eventosRetry').hidden=verified;}
 catch(_){if(seq===sequence){paint(new Map(),false);$('eventosStatus').textContent='No se pudo consultar el calendario. Intenta nuevamente.';$('eventosRetry').hidden=false;}}
 finally{if(seq===sequence)grid.removeAttribute('aria-busy');}}
 $('eventosPrev').onclick=()=>setMonth(-1);$('eventosNext').onclick=()=>setMonth(1);$('eventosRetry').onclick=()=>load();$('eventosClose').onclick=closeDetail;dialog.addEventListener('close',()=>{++detailSequence;});window.addEventListener('pagehide',()=>{++sequence;closeDetail();});
 (async()=>{if(!token||!await window.MJAccessReady||!['SUPER_ADMIN','ADMINISTRADOR','SEGURIDAD'].includes(window.MJVerifiedRole))return;active=true;await load();})();
})();