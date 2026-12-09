(async function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const token = localStorage.getItem('misionJardinesToken') || sessionStorage.getItem('misionJardinesToken');
  let user;
  try { user = JSON.parse(localStorage.getItem('misionJardinesUsuario') || sessionStorage.getItem('misionJardinesUsuario') || '{}'); } catch { user = {}; }
  if (!token) { location.replace('login.html'); return; }
  const role = user?.rol?.nombre || user?.rol;
  if (!['SUPER_ADMIN', 'ADMINISTRADOR'].includes(role)) { $('adminAccess').textContent = 'Esta página es exclusiva de Administración.'; return; }
  const API = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:3000/api' : 'https://api-misionjardines.listoenlinea.host/api';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const labels = { PRUEBA_SIN_ENVIO: 'Prueba sin envío', CREADO: 'Creadas', EXISTENTE: 'Ya existentes', VINCULADO_EXISTENTE: 'Vinculadas a cuenta existente', ENVIADO: 'Enviado a correo', ERROR: 'Error', REVISAR: 'Revisar', ACEPTADA_O_NO_ELEGIBLE: 'Cuenta ya aceptada o no disponible', SIN_ENVIAR: 'Sin enviar', ENVIANDO: 'Enviando', REQUIERE_CORRECCION: 'Corrección pendiente', ABIERTO: 'Abierto', CORREGIDO: 'Corregido' };
  const name = u => [u.nombre, u.apellidoPaterno, u.apellidoMaterno].filter(Boolean).join(' ');
  let page = 1, total = 0, filteredTotal = 0, reportPage = 1, reportTotal = 0, busy = false, rows = [], reports = [], houses = [];
  async function api(path, body, method = 'GET', namespace = '/auto-users') {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), /invitacion/.test(path) ? 90000 : 45000);
    try {
      const response = await fetch(API + namespace + path, { method, signal: controller.signal, headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
      let data;
      try { data = await response.json(); }
      catch { throw Error('El servidor respondió sin un resultado válido (HTTP ' + response.status + '). Revisa que el backend esté actualizado.'); }
      if (!response.ok || !data.ok) throw Error(data.message || 'No fue posible completar la operación (HTTP ' + response.status + ').');
      return data;
    } catch (error) {
      if (error.name === 'AbortError') throw Error('No se recibió respuesta del servidor a tiempo. Actualiza la tabla antes de reintentar: la operación podría haberse completado.');
      if (error instanceof TypeError) throw Error('No se pudo contactar al servidor. Revisa la conexión y actualiza la tabla antes de reintentar.');
      throw error;
    } finally { clearTimeout(timeout); }
  }

  let singleUserId = null, singleEligible = false, singleKey = '', singleSignature = '';
  function singleButtons() {
    $('singleRegistrationFields').disabled = busy;
    $('createSingleUser').disabled = busy;
    $('sendSingleInvitation').disabled = busy || !singleUserId || !singleEligible;
  }
  function invalidateSingleRegistration() {
    if (singleUserId) {
      singleUserId = null; singleEligible = false;
      $('singleStatus').textContent = 'Datos modificados. Presiona Crear prerregistro para preparar otra cuenta.';
      singleButtons();
    }
  }
  for (const event of ['input', 'change']) $('singleRegistrationForm').addEventListener(event, invalidateSingleRegistration);
  $('singleRegistrationForm').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !$('singleRegistrationForm').reportValidity()) return;
    const data = { casaId: Number($('singleHouse').value), nombreCompleto: $('singleFullName').value.trim(),
      correo: $('singleEmail').value.trim(), telefono: $('singlePhone').value.trim() };
    const signature = JSON.stringify(data);
    if (singleSignature !== signature) {
      singleSignature = signature; singleKey = crypto.randomUUID().replace(/-/g, '');
    }
    setBusy(true); $('singleStatus').textContent = 'Creando prerregistro…';
    try {
      const result = await api('/individual', { ...data, claveSolicitud: singleKey }, 'POST');
      singleUserId = result.usuarioId;
      singleEligible = !result.cuentaAceptada && result.estatus === 'PENDIENTE';
      $('singleStatus').textContent = 'Cuenta #' + singleUserId + (singleEligible
        ? ' preparada para ' + data.correo + '. Presiona Enviar invitación para mandarle el enlace.'
        : ' ya registrada. Su estado actual no permite enviar una invitación.');
      page = 1;
      try { await load(); }
      catch (error) { $('singleStatus').textContent += ' No se pudo actualizar la tabla: ' + error.message; }
    } catch (error) { $('singleStatus').textContent = error.message; }
    finally { setBusy(false); }
  });
  $('sendSingleInvitation').addEventListener('click', async () => {
    if (!busy && singleUserId && singleEligible) await individual(singleUserId, 'singleStatus');
  });

  let trialRows = [], trialPage = 1, trialTotal = 0, editingTrial = false;
  let trialId = null, trialAccepted = false, trialAvailable = false;
  let trialKey = sessionStorage.getItem('autoUsersTrialKey');
  if (!trialKey) { trialKey = crypto.randomUUID().replace(/-/g, ''); sessionStorage.setItem('autoUsersTrialKey', trialKey); }
  function trialButtons() {
    $('createTrial').disabled = busy || !trialAvailable;
    $('generateTrialLink').disabled = busy || !trialId || trialAccepted;
    $('copyTrialLink').disabled = busy || !$('trialLink').value;
    $('trialPrevious').disabled = busy || trialPage <= 1; $('trialNext').disabled = busy || trialPage * 50 >= trialTotal;
  }
  async function trialAction(create) {
    if (busy) return;
    setBusy(true); $('trialLink').value = '';
    try {
      if (create) {
        const data = await api('/prueba/crear', { casaId: Number($('trialHouse').value), clavePrueba: trialKey }, 'POST');
        trialId = data.usuarioId; trialAccepted = data.cuentaAceptada;
        $('trialStatus').textContent = 'Cuenta de prueba #' + trialId + (trialAccepted ? ' · Aceptada: prueba completada.' : ' · Pendiente. Genera su enlace sin enviar.');
      } else {
        const data = await api('/prueba/' + trialId + '/enlace', { frontendUrl: new URL('.', location.href).href }, 'POST');
        $('trialLink').value = data.enlace;
        $('trialStatus').textContent = 'Enlace generado. No se envió ningún correo. Cópialo y ábrelo en incógnito.';
      }
      await load();
    } catch (error) { $('trialStatus').textContent = error.message; }
    finally { setBusy(false); }
  }
  $('createTrial').addEventListener('click', () => trialAction(true));
  $('generateTrialLink').addEventListener('click', () => trialAction(false));
  $('copyTrialLink').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('trialLink').value); $('trialStatus').textContent = 'Enlace copiado. Ábrelo en incógnito.'; }
    catch { $('trialLink').focus(); $('trialLink').select(); $('trialStatus').textContent = 'Copia el enlace seleccionado y ábrelo en incógnito.'; }
  });
  async function loadTrials() {
    const data = await api('/prueba/usuarios?pagina=' + trialPage);
    trialRows = data.registros; trialTotal = Number(data.total);
    if (!trialRows.length && trialPage > 1) { trialPage--; return loadTrials(); }
    $('trialPage').textContent = 'Página ' + trialPage + ' · ' + trialTotal + ' cuenta(s) de prueba';
    const selected = trialRows.find(u => Number(u.id) === Number(trialId));
    if (selected) trialAccepted = selected.cuentaAceptada;
    $('trialRows').innerHTML = trialRows.length ? trialRows.map(u => '<tr><td>#' + esc(u.id) + ' / #' + esc(u.condominoId) + '</td><td>' + esc(u.condomino?.nombreCompleto || name(u)) + '</td><td>' + (u.viviendas || [u.casa]).filter(Boolean).map(c => esc(c.calleCorrecta || c.calle) + ' ' + esc(c.numero)).join('<br>') + '</td><td>' + esc(u.nombreUsuario) + '<small>' + esc(u.correo || 'Sin e-mail') + ' · ' + esc(u.telefono || 'Sin teléfono') + '</small></td><td>' + esc(u.estatus) + '<small>Aceptada: ' + (u.cuentaAceptada ? 'Sí' : 'No') + '</small></td><td>' + esc(labels[u.invitacion?.envioEstado] || u.invitacion?.envioEstado || 'Sin invitación') + '</td><td><button type="button" data-trial-edit="' + esc(u.id) + '">Ver / editar</button>' + (!u.cuentaAceptada ? '<button type="button" data-trial-link="' + esc(u.id) + '">Enlace sin enviar</button>' : '') + '<button type="button" class="secondary" data-trial-delete="' + esc(u.id) + '">Borrar</button></td></tr>').join('') : '<tr><td colspan="7">No hay cuentas generadas como prueba.</td></tr>';
    for (const b of document.querySelectorAll('[data-trial-edit]')) b.addEventListener('click', () => edit(b.dataset.trialEdit, true));
    for (const b of document.querySelectorAll('[data-trial-link]')) b.addEventListener('click', () => { trialId = Number(b.dataset.trialLink); trialAccepted = false; trialAction(false); });
    for (const b of document.querySelectorAll('[data-trial-delete]')) b.addEventListener('click', () => deleteTrial(Number(b.dataset.trialDelete)));
    trialButtons();
  }
  let deletingTrialId = null, deletingTrial = false;
  function deleteTrial(id) {
    if (busy) { $('trialStatus').textContent = 'Hay una operación en curso. Espera su resultado antes de borrar.'; return; }
    deletingTrialId = id;
    $('deleteTrialDescription').textContent = '¿Quieres borrar permanentemente la cuenta de prueba #' + id + '?';
    $('deleteTrialMessage').textContent = '';
    $('confirmDeleteTrial').disabled = false; $('cancelDeleteTrial').disabled = false;
    $('deleteTrialDialog').showModal();
  }
  $('cancelDeleteTrial').addEventListener('click', () => {
    if (deletingTrial) return;
    deletingTrialId = null; $('deleteTrialDialog').close();
    $('trialStatus').textContent = 'Borrado cancelado. La cuenta se conserva.';
  });
  $('deleteTrialDialog').addEventListener('cancel', event => {
    if (deletingTrial) { event.preventDefault(); return; }
    deletingTrialId = null; $('trialStatus').textContent = 'Borrado cancelado. La cuenta se conserva.';
  });
  $('confirmDeleteTrial').addEventListener('click', async () => {
    if (deletingTrial || deletingTrialId === null) return;
    const id = deletingTrialId;
    deletingTrial = true; setBusy(true);
    $('confirmDeleteTrial').disabled = true; $('cancelDeleteTrial').disabled = true;
    $('deleteTrialMessage').textContent = $('trialStatus').textContent = 'Borrando cuenta de prueba #' + id + '…';
    try {
      const data = await api('/prueba/' + id, null, 'DELETE');
      if (Number(trialId) === id) { trialId = null; trialAccepted = false; $('trialLink').value = ''; }
      deletingTrialId = null; $('deleteTrialDialog').close();
      $('trialStatus').textContent = data.mensaje;
      try { await load(); }
      catch (error) { $('trialStatus').textContent = 'La cuenta se eliminó, pero no se pudo actualizar la tabla. ' + error.message; }
    } catch (error) { $('deleteTrialMessage').textContent = $('trialStatus').textContent = error.message; }
    finally {
      deletingTrial = false; setBusy(false);
      $('confirmDeleteTrial').disabled = false; $('cancelDeleteTrial').disabled = false;
    }
  });
  $('trialPrevious').addEventListener('click', () => { if (!busy && trialPage > 1) { trialPage--; loadTrials().catch(e => { $('trialStatus').textContent = e.message; }); } });
  $('trialNext').addEventListener('click', () => { if (!busy && trialPage * 50 < trialTotal) { trialPage++; loadTrials().catch(e => { $('trialStatus').textContent = e.message; }); } });
  function buttons(u) {
    if (u.cuentaAceptada || u.estatus && u.estatus !== 'PENDIENTE') return '—';
    return '<button type="button" data-edit="' + esc(u.id) + '">Editar</button><button type="button" data-invite="' + esc(u.id) + '">Enviar</button>';
  }
  function deleteButton(u) {
    // La lista puede recibir el TINYINT de MySQL como 0 en lugar de false.
    return u.estatus === 'PENDIENTE' && [false, 0, '0'].includes(u.cuentaAceptada) && !u.esPrueba
      ? '<button type="button" class="secondary" data-delete-preregistration="' + esc(u.id) + '">Borrar prerregistro</button>'
      : '';
  }
  async function deletePreregistration(id) {
    const row = rows.find(u => String(u.id) === id);
    if (busy || !row || !await window.MJDialogs.ask("deletePre",'¿Borrar el prerregistro de ' + name(row) + ' (condómino #' + row.condominoId + ')? Se eliminarán la invitación y los reportes del prerregistro. El condómino y sus viviendas se conservan.')) return;
    const status = $('preregistrationStatus');
    setBusy(true);
    status.textContent = 'Borrando prerregistro…';
    try {
      const data = await api('/' + id, null, 'DELETE');
      status.textContent = data.mensaje;
      try { await load(); }
      catch (error) { status.textContent = data.mensaje + ' No se pudo actualizar la tabla: ' + error.message; }
    } catch (error) { status.textContent = error.message; }
    finally { setBusy(false); }
  }
  async function loadRequests() {
    try {
      const data = await api('?estatus=PENDIENTE&pagina=1', null, 'GET', '/auth/cuentas');
      $('pendingRequestsState').textContent = Number(data.total || 0) + ' solicitud(es) pendiente(s) de revisión administrativa.';
      $('pendingRequestsList').innerHTML = (data.solicitudes || []).map(request => '<p><strong>' + esc(name(request.usuario || {})) + '</strong> · ' + esc(request.calle || request.tipoCuenta) + ' ' + esc(request.numeroCasa || '') + '<small>' + esc(request.usuario?.telefono || 'Sin teléfono') + ' · ' + esc(request.usuario?.correo || '') + '</small></p>').join('');
    } catch (error) { $('pendingRequestsState').textContent = 'No se pudieron consultar las solicitudes. ' + error.message; }
  }
  // El directorio completo se descarga una vez por actualización real.
  // Filtrar y paginar no dispara consultas de red ni reordena cada tecla.
  const collator=new Intl.Collator('es-MX',{numeric:true,sensitivity:'base'});
  const normalSearch=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const address=c=>String(c.calleCorrecta||c.calle||'');
  const compareHouse=(a,b)=>collator.compare(address(a),address(b))||collator.compare(String(a.numero||''),String(b.numero||''));
  const housesOf=u=>(u.viviendas?.length?u.viviendas:[u.casa].filter(Boolean));
  const accepted=u=>[true,1,'1'].includes(u.cuentaAceptada);
  let directory=[],streetKeys=[];
  function indexDirectory(){
    directory=rows.map(u=>{
      const viviendas=[...housesOf(u)].sort(compareHouse);
      u.viviendas=viviendas;
      const text=normalSearch([name(u),u.nombreUsuario,u.correo,u.telefono,...viviendas.map(c=>address(c)+' '+c.numero)].filter(Boolean).join(' '));
      return {u,viviendas,text,addresses:viviendas.map(c=>({street:normalSearch(address(c)),number:normalSearch(c.numero)})),phone:String(u.telefono||'').replace(/\D/g,'')};
    }).sort((a,b)=>(a.viviendas.length&&b.viviendas.length?compareHouse(a.viviendas[0],b.viviendas[0]):b.viviendas.length-a.viviendas.length)||collator.compare(name(a.u),name(b.u))||Number(a.u.id)-Number(b.u.id));
    const select=$('accountStreet'),previous=select.value,streets=new Map();
    for(const {viviendas} of directory)for(const c of viviendas)if(address(c))streets.set(normalSearch(address(c)),address(c));
    select.innerHTML='<option value="">Todas las calles</option>'+[...streets].sort((a,b)=>collator.compare(a[1],b[1])).map(([key,label])=>'<option value="'+esc(key)+'">'+esc(label)+'</option>').join('');
    streetKeys=[...streets.keys()].sort((a,b)=>b.length-a.length);
    select.value=streets.has(previous)?previous:'';
  }
  function renderUsers(){
    const query=normalSearch($('accountSearch').value),words=query.split(/\s+/).filter(Boolean);
    // Si se escribe calle + número, el número debe coincidir con esa
    // vivienda, no con el teléfono, correo u otra casa del condómino.
    const queryStreet=streetKeys.find(k=>query.startsWith(k+' ')&&/^\d[\da-z.-]*$/.test(query.slice(k.length+1)));
    const queryNumber=queryStreet?query.slice(queryStreet.length+1):'';
    const street=$('accountStreet').value,accept=$('accountAccepted').value,invite=$('accountInvite').value;
    const matches=directory.filter(({u,addresses,text,phone})=>
      (!street||addresses.some(c=>c.street===street))&&
      (!accept||(accept==='si')===accepted(u))&&
      (!invite||(u.invitacion?.envioEstado||'SIN_INVITACION')===invite)&&
      (queryStreet?addresses.some(c=>c.street===queryStreet&&c.number.startsWith(queryNumber)):words.every(w=>text.includes(w)||(/^\d{7,}$/.test(w)&&phone.includes(w)))));
    filteredTotal=matches.length;
    const max=Math.max(1,Math.ceil(filteredTotal/50));page=Math.max(1,Math.min(page,max));
    const visible=matches.slice((page-1)*50,page*50).map(x=>x.u);
    $('userCount').textContent=filteredTotal===total?total+' cuenta(s) vinculadas a condóminos':filteredTotal+' de '+total+' cuenta(s)';
    $('usersPage').textContent='Página '+page+' de '+max;
    $('usersPrevious').disabled=busy||page<=1;$('usersNext').disabled=busy||page*50>=filteredTotal;
    $('autoUserRows').innerHTML = visible.length ? visible.map(u => '<tr><td>' + esc(name(u)) + '<small>Condómino #' + esc(u.condominoId) + '</small></td><td>' + (u.viviendas || []).map(c => esc(c.calleCorrecta || c.calle) + ' ' + esc(c.numero)).join('<br>') + '</td><td>' + esc(u.nombreUsuario || u.correo) + '<small>' + esc(u.correo || 'Sin e-mail') + '</small></td><td>' + esc(u.telefono || 'Sin teléfono') + '</td><td>' + ([true, 1, '1'].includes(u.cuentaAceptada) ? 'Sí' : 'No') + '</td><td>' + esc(labels[u.invitacion?.envioEstado] || 'Sin invitación') + '<small>' + esc(u.invitacion?.ultimoError || '') + '</small></td><td>' + buttons(u) + deleteButton(u) + '</td></tr>').join('') : '<tr><td colspan="7">No hay cuentas que coincidan con los filtros.</td></tr>';
    const container=$('autoUserRows');
    for(const button of container.querySelectorAll('[data-delete-preregistration]'))button.addEventListener('click',()=>deletePreregistration(button.dataset.deletePreregistration));
    for(const button of container.querySelectorAll('[data-edit]'))button.addEventListener('click',()=>edit(button.dataset.edit));
    for(const button of container.querySelectorAll('[data-invite]'))button.addEventListener('click',()=>individual(button.dataset.invite));
    if(busy)for(const button of container.querySelectorAll('button'))button.disabled=true;
  }
  function applyFilters(){page=1;renderUsers();}
  $('accountSearch').addEventListener('input',applyFilters);
  for(const id of ['accountStreet','accountAccepted','accountInvite'])$(id).addEventListener('change',applyFilters);
  $('accountClear').addEventListener('click',()=>{for(const id of ['accountSearch','accountStreet','accountAccepted','accountInvite'])$(id).value='';applyFilters();});
  async function load() {
    const [data]=await Promise.all([api('?vista=directorio&paginaReportes=' + reportPage),loadRequests(),loadTrials()]);
    rows = data.registros; reports = data.reportes; total = Number(data.total);
    indexDirectory();
    reportTotal = Number(data.totalReportes);
    if (!reports.length && reportPage > 1 && reportTotal <= (reportPage - 1) * 50) { reportPage = Math.max(1, Math.ceil(reportTotal / 50)); return load(); }
    $('reportsPage').textContent = 'Reportes: ' + reportTotal + ' · Página ' + reportPage + ' de ' + Math.max(1, Math.ceil(reportTotal / 50));
    $('reportsPrevious').disabled = busy || reportPage <= 1; $('reportsNext').disabled = busy || reportPage * 50 >= reportTotal;
    renderUsers();
    $('errorReports').innerHTML = reports.length ? reports.map(r => '<article class="report-card"><strong>' + esc(name(r.usuario || {})) + ' · Usuario #' + esc(r.usuarioId) + '</strong><p>Datos reportados: ' + (r.datosReportados?.viviendas || [{ calle: r.datosReportados?.calle, numero: r.datosReportados?.numero }]).map(c => esc(c.calle) + ' ' + esc(c.numero)).join('<br>') + '<br>' + esc(r.datosReportados?.nombreUsuario) + ' · ' + esc(r.datosReportados?.correo || 'Sin e-mail') + '</p><p class="report-comment">' + esc(r.comentario) + '</p><small>' + esc(labels[r.estatus] || r.estatus) + ' · ' + esc(new Date(r.creadoEn).toLocaleString('es-MX')) + '</small><div class="actions">' + buttons(r.usuario || { id: r.usuarioId }) + '</div></article>').join('') : '<p>No hay reportes de errores.</p>';
    for (const button of $('errorReports').querySelectorAll('[data-edit]')) button.addEventListener('click', () => edit(button.dataset.edit));
    for (const button of $('errorReports').querySelectorAll('[data-invite]')) button.addEventListener('click', () => individual(button.dataset.invite));
  }
  function setBusy(value) {
    busy = value;
    $('adminWorkspace').setAttribute('aria-busy', String(value));
    for (const button of document.querySelectorAll('#adminWorkspace button')) button.disabled = value;
    for(const id of ['accountSearch','accountStreet','accountAccepted','accountInvite'])$(id).disabled=value;
    if (!value) { $('usersPrevious').disabled = page <= 1; $('usersNext').disabled = page * 50 >= filteredTotal;
      $('reportsPrevious').disabled = reportPage <= 1; $('reportsNext').disabled = reportPage * 50 >= reportTotal; }
    trialButtons();
    singleButtons();
  }
  async function runBatch(path) {
    if (busy) return;
    setBusy(true); $('batchIssues').innerHTML = '';
    let cursor = 0, counts = {};
    try {
      do {
        const data = await api(path, { desdeId: cursor }, 'POST');
        for (const result of data.resultados) {
          counts[result.resultado] = (counts[result.resultado] || 0) + 1;
          if (result.mensaje) {
            const li = document.createElement('li'); li.textContent = 'Registro #' + (result.condominoId || result.usuarioId) + (result.nombre ? ' · ' + result.nombre : '') + ': ' + result.mensaje; $('batchIssues').append(li);
          }
        }
        $('adminStatus').textContent = Object.entries(counts).map(([key, value]) => (labels[key] || key) + ': ' + value).join(' · ');
        cursor = data.siguiente;
      } while (cursor !== null);
      $('adminStatus').textContent += ' · Proceso terminado.';
      await load();
    } catch (error) { $('adminStatus').textContent = error.message; }
    finally { setBusy(false); }
  }
  async function individual(id, statusId = 'adminStatus') {
    if (busy) return;
    setBusy(true);
    try {
      const data = await api('/' + id + '/invitacion', {}, 'POST');
      $(statusId).textContent = data.resultados.map(r => (labels[r.resultado] || r.resultado) + (r.mensaje ? ': ' + r.mensaje : '')).join(' · ');
      if (statusId === 'singleStatus' && data.resultados.some(r => r.resultado === 'ACEPTADA_O_NO_ELEGIBLE')) singleEligible = false;
      try { await load(); }
      catch (error) { $(statusId).textContent += ' No se pudo actualizar la tabla: ' + error.message; }
    } catch (error) { $(statusId).textContent = error.message; }
    finally { setBusy(false); }
  }
  function edit(id, isTrial = false) {
    editingTrial = isTrial;
    $('editHeading').textContent = isTrial ? 'Ver / editar cuenta de prueba' : 'Editar prerregistro';
    const u = isTrial ? trialRows.find(r => String(r.id) === String(id)) : rows.find(r => String(r.id) === String(id)) || reports.find(r => String(r.usuarioId) === String(id))?.usuario;
    if (!u) return;
    $('trialDetails').hidden = !isTrial;
    $('trialDetails').textContent = isTrial ? 'Usuario #' + u.id + ' · Condómino #' + u.condominoId + ' · ' + u.estatus + ' · Cuenta aceptada: ' + (u.cuentaAceptada ? 'Sí' : 'No') + ' · Creado: ' + new Date(u.creadoEn).toLocaleString('es-MX') + ' · Actualizado: ' + new Date(u.actualizadoEn).toLocaleString('es-MX') + '. Guardar cierra las sesiones anteriores e invalida el enlace pendiente.' : '';
    $('editUserId').value = u.id; $('editFullName').value = name(u); $('editHouse').value = u.casaId;
    const selected = new Set((u.viviendas || [u.casa]).filter(Boolean).map(c => String(c.id)));
    const options = [...new Map([...houses, ...(u.viviendas || []), ...(u.casa ? [u.casa] : [])].map(c => [String(c.id), c])).values()];
    $('editHouse').innerHTML = options.map(c => '<option value="' + esc(c.id) + '">' + esc(c.calleCorrecta || c.calle) + ' · ' + esc(c.numero) + '</option>').join('');
    $('editHouse').value = u.casaId;
    $('editHouses').innerHTML = options.map(c => '<label><input type="checkbox" name="vivienda" value="' + esc(c.id) + '"' + (selected.has(String(c.id)) ? ' checked' : '') + '> ' + esc(c.calleCorrecta || c.calle) + ' · ' + esc(c.numero) + '</label>').join('');
    $('editUsername').value = u.nombreUsuario || u.correo || ''; $('editEmail').value = u.correo || ''; $('editPhone').value = u.telefono || '';
    $('editMessage').textContent = ''; $('editPreregistration').showModal();
  }
  $('editPreregistrationForm').addEventListener('submit', async event => {
    event.preventDefault(); const button = event.submitter; button.disabled = true;
    try {
      await api((editingTrial ? '/prueba/' : '/') + $('editUserId').value, { nombreCompleto: $('editFullName').value, casaId: $('editHouse').value, viviendaIds: [...$('editHouses').querySelectorAll('input:checked')].map(input => Number(input.value)),
        nombreUsuario: $('editUsername').value, correo: $('editEmail').value, telefono: $('editPhone').value }, 'PATCH');
      $('editPreregistration').close(); $('adminStatus').textContent = editingTrial ? 'Cuenta de prueba actualizada. Si sigue pendiente, genera un enlace sin enviar.' : 'Prerregistro corregido. Presiona Enviar para mandar el nuevo enlace.'; await load();
    } catch (error) { $('editMessage').textContent = error.message; }
    finally { button.disabled = false; }
  });
  $('closeEdit').addEventListener('click', () => $('editPreregistration').close());
  let pendingBatch = null;
  function confirmBatch(path) {
    if (busy) return;
    pendingBatch = path;
    $('confirmBatchHeading').textContent = path === '/crear' ? 'Crear usuarios' : 'Enviar invitaciones';
    $('confirmBatchDescription').textContent = path === '/crear'
      ? '¿Estás seguro de crear cuentas para todos los condóminos que todavía no tengan una cuenta asociada?'
      : '¿Estás seguro de enviar invitaciones por correo a todas las cuentas pendientes de aceptación que puedan recibirlas?';
    $('confirmBatchDialog').showModal();
  }
  $('confirmBatchNo').addEventListener('click', () => {
    pendingBatch = null; $('confirmBatchDialog').close();
    $('adminStatus').textContent = 'Operación cancelada.';
  });
  $('confirmBatchDialog').addEventListener('cancel', () => {
    pendingBatch = null; $('adminStatus').textContent = 'Operación cancelada.';
  });
  $('confirmBatchYes').addEventListener('click', async () => {
    const path = pendingBatch;
    pendingBatch = null; $('confirmBatchDialog').close();
    if (path && !busy) await runBatch(path);
  });
  $('createUsers').addEventListener('click', () => confirmBatch('/crear'));
  $('sendInvitations').addEventListener('click', () => confirmBatch('/invitaciones'));
  $('reloadUsers').addEventListener('click', () => load().catch(e => { $('adminStatus').textContent = e.message; }));
  $('usersPrevious').addEventListener('click', () => { if (!busy && page > 1) { page--; renderUsers(); } });
  $('usersNext').addEventListener('click', () => { if (!busy && page * 50 < filteredTotal) { page++; renderUsers(); } });
  $('reportsPrevious').addEventListener('click', () => { if (!busy && reportPage > 1) { reportPage--; load().catch(e => { $('adminStatus').textContent = e.message; }); } });
  $('reportsNext').addEventListener('click', () => { if (!busy && reportPage * 50 < reportTotal) { reportPage++; load().catch(e => { $('adminStatus').textContent = e.message; }); } });
  try {
    // API authorization is authoritative; do not expose localStorage-only content.
    const [config, list, trials] = await Promise.all([api('/config'), api('/viviendas'), api('/prueba/viviendas')]);
    trialAvailable = trials.viviendas.length > 0;
    for (const casa of trials.viviendas) { const option = document.createElement('option'); option.value = casa.id; option.textContent = (casa.calleCorrecta || casa.calle) + ' · ' + casa.numero; $('trialHouse').append(option); }
    if (!trialAvailable) $('trialStatus').textContent = 'Primero registra una vivienda dedicada a pruebas: calle con la palabra Prueba o número TEST-001. No selecciones viviendas reales.';
    trialButtons();
    houses = [...list.viviendas].sort(compareHouse);
    for (const casa of houses) { const option = document.createElement('option'); option.value = casa.id; option.textContent = (casa.calleCorrecta || casa.calle) + ' · ' + casa.numero; $('singleHouse').append(option); }
    singleButtons();
    for (const casa of houses) { const option = document.createElement('option'); option.value = casa.id; option.textContent = (casa.calleCorrecta || casa.calle) + ' · ' + casa.numero; $('editHouse').append(option); }
    $('correoState').textContent = config.correoDisponible ? 'Correo SMTP configurado. ENVIADO indica que el proveedor aceptó el mensaje; no confirma que se haya leído.' : config.mensaje;
    await load(); $('adminWorkspace').hidden = false; $('adminAccess').hidden = true;
  } catch (error) { $('adminAccess').textContent = error.message; }
})();
