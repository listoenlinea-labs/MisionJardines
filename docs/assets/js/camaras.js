(() => {
'use strict';
const API=window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
const $=id=>document.getElementById(id),grid=$('cameraGrid'),state=$('cameraState');
const iconCamera='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="13" height="11" rx="2"/><path d="m16 9 5-3v9l-5-3M8 16v4m-3 0h6"/></svg>';
const iconExpand='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/></svg>';
let channels=[],page=0,version=0,renderVersion=0,players=new Set(),ready=false;
async function api(path){const r=await fetch(API+path,{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!r.ok)throw Error('Acceso no autorizado o servicio no disponible.');return r.json();}
function visible(){try{return !document.hidden&&window.frameElement?.getAttribute('aria-hidden')!=='true';}catch(_){return !document.hidden;}}
function stop(){++renderVersion;for(const p of [...players])p.clear();}
function status(message,kind='pending'){state.textContent=message;state.dataset.kind=kind;}
function empty(message){$('cameraEmpty').textContent=message;$('cameraEmpty').hidden=!message;}
function render(){
 stop();grid.replaceChildren();const result=window.MJCameraCatalog.pagina(channels,$('cameraSearch').value,page);page=result.page;
 $('cameraPagination').hidden=!ready||!result.total;$('cameraPage').textContent=(page+1)+' / '+result.pages;$('cameraPrev').disabled=page===0;$('cameraNext').disabled=page+1>=result.pages;
 empty(ready&&!result.total?'No se encontraron cámaras.':'');
 const generation=renderVersion;
 for(const c of result.items){
  const card=document.createElement('article');card.className='camera-card';
  const screen=document.createElement('div');screen.className='camera-screen';
  const placeholder=document.createElement('div');placeholder.className='camera-placeholder';placeholder.innerHTML=iconCamera;
  const placeholderText=document.createElement('span');placeholderText.textContent=c.playable?'Video bajo demanda':'Pendiente de configuración';placeholder.append(placeholderText);
  const v=document.createElement('video');v.hidden=true;v.playsInline=true;v.muted=true;v.disablePictureInPicture=true;v.setAttribute('controlsList','nodownload');v.addEventListener('contextmenu',e=>e.preventDefault());screen.append(placeholder,v);
  const info=document.createElement('div');info.className='camera-info';const details=document.createElement('div');const name=document.createElement('strong');name.textContent=c.name;
  const msg=document.createElement('p');msg.textContent=c.playable?'Lista para visualizar':'Sin transmisión';details.append(name,msg);
  const actions=document.createElement('div');actions.className='camera-actions';
  const b=document.createElement('button');b.className='camera-action';b.type='button';b.textContent='Ver en vivo';b.disabled=!c.playable;
  const f=document.createElement('button');f.className='camera-action camera-expand';f.type='button';f.innerHTML=iconExpand;f.title='Ampliar';f.setAttribute('aria-label','Ampliar '+c.name);f.disabled=true;
  f.onclick=()=>{if(v.requestFullscreen)v.requestFullscreen().catch(()=>{});else v.webkitEnterFullscreen?.();};
  actions.append(b,f);info.append(details,actions);card.append(screen,info);grid.append(card);
  let player=null;
  function clear(){const old=player;player=null;if(old){players.delete(old);old.hls?.destroy();v.pause();v.removeAttribute('src');v.load();}v.hidden=true;placeholder.hidden=false;placeholderText.textContent=c.playable?'Video bajo demanda':'Pendiente de configuración';b.textContent='Ver en vivo';b.disabled=!c.playable;f.disabled=true;info.dataset.live='false';}
  function fail(message){clear();msg.textContent=message;}
  b.onclick=async()=>{
   if(!c.playable)return;
   if(player){clear();msg.textContent='Transmisión detenida';return;}
   b.disabled=true;msg.textContent='Conectando…';placeholderText.textContent='Conectando…';
   try{
    const fresh=await api('/camaras');
    if(generation!==renderVersion||!card.isConnected||!visible())return;
    const channel=fresh.channels?.find(x=>x.id===c.id);
    if(!fresh.configured||!channel?.playbackPath)throw Error();
    const url=new URL(channel.playbackPath,API).href;
    if(!url.startsWith(API.replace(/\/$/,'')+'/camaras/stream/'))throw Error();
    player={hls:null,clear};players.add(player);v.hidden=false;placeholder.hidden=true;
    if(v.canPlayType('application/vnd.apple.mpegurl'))v.src=url;
    else if(window.Hls?.isSupported()){const h=new Hls();player.hls=h;h.on(Hls.Events.ERROR,(_,data)=>{if(player?.hls===h&&data.fatal)fail('Video interrumpido. Reintenta.');});h.loadSource(url);h.attachMedia(v);}
    else throw Error();
    b.textContent='Detener';v.play().catch(()=>{if(player)msg.textContent='Iniciando video…';});
   }catch(_){if(generation===renderVersion)fail('No fue posible iniciar el video.');}
   finally{if(generation===renderVersion)b.disabled=!c.playable;}
  };
  v.addEventListener('playing',()=>{if(player){msg.textContent='En vivo';info.dataset.live='true';f.disabled=false;}});
  v.addEventListener('waiting',()=>{if(player){msg.textContent='Cargando video…';info.dataset.live='false';}});
  v.addEventListener('canplay',()=>{if(player)v.play().catch(()=>{});});
  v.addEventListener('error',()=>{if(player)fail('Video no disponible. Reintenta.');});
 }
}
async function load(){
 const n=++version;stop();ready=false;channels=[];grid.replaceChildren();empty('');$('cameraPagination').hidden=true;$('cameraSearch').disabled=true;$('cameraReload').disabled=true;$('cameraDiagnosticResult').hidden=true;status('Consultando cámaras…');
 try{
  if(!token||!await window.MJAccessReady)throw Error();
  const role=window.MJVerifiedRole;if(!['SUPER_ADMIN','ADMINISTRADOR','SEGURIDAD'].includes(role))throw Error();
  $('cameraDiagnostic').hidden=role==='SEGURIDAD';
  const data=await api('/camaras');if(n!==version)return;
  if(data.ok!==true||!Array.isArray(data.channels)||typeof data.configured!=='boolean')throw Error();
  channels=window.MJCameraCatalog.catalogo(data);ready=true;$('cameraSearch').disabled=false;
  if(channels.some(c=>c.reference))status('Pendiente de configuración. Las tarjetas muestran el catálogo de referencia; los canales reales se cargarán al configurar el sistema.');
  else if(!data.configured)status('Cámaras pendientes de configuración. Contacta a Administración.');
  else status('Selecciona hasta cuatro cámaras para ver en vivo.','ready');
  render();
 }catch(_){if(n===version){status('No fue posible consultar las cámaras. Verifica tu acceso o vuelve a intentar.','error');empty('No hay cámaras disponibles en este momento.');}}
 finally{if(n===version)$('cameraReload').disabled=false;}
}
$('cameraSearch').oninput=()=>{page=0;render();};$('cameraPrev').onclick=()=>{page--;render();};$('cameraNext').onclick=()=>{page++;render();};$('cameraReload').onclick=load;
$('cameraDiagnostic').onclick=async()=>{const b=$('cameraDiagnostic'),result=$('cameraDiagnosticResult');b.disabled=true;result.hidden=false;result.textContent='Consultando diagnóstico…';try{const d=await api('/camaras/diagnostico');result.textContent=d.message||'Diagnóstico no disponible.';}catch(_){result.textContent='No se pudo consultar el diagnóstico.';}finally{b.disabled=false;}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)render();});window.addEventListener('pagehide',stop);
try{if(window.frameElement)new MutationObserver(()=>{if(!visible())render();}).observe(window.frameElement,{attributes:true,attributeFilter:['aria-hidden']});}catch(_){}
load();
})();