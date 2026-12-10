'use strict';
(()=>{
 if(window.top!==window||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return;
 const token=()=>localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
 const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const request=async(path,method='GET',body)=>{
  const r=await fetch(window.MJ_API_URL+'/push/'+path,{method,headers:{Authorization:'Bearer '+token(),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok)throw Error('No se pudo guardar la preferencia.');return r.json();
 };
 let reg,settings,button,status,busy=false,currentSubscription=null;
 const base64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
 async function desactivar(){
  const sub=await reg?.pushManager.getSubscription();
  if(sub){try{await request('suscripcion','DELETE',{endpoint:sub.endpoint});}finally{await sub.unsubscribe();}}
 }
 window.MJPushLogout=async()=>{try{await desactivar();}catch{}};
 async function pintar(){
  const sub=currentSubscription=await reg.pushManager.getSubscription();
  button.textContent=sub&&Notification.permission==='granted'?'Desactivar notificaciones':'Activar notificaciones';
  status.textContent=Notification.permission==='denied'?'Permite las notificaciones en los ajustes del dispositivo.':sub?'Recibe avisos y eventos aun con la app cerrada.':'Recibe los nuevos avisos y eventos en tu celular.';
  button.disabled=Notification.permission==='denied';
 }
 async function toggle(){
  if(busy)return;busy=true;
  try{
   const sub=currentSubscription;
   if(sub){await desactivar();}
   else{
    // Called directly by the user's tap, before another network request.
    const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
    if(permission!=='granted'){await pintar();return;}
    const next=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64(settings.publicKey)});
    try{await request('suscripcion','POST',next.toJSON());}catch(e){await next.unsubscribe();throw e;}
   }
   await pintar();
  }catch(e){status.textContent=e.message||'No se pudo cambiar la preferencia.';}
  finally{busy=false;}
 }
 async function init(){
  if(!(await window.MJAccessReady)||!token())return;
  if(/iPhone|iPad|iPod/i.test(navigator.userAgent)&&!installed())return;
  settings=await request('config');if(!settings.enabled)return;
  reg=await navigator.serviceWorker.register('push-sw.js');
  // ready resolves once the worker is active, including first-time installation.
  reg=await navigator.serviceWorker.ready;
  const sub=await reg.pushManager.getSubscription();
  if(sub&&Notification.permission==='granted')await request('suscripcion','POST',sub.toJSON());
  const dialog=document.createElement('div');dialog.className='mj-push-settings';dialog.hidden=true;
  const heading=document.createElement('strong');heading.textContent='Notificaciones de la comunidad';
  status=document.createElement('p');status.setAttribute('role','status');
  button=document.createElement('button');button.type='button';button.addEventListener('click',toggle);
  const close=document.createElement('button');close.type='button';close.textContent='Cerrar';close.className='mj-push-close';close.addEventListener('click',()=>{dialog.hidden=true;localStorage.setItem('mjPushPromptSeen','1');});
  dialog.append(heading,status,button,close);document.body.append(dialog);
  const open=async()=>{await pintar();dialog.hidden=false;};
  window.MJPushSettings=open;
  window.dispatchEvent(new Event('mj-push-ready'));
  if(!sub&&!localStorage.getItem('mjPushPromptSeen')&&Notification.permission!=='denied')await open();
 }
 init().catch(()=>{});
})();
