// Reservación guiada: el servidor conserva todas las validaciones y el estado.
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const months=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const shift=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
export function exactDate(value){
 const q=normalize(value);let y,m,d;
 // No interpretar automáticamente dos fechas en una misma frase.
 const all=q.match(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/. -]\d{1,2}[/. -]\d{4}|\d{1,2} de [a-z]+ de(?:l)? \d{4})\b/g)||[];
 if(all.length!==1)return null;
 const iso=q.match(/\b(\d{4})-(\d{2})-(\d{2})\b/),num=q.match(/\b(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})\b/),words=q.match(/\b(\d{1,2}) de ([a-z]+) de(?:l)? (\d{4})\b/);
 if(iso)[,y,m,d]=iso;else if(num)[,d,m,y]=num;else if(words){[,d,m,y]=words;m=months.indexOf(m)+1;}else return null;
 const date=String(y)+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
 const instant=new Date(date+'T12:00:00Z');
 return Number.isNaN(instant.getTime())||instant.toISOString().slice(0,10)!==date?null:date;
}
export function availability(response,date){
 if(!response||response.ok!==true||response.disponibilidadVerificada!==true||!Array.isArray(response.ocupadas))return 'unknown';
 return response.ocupadas.some(row=>row.fecha===date)?'occupied':'free';
}
const fmt=date=>new Intl.DateTimeFormat('es-MX',{timeZone:'UTC',dateStyle:'full'}).format(new Date(date+'T12:00:00Z'));
const money=value=>Number(value).toLocaleString('es-MX',{style:'currency',currency:'MXN'});
const admins=['ADMINISTRADOR','SUPER_ADMIN'];
const apiBase=()=>window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
function node(tag,text){const el=document.createElement(tag);if(text!=null)el.textContent=text;return el;}
function button(text,fn){const b=node('button',text);b.type='button';b.addEventListener('click',fn);return b;}
function session(){
 const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
 if(!token)throw Error('Inicia sesión para reservar.');
 const casa=sessionStorage.getItem('mjCasaSeleccionada')||'';
 return {token,casa};
}
async function api(path,identity,body){
 const headers={Authorization:'Bearer '+identity.token,...(identity.casa?{'X-Casa-Id':identity.casa}:{}),...(body?{'Content-Type':'application/json'}:{})};
 const r=await fetch(apiBase()+path,{method:body?'POST':'GET',headers,cache:'no-store',...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});
 const data=await r.json().catch(()=>({}));
 if(!r.ok||!data.ok)throw Object.assign(Error(data.message||'No se pudo completar la consulta.'),{code:data.codigo,action:data.accion});
 return data;
}
export function createBookingFlow({append,close,role,allowed,backdrop}){
 let active=false,busy=false,generation=0,dialog=null,writing=false;
 function reset(){active=false;generation++;if(dialog&&!writing)dialog.close();busy=false;}
 function canUse(){return allowed().includes('casa-club.html')&&['CONDOMINO',...admins].includes(role());}
 function isIntent(q){return /\b(reservar|reservacion|reservaciones|apartar|apartado|reserva)\b/.test(normalize(q))&&/\b(casa club|salon)\b/.test(normalize(q));}
 function say(msg,actions=[]){append(msg,false,actions);}
 async function handle(value){
  if(!active&&!isIntent(value))return false;
  if(!canUse()){reset();say('Tu perfil no tiene permiso para reservar Casa Club.');return true;}
  if(/^(cancelar|reiniciar|otra cosa|empezar de nuevo)$/.test(normalize(value))&&!writing){reset();say('Solicitud cancelada. No se apartó ninguna fecha.');return true;}
  if(busy||writing){say('Hay una solicitud en proceso.');return true;}
  active=true;
  const date=exactDate(value);
  if(!date){say('¿Qué fecha exacta buscas? Escribe día, mes y año (DD/MM/AAAA), por favor. No seleccionaré un viernes sin confirmar la fecha.');return true;}
  const now=today();
  if(date<=now||date>shift(now,365)){say('Elige una fecha entre mañana y los próximos 365 días.');return true;}
  busy=true;const request=++generation;say('Voy a revisar la disponibilidad para '+fmt(date)+'…');
  try{
   const identity=session();
   const result=await api('/casa-club/fechas?desde='+date+'&hasta='+date,identity);
   if(request!==generation||backdrop.hidden)return true;
   const status=availability(result,date);
   if(status==='unknown'){say('No pude verificar la disponibilidad de Casa Club. No reservaré sin confirmarla. Escribe la fecha nuevamente para reintentar.');return true;}
   if(status==='occupied'){say('Esa fecha ya está reservada o en revisión. ¿Qué otra fecha exacta buscas?');return true;}
   const profile=(await api('/auth/perfil',identity)).usuario;
   if(request!==generation||backdrop.hidden)return true;
   const verifiedRole=profile?.rol?.nombre||profile?.rol;
   if(!['CONDOMINO',...admins].includes(verifiedRole))throw Error('Tu perfil no tiene permiso para reservar.');
   if(!admins.includes(verifiedRole)&&!profile.casa)throw Error('Selecciona una vivienda vinculada en el menú antes de reservar.');
   say('¡Está disponible! Completa los datos de la solicitud, lee y acepta el reglamento. La fecha aún no está apartada.');
   openForm(date,identity,profile,admins.includes(verifiedRole),request);
  }catch(e){if(request===generation)say(e.message+' Puedes escribir otra fecha o volver a intentarlo.');}
  finally{if(request===generation)busy=false;}
  return true;
 }
 function openForm(date,identity,profile,isAdmin,request){
  const modal=node('dialog');dialog=modal;
  modal.setAttribute('aria-label','Reservación de Casa Club');
  modal.style.cssText='width:min(640px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);padding:0;border:1px solid #e8d9c7;border-radius:20px;background:#fffdfb;color:#273649;box-shadow:0 20px 80px #0004;font:15px/1.5 system-ui,sans-serif;overflow:auto';
  const style=node('style');style.textContent='.mj-booking{padding:18px;display:grid;gap:12px}.mj-booking[hidden]{display:none!important}.mj-booking h2,.mj-booking p{margin:0}.mj-booking label{display:grid;gap:4px;font-weight:600;font-size:13px}.mj-booking input,.mj-booking select{width:100%;padding:10px;border:1px solid #d6dde4;border-radius:10px;background:white;color:#273649;font:16px system-ui}.mj-booking button{padding:12px;border:1px solid #e7c8aa;border-radius:12px;background:#fff1df;color:#8a440c;font:600 14px system-ui;cursor:pointer}.mj-booking button:disabled{opacity:.45;cursor:default}.mj-booking .primary{background:#ad590c;color:white}.mj-booking .rules{height:min(48dvh,360px);overflow:auto;overscroll-behavior:contain;border:1px solid #e5e0d9;border-radius:12px;background:white;padding:14px}.mj-booking .error{color:#a42828}.mj-booking .actions{display:flex;gap:8px;flex-wrap:wrap}.mj-booking .actions button{flex:1}';
  modal.append(style);
  const form=node('form');form.className='mj-booking';const status=node('p');status.setAttribute('role','alert');status.className='error';
  const heading=node('h2','Reservar Casa Club');form.append(heading,node('p',fmt(date)));
  const values={};
  function field(key,title,type='text',initial='',max=180){
   const label=node('label',title),input=node('input');input.type=type;input.required=true;input.maxLength=max;input.value=initial;input.autocomplete='off';label.append(input);form.append(label);values[key]=input;return input;
  }
  function select(key,title,options){
   const label=node('label',title),el=node('select');el.required=true;
   for(const [value,text] of [['','Selecciona una opción'],...options]){const option=node('option',text);option.value=value;el.append(option);}
   label.append(el);form.append(label);values[key]=el;return el;
  }
  if(isAdmin){
   const street=select('calle','Calle de la vivienda',[]),number=select('numero','Número de casa',[]);street.disabled=number.disabled=true;
   function options(el,items){el.replaceChildren();for(const value of ['',...items]){const o=node('option',value||'Selecciona una opción');o.value=value;el.append(o);}}
   let addressGeneration=0;
   api('/casa-club/publico/domicilios',identity).then(d=>{if(modal.open){options(street,d.opciones);street.disabled=false;}}).catch(e=>{status.textContent=e.message;});
   street.addEventListener('change',async()=>{const id=++addressGeneration;options(number,[]);number.disabled=true;if(!street.value)return;try{const d=await api('/casa-club/publico/domicilios?calle='+encodeURIComponent(street.value),identity);if(id===addressGeneration&&modal.open){options(number,d.opciones);number.disabled=false;}}catch(e){status.textContent=e.message;}});
  }else form.append(node('p','Vivienda: '+(profile.casa.calleCorrecta||profile.casa.calle)+' · '+profile.casa.numero));
  field('solicitante','Nombre de quien solicita','text',isAdmin?'':[profile.nombre,profile.apellidoPaterno,profile.apellidoMaterno].filter(Boolean).join(' '));
  const phone=field('telefono','Teléfono de contacto','tel',isAdmin?'':profile.telefono||'',25);phone.pattern='[0-9 +()\\-]{10,25}';
  field('correo','Correo para las instrucciones de pago','email',isAdmin?'':profile.correo||'',150);
  select('propietario','¿El solicitante es propietario?',[['SI','Sí, propietario'],['NO','No, residente o inquilino']]);
  field('motivo','Motivo del evento','text','',200);
  const next=node('button','Continuar al reglamento');next.type='submit';next.className='primary';
  form.append(status,next,button('Cancelar',()=>modal.close()));
  modal.append(form);document.body.append(modal);
  modal.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Tab'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))e.stopPropagation();});
  modal.addEventListener('cancel',e=>{if(writing)e.preventDefault();});
  modal.addEventListener('close',()=>{modal.remove();if(dialog===modal)dialog=null;});
  modal.showModal();
  form.addEventListener('submit',async event=>{
   event.preventDefault();if(writing||!form.reportValidity())return;
   if(isAdmin&&(!values.calle.value||!values.numero.value)){status.textContent='Selecciona una vivienda del padrón.';return;}
   if(!/^(?:52)?\d{10}$/.test(phone.value.replace(/[\s()+-]/g,''))){status.textContent='Escribe un teléfono mexicano válido de 10 dígitos.';return;}
   next.disabled=true;status.textContent='';
   const payload={fecha:date,...Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v.value.trim()])),propietario:values.propietario.value==='SI',...(!isAdmin?{casaId:profile.casa.id}:{})};
   try{
    const response=await fetch('reglamento-casa-club.html',{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('No se pudo cargar el reglamento.');
    const article=new DOMParser().parseFromString(await response.text(),'text/html').querySelector('#reglamentoContenido');
    if(!article||!article.textContent.trim())throw Error('El reglamento completo no está disponible.');
    if(!modal.open||request!==generation)return;
    const rules=node('section');rules.className='mj-booking';
    const reading=node('div');reading.className='rules';reading.tabIndex=0;reading.setAttribute('aria-label','Reglamento completo de Casa Club');reading.append(article);
    const hint=node('p','Desplázate hasta el final para habilitar la aceptación.');hint.setAttribute('role','status');
    let failed=false;
    const confirm=button('He leído, acepto y solicito la reserva',async()=>{
     if(confirm.disabled||writing||request!==generation)return;
     writing=true;confirm.disabled=true;back.disabled=true;hint.textContent='Registrando solicitud. No cierres esta ventana…';
     try{
      const result=await api('/casa-club/reservas/asistente',identity,{...payload,aceptaReglamento:true});
      if(result.data?.estatus!=='PENDIENTE')throw Error('No se pudo confirmar el estado de la solicitud.');
      const data=result.data,p=data.pago||{};
      active=false;modal.close();
      window.dispatchEvent(new CustomEvent('mj:club-reservation-created',{detail:{fecha:date}}));
      const message='Solicitud '+(p.folio||'CC-'+data.id)+' registrada. La fecha '+fmt(date)+' quedó en amarillo (en revisión), no está pagada ni confirmada.'+
       (Number.isFinite(Number(p.monto))?' Total: '+money(p.monto)+'.':'')+
       (p.fechaLimitePago?' Fecha límite: '+p.fechaLimitePago+' a las 23:59, hora de Guadalajara.':'')+
       (data.notificaciones?.correo===true?' Revisa tu correo para las instrucciones y el enlace privado.':' No se confirmó el envío del correo. Puedes usar el enlace de pago o consultar a Administración.')+
       ' Puedes pagar en efectivo con Administración o realizar la transferencia y subir tu comprobante.';
      const actions=[];
      if(typeof p.enlaceCarga==='string'&&/^https:\/\/listoenlinea-labs\.github\.io\/MisionJardines\/casa-club\.html#comprobante=\d+\.[0-9a-f]{64}$/.test(p.enlaceCarga))
       actions.push({label:'Ir a instrucciones y subir comprobante',target:p.enlaceCarga});
      actions.push({label:'Ver calendario de Casa Club',target:'casa-club.html'});
      say(message,actions);
     }catch(e){
      hint.textContent=e.message+(e.action?' '+e.action:'')+' Si hubo un problema de conexión, consulta el calendario y tu correo antes de volver a enviar.';
      // No reintentar una escritura incierta automáticamente.
      failed=true;back.disabled=false;back.textContent='Cerrar y revisar solicitud';confirm.disabled=true;
      say('No pude confirmar una nueva solicitud. Revisa Casa Club o el correo antes de intentar de nuevo.',[{label:'Abrir Casa Club',target:'casa-club.html'}]);
     }finally{writing=false;}
    });
    confirm.className='primary';confirm.disabled=true;
    const back=button('Volver a los datos',()=>{if(failed){modal.close();return;}rules.remove();form.hidden=false;next.disabled=false;});
    const check=()=>{if(writing||failed)return;const end=reading.scrollTop+reading.clientHeight>=reading.scrollHeight-12;confirm.disabled=!end;hint.textContent=end?'Confirma que has leído y aceptas todas las disposiciones.':'Desplázate hasta el final para habilitar la aceptación.';};
    rules.append(node('h2','Reglamento de Casa Club'),node('p','Debes leer y aceptar el reglamento completo para apartar la fecha en revisión.'),reading,hint,confirm,back);
    form.hidden=true;modal.append(rules);reading.addEventListener('scroll',check,{passive:true});requestAnimationFrame(check);
   }catch(e){status.textContent=e.message+' No se puede reservar sin leerlo.';next.disabled=false;}
  });
 }
 return {handle,reset};
}
