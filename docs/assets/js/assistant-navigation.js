function createEngine(){
  const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/due[;:ñ]o/g,'dueno').replace(/\b(?:av|avenida)\.?\s+/g,'').replace(/[^a-z0-9.]+/g,' ').trim();
  const streets=['valle de mexico','guadalajara','atotonilco','magnolias','gardenias','jardines','lirios','rosas'];
  function address(text){
    const q=normalize(text), hits=[];
    for(const street of streets){
      const re=new RegExp('\\b'+street+'\\s+(?:numero\\s+)?(\\d{1,5}(?:\\.\\d{1,2})?)(?=\\s|$|[.])','g');
      for(const m of q.matchAll(re))hits.push({street,number:m[1]});
      const reverse=new RegExp('(?:^|\\s)(\\d{1,5})\\s+'+street+'(?:\\s|$)','g');
      for(const m of q.matchAll(reverse))hits.push({street,number:m[1]});
    }
    const unique=[...new Map(hits.map(a=>[a.street+' '+a.number,a])).values()];
    return unique.length===1?unique[0]:null;
  }
  const catalog=[
    {id:'owner',page:'bases_datos.html',label:'Editar propietario',admin:true,house:true,field:'propietario'},
    {id:'tenant',page:'bases_datos.html',label:'Editar inquilino',admin:true,house:true,field:'inquilino'},
    {id:'contact',page:'bases_datos.html',label:'Editar contacto del residente',admin:true,house:true,field:'contacto'},
    {id:'residents',page:'bases_datos.html',label:'Residentes',re:/\b(residentes?|padron|condominos?|propietarios?|inquilinos?|duenos?)\b/},
    {id:'phone',page:'conmutador.html',label:'Conmutador',re:/\b(conmutador|llamadas?|caseta|interfon|interfono)\b/},
    {id:'tags',page:'zkteco.html',label:'ZKTeco',re:/\b(tags?|zkteco|controles?|portones?|tarjetas de acceso|vigencias?)\b/},
    {id:'events',page:'eventos.html',label:'Eventos',re:/\b(eventos|ocupacion del salon)\b/},
    {id:'club',page:'casa-club.html',label:'Casa Club',re:/\b(casa club|reservar|reservaciones?|apart(ar|ado)|salon)\b/},
    {id:'visits',page:'visitas.html',label:'Visitas',re:/\b(visitas?|visitantes?|invitados?|invitaciones?)\b/},
    {id:'finance',page:'analisis-cuotas.html',label:'Análisis de cuotas',re:/\b(analisis|morosos?|deudores?|adeudos?|debe[n]?|recaudamos|recaudacion|ingresos?|egresos?|gastos?|finanzas|balance|saldo|extraordinarias?)\b/},
    {id:'payments',page:'pagos.html',label:'Pagos',re:/\b(pagos?|pagar|abonos?|abonar|depositos?|depositar|recibos?|comprobantes?|transferencias?|cuotas?|mantenimiento)\b/},
    {id:'accounts',page:'verificacion-cuentas.html',label:'Verificación de cuentas',re:/\b(verificacion|verificar|aprobar cuenta|cuentas pendientes|permisos|roles|usuarios?)\b/},
    {id:'auto',page:'auto-users.html',label:'Auto-users',re:/\b(auto users|prerregistros?|invitacion de cuenta)\b/},
    {id:'notice',page:'anuncios.html',label:'Avisos',re:/\b(avisos?|anuncios?|publicar)\b/},
    {id:'calendar',page:'calendario.html',label:'Calendario',re:/\b(calendario|asambleas?|agenda)\b/},
    {id:'directory',page:'directorio.html',label:'Directorio',re:/\b(directorio|proveedores?)\b/},
    {id:'report',page:'reportes.html',label:'Reportes',re:/\b(reportes?|informes?|incidentes?)\b/},
    {id:'security',page:'seguridad.html',label:'Seguridad',re:/\b(seguridad|placas?|accesos?|vigilancia)\b/},
    {id:'infra',page:'infraestructura.html',label:'Infraestructura',re:/\b(infraestructura|servidor|conexion|bitacora)\b/},
    {id:'houses',page:'viviendas.html',label:'Mis viviendas',re:/\b(mis viviendas|mis casas)\b/},
    {id:'map',page:'mapa.html',label:'Mapa',re:/\b(mapa|domicilio|ubicacion|calle|vivienda|casa)\b/},
    {id:'home',page:'index.html',label:'Inicio',re:/\b(inicio|tablero|dashboard)\b/}
  ];
  const byId=id=>catalog.find(r=>r.id===id);
  function respond(raw,state={},allowed=[],role=''){
    const q=normalize(String(raw).slice(0,500));
    const available=r=>r&&allowed.includes(r.page)&&(!r.admin||['ADMINISTRADOR','SUPER_ADMIN'].includes(role));
    const answer=(message,next={},actions=[])=>({message,state:next,actions});
    const make=(r,a)=>{
      if(!available(r))return answer('Tu perfil no tiene acceso a esa operación. Puedes pedirme otra sección.');
      if(r.house&&!a)return answer('¿De qué vivienda? Escribe la calle y el número, por ejemplo Gardenias 12.',{pending:r.id});
      let target=r.page;
      if(a&&r.house)target+='?calle='+encodeURIComponent(a.street)+'&numero='+encodeURIComponent(a.number)+'&asistente='+r.field;
      if(a&&r.id==='residents')target+='?buscar='+encodeURIComponent(a.street+' '+a.number);
      if(a&&r.id==='map')target+='?calle='+encodeURIComponent(a.street)+'&numero='+encodeURIComponent(a.number);
      return answer(r.house?'Te llevo a la ficha de '+a.street+' '+a.number+'. Revisa la información y guarda los cambios tú mismo.':'Puedes continuar en '+r.label+'.',{},[{label:r.label,target}]);
    };
    if(!q)return answer('Escribe qué necesitas hacer.',state);
    if(/^(cancelar|reiniciar|empezar de nuevo|otra cosa)$/.test(q))return answer('De acuerdo. ¿En qué más te ayudo?');
    const a=address(q);
    const edit=/\b(cambiar|cambio|editar|edito|modificar|actualizar|corregir|reemplazar|nuevo|nueva|poner|sustituir)\b/.test(q);
    const owner=/\b(dueno|propietario|titular|condomino|duenos|propietarios)\b/.test(q);
    const tenant=/\b(inquilino|arrendatario|rentero|inquilinos)\b/.test(q);
    const contact=/\b(telefono|celular|correo|contacto|email)\b/.test(q);
    if(state.pending==='name'&&!(owner||tenant||contact)){
      if(!edit&&!catalog.some(r=>r.re?.test(q)))return answer('¿Quieres editar al propietario, al inquilino o el contacto?',{pending:'name',address:a||state.address});
    }
    if((edit||state.pending==='name')&&!/\b(conmutador|tag|zkteco|cuenta de usuario|permiso|rol)\b/.test(q)){
      if(contact&&!owner&&!tenant)return make(byId('contact'),a||state.address);
      if(owner&&tenant)return answer('¿Quieres editar al propietario o al inquilino?',{pending:'name',address:a||state.address});
      if(tenant)return make(byId('tenant'),a||state.address);
      if(owner)return make(byId('owner'),a||state.address);
      if(/\bnombre\b/.test(q))return answer('¿Quieres cambiar el nombre del propietario o del inquilino?',{pending:'name',address:a});
    }
    const pending=byId(state.pending);
    if(pending?.house&&a&&!edit)return make(pending,a);
    // Intenciones específicas antes de palabras genéricas como "casa" o "cuota".
    const matches=catalog.filter(r=>r.re?.test(q));
    const found=matches.find(r=>!['map','home','residents','payments'].includes(r.id))||matches[0];
    if(found){
      if(found.id==='events'&&/\b(casa club|reservar|reservacion)\b/.test(q)&&available(byId('club')))return make(byId('club'),a);
      if(found.id==='finance'&&!available(found)&&available(byId('payments')))return answer('Tu perfil puede consultar pagos desde Pagos.',{},[{label:'Pagos',target:'pagos.html'}]);
      return make(found,a);
    }
    if(a&&available(byId('residents')))return make(byId('residents'),a);
    if(pending?.house)return answer('Necesito la calle y el número exactos. Puedes escribir «cancelar» para empezar otra consulta.',state);
    return answer('No identifiqué esa solicitud. Puedes describir la acción con más detalle o usar la búsqueda de registros.',{},[]);
  }
  return {normalize,address,respond};
}

