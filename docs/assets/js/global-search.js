(() => {
  if (document.getElementById('mjGlobalSearchDialog')) return;
  const api = window.MJ_API_URL || 'https://api-misionjardines.listoenlinea.host/api';
  const token = () => localStorage.getItem('misionJardinesToken') || sessionStorage.getItem('misionJardinesToken');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const allowedLinks = () => [...document.querySelectorAll('.mj-side-link:not([hidden]):not([data-mj-denied])')].map(link => ({ name: link.textContent.trim(), href: link.getAttribute('href') }));
  const style = document.createElement('style');
  style.textContent = `
    body.mj-home.mj-shared-sidebar-enabled .topbar{padding-left:27px}body.mj-home.mj-shared-sidebar-enabled #searchForm{width:clamp(310px,34vw,600px);margin-left:18px;background:#fff;border-color:#dce4ec;box-shadow:0 7px 22px rgba(23,32,51,.06);cursor:text}
    #searchForm:focus-within{border-color:#f4a75e;box-shadow:0 0 0 3px rgba(249,115,22,.12)}
    .mj-search-launch{position:fixed;z-index:91;top:14px;left:calc(var(--mj-side-width) + 61px);height:46px;width:clamp(240px,30vw,470px);padding:0 17px;border:1px solid #dce4ec;border-radius:12px;background:#fff;box-shadow:0 8px 28px rgba(23,32,51,.075);color:#68778e;font:500 13px Inter,system-ui,sans-serif;text-align:left;cursor:pointer}
    body.mj-shared-sidebar-collapsed .mj-search-launch{left:61px}.mj-search-launch:hover{border-color:#efa667;color:#172033}
    .mj-top-tools,.mj-top-tools *{box-sizing:border-box}
    .mj-top-tools{position:fixed;z-index:91;top:14px;left:calc(var(--mj-side-width) + 61px);display:flex;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - var(--mj-side-width) - 83px)}
    body.mj-shared-sidebar-collapsed .mj-top-tools{left:61px;max-width:calc(100vw - 83px)}
    .mj-top-tools .mj-search-launch{position:static;flex:1 1 auto;min-width:0;max-width:470px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mj-top-tools .mj-account-top{position:static!important;top:auto!important;right:auto!important;left:auto!important;display:flex!important;flex:0 0 auto!important;margin:0!important}

    #mjGlobalSearchDialog{position:fixed;inset:0;z-index:300;background:rgba(19,29,45,.46);display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;overscroll-behavior:contain}
    #mjGlobalSearchDialog[hidden],#mjGlobalSearchDialog [hidden]{display:none!important}
    #mjGlobalSearchDialog *,#mjGlobalSearchDialog *::before,#mjGlobalSearchDialog *::after{box-sizing:border-box}
    #mjGlobalSearchDialog .mj-search-panel{width:min(680px,100%);height:min(690px,100%);max-height:100%;min-height:0;display:flex;flex-direction:column;overflow:hidden;border:1px solid #e8e5df;border-radius:26px;background:#fffdfb;box-shadow:0 22px 72px #17203336;font:14px/1.5 Inter,system-ui,sans-serif;color:#172033;text-align:left}
    #mjGlobalSearchDialog .mj-search-head{flex:none;display:flex;align-items:center;gap:12px;padding:20px 22px 14px;border:0;background:#fffdfb}
    #mjGlobalSearchDialog .mj-search-brand{width:44px;height:44px;display:grid;place-items:center;flex:none;border-radius:15px;background:#fff0de;color:#a9510b}
    #mjGlobalSearchDialog svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
    #mjGlobalSearchDialog .mj-search-heading{flex:1;min-width:0}
    #mjGlobalSearchDialog .mj-search-heading strong{display:block;font-size:19px;line-height:1.25;letter-spacing:-.035em}
    #mjGlobalSearchDialog .mj-search-heading small{display:block;font-size:12px;color:#657386;margin-top:3px}
    #mjGlobalSearchDialog button.mj-search-close{position:static!important;transform:none!important;flex:none;width:36px;height:36px;min-width:36px;min-height:36px;display:grid;place-items:center;padding:0;margin:0;border:1px solid #e6e8ec;border-radius:12px;background:#f5f6f8;color:#536174;box-shadow:none;cursor:pointer}
    #mjGlobalSearchDialog .mj-search-input-wrap{flex:none;margin:8px 20px;display:flex;align-items:center;gap:9px;padding:0 12px;border:1px solid #e0e4e9;border-radius:14px;background:#fff;color:#748195}
    #mjGlobalSearchDialog .mj-search-input-wrap:focus-within{border-color:#e2a05c;box-shadow:0 0 0 3px #f7e4d0}
    #mjGlobalSearchDialog .mj-search-input-wrap input{flex:1;min-width:0;width:100%;height:46px;padding:0;border:0!important;outline:0!important;box-shadow:none!important;background:transparent;color:#172033;font:16px system-ui,sans-serif}
    #mjGlobalSearchDialog .mj-search-input-wrap input::placeholder{color:#798494}
    #mjGlobalSearchDialog .mj-search-results{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:5px 20px 16px}
    #mjGlobalSearchDialog .mj-search-section{margin:14px 4px 7px;color:#737f8e;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
    #mjGlobalSearchDialog .mj-search-result{display:flex;align-items:center;gap:11px;min-height:55px;padding:9px 10px;margin-bottom:4px;border:1px solid transparent;border-radius:13px;color:#172033;background:#fff;text-decoration:none}
    #mjGlobalSearchDialog .mj-search-result:hover,#mjGlobalSearchDialog .mj-search-result.mj-active{border-color:#f0d4b8;background:#fff6eb}
    #mjGlobalSearchDialog .mj-search-result-icon{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:10px;background:#f3f5f8;color:#64758a}
    #mjGlobalSearchDialog .mj-search-result-copy{min-width:0;flex:1}
    #mjGlobalSearchDialog .mj-search-result strong,#mjGlobalSearchDialog .mj-search-result small{display:block;overflow-wrap:anywhere}
    #mjGlobalSearchDialog .mj-search-result strong{font-size:13px;font-weight:650}
    #mjGlobalSearchDialog .mj-search-result small{margin-top:2px;color:#647286;font-size:11px}
    #mjGlobalSearchDialog .mj-search-arrow{color:#a96020;display:flex;align-items:center}
    #mjGlobalSearchDialog .mj-search-empty{padding:14px 12px;color:#647286;line-height:1.5;background:#f7f8fa;border-radius:12px}
    #mjGlobalSearchDialog .mj-search-foot{flex:none;padding:9px 20px;border-top:1px solid #eeeae6;color:#687587;font-size:11px}
    #mjGlobalSearchDialog button:focus-visible,#mjGlobalSearchDialog a:focus-visible{outline:2px solid #b96a25;outline-offset:2px}
    @media(max-width:820px){#mjGlobalSearchDialog{align-items:flex-end;padding:10px max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}#mjGlobalSearchDialog .mj-search-panel{height:min(720px,100%);border-radius:23px}#mjGlobalSearchDialog .mj-search-head{padding:15px 15px 10px}#mjGlobalSearchDialog .mj-search-input-wrap{margin:8px 12px}#mjGlobalSearchDialog .mj-search-results{padding:4px 12px 12px}#mjGlobalSearchDialog .mj-search-foot{display:none}}
    #mjGlobalSearchDialog.mj-search-compact .mj-search-head{padding:8px 12px}#mjGlobalSearchDialog.mj-search-compact .mj-search-brand{width:32px;height:32px;border-radius:10px}#mjGlobalSearchDialog.mj-search-compact .mj-search-heading strong{font-size:15px}#mjGlobalSearchDialog.mj-search-compact .mj-search-heading small,#mjGlobalSearchDialog.mj-search-compact .mj-search-foot{display:none}
    @media(max-width:1100px){body.mj-home.mj-shared-sidebar-enabled .operation-status{display:none}body.mj-home.mj-shared-sidebar-enabled #searchForm{width:min(36vw,450px)}}
    @media(max-width:820px){.mj-search-launch,body.mj-shared-sidebar-collapsed .mj-search-launch{left:58px;top:13px;width:min(43vw,310px);height:43px}body.mj-home.mj-shared-sidebar-enabled #searchForm{width:min(45vw,350px);margin-left:34px}}
    @media(max-width:820px){.mj-top-tools,body.mj-shared-sidebar-collapsed .mj-top-tools{left:58px;top:13px;gap:8px;max-width:calc(100vw - 72px)}}
    @media(max-width:600px){.mj-top-tools .mj-account-top-copy,.mj-top-tools .mj-account-top-arrow{display:none!important}.mj-top-tools .mj-account-top{padding:5px!important}.mj-top-tools .mj-search-launch{width:min(60vw,310px)}}
  `;
  document.head.appendChild(style);
  const backdrop = document.createElement('div');
  backdrop.id = 'mjGlobalSearchDialog';
  backdrop.className = 'mj-search-backdrop';
  backdrop.hidden = true;
  const icon = name => {
    const shapes={spark:'<path d="M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',chart:'<path d="M4 3v17h17M8 15l4-5 4 2 5-6"/>',wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-5 5h2"/>',shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM9 12l2 2 4-4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',phone:'<path d="M6 3h4l2 5-3 2a14 14 0 0 0 5 5l2-3 5 2v4c0 2-2 3-4 2A19 19 0 0 1 4 7c-1-2 0-4 2-4z"/>',server:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',notice:'<path d="m3 10 17-6v16L3 14zM7 15l2 5h3l-2-4"/>',doc:'<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h8"/>'};
    return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(shapes[name]||shapes.doc)+'</svg>';
  };
  backdrop.innerHTML = `<section class="mj-search-panel" role="dialog" aria-modal="true" aria-labelledby="mjSearchTitle" tabindex="-1"><div class="mj-search-head"><span class="mj-search-brand">${icon('spark')}</span><div class="mj-search-heading"><strong id="mjSearchTitle">Asistente Listo</strong><small>Encuentra secciones, viviendas y acciones.</small></div><button class="mj-search-close" type="button" aria-label="Cerrar asistente">${icon('close')}</button></div><div class="mj-search-input-wrap">${icon('search')}<input type="search" aria-label="Buscar en Misión Jardines" placeholder="Nombre, domicilio o folio…" autocomplete="off"></div><div class="mj-search-results" aria-label="Resultados de búsqueda"></div><div class="mj-search-foot">↑ ↓ para elegir · Enter para abrir</div></section>`;
  document.body.appendChild(backdrop);
  const input = backdrop.querySelector('input');
  const results = backdrop.querySelector('.mj-search-results');
  const panel=backdrop.querySelector('.mj-search-panel'), inputWrap=backdrop.querySelector('.mj-search-input-wrap');
  const headerInput = document.getElementById('globalSearch');
  if (!headerInput) {
    const launcher = document.createElement('button');
    launcher.type = 'button'; launcher.className = 'mj-search-launch';
    launcher.textContent = '⌕  Buscar en Misión Jardines…';
    launcher.addEventListener('click', () => open());
    const tools = document.createElement('div');
    tools.className = 'mj-top-tools';
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', 'Búsqueda y cuenta');
    tools.appendChild(launcher);
    const account = document.querySelector('.mj-account-top');
    if (account) tools.appendChild(account);
    document.body.appendChild(tools);
  }
  let timeout, controller, serial = 0, selected = 0, previous = null;
  let assistant, assistantLoad, assistantMode = false, openSerial = 0;
  const currentRole = () => { if(window.MJVerifiedRole)return window.MJVerifiedRole;try{const u=JSON.parse(localStorage.getItem('misionJardinesUsuario')||sessionStorage.getItem('misionJardinesUsuario')||'{}');return u.rol?.nombre||u.rol||'';}catch(_){return '';} };
  function stopSearch(){++serial;controller?.abort();clearTimeout(timeout);}
  const rows = () => [...results.querySelectorAll('.mj-search-result')];
  const choose = index => { const links = rows(); if (!links.length) return; selected = (index + links.length) % links.length; links.forEach((x, n) => x.classList.toggle('mj-active', n === selected)); links[selected].scrollIntoView({ block: 'nearest' }); };
  const pageIcons={'index.html':'home','viviendas.html':'home','bases_datos.html':'people','analisis-cuotas.html':'chart','cuotas.html':'wallet','pagos.html':'wallet','casa-club.html':'calendar','eventos.html':'calendar','calendario.html':'calendar','zkteco.html':'shield','seguridad.html':'shield','verificacion-cuentas.html':'shield','auto-users.html':'people','visitas.html':'people','conmutador.html':'phone','infraestructura.html':'server','mapa.html':'map','anuncios.html':'notice','directorio.html':'people'};
  const descriptions={'index.html':'Resumen del fraccionamiento','viviendas.html':'Viviendas vinculadas a tu cuenta','bases_datos.html':'Propietarios, inquilinos y contactos','analisis-cuotas.html':'Adeudos, ingresos y egresos','pagos.html':'Depósitos y comprobantes','casa-club.html':'Disponibilidad y reservaciones','zkteco.html':'Control de acceso y TAGs','infraestructura.html':'Conexión y equipos','verificacion-cuentas.html':'Revisión de cuentas','visitas.html':'Registro e historial de visitas','conmutador.html':'Llamadas y contactos','eventos.html':'Ocupación de Casa Club','anuncios.html':'Avisos de la comunidad'};
  const entry = (href, name, detail) => `<a class="mj-search-result" href="${escape(href)}"><span class="mj-search-result-icon">${icon(pageIcons[href.split('?')[0]])}</span><span class="mj-search-result-copy"><strong>${escape(name)}</strong><small>${escape(detail)}</small></span><span class="mj-search-arrow">${icon('arrow')}</span></a>`;
  const section = (label, entries) => entries.length ? `<div class="mj-search-section">${escape(label)}</div>${entries.join('')}` : '';
  const address = row => `${row.calleCorrecta || row.casa?.calleCorrecta || row.calle || row.casa?.calle || ''} ${row.numero || row.casa?.numero || ''}`.trim();
  function render(q, data) {
    const aliases = { Visitas: ['cita', 'visitante'], Mapa: ['casa', 'domicilio', 'calle'], Cuotas: ['adeudo', 'mantenimiento'], Pagos: ['transferencia', 'recibo'], Conmutador: ['llamar', 'telefono'], Seguridad: ['acceso', 'placa'], Calendario: ['agenda', 'evento', 'asamblea'] };
    const links = allowedLinks().filter(link => !q || norm(link.name).includes(norm(q)) || (aliases[link.name] || []).some(alias => norm(q).includes(alias)));
    const nav = (q ? links : links.slice(0,6)).map(link => entry(link.href, link.name, descriptions[link.href] || 'Abrir sección'));
    const houses = [...(data.casas || [])].sort((a,b)=>String(a?.calleCorrecta||a?.calle||'').localeCompare(String(b?.calleCorrecta||b?.calle||''),'es-MX',{numeric:true,sensitivity:'base'})||String(a?.numero||'').localeCompare(String(b?.numero||''),'es-MX',{numeric:true})).map(x => entry(`mapa.html?calle=${encodeURIComponent(x.calleCorrecta || x.calle)}&numero=${encodeURIComponent(x.numero)}`, `Casa ${address(x)}`, 'Abrir domicilio en Mapa'));
    const residents = (data.residentes || []).map(x => entry(`bases_datos.html?buscar=${encodeURIComponent(x.nombreCompleto)}`, x.nombreCompleto, `Residente · ${address(x)}`));
    const fees = (data.cuotas || []).map(x => entry(`cuotas.html?calle=${encodeURIComponent(x.casa?.calleCorrecta || x.casa?.calle || '')}&numero=${encodeURIComponent(x.casa?.numero || '')}`, `Cuota ${x.mes} ${x.anio}`, `${address(x)} · ${x.estatusPago}`));
    const visits = (data.visitas || []).map(x => entry(`visitas.html?buscar=${encodeURIComponent(x.codigo)}`, x.nombreVisitante, `Visita ${x.codigo} · ${address(x)}`));
    const access = (data.accesos || []).map(x => entry(`seguridad.html?buscar=${encodeURIComponent(x.nombre || x.placas || '')}`, x.nombre, `Acceso · ${address(x)}`));
    const events = (data.eventos || []).map(x => entry(`calendario.html?fecha=${encodeURIComponent(new Date(x.fechaInicio).toLocaleDateString('sv-SE', { timeZone: 'America/Mexico_City' }))}`, x.titulo, `Evento · ${x.ubicacion || 'Misión Jardines'}`));
    const payments = (data.pagos || []).map(x => entry(`pagos.html?folio=${encodeURIComponent(x.folioReporte)}`, x.folioReporte, `Pago reportado · ${x.concepto || x.estatus}`));
    results.innerHTML = section(q?'Páginas':'Secciones sugeridas', nav) + section('Domicilios', houses) + section('Residentes', residents) + section('Cuotas', fees) + section('Visitas', visits) + section('Accesos', access) + section('Eventos', events) + section('Pagos reportados', payments) || `<p class="mj-search-empty">No hay resultados para «${escape(q)}». Prueba con un nombre, calle, número o folio.</p>`;
    selected = -1;
  }
  async function search() {
    if(backdrop.hidden || assistantMode)return;
    const q = input.value.trim();
    const request = ++serial;
    controller?.abort();
    render(q, {});
    if (q.length < 2) return;
    results.insertAdjacentHTML('beforeend', '<p class="mj-search-empty" id="mjSearching">Buscando registros…</p>');
    controller = new AbortController();
    try {
      const response = await fetch(`${api}/busqueda?q=${encodeURIComponent(q)}`, { headers: { Authorization: `Bearer ${token()}` }, signal: controller.signal });
      const data = await response.json();
      if (request !== serial || backdrop.hidden) return;
      if (response.status === 401) { location.replace('login.html'); return; }
      if (!response.ok || data.ok === false) throw Error(data.message || 'Error de conexión');
      render(q, data);
      if (data.partial) results.insertAdjacentHTML('beforeend', '<p class="mj-search-empty">Algunos registros no están disponibles en este momento.</p>');
    } catch (error) {
      if (error.name !== 'AbortError' && request === serial) { render(q, {}); results.insertAdjacentHTML('beforeend', `<p class="mj-search-empty">${escape(error.message)}. Puedes abrir una sección desde la lista.</p>`); }
    }
  }
  let viewportFrame=0, bodyOverflow='';
  const mobile=()=>window.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  function updateViewport(){
    if(backdrop.hidden)return;
    const v=window.visualViewport;
    if(v){backdrop.style.inset='auto';backdrop.style.top=v.offsetTop+'px';backdrop.style.left=v.offsetLeft+'px';backdrop.style.width=v.width+'px';backdrop.style.height=v.height+'px';}
    backdrop.classList.toggle('mj-search-compact',(v?.height||window.innerHeight)<470);
  }
  function scheduleViewport(){if(!viewportFrame)viewportFrame=requestAnimationFrame(()=>{viewportFrame=0;updateViewport();});}
  function startViewport(){
    bodyOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
    window.visualViewport?.addEventListener('resize',scheduleViewport);
    window.visualViewport?.addEventListener('scroll',scheduleViewport);
    window.addEventListener('resize',scheduleViewport);updateViewport();
  }
  function stopViewport(){
    window.visualViewport?.removeEventListener('resize',scheduleViewport);
    window.visualViewport?.removeEventListener('scroll',scheduleViewport);
    window.removeEventListener('resize',scheduleViewport);
    if(viewportFrame)cancelAnimationFrame(viewportFrame);viewportFrame=0;
    document.body.style.overflow=bodyOverflow;
    for(const key of ['inset','top','left','width','height'])backdrop.style[key]='';
    backdrop.classList.remove('mj-search-compact');
  }
  async function open(value = '') {
    if(!backdrop.hidden){assistant?.focus();return;}
    previous = document.activeElement; backdrop.hidden = false; input.value = value; startViewport();panel.focus({preventScroll:true});
    const visit=++openSerial; assistantMode=true; stopSearch();
    if(assistant){assistant.reset(value);return;}
    inputWrap.hidden=true;results.hidden=false;results.textContent='Cargando asistente…';
    try {
      assistantLoad ||= import('./assistant-navigation.js?v=20261208-ui2');
      const module=await assistantLoad;
      if(visit!==openSerial||backdrop.hidden)return;
      assistant=module.mount({backdrop,input,inputWrap,results,links:allowedLinks,role:currentRole,close,icon,mobile,
        onSearchMode:()=>{assistantMode=false;render(input.value.trim(),{});if(input.value.trim().length>=2)search();},
        onAssistantMode:()=>{assistantMode=true;stopSearch();}});
      assistant.reset(value);
    } catch (_) {
      assistantLoad=null;
      if(visit!==openSerial||backdrop.hidden)return;
      assistantMode=false;inputWrap.hidden=false;render(value,{});if(!mobile())input.focus();
      results.insertAdjacentHTML('beforeend','<p class="mj-search-empty">El asistente no está disponible. Puedes usar la búsqueda habitual.</p>');
    }
  }
  function close() { if(backdrop.hidden)return; if(backdrop.contains(document.activeElement))document.activeElement.blur();backdrop.hidden = true; ++openSerial; stopSearch(); stopViewport(); assistant?.clear(); input.value='';results.replaceChildren(); if (previous && previous !== headerInput && !mobile()) previous.focus?.({preventScroll:true}); }
  input.addEventListener('input', () => { if(assistantMode||backdrop.hidden)return;stopSearch(); render(input.value.trim(), {}); timeout = setTimeout(search, 250); });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); choose(selected<0?(event.key==='ArrowDown'?0:rows().length-1):selected + (event.key === 'ArrowDown' ? 1 : -1)); }
    if (event.key === 'Enter') { event.preventDefault(); (rows()[selected]||rows()[0])?.click(); }
  });
  backdrop.querySelector('.mj-search-head button').addEventListener('click', close);
  results.addEventListener('click',event=>{if(event.target.closest('.mj-search-result'))close();});
  backdrop.addEventListener('click', event => { if (event.target === backdrop) close(); });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); if (backdrop.hidden) open(); else if(assistant)assistant.focus(); else input.focus(); }
    if(event.key==='Tab'&&!backdrop.hidden){const items=[...panel.querySelectorAll('button:not(:disabled),a[href],input,textarea')].filter(el=>el.getClientRects().length);if(items.length){const first=items[0],last=items[items.length-1];if(event.shiftKey&&(document.activeElement===first||document.activeElement===panel)){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}}
    if (event.key === 'Escape' && !backdrop.hidden) { event.stopPropagation(); close(); }
  });
  document.getElementById('searchForm')?.addEventListener('submit', event => { event.preventDefault(); open(headerInput?.value || ''); });
  headerInput?.addEventListener('focus', () => open(headerInput.value));
})();
