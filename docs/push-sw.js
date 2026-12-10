'use strict';
// Push only: deliberately no fetch handler, caching or offline interception.
self.addEventListener('push',event=>{
 event.waitUntil((async()=>{
  let p={};try{p=event.data?.json()||{};}catch{}
  const page=p.page==='calendario.html'?'calendario.html':'anuncios.html';
  const url=new URL('app.html?page='+page,self.registration.scope).href;
  await self.registration.showNotification(String(p.title||'Misión Jardines').slice(0,100),{
   body:String(p.body||'Hay novedades en tu comunidad.').slice(0,280),
   icon:new URL('assets/images/app-icon-192.png',self.registration.scope).href,
   tag:String(p.id||'mj-comunidad').slice(0,100),data:{url}
  });
 })());
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const url=new URL(event.notification.data?.url||'app.html',self.registration.scope);
  const base=new URL('app.html',self.registration.scope);
  if(url.origin!==base.origin||url.pathname!==base.pathname) return;
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const existing=windows.find(w=>new URL(w.url).pathname===base.pathname);
  if(existing){try{await existing.navigate(url.href);await existing.focus();return;}catch{}}
  await self.clients.openWindow(url.href);
 })());
});
