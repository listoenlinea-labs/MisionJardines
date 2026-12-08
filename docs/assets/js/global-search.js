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
    .mj-search-backdrop{position:fixed;inset:0;z-index:300;background:rgba(12,24,40,.4);display:grid;place-items:start center;padding:11vh 14px 24px;backdrop-filter:blur(3px)}
    .mj-search-backdrop[hidden]{display:none!important}
    .mj-search-panel{width:min(680px,100%);max-height:75vh;display:flex;flex-direction:column;overflow:hidden;border:1px solid #e3e8ee;border-radius:19px;background:#fff;box-shadow:0 28px 80px rgba(18,31,50,.25);font:14px Inter,system-ui,sans-serif;color:#172033}
    .mj-search-head{display:flex;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid #e9edf2}.mj-search-head input{flex:1;min-width:0;padding:8px 0;border:0;outline:0;color:#172033;background:#fff;font-size:16px}.mj-search-head button{padding:6px 9px;border:1px solid #e3e8ee;border-radius:8px;background:#fff;color:#68778e;cursor:pointer}
    .mj-search-results{min-height:110px;overflow:auto;padding:13px 15px 20px}.mj-search-section{margin:9px 0 5px;padding:0 10px;color:#9b5c20;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}.mj-search-result{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 12px;border-radius:10px;color:#172033;text-decoration:none}.mj-search-result:hover,.mj-search-result:focus,.mj-search-result.mj-active{outline:0;background:#fff3e7}.mj-search-result strong,.mj-search-result small{display:block}.mj-search-result strong{font-size:13px}.mj-search-result small{margin-top:4px;color:#748199;font-size:11px}.mj-search-result>span:last-child{color:#c87121}.mj-search-empty{padding:20px 12px;color:#748199;line-height:1.5}.mj-search-foot{border-top:1px solid #e9edf2;padding:11px 22px;color:#8a95a5;font-size:11px}
    @media(max-width:1100px){body.mj-home.mj-shared-sidebar-enabled .operation-status{display:none}body.mj-home.mj-shared-sidebar-enabled #searchForm{width:min(36vw,450px)}}
    @media(max-width:820px){.mj-search-launch,body.mj-shared-sidebar-collapsed .mj-search-launch{left:58px;top:13px;width:min(43vw,310px);height:43px}.mj-search-backdrop{padding-top:5vh}body.mj-home.mj-shared-sidebar-enabled #searchForm{width:min(45vw,350px);margin-left:34px}}
    @media(max-width:820px){.mj-top-tools,body.mj-shared-sidebar-collapsed .mj-top-tools{left:58px;top:13px;gap:8px;max-width:calc(100vw - 72px)}}
    @media(max-width:600px){.mj-top-tools .mj-account-top-copy,.mj-top-tools .mj-account-top-arrow{display:none!important}.mj-top-tools .mj-account-top{padding:5px!important}.mj-top-tools .mj-search-launch{width:min(60vw,310px)}}
  `;
  document.head.appendChild(style);
  const backdrop = document.createElement('div');
  backdrop.id = 'mjGlobalSearchDialog';
  backdrop.className = 'mj-search-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML = `<section class="mj-search-panel" role="dialog" aria-modal="true" aria-label="Asistente y búsqueda global"><div class="mj-search-head"><span aria-hidden="true">⌕</span><input type="search" aria-label="Buscar en Misión Jardines" placeholder="Busca páginas, domicilios, residentes, pagos, visitas…" autocomplete="off"><button type="button" aria-label="Cerrar búsqueda">×</button></div><div class="mj-search-results" role="listbox"></div><div class="mj-search-foot">Escribe para buscar · ↑ ↓ para elegir · Enter para abrir</div></section>`;
  document.body.appendChild(backdrop);
  const input = backdrop.querySelector('input');
  const results = backdrop.querySelector('.mj-search-results');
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
  const entry = (href, name, detail) => `<a class="mj-search-result" href="${escape(href)}" role="option"><span><strong>${escape(name)}</strong><small>${escape(detail)}</small></span><span aria-hidden="true">↗</span></a>`;
  const section = (label, entries) => entries.length ? `<div class="mj-search-section">${escape(label)}</div>${entries.join('')}` : '';
  const address = row => `${row.calleCorrecta || row.casa?.calleCorrecta || row.calle || row.casa?.calle || ''} ${row.numero || row.casa?.numero || ''}`.trim();
  function render(q, data) {
    const aliases = { Visitas: ['cita', 'visitante'], Mapa: ['casa', 'domicilio', 'calle'], Cuotas: ['adeudo', 'mantenimiento'], Pagos: ['transferencia', 'recibo'], Conmutador: ['llamar', 'telefono'], Seguridad: ['acceso', 'placa'], Calendario: ['agenda', 'evento', 'asamblea'] };
    const links = allowedLinks().filter(link => !q || norm(link.name).includes(norm(q)) || (aliases[link.name] || []).some(alias => norm(q).includes(alias)));
    const nav = links.map(link => entry(link.href, link.name, 'Ir a la sección'));
    const houses = [...(data.casas || [])].sort((a,b)=>String(a?.calleCorrecta||a?.calle||'').localeCompare(String(b?.calleCorrecta||b?.calle||''),'es-MX',{numeric:true,sensitivity:'base'})||String(a?.numero||'').localeCompare(String(b?.numero||''),'es-MX',{numeric:true})).map(x => entry(`mapa.html?calle=${encodeURIComponent(x.calleCorrecta || x.calle)}&numero=${encodeURIComponent(x.numero)}`, `Casa ${address(x)}`, 'Abrir domicilio en Mapa'));
    const residents = (data.residentes || []).map(x => entry(`bases_datos.html?buscar=${encodeURIComponent(x.nombreCompleto)}`, x.nombreCompleto, `Residente · ${address(x)}`));
    const fees = (data.cuotas || []).map(x => entry(`cuotas.html?calle=${encodeURIComponent(x.casa?.calleCorrecta || x.casa?.calle || '')}&numero=${encodeURIComponent(x.casa?.numero || '')}`, `Cuota ${x.mes} ${x.anio}`, `${address(x)} · ${x.estatusPago}`));
    const visits = (data.visitas || []).map(x => entry(`visitas.html?buscar=${encodeURIComponent(x.codigo)}`, x.nombreVisitante, `Visita ${x.codigo} · ${address(x)}`));
    const access = (data.accesos || []).map(x => entry(`seguridad.html?buscar=${encodeURIComponent(x.nombre || x.placas || '')}`, x.nombre, `Acceso · ${address(x)}`));
    const events = (data.eventos || []).map(x => entry(`calendario.html?fecha=${encodeURIComponent(new Date(x.fechaInicio).toLocaleDateString('sv-SE', { timeZone: 'America/Mexico_City' }))}`, x.titulo, `Evento · ${x.ubicacion || 'Misión Jardines'}`));
    const payments = (data.pagos || []).map(x => entry(`pagos.html?folio=${encodeURIComponent(x.folioReporte)}`, x.folioReporte, `Pago reportado · ${x.concepto || x.estatus}`));
    results.innerHTML = section('Páginas', nav) + section('Domicilios', houses) + section('Residentes', residents) + section('Cuotas', fees) + section('Visitas', visits) + section('Accesos', access) + section('Eventos', events) + section('Pagos reportados', payments) || `<p class="mj-search-empty">No hay resultados para «${escape(q)}». Prueba con un nombre, calle, número o folio.</p>`;
    selected = 0; rows()[0]?.classList.add('mj-active');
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
  async function open(value = '') {
    if(!backdrop.hidden){assistant?.focus();return;}
    previous = document.activeElement; backdrop.hidden = false; input.value = value;
    const visit=++openSerial; assistantMode=true; stopSearch();
    if(assistant){assistant.reset(value);return;}
    input.hidden=true;results.hidden=false;results.textContent='Cargando asistente…';
    try {
      assistantLoad ||= import('./assistant-navigation.js?v=20261208-v1');
      const module=await assistantLoad;
      if(visit!==openSerial||backdrop.hidden)return;
      assistant=module.mount({backdrop,input,results,links:allowedLinks,role:currentRole,close,
        onSearchMode:()=>{assistantMode=false;render(input.value.trim(),{});if(input.value.trim().length>=2)search();},
        onAssistantMode:()=>{assistantMode=true;stopSearch();}});
      assistant.reset(value);
    } catch (_) {
      assistantLoad=null;
      if(visit!==openSerial||backdrop.hidden)return;
      assistantMode=false;input.hidden=false;render(value,{});input.focus();
      results.insertAdjacentHTML('beforeend','<p class="mj-search-empty">El asistente no está disponible. Puedes usar la búsqueda habitual.</p>');
    }
  }
  function close() { backdrop.hidden = true; ++openSerial; stopSearch(); assistant?.clear(); input.blur(); if (previous && previous !== headerInput) previous.focus?.(); }
  input.addEventListener('input', () => { if(assistantMode||backdrop.hidden)return;clearTimeout(timeout); render(input.value.trim(), {}); timeout = setTimeout(search, 250); });
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); choose(selected + (event.key === 'ArrowDown' ? 1 : -1)); }
    if (event.key === 'Enter') { event.preventDefault(); rows()[selected]?.click(); }
  });
  backdrop.querySelector('.mj-search-head button').addEventListener('click', close);
  results.addEventListener('click',event=>{if(event.target.closest('.mj-search-result'))close();});
  backdrop.addEventListener('click', event => { if (event.target === backdrop) close(); });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); if (backdrop.hidden) open(); else if(assistant)assistant.focus(); else input.focus(); }
    if (event.key === 'Escape' && !backdrop.hidden) { event.stopPropagation(); close(); }
  });
  document.getElementById('searchForm')?.addEventListener('submit', event => { event.preventDefault(); open(headerInput?.value || ''); });
  headerInput?.addEventListener('focus', () => open(headerInput.value));
})();
