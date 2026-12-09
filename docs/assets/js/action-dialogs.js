/* Misión Jardines: diálogos de acción compartidos. No sustituye las APIs nativas. */
(()=>{
 'use strict';
 if(window.MJDialogs)return;
 const actions={
  payment:['¿Registrar pago?','Registrar pago','warning'],
  contribution:['¿Registrar abono?','Registrar abono','warning'],
  abonoAdeudo:['Abono con adeudo','Continuar','warning'],
  noFee:['¿Marcar como no aplica?','Confirmar cambio','warning'],
  fee:['¿Actualizar cuota?','Actualizar cuota','warning'],
  send:['¿Enviar recibo?','Enviar recibo','info'],
  sendMany:['¿Enviar recibos?','Enviar recibos','info'],
  annul:['¿Anular movimiento?','Anular movimiento','danger'],
  adjust:['¿Confirmar ajuste?','Aplicar ajuste','warning'],
  delete:['¿Eliminar registro?','Eliminar','danger'],
  deleteExpense:['¿Eliminar egreso?','Eliminar egreso','danger'],
  generate:['¿Generar mensualidades?','Generar mensualidades','warning'],
  register:['¿Registrar movimiento?','Registrar','warning'],
  save:['¿Guardar cambios?','Guardar cambios','info'],
  create:['¿Crear proyecto?','Crear proyecto','warning'],
  status:['¿Cambiar estado?','Actualizar estado','warning'],
  group:['¿Agrupar egresos?','Agrupar egresos','warning'],
  exclude:['¿Excluir del plan?','Excluir egreso','warning'],
  deletePre:['¿Borrar prerregistro?','Borrar prerregistro','danger'],
  deleteNotice:['¿Eliminar aviso?','Eliminar aviso','danger'],
  cancelBooking:['¿Cancelar reserva?','Cancelar reserva','danger'],
  approveBooking:['¿Aprobar reserva?','Aprobar reserva','info'],
  rejectBooking:['¿Rechazar reserva?','Rechazar reserva','danger'],
  releaseBooking:['¿Liberar fecha?','Liberar fecha','danger'],
  deleteBooking:['¿Eliminar reserva?','Eliminar reserva','danger'],
  saveReceipt:['¿Guardar recibo?','Guardar recibo','info'],
  deleteReceipt:['¿Eliminar recibo?','Eliminar recibo','danger'],
  revoke:['¿Revocar acceso?','Revocar acceso','danger'],
  revokeAgain:['¿Confirmar revocación?','Revocar definitivamente','danger'],
  verifyHouse:['¿Confirmar vivienda?','Vincular vivienda','warning'],
  rejectAccount:['¿Rechazar solicitud?','Rechazar solicitud','danger'],
  adminRole:['¿Asignar rol de administrador?','Asignar rol','warning'],
  approveAccount:['¿Aprobar solicitud?','Aprobar solicitud','info'],
  block:['¿Bloquear acceso?','Bloquear','warning'],
  activate:['¿Habilitar acceso?','Habilitar','info'],
  deleteControl:['¿Eliminar control?','Eliminar control','danger'],
  addTag:['¿Agregar TAG?','Agregar TAG','warning'],
  deleteTag:['¿Eliminar TAG?','Eliminar TAG','danger'],
  import:['¿Importar registros?','Importar','warning'],
  importHistory:['¿Preparar históricos?','Preparar históricos','warning'],
  deleteEvent:['¿Eliminar evento?','Eliminar evento','danger'],
  deleteFee:['¿Eliminar cuota?','Eliminar cuota','danger'],
  deleteReport:['¿Eliminar reporte?','Eliminar reporte','danger'],
  exit:['¿Registrar salida?','Registrar salida','info'],
  entry:['¿Registrar entrada?','Registrar entrada','info'],
  cancelVisit:['¿Cancelar autorización?','Cancelar autorización','danger'],
  deleteVisit:['¿Eliminar visita?','Eliminar visita','danger'],
  link:['¿Actualizar vinculación?','Actualizar vinculación','warning']
 };
 const inputs={
  annulCode:['Confirmar anulación','Escribe ANULAR','Anular movimiento','danger'],
  amount:['Importe del movimiento','Importe en pesos','Continuar','warning'],
  reason:['Motivo de cancelación','Motivo','Continuar','warning'],
  removalReason:['Motivo del retiro','Motivo','Continuar','warning'],
  proof:['Seleccionar comprobante','Número de comprobante','Descargar','info'],
  method:['Forma de pago','Forma de pago','Continuar','info'],
  reference:['Referencia del pago','Referencia','Continuar','info']
 };
 const notices={info:['Información','info'],warning:['Revisa esta información','warning'],error:['No se pudo completar la operación','danger'],success:['Operación completada','success']};
 let ui=null,pending=null,paused=false,drainScheduled=false;
 const noticeQueue=[];
 const resultForCancel=mode=>mode==='input'?null:false;
 function make(){
  if(ui)return ui;
  const dlg=document.createElement('dialog');dlg.id='mjActionDialog';dlg.className='mj-action-dialog';dlg.setAttribute('aria-labelledby','mjActionTitle');dlg.setAttribute('aria-describedby','mjActionMessage');dlg.setAttribute('aria-modal','true');dlg.setAttribute('role','dialog');
  // Solo estructura constante: títulos, datos de residentes y mensajes se asignan con textContent.
  dlg.innerHTML='<div class="mj-action-inner"><button type="button" class="mj-action-close" data-mj-unified-modal-close="1" aria-label="Cerrar confirmación">×</button><span class="mj-action-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path class="mj-action-symbol" d="M12 8v4m0 4h.01"/></svg></span><h2 id="mjActionTitle"></h2><p id="mjActionMessage"></p><form class="mj-action-form"><label class="mj-action-field" hidden><span></span><input type="text" autocomplete="off" /></label><div class="mj-action-buttons"><button type="button" class="mj-action-cancel">Cancelar</button><button type="submit" class="mj-action-accept"></button></div></form></div>';
  const backdrop=document.createElement('div');backdrop.className='mj-action-fallback-backdrop';backdrop.hidden=true;backdrop.setAttribute('aria-hidden','true');
  document.body.append(backdrop,dlg);
  const $=s=>dlg.querySelector(s);
  ui={dlg,backdrop,title:$('#mjActionTitle'),message:$('#mjActionMessage'),symbol:$('.mj-action-symbol'),field:$('.mj-action-field'),label:$('.mj-action-field span'),input:$('.mj-action-field input'),form:$('.mj-action-form'),cancel:$('.mj-action-cancel'),accept:$('.mj-action-accept'),close:$('.mj-action-close')};
  ui.form.addEventListener('submit',e=>{e.preventDefault();if(!pending)return;finish(pending.mode==='input'?ui.input.value:true);});
  ui.cancel.addEventListener('click',cancel);ui.close.addEventListener('click',cancel);
  dlg.addEventListener('cancel',e=>{e.preventDefault();cancel();});
  dlg.addEventListener('close',()=>{if(pending&&!dlg.hasAttribute('open'))cancel();});
  return ui;
 }
 function finish(value){
  if(!pending)return;
  const p=pending;pending=null;
  const {dlg,backdrop,input}=ui;
  if(dlg.hasAttribute('open')){if(p.native&&dlg.open)dlg.close();else dlg.removeAttribute('open');}
  backdrop.hidden=true;dlg.classList.remove('mj-action-fallback');
  for(const node of p.inerted||[])node.inert=false;
  input.value='';ui.message.textContent='';ui.title.textContent='';
  if(p.opener?.isConnected&&!p.opener.disabled)try{p.opener.focus({preventScroll:true});}catch{}
  p.resolve(value);
  scheduleNotices();
 }
 function scheduleNotices(){
  if(drainScheduled||paused||pending||!noticeQueue.length||window.MJSectionActive===false)return;
  drainScheduled=true;
  setTimeout(()=>{
   drainScheduled=false;
   if(paused||pending||!noticeQueue.length||window.MJSectionActive===false)return;
   const item=noticeQueue.shift();
   show('notice',item.key,item.message).then(item.resolve);
  },0);
 }
 function enqueueNotice(key,message){
  if(!document.body)return Promise.resolve(false);
  return new Promise(resolve=>{noticeQueue.push({key,message:String(message??''),resolve});scheduleNotices();});
 }
 function cancel(){if(pending)finish(resultForCancel(pending.mode));}
 function show(mode,key,message,initial=''){
  // Ignore competing actions; never silently approve a second mutation.
  if(pending||paused||!document.body||window.MJSectionActive===false)return Promise.resolve(resultForCancel(mode));
  const u=make(),cfg=mode==='input'?(inputs[key]||['Completar datos','Valor','Continuar','info']):mode==='notice'?(notices[key]||notices.info):(actions[key]||['¿Confirmar acción?','Confirmar','info']);
  const title=cfg[0],action=mode==='input'?cfg[2]:mode==='notice'?'Entendido':cfg[1],kind=mode==='input'?cfg[3]:mode==='notice'?cfg[1]:cfg[2];
  u.title.textContent=title;u.message.textContent=String(message??'').replace(/\\n/g,'\n');u.dlg.dataset.kind=kind;
  u.symbol.setAttribute('d',kind==='success'?'m8 12 3 3 5-6':kind==='info'?'M12 11v5m0-8h.01':'M12 8v4m0 4h.01');
  u.field.hidden=mode!=='input';u.input.disabled=mode!=='input';u.input.value=mode==='input'?String(initial??''):'';
  u.input.inputMode=key==='amount'||key==='proof'?'decimal':'text';u.label.textContent=mode==='input'?cfg[1]:'';
  u.cancel.hidden=mode==='notice';u.accept.textContent=action;
  return new Promise(resolve=>{
   pending={mode,key,message,resolve,opener:document.activeElement,native:false,inerted:[]};
   try{
    if(typeof u.dlg.showModal==='function'){u.dlg.showModal();pending.native=true;}
    else{
     u.dlg.classList.add('mj-action-fallback');u.backdrop.hidden=false;u.dlg.setAttribute('open','');
     if('inert' in u.dlg)for(const node of document.body.children){if(node!==u.dlg&&node!==u.backdrop&&!node.inert){node.inert=true;pending.inerted.push(node);}}
    }
    (mode==='input'?u.input:mode==='notice'?u.accept:u.cancel).focus({preventScroll:true});
    if(mode==='input')u.input.select();
   }catch{finish(resultForCancel(mode));}
  });
 }
 // Interceptar Escape antes de los manejadores de los modales subyacentes.
 window.addEventListener('keydown',e=>{
  if(!pending)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();}
  else if(e.key==='Tab'){
   const controls=[ui.close,ui.input,ui.cancel,ui.accept].filter(x=>!x.disabled&&!x.hidden&&!x.closest('[hidden]'));
   const first=controls[0],last=controls[controls.length-1];
   if(e.shiftKey&&(document.activeElement===first||!ui.dlg.contains(document.activeElement))){e.preventDefault();first&&last.focus();}
   else if(!e.shiftKey&&(document.activeElement===last||!ui.dlg.contains(document.activeElement))){e.preventDefault();first?.focus();}
  }
 },true);
 window.addEventListener('pagehide',()=>{paused=true;cancel();while(noticeQueue.length)noticeQueue.shift().resolve(false);});
 window.addEventListener('pageshow',()=>{paused=false;scheduleNotices();});
 window.addEventListener('mj:shell-deactivated',()=>{
  paused=true;
  if(pending?.mode==='notice'){
   const old=pending;
   noticeQueue.unshift({key:old.key,message:old.message,resolve:old.resolve});
   old.resolve=()=>{};
  }
  cancel();
 });
 window.addEventListener('mj:shell-activated',()=>{paused=false;scheduleNotices();});
 window.MJDialogs=Object.freeze({
  ask:(key,message)=>show('ask',key,message),
  input:(key,message,initial)=>show('input',key,message,initial),
  notice:(key,message)=>pending||paused||noticeQueue.length||window.MJSectionActive===false?enqueueNotice(key,message):show('notice',key,message),
  isOpen:()=>Boolean(pending)
 });
})();
