(() => {
  const STORAGE_KEY = 'misionJardinesSidebarCollapsed';
  const MOBILE = '(max-width: 820px)';
  const svg = (body) => `<svg class="mj-side-icon" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  const icons = {
    home: svg('<path d="m3 11 9-8 9 8"></path><path d="M5 10v10h14V10M9 20v-6h6v6"></path>'),
    payment: svg('<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3 10h18M7 15h3"></path>'),
    residents: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"></path>'),
    map: svg('<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"></path><path d="M9 3v15M15 6v15"></path>'),
    visits: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M19 8v6M22 11h-6"></path>'),
    reports: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><path d="M14 2v6h6M8 13h8M8 17h5"></path>'),
    ads: svg('<rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M7 8h10M7 12h6M7 16h4"></path><path d="M17 14v4M15 16h4"></path>'),
    calendar: svg('<rect x="3" y="4" width="18" height="17" rx="2"></rect><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01"></path>'),
    directory: svg('<path d="M4 4h16v16H4z"></path><path d="M8 2v4M16 2v4M8 11h8M8 15h5"></path>'),
    phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.8L7.2 10a16 16 0 0 0 6.8 6.8l1.5-1.8a2 2 0 0 1 1.8-.6l3 .5a2 2 0 0 1 1.7 2Z"></path>'),
    camera: svg('<rect x="3" y="5" width="13" height="11" rx="2"></rect><path d="m16 9 5-3v9l-5-3M8 16v4m-3 0h6"></path>'),
    shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"></path><path d="M12 8v4M12 16h.01"></path>'),
    connection: svg('<path d="M8 12h8M12 8v8"></path><rect x="3" y="4" width="18" height="16" rx="3"></rect>'),
    account: svg('<circle cx="12" cy="8" r="4"></circle><path d="M4 21a8 8 0 0 1 16 0"></path>'),
    headset: svg('<path d="M4 14a8 8 0 0 1 16 0M18 19h1a2 2 0 0 0 2-2v-3h-3v5ZM6 19H5a2 2 0 0 1-2-2v-3h3v5ZM18 19c0 2-2 3-6 3"></path>'),
    logout: svg('<path d="M10 17l5-5-5-5"></path><path d="M15 12H3"></path><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"></path>')
  };

  const groups = [
    { label: '', items: [{ page: 'index.html', label: 'Inicio', icon: 'home' },{page:'viviendas.html',label:'Mis viviendas',icon:'residents'}] },
    { label: 'Comunidad', items: [
      { page: 'cuotas.html', label: 'Cuotas', icon: 'payment', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,CONDOMINO' },
      { page: 'casa-club.html', label: 'Casa Club', icon: 'calendar', roles: 'SUPER_ADMIN,ADMINISTRADOR,CONDOMINO' },
      { page: 'pagos.html', label: 'Pagos', icon: 'payment', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,CONDOMINO' },
      { page: 'bases_datos.html', label: 'Residentes', icon: 'residents', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,SEGURIDAD' },
      { page: 'mapa.html', label: 'Mapa', icon: 'map', roles: 'SUPER_ADMIN,ADMINISTRADOR,SEGURIDAD,CONDOMINO' },
      { page: 'visitas.html', label: 'Visitas', icon: 'visits', roles: 'SUPER_ADMIN,ADMINISTRADOR,SEGURIDAD,CONDOMINO' },
      { page: 'zkteco.html', label: 'ZKTeco', icon: 'connection', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,SEGURIDAD' },
      { page: 'infraestructura.html', label: 'Infraestructura', icon: 'connection', roles: 'SUPER_ADMIN,ADMINISTRADOR' },
      { page: 'conmutador.html', label: 'Conmutador', icon: 'phone', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,SEGURIDAD' },
      { page: 'reportes.html', label: 'Reportes', icon: 'reports', roles: 'SUPER_ADMIN,ADMINISTRADOR,MANTENIMIENTO,SEGURIDAD,CONDOMINO' },
      { page: 'anuncios.html', label: 'Avisos', icon: 'ads', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,MANTENIMIENTO,SEGURIDAD,CONDOMINO' },
      { page: 'calendario.html', label: 'Calendario', icon: 'calendar', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,MANTENIMIENTO,CONDOMINO' },
      { page: 'directorio.html', label: 'Directorio', icon: 'directory', roles: 'SUPER_ADMIN,ADMINISTRADOR,MESA_DIRECTIVA,SEGURIDAD,MANTENIMIENTO,CONDOMINO' }
    ]},
    { label: 'Administración', items: [
      { page: 'seguridad.html', label: 'Seguridad', icon: 'shield', roles: 'SUPER_ADMIN,ADMINISTRADOR,SEGURIDAD' },
      { page: 'eventos.html', label: 'Eventos', icon: 'calendar', roles: 'SUPER_ADMIN,ADMINISTRADOR,SEGURIDAD' },
      { page: 'analisis-cuotas.html', label: 'Análisis de cuotas', icon: 'reports' },
      { page: 'verificacion-cuentas.html', label: 'Verificación de cuentas', icon: 'shield', roles: 'SUPER_ADMIN,ADMINISTRADOR' },
      { page: 'auto-users.html', label: 'Auto-users', icon: 'residents', roles: 'SUPER_ADMIN,ADMINISTRADOR' }
    ]}
  ];

  // Administración con orden explícito; los enlaces conservan sus permisos.
  // Cuotas se conserva en el catálogo y en cuotas.html, pero no se dibuja en
  // el menú lateral para ningún rol (sigue accesible desde su propia página).
  function navigationGroups() {
    const administration = [], community = [], security = [], primary = [];
    const securityPages = ['conmutador.html', 'seguridad.html', 'eventos.html', 'visitas.html', 'mapa.html', 'reportes.html'];
    const administrationOrder = [
      'analisis-cuotas.html',
      'zkteco.html',
      'infraestructura.html',
      'bases_datos.html',
      'verificacion-cuentas.html',
      'auto-users.html'
    ];
    for (const group of groups) {
      for (const item of group.items) {
        if (item.page === 'cuotas.html') continue; // Oculto, no eliminado.
        if (['index.html', 'viviendas.html'].includes(item.page)) primary.push(item);
        else if (item.page === 'calendario.html' || (item.page === 'visitas.html' && role() === 'CONDOMINO')) community.push(item);
        else if (securityPages.includes(item.page)) security.push(item);
        else if (administrationOrder.includes(item.page)) administration.push(item);
        else if (MJPermissions.canAccess('CONDOMINO', item.page)) community.push(item);
        else administration.push(item);
      }
    }
    administration.sort((a, b) => {
      const aOrder = administrationOrder.indexOf(a.page);
      const bOrder = administrationOrder.indexOf(b.page);
      return (aOrder < 0 ? administrationOrder.length : aOrder) -
        (bOrder < 0 ? administrationOrder.length : bOrder);
    });
    // El grupo Comunidad mantiene un orden estable sin alterar roles ni rutas.
    const communityOrder = ['pagos.html', 'casa-club.html', 'visitas.html', 'anuncios.html', 'calendario.html', 'directorio.html'];
    community.sort((a, b) => {
      const aIndex = communityOrder.indexOf(a.page);
      const bIndex = communityOrder.indexOf(b.page);
      return (aIndex < 0 ? communityOrder.length : aIndex) -
        (bIndex < 0 ? communityOrder.length : bIndex);
    });
    security.sort((a, b) => securityPages.indexOf(a.page) - securityPages.indexOf(b.page));
    const navigation = [
      { label: '', items: primary },
      { label: 'Administración', items: administration },
      { label: 'Comunidad', items: community },
      { label: 'Seguridad', items: security }
    ];
    // Vista operativa temporal de caseta: ocultar Inicio, Mapa y Reportes
    // exclusivamente del menú de Seguridad. No revocar APIs necesarias
    // para las tres secciones ni el acceso a "Mi cuenta" del pie de menú.
    const guard = role() === 'SEGURIDAD';
    const guardPages = new Set(['conmutador.html', 'visitas.html', 'seguridad.html', 'eventos.html']);
    const visible = guard ? navigation.filter(group => group.label === 'Seguridad') : navigation;
    return visible.map(group => ({
      ...group,
      items: group.items.filter(item =>
        MJPermissions.canAccess(role(), item.page) && (!guard || guardPages.has(item.page)))
    })).filter(group => group.items.length);
  }

  const page = () => typeof window !== 'undefined' && window.MJ_SHELL_MODE
    ? (window.MJShell?.currentPage || new URLSearchParams(location.search).get('page') || 'index.html').split(/[?#]/)[0]
    : location.pathname.split('/').pop() || 'index.html';
  const escapeHtml = value => String(value || '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
  function currentUser() {
    for (const storage of [localStorage, sessionStorage]) {
      try {
        const raw = storage.getItem('misionJardinesUsuario');
        if (raw) return JSON.parse(raw);
      } catch (_) {}
    }
    return {};
  }
  function role() {
    const user = currentUser();
    return user?.rol?.nombre || user?.rol || '';
  }

  function accountData() {
    const user = currentUser();
    const name = [user.nombre, user.apellidoPaterno].filter(Boolean).join(' ') || 'Mi cuenta';
    const userRole = user?.rol?.nombre || user?.rol || 'Usuario';
    const labels = { CONDOMINO: 'Residente', SEGURIDAD: 'Seguridad', ADMINISTRADOR: 'Administrativo', SUPER_ADMIN: 'Super Admin', MESA_DIRECTIVA: 'Mesa directiva' };
    const initials = [user.nombre, user.apellidoPaterno].filter(Boolean).map(value => value[0]).join('').toUpperCase() || 'MJ';
    return { name: escapeHtml(name), role: escapeHtml(labels[userRole] || userRole), initials: escapeHtml(initials) };
  }

  function markup() {
    const raw = page();
    const active = raw === 'reporte.html' ? 'reportes.html' : raw;
    const nav = navigationGroups().map(group => {
      const links = group.items.map(item => {
        const roles = ` data-roles="${['SUPER_ADMIN','ADMINISTRADOR','SEGURIDAD','CONDOMINO','MESA_DIRECTIVA','MANTENIMIENTO'].filter(r => MJPermissions.canAccess(r,item.page)).join(',')}"`;
        return `<a class="mj-side-link${item.page === active ? ' active' : ''}" href="${item.page}"${roles}>${icons[item.icon]}<span>${item.label}</span></a>`;
      }).join('');
      return `<div class="mj-side-group">${group.label ? `<div class="mj-side-label">${group.label}</div>` : ''}${links}</div>`;
    }).join('');
    const account = accountData();
    const accountLink = role() === 'CONDOMINO' ? '' :
      `<a class="mj-side-account${active === 'cuenta.html' ? ' active' : ''}" href="cuenta.html">${icons.account}<span><strong>${account.name}</strong><small>${account.role} · Editar cuenta</small></span></a>`;
    return `<div class="mj-side-inner">
      <div class="mj-side-logo"><img src="assets/images/logo-mision-jardines.png" alt="Misión Jardines"></div>
      <div class="mj-side-community"><strong>Misión Jardines</strong><span>Zapopan, Jalisco</span></div>
      <nav class="mj-side-nav" aria-label="Navegación principal">${nav}</nav>
      ${accountLink}
      <details class="mj-side-support"><summary>${icons.headset}<span>¿Necesitas ayuda?</span></summary><p>Soporte disponible · Lun - Vie 9:00 - 18:00</p><a href="mailto:soluciones@listoenlinea.com">Contactar soporte</a></details>
      <button class="mj-side-logout mj-push-link" type="button" hidden style="display:none!important"><span>Notificaciones</span></button>
      <button class="mj-side-logout" type="button">${icons.logout}<span>Cerrar sesión</span></button>
    </div>`;
  }

  function styles() {
    document.getElementById('mjSharedSidebarStyles')?.remove();
    const style = document.createElement('style');
    style.id = 'mjSharedSidebarStyles';
    style.textContent = `
      :root{--mj-side-width:242px;--mj-side-orange:#e9780d;--mj-side-yellow:#facc15;--mj-side-ink:#172033;--mj-side-muted:#69758d;--mj-side-line:#e4e8ef;--mj-side-transition:.24s ease}
      body.mj-shared-sidebar-enabled{box-sizing:border-box!important;width:100%!important;padding-left:var(--mj-side-width)!important;transition:padding-left var(--mj-side-transition)!important}
      body.page-calendario.mj-shared-sidebar-enabled{padding-top:0!important;padding-right:0!important;padding-bottom:0!important}
      body.mj-shared-sidebar-enabled.mj-shared-sidebar-collapsed{padding-left:0!important}
      body.mj-shared-sidebar-enabled:not(.mj-home)>header{display:none!important}
      body.mj-home.mj-shared-sidebar-enabled .mj-shell{display:block!important;grid-template-columns:none!important;min-height:100vh!important}
      body.mj-home.mj-shared-sidebar-enabled #menuButton{display:none!important}
      .mj-shared-sidebar,.mj-shared-sidebar *{box-sizing:border-box!important}
      .mj-shared-sidebar{width:var(--mj-side-width)!important;height:100dvh!important;min-width:var(--mj-side-width)!important;max-width:var(--mj-side-width)!important;position:fixed!important;inset:0 auto 0 0!important;z-index:100!important;overflow:hidden!important;margin:0!important;padding:0!important;border:0!important;border-right:1px solid var(--mj-side-line)!important;border-radius:0!important;color:var(--mj-side-ink)!important;background:#fff!important;box-shadow:8px 0 24px rgba(15,23,42,.05)!important;font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;font-size:16px!important;line-height:1.2!important;text-align:left!important;transform:translateX(0);transition:transform var(--mj-side-transition)!important}
      body.mj-shared-sidebar-collapsed .mj-shared-sidebar{transform:translateX(-100%)!important}
      .mj-side-inner{width:var(--mj-side-width)!important;height:100%!important;display:flex!important;flex-direction:column!important;margin:0!important;padding:23px 15px 16px!important;overflow:hidden!important;background:#fff!important}
      .mj-shared-sidebar .mj-side-logo{width:100%!important;height:82px!important;display:grid!important;place-items:center!important;flex:0 0 82px!important;margin:0!important;padding:0!important;overflow:hidden!important;border:0!important;border-radius:0!important;background:#fff!important;box-shadow:none!important}.mj-shared-sidebar .mj-side-logo img{width:100%!important;height:100%!important;max-width:100%!important;display:block!important;border:0!important;border-radius:0!important;box-shadow:none!important;object-fit:cover!important;object-position:center!important;filter:none!important}
      .mj-side-community{width:100%!important;flex:0 0 auto!important;margin:0!important;padding:15px 13px 14px!important;border-bottom:1px solid var(--mj-side-line)!important}.mj-side-community strong{display:block!important;margin:0!important;color:var(--mj-side-ink)!important;font-size:15px!important;font-weight:700!important}.mj-side-community span{display:block!important;margin-top:2px!important;color:#8b95a7!important;font-size:12px!important}
      .mj-side-nav{width:100%!important;max-width:none!important;min-height:0!important;display:block!important;flex:1 1 auto!important;overflow-y:auto!important;margin:0!important;padding:15px 0 8px!important;background:transparent!important;scrollbar-width:thin}.mj-side-group{width:100%!important;display:block!important;margin:0 0 15px!important}.mj-side-group[hidden]{display:none!important}.mj-side-label{display:block!important;margin:0!important;padding:0 13px 7px!important;color:#8994a8!important;font-size:10px!important;font-weight:700!important;letter-spacing:.035em!important;text-transform:uppercase!important}
      .mj-side-link{width:100%!important;height:38px!important;position:relative!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:13px!important;margin:1px 0!important;padding:0 13px!important;border:0!important;border-radius:9px!important;color:#526077!important;background:transparent!important;box-shadow:none!important;font-family:inherit!important;font-size:13px!important;font-weight:600!important;line-height:1.2!important;text-align:left!important;text-decoration:none!important;white-space:nowrap!important;transition:background .16s ease,color .16s ease!important}.mj-side-link:hover{color:var(--mj-side-orange)!important;background:#fff8f2!important}.mj-side-link.active{color:var(--mj-side-orange)!important;background:#fff5ec!important;font-weight:750!important}.mj-side-link.active:before{content:""!important;width:3px!important;position:absolute!important;inset:0 auto 0 -1px!important;border-radius:0 3px 3px 0!important;background:var(--mj-side-orange)!important}.mj-side-link[hidden]{display:none!important}
      .mj-side-icon{width:18px!important;height:18px!important;min-width:18px!important;flex:0 0 18px!important;display:block!important;margin:0!important;padding:0!important;stroke:currentColor!important;stroke-width:1.8!important;fill:none!important;stroke-linecap:round!important;stroke-linejoin:round!important}
      .mj-side-account{width:calc(100% - 2px)!important;min-height:49px!important;display:flex!important;align-items:center!important;gap:10px!important;margin:3px 1px 7px!important;padding:9px 11px!important;border:1px solid #e4e8ef!important;border-radius:11px!important;color:var(--mj-side-ink)!important;background:#fafbfe!important;text-decoration:none!important}.mj-side-account:hover,.mj-side-account.active{border-color:#f1c99f!important;background:#fff7ef!important}.mj-side-account>.mj-side-icon{color:var(--mj-side-orange)!important}.mj-side-account>span{min-width:0!important}.mj-side-account strong,.mj-side-account small{display:block!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}.mj-side-account strong{font-size:10px!important;font-weight:800!important}.mj-side-account small{margin-top:3px!important;color:#7c879a!important;font-size:8px!important}
      .mj-side-support{width:calc(100% - 2px)!important;flex:0 0 auto!important;margin:3px 1px 0!important;padding:15px 14px 12px!important;border:1px solid #f0e8df!important;border-radius:13px!important;color:var(--mj-side-ink)!important;background:linear-gradient(145deg,#fffaf6,#fff)!important;box-shadow:0 8px 24px rgba(249,115,22,.06)!important;text-align:center!important}.mj-side-support-head{display:flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;font-size:12px!important;font-weight:800!important}.mj-side-support-head .mj-side-icon{color:var(--mj-side-orange)!important}.mj-side-support p{margin:6px 0 9px!important;color:var(--mj-side-muted)!important;font-size:10px!important;line-height:1.55!important}.mj-side-support>a{width:100%!important;height:29px!important;display:grid!important;place-items:center!important;border-radius:7px!important;color:#fff!important;background:var(--mj-side-orange)!important;font-size:10px!important;font-weight:800!important;text-decoration:none!important}
      .mj-side-logout{width:calc(100% - 2px)!important;min-height:40px!important;flex:0 0 auto!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:9px!important;margin:10px 1px 0!important;padding:9px 14px!important;border:1px solid #f2d5bb!important;border-radius:10px!important;color:#bd5d0b!important;background:#fff8f2!important;font-family:inherit!important;font-size:11px!important;font-weight:800!important;cursor:pointer!important}.mj-side-logout:hover{color:#fff!important;background:var(--mj-side-orange)!important;border-color:var(--mj-side-orange)!important}
      .mj-side-tab{width:34px!important;height:46px!important;position:fixed!important;top:18px!important;left:var(--mj-side-width)!important;z-index:130!important;display:grid!important;place-items:center!important;margin:0!important;padding:0!important;border:1px solid #e4b600!important;border-left:0!important;border-radius:0 12px 12px 0!important;color:#4a3a00!important;background:linear-gradient(180deg,#fde047,var(--mj-side-yellow))!important;box-shadow:7px 4px 20px rgba(250,204,21,.24)!important;cursor:pointer!important;font-family:Inter,sans-serif!important;font-size:25px!important;font-weight:900!important;line-height:1!important;transition:left var(--mj-side-transition),background .2s ease,transform .2s ease!important}.mj-side-tab:hover{background:linear-gradient(180deg,#fef08a,#fde047)!important;transform:translateX(1px)!important}body.mj-shared-sidebar-collapsed .mj-side-tab{left:0!important}
      .mj-account-top{position:fixed!important;top:14px!important;right:22px!important;z-index:90!important;display:flex!important;align-items:center!important;gap:10px!important;padding:7px 10px 7px 8px!important;border:1px solid #e3e7ee!important;border-radius:14px!important;color:var(--mj-side-ink)!important;background:rgba(255,255,255,.94)!important;box-shadow:0 9px 28px rgba(35,42,61,.08)!important;backdrop-filter:blur(10px)!important;text-decoration:none!important;font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important}.mj-account-top-avatar{display:grid!important;place-items:center!important;width:35px!important;height:35px!important;border-radius:11px!important;color:#fff!important;background:linear-gradient(135deg,#f58b1c,#e87100)!important;font-size:10px!important;font-weight:900!important}.mj-account-top-copy{min-width:0!important}.mj-account-top-copy strong,.mj-account-top-copy small{display:block!important;max-width:160px!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}.mj-account-top-copy strong{font-size:10px!important}.mj-account-top-copy small{margin-top:3px!important;color:#7c879a!important;font-size:8px!important}.mj-account-top-arrow{color:#a0a8b7!important;font-size:15px!important}.mj-account-top:hover{border-color:#efb579!important;background:#fffaf6!important}
      .mj-account-menu-link{width:100%!important;height:38px!important;display:grid!important;place-items:center!important;margin-bottom:6px!important;border:1px solid #f0d3b5!important;border-radius:8px!important;color:#ad5709!important;background:#fffaf5!important;font-size:11px!important;font-weight:800!important;text-decoration:none!important}
      @media(max-width:1370px){:root{--mj-side-width:224px}}@media(max-width:820px){:root{--mj-side-width:min(280px,calc(100vw - 55px))}body.mj-shared-sidebar-enabled{padding-left:0!important}body.page-calendario.mj-shared-sidebar-enabled{width:100vw!important;max-width:100vw!important;padding-left:0!important;padding-right:0!important}.mj-shared-sidebar{box-shadow:20px 0 50px rgba(15,23,42,.18)!important}.mj-side-tab{top:14px!important;height:42px!important}.mj-account-top,body.mj-home .profile-wrap{display:none!important}}@media(prefers-reduced-motion:reduce){body.mj-shared-sidebar-enabled,.mj-shared-sidebar,.mj-side-tab{transition:none!important}}
    `;
    style.textContent += '.mj-side-count{display:grid;place-items:center;min-width:22px;height:22px;margin-left:auto;padding:0 5px;border-radius:99px;background:#c9f4d9;color:#0e744a;font-size:11px;font-weight:900}.mj-side-link .mj-side-count{flex:none}';
    document.head.appendChild(style);
    loadProductStyles();
  }

  // Estas hojas pertenecen al contenido de cada módulo, no a la barra lateral.
  // También deben cargarse cuando la página se abre en el iframe de app.html.
  function loadProductStyles() {
    if (!document.getElementById('mjAppDesign')) {
      const theme = document.createElement('link');
      theme.id = 'mjAppDesign';
      theme.rel = 'stylesheet';
      theme.href = 'assets/css/app-design.css?v=20260926';
      document.head.appendChild(theme);
    }
    // Overrides loaded after the legacy per-page styles and shared base theme.
    if (!document.getElementById('mjProductUI')) {
      const productUI = document.createElement('link');
      productUI.id = 'mjProductUI';
      productUI.rel = 'stylesheet';
      productUI.href = 'assets/css/product-ui.css?v=20261021-news-help';
      document.head.appendChild(productUI);
    }
    // Hoja final de homologación: sobreescribe versiones demo sin afectar la lógica.
    if (!document.getElementById('mjUnifiedUI')) {
      const unified = document.createElement('link');
      unified.id = 'mjUnifiedUI';
      unified.rel = 'stylesheet';
      unified.href = 'assets/css/ui-unificada.css?v=20261011-sin-iconos';
      document.head.appendChild(unified);
    }
    // Solo KPIs numéricos: etiqueta + valor en una fila sin microdescripciones.
    if (!document.getElementById('mjKpiCompact')) {
      const compact = document.createElement('link');
      compact.id = 'mjKpiCompact';
      compact.rel = 'stylesheet';
      compact.href = 'assets/css/kpi-compact.css?v=20261011-kpis';
      document.head.appendChild(compact);
    }
    if (!document.getElementById('mjMobileOperativo')) {
      const sheet=document.createElement('link');
      sheet.id='mjMobileOperativo';
      sheet.rel='stylesheet';
      sheet.href='assets/css/mobile-operativo.css?v=20261015-safari-fechas-compactas';
      document.head.appendChild(sheet);
    }
    // Composición responsive final para Inicio, Egresos y Casa Club.
    if (!document.getElementById('mjMobilePolish20261111')) {
      const link = document.createElement('link');
      link.id = 'mjMobilePolish20261111';
      link.rel = 'stylesheet';
      link.href = 'assets/css/mobile-polish-20261111.css?v=1';
      document.head.appendChild(link);
    }
    // Cierre consistente en los modales de todas las secciones, incluso
    // las que se cargan dentro del panel de navegación persistente.
    if (!document.getElementById('mjModalCloseStyles')) {
      const link = document.createElement('link');
      link.id = 'mjModalCloseStyles';
      link.rel = 'stylesheet';
      link.href = 'assets/css/modal-close-ui.css?v=20261208-square';
      document.head.appendChild(link);
    }
    if (!document.getElementById('mjModalCloseScript')) {
      const script = document.createElement('script');
      script.id = 'mjModalCloseScript';
      script.src = 'assets/js/modal-close-ui.js?v=20261021-purple-x';
      document.body.appendChild(script);
    }
  }

  function createSidebar() {
    document.getElementById('sidebar')?.remove();
    const aside = document.createElement('aside');
    aside.id = 'sidebar';
    aside.className = 'mj-shared-sidebar';
    aside.setAttribute('aria-label', 'Navegación principal');
    aside.innerHTML = markup();
    document.body.insertBefore(aside, document.body.firstChild);
    return aside;
  }

  function createTopAccount() {
    document.querySelector('.mj-account-top')?.remove();
    if (role() === 'CONDOMINO') return;
    if (page() === 'index.html' && !window.MJ_SHELL_MODE) {
      const menu = document.getElementById('profileMenu');
      if (menu && !menu.querySelector('.mj-account-menu-link')) {
        const link = document.createElement('a');
        link.className = 'mj-account-menu-link';
        link.href = 'cuenta.html';
        link.textContent = 'Editar mi cuenta';
        menu.prepend(link);
      }
      return;
    }
    const account = accountData();
    const link = document.createElement('a');
    link.className = 'mj-account-top';
    link.href = 'cuenta.html';
    link.setAttribute('aria-label', 'Abrir configuración de mi cuenta');
    link.innerHTML = `<span class="mj-account-top-avatar">${account.initials}</span><span class="mj-account-top-copy"><strong>${account.name}</strong><small>${account.role} · Mi cuenta</small></span><span class="mj-account-top-arrow">›</span>`;
    document.body.appendChild(link);
  }

  function permissions(aside) {
    const currentRole = role();
    if (!currentRole) return;
    aside.querySelectorAll('[data-roles]').forEach(el => {
      const allowed = el.dataset.roles.split(',').map(x => x.trim());
      el.hidden = !allowed.includes(currentRole);
    });
    // Do not show empty group headings to roles without access to their links.
    aside.querySelectorAll('.mj-side-group').forEach(group => {
      group.hidden = [...group.querySelectorAll('.mj-side-link')].every(link => link.hidden);
    });
  }

  async function alertAccountRequests(aside) {
    if (!['SUPER_ADMIN', 'ADMINISTRADOR'].includes(role())) return;
    const link = aside.querySelector('a[href="verificacion-cuentas.html"]');
    if (!link) return;
    try {
      const token = localStorage.getItem('misionJardinesToken') || sessionStorage.getItem('misionJardinesToken');
      const base = window.MJ_API_URL || (['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:3000/api' : 'https://api-misionjardines.listoenlinea.host/api');
      const response = await fetch(base + '/auth/cuentas?estatus=PENDIENTE&pagina=1', { headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(15000) });
      const data = await response.json();
      if (!response.ok || !data.ok) throw Error();
      const count = Number(data.total || 0);
      if (count > 0) { const badge = document.createElement('strong'); badge.textContent = ' (' + count + ' pendientes)'; link.appendChild(badge); link.setAttribute('aria-label', 'Verificación de cuentas: ' + count + ' solicitudes pendientes'); }
    } catch { link.title = 'Abre Verificación de cuentas para consultar solicitudes pendientes.'; }
  }

  function collapse(body, button, collapsed, persist = true) {
    body.classList.toggle('mj-shared-sidebar-collapsed', collapsed);
    button.textContent = collapsed ? '›' : '‹';
    button.setAttribute('aria-expanded', String(!collapsed));
    button.setAttribute('aria-label', collapsed ? 'Mostrar menú lateral' : 'Ocultar menú lateral');
    const scrim=document.querySelector('.mj-mobile-scrim');
    if (scrim) scrim.hidden=collapsed || !matchMedia(MOBILE).matches;
    const sidebar=document.getElementById('sidebar');
    if (sidebar) {
      sidebar.inert=collapsed;
      sidebar.setAttribute('aria-hidden', String(collapsed));
    }
    if (persist) try { localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0'); } catch (_) {}
  }

  async function logout() {
    try{await Promise.race([(window.top.MJPushLogout?.()||Promise.resolve()),new Promise(r=>setTimeout(r,2500))]);}catch{}
    ['misionJardinesToken', 'misionJardinesUsuario', STORAGE_KEY].forEach(key => localStorage.removeItem(key));
    ['misionJardinesToken', 'misionJardinesUsuario','mjCasaSeleccionada'].forEach(key => sessionStorage.removeItem(key));
    location.replace('login.html');
  }

  // El iframe embebido no solicita contadores: el shell padre los centraliza.
  // En modo página independiente el menú conserva exactamente la misma función.
  async function refreshPaymentNotices(aside) {
    if(!MJPermissions.canAccess(role(),'pagos.html'))return;
    const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
    if(!token)return;
    const selected=sessionStorage.getItem('mjCasaSeleccionada');
    const roleValue=role();
    const api=window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
    const headers={Authorization:'Bearer '+token,...(selected?{'X-Casa-Id':selected}:{})};
    const belongs=()=>token===(localStorage.getItem('misionJardinesToken')||
      sessionStorage.getItem('misionJardinesToken'))&&
      (selected||'')===(sessionStorage.getItem('mjCasaSeleccionada')||'');
    const decorate=(page,count)=>{
      const link=aside.querySelector('.mj-side-link[href="'+page+'"]');
      link?.querySelector('.mj-side-count')?.remove();
      if(count>0&&link){
        const badge=document.createElement('b');
        badge.className='mj-side-count';badge.textContent=count>99?'99+':String(count);
        badge.setAttribute('aria-label',count+' avisos');link.append(badge);
      }
    };
    // Ejecutar en paralelo: el contador de Casa Club no tiene que esperar
    // a los adeudos, ni viceversa.
    const tasks=[(async()=>{
      try{
        const response=await fetch(api+'/pagos/adeudos',{headers,cache:'no-store'});
        if(!response.ok)return;
        const result=await response.json();
        if(result.ok&&belongs()){
          window.MJAdeudos=result.data;
          decorate('pagos.html',result.data.cantidad||0);decorate('index.html',0);
          document.dispatchEvent(new CustomEvent('mj:adeudos',{detail:result.data}));
        }
      }catch(_){/* Mantener último estado ante una falla de red */ }
    })()];
    if(['ADMINISTRADOR','SUPER_ADMIN'].includes(roleValue))tasks.push((async()=>{
      try{
        const response=await fetch(api+'/casa-club/solicitudes-pendientes',{headers,cache:'no-store'});
        if(!response.ok)return;
        const result=await response.json();
        if(result.ok&&belongs())decorate('casa-club.html',result.cantidad||0);
      }catch(_){/* El contador sigue disponible al actualizar */ }
    })());
    await Promise.all(tasks);
  }

  function watchPaymentNotices(aside) {
    let lastRequested=0;
    let inFlight=null,queuedForce=false;
    const refresh=(force=false)=>{
      if(document.hidden)return;
      const now=Date.now();
      if(inFlight){
        if(force)queuedForce=true;
        return;
      }
      if(!force&&now-lastRequested<8000)return;
      lastRequested=now;
      const job=refreshPaymentNotices(aside);
      inFlight=job;
      void job.finally(()=>{
        if(inFlight!==job)return;
        inFlight=null;
        if(queuedForce){queuedForce=false;refresh(true);}
      });
    };
    document.addEventListener('mj:pagos-cambios',()=>refresh(true));
    window.addEventListener('message',event=>{
      if(!window.MJ_SHELL_MODE||event.origin!==location.origin||
          event.data?.type!=='MJ_PAGOS_CAMBIOS')return;
      const activeFrame=document.querySelector('.mj-app-frame.is-active');
      if(window.MJShell?.currentPage==='pagos.html'&&
        event.source===activeFrame?.contentWindow)refresh(true);
    });
    window.addEventListener('focus',()=>refresh());
    document.addEventListener('visibilitychange',()=>refresh());
    setInterval(()=>{if(page()==='pagos.html')refresh();},15000);
    refresh();
  }

  // Seguridad: burbuja SOLO de autorizaciones aún sin entrada.
  // La consulta responde únicamente un número, sin datos de visitantes.
  // En modo portal se ejecuta en el padre para evitar duplicados en iframes.
  function watchVisitNotices(aside) {
    if(!['SEGURIDAD','ADMINISTRADOR','SUPER_ADMIN'].includes(role()))return;
    const link=aside.querySelector('.mj-side-link[href="visitas.html"]');
    if(!link)return;
    const api=window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
    let lastRequested=0,inFlight=null,queuedForce=false;
    const request=async()=>{
      const token=localStorage.getItem('misionJardinesToken')||
        sessionStorage.getItem('misionJardinesToken');
      if(!token)return;
      try{
        const response=await fetch(api+'/visitas/pendientes',{
          headers:{Authorization:'Bearer '+token},cache:'no-store'
        });
        if(!response.ok)return;
        const data=await response.json();
        if(!data.ok||token!==(localStorage.getItem('misionJardinesToken')||
          sessionStorage.getItem('misionJardinesToken')))return;
        const count=Math.max(0,Math.floor(Number(data.cantidad)||0));
        link.querySelector('.mj-side-count')?.remove();
        if(count>0){
          const badge=document.createElement('b');
          badge.className='mj-side-count';
          badge.textContent=count>99?'99+':String(count);
          badge.setAttribute('aria-label',count+' visitas pendientes de entrada');
          badge.title=count+' visitas pendientes de entrada';
          link.appendChild(badge);
        }
      }catch(_){/* No cambiar el contador ante una falla de red */ }
    };
    const refresh=(force=false)=>{
      if(document.hidden)return;
      if(inFlight){
        if(force)queuedForce=true;
        return;
      }
      if(!force&&Date.now()-lastRequested<5000)return;
      lastRequested=Date.now();
      const task=request();
      inFlight=task;
      void task.finally(()=>{
        if(inFlight!==task)return;
        inFlight=null;
        if(queuedForce){queuedForce=false;refresh(true);}
      });
    };
    document.addEventListener('mj:visitas-cambios',()=>refresh(true));
    window.addEventListener('message',event=>{
      if(!window.MJ_SHELL_MODE||event.origin!==location.origin||
        event.data?.type!=='MJ_VISITAS_CAMBIOS')return;
      const active=document.querySelector('.mj-app-frame.is-active');
      if(window.MJShell?.currentPage==='visitas.html'&&
        event.source===active?.contentWindow)refresh(true);
    });
    window.addEventListener('focus',()=>refresh());
    document.addEventListener('visibilitychange',()=>refresh());
    setInterval(()=>refresh(),15000);
    refresh(true);
  }

  function loadHomeDashboard() {
    if (window.MJ_SHELL_MODE || page() !== 'index.html' || document.querySelector('script[data-mj-home-dashboard]')) return;
    const script = document.createElement('script');
    script.src = 'assets/js/home-dashboard.js?v=20261204-month-highlight';
    script.defer = true;
    script.dataset.mjHomeDashboard = 'true';
    document.body.appendChild(script);
  }

  async function init() {
    if (window.MJAccessReady && !await window.MJAccessReady) return;
    const body = document.body;
    if (!body || body.dataset.sharedSidebarReady === 'true') return;
    body.dataset.sharedSidebarReady = 'true';
    body.classList.add('mj-shared-sidebar-enabled');
    // Evitar que una preferencia guardada de escritorio o una espera de API
    // deje el menú cubriendo el portal al iniciar sesión en celular.
    // Se aplica ANTES de montar la barra lateral y antes de cualquier await.
    if (matchMedia(MOBILE).matches) body.classList.add('mj-shared-sidebar-collapsed');
    styles();
    if (!body.classList.contains('mj-home')) document.querySelector('body > header')?.remove();
    const aside = createSidebar();
    createTopAccount();
    if (role() !== 'SEGURIDAD' && !(role()==='CONDOMINO' && page()==='visitas.html')) {
      const houseBox=document.createElement('div');
      houseBox.style.cssText='padding:10px 12px;border-bottom:1px solid #e4e8ef';
      // Si el portal navega por iframes, el sidebar permanece montado:
      // ocultar la selección de casa únicamente durante Visitas del condómino.
      const syncVisitHouseBox=()=>{
        const hidden=role()==='CONDOMINO'&&page()==='visitas.html';
        houseBox.hidden=hidden;houseBox.style.display=hidden?'none':'';
      };
      document.addEventListener('mj:shell-activated',syncVisitHouseBox);
      window.addEventListener('popstate',syncVisitHouseBox);
      syncVisitHouseBox();
      houseBox.innerHTML='<label style="font-size:11px;font-weight:700;color:var(--mj-side-orange)">Vivienda seleccionada<select aria-label="Vivienda seleccionada" style="width:100%;margin-top:6px;padding:7px;border:1px solid #ddd;border-radius:7px"></select></label>';
      aside.querySelector('.mj-side-community').after(houseBox);
      const selector=houseBox.querySelector('select'); selector.disabled=true;
      // El menú y la navegación deben funcionar ANTES de responder /viviendas/mias.
      // Esta consulta solo completa el selector, no autoriza ninguna ruta.
      void (async()=>{
      try {
        const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
        const response=await fetch((window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api')+'/viviendas/mias',{headers:{Authorization:'Bearer '+token}});
        const data=await response.json(); if(!response.ok||!data.ok)throw Error();
        const links=data.viviendas||[];
        for(const link of [...links].sort((a,b)=>String(a.casa?.calleCorrecta||a.casa?.calle||'').localeCompare(String(b.casa?.calleCorrecta||b.casa?.calle||''),'es-MX',{numeric:true,sensitivity:'base'})||String(a.casa?.numero||'').localeCompare(String(b.casa?.numero||''),'es-MX',{numeric:true}))){const option=document.createElement('option');option.value=link.casaId;option.textContent=(link.casa.calleCorrecta||link.casa.calle)+' '+link.casa.numero;selector.append(option);}
        const selected=sessionStorage.getItem('mjCasaSeleccionada');
        if(links.some(l=>String(l.casaId)===selected))selector.value=selected;
        else if(selected && !['viviendas.html','cuenta.html'].includes(page())) {sessionStorage.removeItem('mjCasaSeleccionada');const destino=role()==='CONDOMINO'?'pagos.html':'viviendas.html';if(window.MJ_SHELL_MODE)window.MJShell?.navigate(destino,{replace:true});else location.replace(destino);return;}
        if(!links.length){const option=document.createElement('option');option.textContent='Sin vivienda vinculada';selector.append(option);}
        selector.disabled=links.length<2;
        selector.addEventListener('change',()=>{sessionStorage.setItem('mjCasaSeleccionada',selector.value);if(window.MJ_SHELL_MODE)window.MJShell?.reload();else location.reload();});
      } catch (_) {const option=document.createElement('option');option.textContent='Consulta Mis viviendas';selector.append(option);}
      })();

    }

    permissions(aside);
    // El menú padre gestiona contadores de toda la aplicación; no duplicar
    // solicitudes desde cada iframe conservado en memoria.
    const embeddedShell=window.parent!==window&&new URLSearchParams(location.search).get('_mjFrame')==='1';
    if(!embeddedShell){
      watchPaymentNotices(aside);
      watchVisitNotices(aside);
      void alertAccountRequests(aside);
    }
    aside.querySelector('.mj-side-logout:not(.mj-push-link)')?.addEventListener('click', logout);
    const pushLink=aside.querySelector('.mj-push-link');
    const showPush=()=>{try{if(window.top.MJPushSettings&&pushLink){pushLink.hidden=false;pushLink.style.removeProperty('display');}}catch{}};
    pushLink?.addEventListener('click',()=>{try{window.top.MJPushSettings?.();}catch{}});
    showPush();setTimeout(showPush,1500);setTimeout(showPush,5000);
    try{window.top.addEventListener('mj-push-ready',showPush,{once:true});}catch{}

    if (page() === 'visitas.html' && !document.querySelector('script[data-house-fields]')) {
      const script = document.createElement('script');
      script.src = 'assets/js/house-fields.js?v=1';
      script.defer = true;
      script.dataset.houseFields = 'true';
      document.body.appendChild(script);
    }

    loadHomeDashboard();
    if (role() !== 'CONDOMINO' && page() !== 'login.html' && !document.querySelector('script[data-mj-global-search]')) {
      const search = document.createElement('script');
      search.src = 'assets/js/global-search.js?v=20261208-assistant-ui2';
      search.dataset.mjGlobalSearch = 'true';
      document.body.appendChild(search);
    }

    document.querySelector('.mj-side-tab')?.remove();
    document.querySelector('.mj-mobile-scrim')?.remove();
    const scrim = document.createElement('button');
    scrim.type = 'button';
    scrim.className = 'mj-mobile-scrim';
    scrim.setAttribute('aria-label', 'Cerrar menú');
    scrim.hidden = true;
    document.body.appendChild(scrim);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mj-side-tab';
    button.title = 'Ocultar / mostrar menú';
    button.setAttribute('aria-controls', 'sidebar');
    document.body.appendChild(button);

    let stored = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch (_) {}
    // En cada carga móvil el menú inicia cerrado, aunque el usuario lo haya
    // dejado abierto en una visita previa. En escritorio se conserva la elección.
    let collapsed = matchMedia(MOBILE).matches || stored === '1';
    button.addEventListener('click', () => collapse(body, button, !body.classList.contains('mj-shared-sidebar-collapsed')));
    scrim.addEventListener('click', () => collapse(body, button, true));
    matchMedia(MOBILE).addEventListener('change', () => {
      if (matchMedia(MOBILE).matches) collapse(body, button, true, false);
      else scrim.hidden = true;
    });
    // El tour debe mostrar el contenido, nunca un menú que tape las zonas
    // resaltadas. No persistir este cierre: el usuario puede abrirlo manualmente.
    document.addEventListener('mj:portal-tour-start', () => {
      if (matchMedia(MOBILE).matches) collapse(body, button, true, false);
    });
    aside.addEventListener('click', event => {
      if (matchMedia(MOBILE).matches && event.target.closest('a')) collapse(body, button, true);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && matchMedia(MOBILE).matches && !body.classList.contains('mj-shared-sidebar-collapsed')) {
        collapse(body, button, true); button.focus();
      }
    });
    collapse(body, button, collapsed, false);
  }

  function initEmbedded() {
    // Navegación persistente: el documento interior conserva sus propias
    // funciones, pero no vuelve a dibujar la barra lateral ni el perfil global.
    const style = document.createElement('style');
    style.id = 'mjEmbeddedStyles';
    style.textContent = `
      body.mj-embedded{width:100%!important;max-width:100%!important;padding-left:0!important}
      body.mj-embedded .mj-sidebar,body.mj-embedded #sidebar,
      body.mj-embedded .mj-side-tab,body.mj-embedded .mj-account-top,
      body.mj-embedded .mj-mobile-scrim,body.mj-embedded .profile-wrap{display:none!important}
      body.mj-embedded.mj-home .mj-shell{display:block!important;grid-template-columns:none!important}
      body.mj-embedded.mj-home #menuButton{display:none!important}
      body.mj-embedded.mj-home #searchForm{visibility:hidden!important;pointer-events:none!important}
      body.mj-embedded:not(.mj-home)>header{display:none!important}
    `;
    document.head.appendChild(style);
    // Mantener las mismas reglas visuales de las páginas independientes.
    // El iframe no dibuja otra barra lateral; mj-embedded anula su espacio.
    // El menú vive en el marco exterior: aquí nunca debe bloquear el scroll.
    document.body.classList.add('mj-embedded', 'mj-shared-sidebar-enabled', 'mj-shared-sidebar-collapsed');
    loadProductStyles();
    loadHomeDashboard();
    // Solo documentos y enlaces internos aprobados por la misma política de
    // roles. Los enlaces externos siguen abriéndose fuera del panel.
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey || link.hasAttribute('download') ||
          link.target === '_blank') return;
      let href;
      try { href = new URL(link.href, location.href); } catch (_) { return; }
      if (href.origin !== location.origin) { link.target = '_blank'; link.rel = 'noopener noreferrer'; return; }
      const target = href.pathname.split('/').pop();
      if (!MJPermissions.pages.includes(target)) return;
      event.preventDefault();
      const roleName = window.MJVerifiedRole || role();
      if (!MJPermissions.canAccess(roleName, target)) return;
      href.searchParams.delete('_mjFrame');
      window.parent.postMessage({type:'MJ_SHELL_NAVIGATE',target:target+href.search+href.hash},location.origin);
    }, true);
  }

  function initStandalone() {
    init();
    // Los enlaces guardados pueden abrir una sección sin pasar por app.html.
    if (!window.MJ_SHELL_MODE && !document.getElementById('mjMobileRefreshScript')) {
      const script = document.createElement('script');
      script.id = 'mjMobileRefreshScript';
      script.src = 'assets/js/mobile-refresh.js?v=20261021-refresco-scroll';
      document.head.appendChild(script);
    }
    // Compatibilidad con enlaces guardados a antiguas páginas HTML: el
    // primer clic entra al portal persistente; después el marco no se recarga.
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
      let href;
      try { href = new URL(link.href, location.href); } catch (_) { return; }
      const target = href.pathname.split('/').pop();
      if (href.origin !== location.origin || !MJPermissions.pages.includes(target) ||
          !MJPermissions.canAccess(role(), target)) return;
      event.preventDefault();
      location.assign('app.html?page='+encodeURIComponent(target+href.search+href.hash));
    }, true);
  }

  const embedded = window.parent !== window && new URLSearchParams(location.search).get('_mjFrame') === '1';
  const entry = embedded ? initEmbedded : initStandalone;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', entry, { once: true });
  else entry();
})();