const engine=createEngine();
export const respond=engine.respond;
export const address=engine.address;
export function mount({backdrop,input,inputWrap,results,links,role,close,icon,mobile,onSearchMode,onAssistantMode}){
  const panel=backdrop.querySelector('.mj-search-panel'),head=panel.querySelector('.mj-search-head'),foot=panel.querySelector('.mj-search-foot');
  const style=document.createElement('style');
  style.textContent=`
  #mjGlobalSearchDialog .mj-assistant-tabs{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;margin:0 20px 9px;padding:4px;background:#f1f2f4;border:1px solid #e9eaed;border-radius:14px}
  #mjGlobalSearchDialog .mj-assistant-tabs button{position:static;display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;min-height:36px;padding:6px 3px;border:0;border-radius:10px;background:transparent;box-shadow:none;color:#647286;font:600 12px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
  #mjGlobalSearchDialog .mj-assistant-tabs button svg{width:15px;height:15px}
  #mjGlobalSearchDialog .mj-assistant-tabs button[aria-pressed=true]{background:#fff;color:#a44d09;box-shadow:0 2px 6px #26334712}
  #mjGlobalSearchDialog .mj-assistant{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
  #mjGlobalSearchDialog .mj-assistant-scroll{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 20px 18px}
  #mjGlobalSearchDialog .mj-assistant-welcome{padding:17px;border:1px solid #f3dfc9;border-radius:19px;background:linear-gradient(135deg,#fff4e5,#fffdf9);margin-bottom:17px}
  #mjGlobalSearchDialog .mj-assistant-welcome small{color:#975012;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}
  #mjGlobalSearchDialog .mj-assistant-welcome strong{display:block;margin:5px 0;font-size:21px;letter-spacing:-.04em;line-height:1.2}
  #mjGlobalSearchDialog .mj-assistant-welcome p{margin:6px 0 0;color:#647286;font-size:13px}
  #mjGlobalSearchDialog .mj-assistant-label{margin:0 0 9px;color:#657386;font-size:12px;font-weight:650}
  #mjGlobalSearchDialog .mj-assistant-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  #mjGlobalSearchDialog .mj-assistant-chips button{position:static;display:flex;align-items:center;gap:8px;text-align:left;min-width:0;min-height:54px;padding:8px;border:1px solid #e8e9ed;border-radius:13px;background:#fff;color:#253347;box-shadow:none;font:600 12px/1.35 system-ui,sans-serif;cursor:pointer}
  #mjGlobalSearchDialog .mj-assistant-chips button:hover{border-color:#edc6a1;background:#fff8ef}
  #mjGlobalSearchDialog .mj-assistant-chip-icon{display:grid;place-items:center;width:31px;height:31px;flex:none;border-radius:10px;background:#fff0df;color:#a9510b}
  #mjGlobalSearchDialog .mj-assistant-chip-icon svg{width:17px;height:17px}
  #mjGlobalSearchDialog .mj-assistant-chip-copy{flex:1;min-width:0;overflow-wrap:anywhere}
  #mjGlobalSearchDialog .mj-assistant-chip-copy small{display:block;font:400 10px/1.3 system-ui,sans-serif;color:#657386;margin-top:3px}
  #mjGlobalSearchDialog .mj-assistant-log{display:flex;flex-direction:column;gap:12px}
  #mjGlobalSearchDialog .mj-assistant-msg{align-self:flex-start;max-width:93%;min-width:0;padding:12px 14px;background:#f1f4f7;color:#273649;border-radius:5px 17px 17px 17px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
  #mjGlobalSearchDialog .mj-assistant-msg.user{align-self:flex-end;background:#ffedd9;color:#60360e;border-radius:17px 5px 17px 17px}
  #mjGlobalSearchDialog .mj-assistant-author{display:block;font-size:10px;font-weight:700;color:#657386;margin-bottom:5px;letter-spacing:.025em}
  #mjGlobalSearchDialog .mj-assistant-action{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding:12px;border:1px solid #f0c79e;border-radius:12px;background:#fff;color:#96480c;font-weight:700;text-decoration:none}
  #mjGlobalSearchDialog .mj-assistant-action svg{width:17px;height:17px}
  #mjGlobalSearchDialog .mj-assistant-composer{flex:none;padding:11px 20px 13px;background:#fffdfb;border-top:1px solid #eeebe7}
  #mjGlobalSearchDialog .mj-assistant-form{display:flex;align-items:flex-end;gap:8px;padding:6px;border:1px solid #dfe3e8;border-radius:17px;background:#fff}
  #mjGlobalSearchDialog .mj-assistant-form:focus-within{border-color:#e2a05c;box-shadow:0 0 0 3px #f7e4d0}
  #mjGlobalSearchDialog .mj-assistant-form textarea{flex:1;min-width:0;width:100%;height:44px;min-height:44px;max-height:80px;resize:none;overflow:auto;border:0!important;outline:0!important;box-shadow:none!important;padding:10px 6px;font:16px/1.4 system-ui,sans-serif;color:#172033;background:transparent}
  #mjGlobalSearchDialog .mj-assistant-form button{position:static;display:grid;place-items:center;flex:none;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border:0;border-radius:13px;background:#b75a0a;color:white;box-shadow:none;cursor:pointer}
  #mjGlobalSearchDialog .mj-assistant-form button:disabled{opacity:.45;cursor:default}
  #mjGlobalSearchDialog .mj-assistant-hint{color:#657386;font-size:10px;text-align:center;margin:8px 0 0}
  #mjGlobalSearchDialog .mj-assistant-quick{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 20px 20px}
  #mjGlobalSearchDialog .mj-assistant-quick .mj-assistant-chips{grid-template-columns:1fr}
  @media(max-width:820px){#mjGlobalSearchDialog .mj-assistant-tabs{margin:0 12px 6px}#mjGlobalSearchDialog .mj-assistant-tabs button{font-size:11px}#mjGlobalSearchDialog .mj-assistant-scroll,#mjGlobalSearchDialog .mj-assistant-quick{padding:9px 12px 14px}#mjGlobalSearchDialog .mj-assistant-composer{padding:9px 12px 10px}#mjGlobalSearchDialog .mj-assistant-welcome{padding:14px}#mjGlobalSearchDialog .mj-assistant-welcome strong{font-size:19px}}
  #mjGlobalSearchDialog.mj-search-compact .mj-assistant-tabs{margin-bottom:3px}#mjGlobalSearchDialog.mj-search-compact .mj-assistant-tabs button{min-height:29px}#mjGlobalSearchDialog.mj-search-compact .mj-assistant-welcome{padding:9px;margin-bottom:8px}#mjGlobalSearchDialog.mj-search-compact .mj-assistant-welcome p,#mjGlobalSearchDialog.mj-search-compact .mj-assistant-hint{display:none}#mjGlobalSearchDialog.mj-search-compact .mj-assistant-composer{padding:6px 10px}#mjGlobalSearchDialog.mj-search-compact .mj-assistant-scroll{padding:5px 10px}
  @media(max-width:350px){#mjGlobalSearchDialog .mj-assistant-tabs button svg{display:none}#mjGlobalSearchDialog .mj-assistant-chips{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);
  const tabs=document.createElement('div');tabs.className='mj-assistant-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Modo de navegación');
  tabs.innerHTML='<button type="button" aria-pressed="true">'+icon('spark')+'Asistente</button><button type="button" aria-pressed="false">'+icon('search')+'Buscar</button><button type="button" aria-pressed="false">'+icon('arrow')+'Acciones rápidas</button>';
  const section=document.createElement('div');section.className='mj-assistant';
  section.innerHTML='<div class="mj-assistant-scroll"><div class="mj-assistant-start"><div class="mj-assistant-welcome"><small>Tu guía en Misión Jardines</small><strong>¿Qué necesitas hacer hoy?</strong><p>Escribe lo que buscas y te llevo a la sección correcta.</p></div><p class="mj-assistant-label">Sugerencias para comenzar</p><div class="mj-assistant-chips"></div></div><div class="mj-assistant-log" role="log" aria-live="polite" aria-relevant="additions"></div></div><div class="mj-assistant-composer"><form class="mj-assistant-form"><textarea rows="1" maxlength="500" aria-label="Escribe tu solicitud" placeholder="¿Qué necesitas hacer?" enterkeyhint="send" required></textarea><button type="submit" aria-label="Enviar mensaje" disabled>'+icon('arrow')+'</button></form><p class="mj-assistant-hint">Navegación guiada · Tú confirmas los cambios.</p></div>';
  const quick=document.createElement('div');quick.className='mj-assistant-quick';quick.hidden=true;
  quick.innerHTML='<p class="mj-assistant-label">Elige una acción para comenzar</p><div class="mj-assistant-chips"></div>';
  head.after(tabs,section,quick);
  const [assistantTab,searchTab,quickTab]=tabs.querySelectorAll('button'),log=section.querySelector('.mj-assistant-log'),scroll=section.querySelector('.mj-assistant-scroll'),start=section.querySelector('.mj-assistant-start'),chips=start.querySelector('.mj-assistant-chips'),quickChips=quick.querySelector('.mj-assistant-chips'),field=section.querySelector('textarea'),form=section.querySelector('form'),sendButton=form.querySelector('button');
  let state={},activeMode='assistant',booking=null,bookingLoading=false,bookingGeneration=0;
  function syncComposer(){sendButton.disabled=!field.value.trim();field.style.height='44px';field.style.height=Math.min(80,Math.max(44,field.scrollHeight))+'px';}
  function append(message,user=false,actions=[]){
    const bubble=document.createElement('div');bubble.className='mj-assistant-msg'+(user?' user':'');
    if(!user){const author=document.createElement('span');author.className='mj-assistant-author';author.textContent='Asistente Listo';bubble.append(author);}
    const copy=document.createElement('div');copy.textContent=message;bubble.append(copy);
    for(const action of actions){
      const link=document.createElement('a');link.className='mj-assistant-action';link.href=action.target;
      const title=document.createElement('span');title.textContent=action.label;link.append(title);link.insertAdjacentHTML('beforeend',icon('arrow'));
      link.addEventListener('click',()=>close());bubble.appendChild(link);
    }
    log.appendChild(bubble);
    while(log.children.length>30)log.firstElementChild.remove();
    scroll.scrollTop=scroll.scrollHeight;
  }
  async function send(value){
    const q=String(value).trim().slice(0,500);if(!q||bookingLoading)return;
    field.value='';syncComposer();start.hidden=true;append(q,true);
    if(mobile()&&document.activeElement===field)field.blur();
    const request=bookingGeneration;
    try{
      if(!booking&&/\b(reservar|reservacion|reservaciones|apartar|apartado|reserva)\b/.test(engine.normalize(q))&&/\b(casa club|salon)\b/.test(engine.normalize(q))){
        bookingLoading=true;
        const module=await import('./assistant-casa-club.js?v=20261211');
        if(request!==bookingGeneration||backdrop.hidden)return;
        booking=module.createBookingFlow({append,close,role,allowed:()=>links().map(l=>l.href),backdrop});
      }
      if(booking&&await booking.handle(q))return;
      if(request!==bookingGeneration||backdrop.hidden)return;
    }catch(e){
      if(request===bookingGeneration)append('No pude abrir el asistente de reservas. Puedes continuar en Casa Club.',false,links().some(l=>l.href==='casa-club.html')?[{label:'Casa Club',target:'casa-club.html'}]:[]);
      return;
    }finally{if(request===bookingGeneration)bookingLoading=false;}
    const response=engine.respond(q,state,links().map(l=>l.href),role());state=response.state;append(response.message,false,response.actions);
    if(mobile()&&document.activeElement===field)field.blur();
    if(!mobile())field.focus({preventScroll:true});
  }
  form.addEventListener('submit',e=>{e.preventDefault();send(field.value);});
  field.addEventListener('input',syncComposer);
  field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(field.value);}});
  function mode(next,focus=true){
    activeMode=next;assistantTab.setAttribute('aria-pressed',String(next==='assistant'));searchTab.setAttribute('aria-pressed',String(next==='search'));quickTab.setAttribute('aria-pressed',String(next==='quick'));
    section.hidden=next!=='assistant';quick.hidden=next!=='quick';inputWrap.hidden=next!=='search';results.hidden=next!=='search';foot.hidden=next!=='search';
    if(next==='search'){onSearchMode();if(focus&&!mobile())input.focus({preventScroll:true});}
    else{onAssistantMode();if(next==='assistant'&&focus&&!mobile())field.focus({preventScroll:true});}
  }
  assistantTab.onclick=()=>mode('assistant');searchTab.onclick=()=>mode('search');quickTab.onclick=()=>mode('quick');
  const examples=[
    ['bases_datos.html','Cambiar propietario','Editar datos de una vivienda','people',true],
    ['pagos.html','Registrar pago','Depósitos y comprobantes','wallet'],
    ['analisis-cuotas.html','Consultar adeudos','Cuotas pendientes','chart'],
    ['casa-club.html','Reservar Casa Club','Fechas disponibles','calendar'],
    ['visitas.html','Registrar visita','Control de visitantes','people'],
    ['zkteco.html','Bloquear TAG','Gestión de acceso','shield',true],
    ['conmutador.html','Abrir conmutador','Contactos y llamadas','phone'],
    ['anuncios.html','Publicar aviso','Comunicación vecinal','notice',true]
  ];
  function fill(target,visible){
    target.replaceChildren();
    for(const [page,example,detail,symbol,admin] of examples){
      if(!visible.includes(page)||admin&&!['ADMINISTRADOR','SUPER_ADMIN'].includes(role()))continue;
      const b=document.createElement('button');b.type='button';
      const mark=document.createElement('span');mark.className='mj-assistant-chip-icon';mark.innerHTML=icon(symbol);
      const copy=document.createElement('span');copy.className='mj-assistant-chip-copy';copy.textContent=example;
      const sub=document.createElement('small');sub.textContent=detail;copy.append(sub);b.append(mark,copy);
      b.onclick=()=>{state={};booking?.reset();mode('assistant',false);send(example);};target.appendChild(b);
    }
  }
  function reset(value=''){
    bookingGeneration++;bookingLoading=false;booking?.reset();booking=null;state={};log.replaceChildren();start.hidden=false;field.value=value;
    const visible=links().map(l=>l.href);fill(chips,visible);fill(quickChips,visible);
    syncComposer();mode('assistant',false);scroll.scrollTop=0;
  }
  return {reset,focus:()=>{if(activeMode==='assistant')field.focus({preventScroll:true});else if(activeMode==='search')input.focus({preventScroll:true});else quickTab.focus();},clear:()=>{bookingGeneration++;bookingLoading=false;booking?.reset();booking=null;state={};log.replaceChildren();field.value='';syncComposer();}};
}
