(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const section = $('adminPaymentHistory');
  const raw = localStorage.getItem('misionJardinesUsuario') || sessionStorage.getItem('misionJardinesUsuario');
  let user;
  try { user = JSON.parse(raw || '{}'); } catch { return; }
  const role = user?.rol?.nombre || user?.rol;
  if (!section || !['SUPER_ADMIN', 'ADMINISTRADOR'].includes(role)) return;
  section.hidden = false;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = value => Number(value || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const stamp = value => {
    if (!value) return 'No registrada';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'No registrada' : (typeof window!=='undefined'&&window.MJDateDisplay?.formatDateTime(date)||new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',dateStyle:'short',timeStyle:'short'}).format(date));
  };
  let page = 1, total = 0, revision = 0;
  const mobile=typeof matchMedia==='function'?matchMedia('(max-width:700px)'):null;
  const API=typeof window!=='undefined'&&window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
  const token=()=>localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
  const now = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const start = new Date(Date.UTC(Number(now.year), Number(now.month) - 1 - (Number(now.day) < 11 ? 1 : 0), 11));
  $('historyPeriod').value = start.toISOString().slice(0, 7);
  function months(payment) {
    if(payment.reparto?.length)return payment.reparto.map(d=>'<small>'+esc(d.calle)+' · Casa '+esc(d.numero)+': '+esc(d.meses)+' mes(es) '+(d.aplicado?'acreditados':'por confirmar')+'</small>').join('');
    if (payment.tipoPago === 'EXTRAORDINARIO') return '<strong class="history-month-count">0</strong><small>Extraordinario</small>';
    if (!payment.movimientos.length) return '<strong class="history-month-count">—</strong><small>Sin aumento registrado</small>';
    const completed = m => m.estado === 'COMPLETADO' && m.tagsTotal > 0 && m.tagsAplicados === m.tagsTotal;
    const total = payment.movimientos.filter(completed).reduce((sum, m) => sum + Number(m.meses || 0), 0);
    const detail = payment.movimientos.map(m => {
      if (!m.meses) return 'Abono sin avance';
      if (completed(m)) return esc(m.meses) + ' · Aplicados a todos los TAGs';
      if (m.tagsAplicados) return esc(m.meses) + ' · Aplicados a ' + esc(m.tagsAplicados) + '/' + esc(m.tagsTotal) + ' TAGs';
      const label = { PENDIENTE: 'pendiente', ERROR: 'error de sincronización', CONFLICTO: 'requiere revisión', SIN_TAGS: 'sin TAGs' }[m.estado] || 'requiere revisión';
      return esc(m.meses) + ' · Sin entrega confirmada (' + label + ')';
    }).join('<br>');
    return '<strong class="history-month-count">' + total + '</strong><small>Meses completos aplicados</small><small>' + detail + '</small>';
  }
  function previousDate(payment) {
    if (payment.tipoPago === 'EXTRAORDINARIO') return 'No aplica: extraordinario';
    if (!payment.movimientos.length) return 'No registrada para este pago';
    if (payment.movimientos.every(m => !Number(m.meses))) return 'No aplica: abono sin avance';
    const snapshots = payment.movimientos.flatMap(m => m.tags || []);
    if (!snapshots.length) return 'No registrada para este pago';
    return snapshots.map(t => '<div>TAG ' + esc(t.numeroTarjeta) + ': <b>' + esc(t.fechaAntes || 'No registrada') + '</b></div>').join('');
  }
  function diagnostico(p){
    if(p.estatus!=='PENDIENTE_VALIDACION')return '';
    const d=p.diagnostico||{};
    const datos=[['Avisos consultados',d.avisosConsultados],['Avisos autorizados',d.avisosAutenticados],['Coincidencia importe y fecha',d.importeYFecha],['Identificador coincidente',d.identificador]].filter(x=>x[1]!=null);
    return '<details class="history-diagnosis"><summary>Ver motivo</summary>'+
      '<strong>'+esc(d.causa||'Diagnóstico de validación')+'</strong>'+
      '<p>'+esc(d.detalle||'Todavía no hay un diagnóstico guardado. Actualiza el historial después de la siguiente consulta bancaria.')+'</p>'+
      (d.fechaRevision?'<small>Última consulta: '+esc(stamp(d.fechaRevision))+'</small>':'')+
      '<small>Incidencias registradas: '+esc(d.intentos||0)+'</small>'+
      datos.map(([k,v])=>'<small>'+esc(k)+': '+esc(v)+'</small>').join('')+'</details>';
  }
  function row(p) {
    const status = { VALIDADO: 'Pagado', PENDIENTE_VALIDACION: 'En revisión', RECHAZADO: 'Rechazado' }[p.estatus] || 'Sin estado';
    const clase=p.estatus==='VALIDADO'?'paid':p.estatus==='RECHAZADO'?'failed':'pending';
    const estado='<span class="history-status '+clase+'">'+esc(status)+'</span>'+
      (p.conciliadoManual?'<small>Conciliado por Administración</small>':'')+diagnostico(p);
    const tags = p.tags.length ? p.tags.map(t => '<div class="history-tag">TAG ' + esc(t.numeroTarjeta) + ' · <b>' + esc(t.fechaFin || 'Sin fecha') + '</b></div><small class="history-tag-read">Lectura: ' + esc(stamp(t.ultimaLectura)) + (t.enControlador ? '' : ' · Presencia no confirmada') + '</small>').join('') : 'Sin TAGs asociados';
    return '<tr class="history-record"><td data-label="Folio de pago"><b>' + esc(p.folioReporte) + '</b><small>Banco: ' + esc(p.folioOperacion) + '</small></td><td data-label="Depósito">' + esc(p.fechaOperacion) + '<small>' + esc(p.horaOperacion) + '</small></td><td data-label="Monto">' + esc(money(p.monto)) + '<small>Recargo: ' + esc(money(p.recargo)) + '</small></td><td data-label="Meses aplicados" class="history-months">' + months(p) + '</td><td data-label="Fecha anterior al pago">' + previousDate(p) + '</td><td data-label="Reportado por / vivienda">' + esc(p.nombreReportante || 'No registrado') + '<small>' + (p.reparto?.length?p.reparto.map(d=>esc(d.calle)+' · '+esc(d.numero)+': '+esc(money(d.monto))).join('<br>'):esc(p.calleSnapshot) + ' · ' + esc(p.numeroCasaSnapshot)) + '</small></td><td data-label="Subido al sistema">' + esc(stamp(p.creadoEn)) + '</td><td data-label="Estado" class="history-status-cell">' + estado + '</td><td data-label="Vigencia TAG (última lectura)">' + tags + '</td></tr>';
  }
  async function load() {
    const current = ++revision;
    $('historyRows').innerHTML = '<tr><td colspan="9">Cargando historial…</td></tr>';
    $('historyPrev').disabled = $('historyNext').disabled = true;
    try {
      const response = await fetch(API+'/pagos/historial?periodo=' + encodeURIComponent($('historyPeriod').value) + '&pagina=' + page+(mobile?.matches?'&vista=movil':''), { cache:'no-store',headers: { Authorization: 'Bearer ' + token() } });
      const result = await response.json();
      if (current !== revision) return;
      if (!response.ok || !result.ok) throw Error(result.message || 'No se pudo consultar el historial.');
      total = Number(result.total); page = Number(result.pagina);
      const maxPage=Math.max(1,Math.ceil(total/result.limite));
      if(page>maxPage){page=maxPage;return load();}
      const end = new Date(result.hastaExclusiva + 'T12:00:00Z'); end.setUTCDate(end.getUTCDate() - 1);
      $('historyRange').textContent = 'Depósitos del ' + result.desde + ' al ' + end.toISOString().slice(0, 10) + ' · ' + total + ' comprobante(s) enviados desde Pagos.';
      $('historyRows').innerHTML = result.data.length ? result.data.map(row).join('') : '<tr><td colspan="9">No hay pagos reportados en este periodo.</td></tr>';
      $('historyPage').textContent = 'Página ' + page + ' de ' + Math.max(1, Math.ceil(total / result.limite));
      $('historyPrev').disabled = page <= 1;
      $('historyNext').disabled = page * result.limite >= total;
    } catch (error) {
      if (current !== revision) return;
      $('historyRows').innerHTML = '<tr><td colspan="9">' + esc(error.message) + '</td></tr>';
      $('historyRange').textContent = 'Consulta no disponible. Intenta actualizar de nuevo.';
      $('historyPage').textContent = '';
    }
  }
  $('historyPeriod').addEventListener('change', () => { page = 1; load(); });
  $('historyRefresh').addEventListener('click', load);
  $('historyPrev').addEventListener('click', () => { if (page > 1) { page--; load(); } });
  $('historyNext').addEventListener('click', () => { page++; load(); });
  const panel=$('historyCollapse'),toggle=$('historyToggle');
  let refresco=null;
  function syncToggle(){toggle.setAttribute('aria-expanded',String(Boolean(panel.open)));}
  toggle.addEventListener('click',()=>{panel.open=!panel.open;syncToggle();});
  syncToggle();
  mobile?.addEventListener?.('change',()=>{page=1;if(panel.open)void load();});
  // Evitar reemplazar los detalles que el administrador está leyendo.
  function leyendoDiagnostico(){return Boolean($('historyRows').querySelector?.('.history-diagnosis[open]'));}
  function visibleLoad(){if(panel.open!==false&&!document.hidden&&!leyendoDiagnostico())void load();}
  panel.addEventListener('toggle',()=>{
    syncToggle();
    if(panel.open){void load();if(!refresco)refresco=setInterval(visibleLoad,15000);}
    else{revision++;clearInterval(refresco);refresco=null;}
  });
  document.addEventListener('pagos:actualizados',visibleLoad);
  document.addEventListener('visibilitychange',visibleLoad);
  if(panel.open)visibleLoad();
})();
