(function(){
 'use strict';
 const $=id=>document.getElementById(id),modal=$('houseHistoryModal'),open=$('houseHistoryOpen');
 let user;
 try{user=JSON.parse(localStorage.getItem('misionJardinesUsuario')||sessionStorage.getItem('misionJardinesUsuario')||'{}');}catch(_){return;}
 if(!modal||!open||!['SUPER_ADMIN','ADMINISTRADOR'].includes(user?.rol?.nombre||user?.rol))return;
 const API=window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
 const headers=()=>({Authorization:'Bearer '+(localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken'))});
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const money=v=>Number(v||0).toLocaleString('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:2});
 const mobile=matchMedia('(max-width:700px)');
 let catalog=[],records=[],casaId='',page=1,revision=0,docRevision=0,docUrl=null,catalogRevision=0;
 const lov=window.MJHouseHistoryLov;
 const dropdowns=[];
 if(lov){
  for(const id of ['houseHistorySelect','houseHistoryState']){
   dropdowns.push(lov.crear($(id),$(id+'Lov'),$(id+'Label'),modal,()=>dropdowns.forEach(d=>d.close())));
  }
 }
 function syncLov(){dropdowns.forEach(d=>d.sync());}
 function closeLov(){dropdowns.forEach(d=>d.close());}
 async function request(path){
  const res=await fetch(API+'/pagos/historial-viviendas'+path,{headers:headers(),cache:'no-store'});
  if(!res.ok){let msg='No se pudo consultar la información.';try{msg=(await res.json()).message||msg;}catch(_){}throw Error(msg);}
  return res;
 }
 async function json(path){const j=await (await request(path)).json();if(!j.ok)throw Error(j.message||'Consulta no disponible.');return j.data;}
 function choices(){
  const q=norm($('houseHistorySearch').value).split(/\s+/).filter(Boolean);
  const selected=$('houseHistorySelect').value;
  const matches=catalog.filter(c=>q.every(t=>norm(c.calle+' '+c.numero+' '+(c.nombre||'')).includes(t)));
  $('houseHistorySelect').innerHTML='<option value="">Selecciona una vivienda</option>'+matches.map(c=>'<option value="'+Number(c.id)+'">'+esc(c.calle+' '+c.numero+(c.nombre?' · '+c.nombre:''))+'</option>').join('');
  if(matches.some(c=>String(c.id)===selected))$('houseHistorySelect').value=selected;
  else if(matches.length===1){$('houseHistorySelect').value=String(matches[0].id);void loadHouse();}
  else if(casaId){void loadHouse();}
  syncLov();
 }
 function closeDoc(){
  docRevision++;if(docUrl)URL.revokeObjectURL(docUrl);docUrl=null;
  $('houseHistoryImage').removeAttribute('src');$('houseHistoryImage').hidden=true;
  $('houseHistoryDownload').removeAttribute('href');$('houseHistoryDownload').hidden=true;
  $('houseHistoryDocument').hidden=true;
 }
 function summary(){
  const metrics=[['Registros',records.length],['Pagados',records.filter(p=>p.estatus==='VALIDADO').length],['En revisión',records.filter(p=>p.estatus==='PENDIENTE_VALIDACION').length],['Con alerta',records.filter(p=>p.posiblesDuplicados?.length).length]];
  $('houseHistorySummary').innerHTML=metrics.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+v+'</strong></div>').join('');
  $('houseHistorySummary').hidden=!casaId;
 }
 function card(p){
  const state={VALIDADO:['Pagado','paid'],PENDIENTE_VALIDACION:['En revisión','pending'],RECHAZADO:['Rechazado','failed']}[p.estatus]||['Sin estado','pending'];
  const tipo={MANTENIMIENTO:'Mantenimiento',EXTRAORDINARIO:'Cuota extraordinaria',CASA_CLUB:'Casa Club'}[p.tipoPago]||p.tipoPago;
  const id=Number(p.id),valid=Number.isSafeInteger(id)&&id!==0;
  const actions=valid?'<div class="house-history-actions">'+(p.tieneComprobante?'<button class="house-history-trigger" type="button" data-house-doc="comprobante" data-id="'+id+'">Ver comprobante original</button>':'<small>Sin comprobante bancario adjunto</small>')+'<button class="house-history-trigger" type="button" data-house-doc="recibo" data-id="'+id+'">'+(p.estatus==='VALIDADO'?'Recibo PDF':'Acuse PDF')+'</button></div>':'';
  const alerts=p.posiblesDuplicados||[];
  return '<article class="house-history-record"><div class="house-history-record-head"><div><strong>'+esc(p.folio)+'</strong><small>'+esc(p.fechaOperacion)+' · '+esc(tipo)+'</small></div><b>'+esc(money(p.monto))+'</b></div>'+
   '<div class="house-history-record-meta"><span class="history-status '+state[1]+'">'+state[0]+'</span><span>'+esc(p.fuente==='ADMINISTRACION'?'Registro administrativo':p.conciliado?'Pagos · conciliado por Administración':'Enviado desde Pagos')+'</span><span>· '+esc(p.formaPago)+'</span></div>'+
   '<p>'+esc(p.concepto||tipo)+(p.depositoTotal!=null?' · Depósito completo: '+esc(money(p.depositoTotal)):'')+'</p>'+
   (alerts.length?'<details class="house-history-warning"><summary>Posible duplicado · '+alerts.length+'</summary><ul>'+alerts.map(a=>'<li>'+esc(a.folio)+' — '+esc(a.motivo)+'</li>').join('')+'</ul><small>Es una alerta, no una confirmación de cobro duplicado.</small></details>':'')+
   (p.diagnostico?'<details class="history-diagnosis"><summary>Motivo de revisión</summary><p>'+esc(p.diagnostico)+'</p></details>':'')+actions+'</article>';
 }
 function render(){
  const state=$('houseHistoryState').value;
  const rows=records.filter(p=>!state||(state==='duplicados'?p.posiblesDuplicados?.length:p.estatus===state));
  const size=mobile.matches?3:6,max=Math.max(1,Math.ceil(rows.length/size));page=Math.max(1,Math.min(page,max));
  $('houseHistoryList').innerHTML=rows.slice((page-1)*size,page*size).map(card).join('');
  $('houseHistoryPager').hidden=rows.length<=size;
  $('houseHistoryPage').textContent='Página '+page+' de '+max;
  $('houseHistoryPrev').disabled=page<=1;$('houseHistoryNext').disabled=page>=max;
  if(casaId)$('houseHistoryStatus').textContent=rows.length+' registro(s) · '+(rows.length?'Ordenados por fecha':'Sin registros para este filtro');
 }
 async function loadHouse(){
  const id=$('houseHistorySelect').value,rev=++revision;
  casaId=id;records=[];page=1;closeDoc();summary();$('houseHistoryList').innerHTML='';$('houseHistoryPager').hidden=true;
  $('houseHistoryRefresh').disabled=!id;
  if(!id){$('houseHistoryStatus').textContent='Selecciona una vivienda.';return;}
  $('houseHistoryStatus').textContent='Consultando historial…';
  try{
   const d=await json('/'+encodeURIComponent(id));if(rev!==revision||!modal.open)return;
   records=Array.isArray(d.registros)?d.registros:[];summary();render();
  }catch(e){if(rev===revision)$('houseHistoryStatus').textContent=e.message;}
 }
 async function documentFor(id,type){
  closeDoc();const rev=docRevision,house=casaId;
  $('houseHistoryDocument').hidden=false;$('houseHistoryDocTitle').textContent=type==='comprobante'?'Comprobante original':'Documento PDF';
  $('houseHistoryDocStatus').textContent='Cargando documento…';
  try{
   let blob,filename;
   const path='/'+encodeURIComponent(house)+'/'+encodeURIComponent(id)+'/'+type;
   if(type==='comprobante'){
    const d=await json(path),value=String(d.comprobanteData||'');
    const m=value.match(/^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/i);
    if(!m)throw Error('El formato original no está disponible para vista segura.');
    const mime=m[1].toLowerCase(),bin=atob(m[2]),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
    blob=new Blob([bytes],{type:mime==='image/jpg'?'image/jpeg':mime});
    filename='Comprobante-'+id+(mime==='application/pdf'?'.pdf':mime.includes('png')?'.png':mime.includes('webp')?'.webp':'.jpg');
   }else{blob=await (await request(path)).blob();filename='Recibo-'+id+'.pdf';if(blob.type!=='application/pdf')throw Error('No se recibió un PDF válido.');}
   if(rev!==docRevision||house!==casaId||!modal.open)return;
   docUrl=URL.createObjectURL(blob);
   const link=$('houseHistoryDownload');link.href=docUrl;link.download=filename;link.hidden=false;
   if(blob.type.startsWith('image/')){$('houseHistoryImage').src=docUrl;$('houseHistoryImage').hidden=false;}
   $('houseHistoryDocStatus').textContent=blob.type==='application/pdf'?'PDF disponible para descargar.':'Imagen original · puedes descargarla para ampliarla.';
   $('houseHistoryDocument').scrollIntoView({block:'nearest'});
  }catch(e){if(rev===docRevision)$('houseHistoryDocStatus').textContent=e.message;}
 }
 open.addEventListener('click',async()=>{
  if(modal.open)return;
  modal.showModal();
  // Do not open the virtual keyboard automatically on phones: keep the
  // dialog centered and let the user choose search or the select.
  if(!mobile.matches)$('houseHistorySearch').focus({preventScroll:true});
  const rev=++catalogRevision;
  if(catalog.length){choices();return;}
  $('houseHistoryStatus').textContent='Cargando viviendas…';
  try{const rows=await json('');if(rev!==catalogRevision||!modal.open)return;catalog=lov?lov.ordenar(rows):rows;choices();if(!casaId)$('houseHistoryStatus').textContent='Selecciona una vivienda.';}catch(e){if(rev===catalogRevision)$('houseHistoryStatus').textContent=e.message;}
 });
 $('houseHistoryClose').addEventListener('click',()=>modal.close());
 modal.addEventListener('close',()=>{revision++;catalogRevision++;closeLov();closeDoc();records=[];casaId='';$('houseHistorySearch').value='';$('houseHistorySelect').value='';$('houseHistoryState').value='';syncLov();$('houseHistoryList').innerHTML='';$('houseHistoryPager').hidden=true;$('houseHistorySummary').hidden=true;$('houseHistoryRefresh').disabled=true;$('houseHistoryStatus').textContent='Selecciona una vivienda.';});
 $('houseHistorySearch').addEventListener('input',choices);
 $('houseHistorySelect').addEventListener('change',loadHouse);
 $('houseHistoryRefresh').addEventListener('click',loadHouse);
 $('houseHistoryState').addEventListener('change',()=>{page=1;closeDoc();render();});
 $('houseHistoryPrev').addEventListener('click',()=>{page--;closeDoc();render();});
 $('houseHistoryNext').addEventListener('click',()=>{page++;closeDoc();render();});
 mobile.addEventListener?.('change',()=>{page=1;render();});
 $('houseHistoryList').addEventListener('click',event=>{const b=event.target.closest('[data-house-doc]');if(b&&casaId)void documentFor(Number(b.dataset.id),b.dataset.houseDoc);});
 $('houseHistoryDocClose').addEventListener('click',closeDoc);
})();
