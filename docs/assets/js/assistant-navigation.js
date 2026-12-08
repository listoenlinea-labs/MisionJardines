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
export function mount({backdrop,input,results,links,role,close,onSearchMode,onAssistantMode}){
  const panel=backdrop.querySelector('.mj-search-panel'), head=panel.querySelector('.mj-search-head'), foot=panel.querySelector('.mj-search-foot');
  const style=document.createElement('style');
  style.textContent=`
  .mj-assistant-tabs{display:flex;gap:8px;padding:10px 16px;border-bottom:1px solid #e9edf2}
  .mj-assistant-tabs button,.mj-assistant-chips button{font:inherit;color:#655b51;background:#fff;border:1px solid #e5e7eb;border-radius:11px;padding:9px 12px;cursor:pointer}
  .mj-assistant-tabs button[aria-pressed=true]{background:#fff1e2;border-color:#f5c38e;color:#9b4807;font-weight:700}
  .mj-assistant{min-height:0;display:flex;flex-direction:column;gap:12px;padding:16px;overflow:hidden}
  .mj-assistant[hidden],.mj-search-panel [hidden]{display:none!important}
  .mj-assistant-intro{display:flex;align-items:center;gap:10px;color:#253347}
  .mj-assistant-mark{display:grid;place-items:center;width:42px;height:42px;border-radius:14px;background:#fff0df;color:#c26713;font-size:23px;flex:none}
  .mj-assistant-intro small{display:block;color:#68778e;margin-top:3px}
  .mj-assistant-log{overflow:auto;min-height:110px;max-height:43vh;display:flex;flex-direction:column;gap:10px;padding:3px;overscroll-behavior:contain}
  .mj-assistant-msg{max-width:92%;padding:11px 13px;background:#f3f6f9;border-radius:15px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
  .mj-assistant-msg.user{align-self:flex-end;background:#fff0de;color:#633b15}
  .mj-assistant-action{display:block;margin-top:9px;padding:10px 13px;border:1px solid #f0bc89;border-radius:10px;background:white;color:#9b4807;font-weight:700;text-decoration:none}
  .mj-assistant-chips{display:flex;flex-wrap:wrap;gap:7px}
  .mj-assistant-form{display:flex;align-items:flex-end;gap:8px}
  .mj-assistant-form textarea{flex:1;min-width:0;resize:vertical;max-height:100px;border:1px solid #dce4ec;border-radius:13px;padding:12px;font:16px system-ui,sans-serif;color:#172033;background:white}
  .mj-assistant-form button{border:0;background:#b65a08;color:white;border-radius:12px;min-height:44px;padding:0 15px;font:600 14px system-ui;cursor:pointer}
  .mj-assistant-hint{color:#68778e;font-size:11px;margin:0}
  @media(max-width:820px){.mj-search-panel{max-height:86vh;max-height:86dvh}.mj-assistant{padding:12px}.mj-assistant-log{max-height:38vh}.mj-assistant-chips button{font-size:12px}}
  `;
  document.head.appendChild(style);
  const tabs=document.createElement('div');tabs.className='mj-assistant-tabs';
  tabs.innerHTML='<button type="button" aria-pressed="true">Asistente</button><button type="button" aria-pressed="false">Buscar registros</button>';
  const section=document.createElement('div');section.className='mj-assistant';
  section.innerHTML='<div class="mj-assistant-intro"><span class="mj-assistant-mark" aria-hidden="true">✦</span><div><strong>Listo · Asistente virtual</strong><small>Te ayudo a encontrar lo que necesitas.</small></div></div><div class="mj-assistant-log" role="log" aria-live="polite" aria-relevant="additions"></div><div class="mj-assistant-chips"></div><form class="mj-assistant-form"><textarea rows="2" maxlength="500" aria-label="Escribe tu solicitud" placeholder="¿Qué necesitas hacer?" required></textarea><button type="submit">Enviar</button></form><p class="mj-assistant-hint">Navegación guiada por texto. No guarda cambios automáticamente.</p>';
  head.after(tabs,section);
  const [assistantTab,searchTab]=tabs.querySelectorAll('button'),log=section.querySelector('.mj-assistant-log'),chips=section.querySelector('.mj-assistant-chips'),field=section.querySelector('textarea'),form=section.querySelector('form');
  let state={},assistantMode=true;
  function append(message,user=false,actions=[]){
    const bubble=document.createElement('div');bubble.className='mj-assistant-msg'+(user?' user':'');bubble.textContent=message;
    for(const action of actions){
      const link=document.createElement('a');link.className='mj-assistant-action';link.href=action.target;link.textContent=action.label+' →';
      link.addEventListener('click',()=>close());bubble.appendChild(link);
    }
    log.appendChild(bubble);
    while(log.children.length>30)log.firstElementChild.remove();
    log.scrollTop=log.scrollHeight;
  }
  function send(value){
    const q=String(value).trim().slice(0,500);if(!q)return;
    field.value='';chips.hidden=true;append(q,true);
    const response=engine.respond(q,state,links().map(l=>l.href),role());state=response.state;append(response.message,false,response.actions);
    field.focus();
  }
  form.addEventListener('submit',e=>{e.preventDefault();send(field.value);});
  field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(field.value);}});
  function mode(next){
    assistantMode=next;assistantTab.setAttribute('aria-pressed',String(next));searchTab.setAttribute('aria-pressed',String(!next));
    section.hidden=!next;input.hidden=next;results.hidden=next;foot.hidden=next;
    if(next){onAssistantMode();field.focus();}else{onSearchMode();input.focus();}
  }
  assistantTab.onclick=()=>mode(true);searchTab.onclick=()=>mode(false);
  function reset(value=''){
    state={};log.replaceChildren();chips.replaceChildren();chips.hidden=false;field.value=value;
    append('¡Hola! Dime qué necesitas hacer en Misión Jardines. Puedo guiarte a la sección correcta.');
    const visible=links().map(l=>l.href),examples=[['bases_datos.html','Cambiar propietario'],['pagos.html','Registrar pago'],['analisis-cuotas.html','Consultar adeudos'],['casa-club.html','Reservar Casa Club'],['visitas.html','Ver visitas'],['conmutador.html','Abrir conmutador']];
    for(const [page,example] of examples){if(!visible.includes(page)||page==='bases_datos.html'&&!['ADMINISTRADOR','SUPER_ADMIN'].includes(role()))continue;const b=document.createElement('button');b.type='button';b.textContent=example;b.onclick=()=>send(example);chips.appendChild(b);}
    mode(true);
  }
  return {reset,focus:()=>assistantMode?field.focus():input.focus(),clear:()=>{state={};log.replaceChildren();field.value='';}};
}
