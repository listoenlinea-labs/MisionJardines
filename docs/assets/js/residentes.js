const API_URL = 'https://api-misionjardines.listoenlinea.host/api';
const token = localStorage.getItem('misionJardinesToken') || sessionStorage.getItem('misionJardinesToken');
const PAGE_SIZE = 12; let residents = [], filteredResidents = [], houses = [], page = 1, canManage = false;
let selectedResidentHouse = null;
if (!token) location.replace('login.html');
const esc = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
const norm = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function toast(m) { const e = document.getElementById('toast'); e.textContent = m; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', 3000) }
function connection(m, error = false) { const e = document.getElementById('connectionStatus'); e.textContent = m; e.classList.toggle('error', error) }
function clearSession() { ['misionJardinesToken', 'misionJardinesUsuario'].forEach(k => { localStorage.removeItem(k); sessionStorage.removeItem(k) }) }
async function api(path, options = {}) { const r = await fetch(API_URL + path, { ...options, headers: { Authorization: `Bearer ${token}`, ...(options.body ? { "Content-Type": "application/json" } : {}) } }); let d = {}; try { d = await r.json() } catch (_) { } if (r.status === 401) { clearSession(); location.replace('login.html'); throw Error('Sesión expirada') } if (!r.ok || d.ok === false) throw Error(d.message || 'No fue posible consultar el padrón'); return d }
function flatten(casas) { return (casas || []).map(casa => {const people=casa.condominos||[],owner=people.find(p=>p.nombreCompleto===casa.nombre)||(casa.nombre==null&&people.length===1?people[0]:null);return {id:owner?.id||null,name:casa.nombre??owner?.nombreCompleto??'',phone:casa.telefono??owner?.telefono??'',email:casa.correo??owner?.correo??'',date:owner?.fechaRegistro||'',active:!!owner||!!casa.nombre,houseId:casa.id,street:casa.calleCorrecta||casa.calle||'',number:casa.numero||'',rental:!!casa.enRenta,tenantName:casa.inquilinoNombre||'',tenantPhone:casa.enRenta?casa.inquilinoTelefono||'':'',recipient:casa.enRenta&&casa.destinatarioRecibo!=='PROPIETARIO'?'INQUILINO':'PROPIETARIO',tenantEmail:casa.enRenta?(casa.inquilinoCorreo||''):''};}); }
let fichas=[];
function fromFicha(x){return {id:x.residenteId,name:x.propietario,phone:x.telefono,email:x.correo,date:x.fechaRegistro,active:x.activo,houseId:x.id,street:x.calle,number:x.numero,rental:x.enRenta,tenantName:x.inquilino,tenantPhone:x.telefonoInquilino,tenantEmail:x.correoInquilino||'',recipient:x.destinatarioRecibo,version:x.version};}
function fillStreets() { const s = document.getElementById('filterStreet'), selected = s.value, streets = [...new Set(residents.map(x => x.street).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es-MX', {numeric:true,sensitivity:'base'})); s.innerHTML = '<option value="">Todas las calles</option>' + streets.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join(''); if (streets.includes(selected)) s.value = selected }
function metrics() { metricResidents.textContent = new Set(houses.flatMap(h=>(h.condominos||[]).filter(p=>p.activo!==false).map(p=>p.id))).size; metricHomes.textContent = new Set(residents.map(x => x.houseId)).size; metricPhones.textContent = new Set(residents.filter(x => x.phone||x.tenantPhone).map(x => x.houseId)).size; metricEmails.textContent = new Set(residents.filter(x => x.email||x.tenantEmail).map(x => x.houseId)).size }
function initials(n) { return String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]?.toUpperCase()).join('') || 'R' }
function formatDate(v) { return v ? window.MJDateDisplay.format(v) : '—' }
function compactPhone(value) { return String(value ?? '').replace(/\s+/g, ''); }
function link(type, v) { const value=type==='phone'?compactPhone(v):v;if(!value)return '—';const safe=esc(value);return type==='phone'?`<a class="contact" href="tel:${safe}">${safe}</a>`:`<a class="contact" href="mailto:${safe}">${safe}</a>`; }
// Un solo buscador admite nombre/contacto y dirección: "Rosas", "18",
// "Rosas 18", "18 Rosas", "Jardines 1 23" y variaciones con comas.
function normalizeSearch(value) {
  return norm(value).replace(/[,#]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function matchesResidentSearch(resident, query) {
  const q = normalizeSearch(query);
  if (!q) return true;
  const name = normalizeSearch(resident.name);
  const phone = normalizeSearch(resident.phone);
  if (/^[+\d\s().-]+$/.test(q) && /\d/.test(q) && [resident.phone,resident.tenantPhone].some(p=>compactPhone(p).includes(compactPhone(q)))) return true;
  const email = normalizeSearch(resident.email);
  const street = normalizeSearch(resident.street);
  const number = normalizeSearch(resident.number);
  return [name, phone, email, normalizeSearch(resident.tenantName), normalizeSearch(resident.tenantPhone), normalizeSearch(resident.tenantEmail), name + ' ' + phone + ' ' + email, street, number,
    street + ' ' + number, number + ' ' + street]
    .some(value => value.trim().includes(q));
}
function applyFilters(reset = true) {
  const q = filterText.value, street = norm(filterStreet.value);
  const num = norm(filterNumber.value), contact = filterContact.value;
  filteredResidents = residents.filter(x =>
    matchesResidentSearch(x, q) &&
    (!street || norm(x.street) === street) &&
    (!num || norm(x.number).includes(num)) && (!element('filterRental').value || x.rental === (element('filterRental').value==='si')) &&
    (!contact || (contact === 'phone' && x.phone) || (contact === 'no-phone' && !x.phone)
      || (contact === 'email' && (x.email||x.tenantEmail)) || (contact === 'no-email' && !x.email && !x.tenantEmail))
  );
  filteredResidents.sort((a,b)=>String(a.street).localeCompare(String(b.street),'es-MX',{numeric:true,sensitivity:'base'})||String(a.number).localeCompare(String(b.number),'es-MX',{numeric:true})||String(a.name).localeCompare(String(b.name),'es-MX',{sensitivity:'base'}));
  if (reset) page = 1;
  render();
}
function render() { const total = Math.max(1, Math.ceil(filteredResidents.length / PAGE_SIZE)); page = Math.min(page, total); const start = (page - 1) * PAGE_SIZE, items = filteredResidents.slice(start, start + PAGE_SIZE); residentsTable.innerHTML = items.length ? items.map(x => `<tr data-resident-row="${esc(x.houseId)}" tabindex="0"${selectedResidentHouse===String(x.houseId)?' aria-current="true"':''}><td><div class="resident"><span class="avatar">${esc(initials(x.name))}</span><div class="resident-identity"><b>${esc(x.name||'Sin registrar')}</b></div></div></td><td>${esc(x.street || '—')}</td><td><strong>${esc(x.number || '—')}</strong></td><td>${link('phone', x.phone)}</td><td>${link('email', x.email)}</td><td>${x.rental?'Sí':'No'}</td><td>${x.rental?esc(x.tenantName||'Sin registrar'):'N/A'}</td><td>${x.rental?(x.tenantPhone?link('phone',x.tenantPhone):'Sin registrar'):'N/A'}</td><td>${x.rental?(x.tenantEmail?link('email',x.tenantEmail):'Sin registrar'):'N/A'}</td><td><span class="resident-recipient" data-tipo="${x.recipient==='INQUILINO'?'INQUILINO':'PROPIETARIO'}">${x.recipient==='INQUILINO'?'Inquilino':'Propietario'}</span></td><td>${esc(formatDate(x.date))}</td><td><span class="chip">${x.active ? 'Activo' : 'Sin registrar'}</span></td>${canManage ? `<td><button type="button" class="btn" data-edit-resident="${esc(x.id??'')}" data-house="${esc(x.houseId)}">Editar</button></td>` : ''}</tr>`).join('') : '<tr><td class="empty" colspan="13">No se encontraron residentes con los filtros seleccionados.</td></tr>'; const from = filteredResidents.length ? start + 1 : 0, to = Math.min(start + PAGE_SIZE, filteredResidents.length); paginationInfo.textContent = `Mostrando ${from}-${to} de ${filteredResidents.length} residentes`; let h = `<button class="page-btn" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>‹</button>`; for (let p = 1; p <= total; p++)if (p === 1 || p === total || Math.abs(p - page) <= 1) h += `<button class="page-btn ${p === page ? 'active' : ''}" data-page="${p}">${p}</button>`; h += `<button class="page-btn" data-page="${page + 1}" ${page === total ? 'disabled' : ''}>›</button>`; paginationControls.innerHTML = h }
function go(p) { const total = Math.max(1, Math.ceil(filteredResidents.length / PAGE_SIZE)); page = Math.min(Math.max(p, 1), total); render() }
function clearFilters() { filterText.value = ''; filterStreet.value = ''; filterNumber.value = ''; filterContact.value = ''; element('filterRental').value=''; applyFilters() }
async function exportResidents(){try{await window.MJPadronExcel.exportar(canManage?fichas:residents.map(x=>({id:x.houseId,calle:x.street,numero:x.number,propietario:x.name,telefono:x.phone,correo:x.email,enRenta:x.rental,inquilino:x.tenantName,telefonoInquilino:x.tenantPhone,correoInquilino:x.tenantEmail,destinatarioRecibo:x.recipient|| (x.rental?'INQUILINO':'PROPIETARIO'),fechaRegistro:x.date,activo:x.active,version:''})));}catch(e){toast(e.message);}}
async function validate() { try { const d = await api('/auth/perfil'), role = d.usuario?.rol?.nombre || d.usuario?.rol; canManage = ['SUPER_ADMIN', 'ADMINISTRADOR'].includes(role); document.querySelectorAll('[data-admin]').forEach(el => { el.hidden = !canManage; }); const allowed = ['SUPER_ADMIN', 'ADMINISTRADOR', 'MESA_DIRECTIVA']; if (!allowed.includes(role)) { toast('Tu perfil no tiene acceso al padrón completo.'); setTimeout(() => location.replace('index.html'), 1000); return false } return true } catch (e) { console.error(e); return false } }
async function loadResidents(manual = false) { connection('Consultando padrón…'); try { if (!(await validate())) return; const d = await api('/casas'); houses = d.casas || []; fichas=canManage?(await api('/casas/padron/fichas')).data:[]; residents = canManage?fichas.map(fromFicha):flatten(houses); fillStreets(); const params = new URLSearchParams(location.search); if (!manual) { filterText.value = params.get('buscar') || ''; filterStreet.value = params.get('calle') || ''; filterNumber.value = params.get('numero') || ''; } metrics(); applyFilters(); connection('Conectado al padrón'); if(!manual) openAssistantResident(params); if (manual) toast('Padrón actualizado.') } catch (e) { console.error(e); residents = []; filteredResidents = []; fichas=[];houses=[]; metrics(); render(); connection('No se pudo cargar el padrón', true); toast(e.message || 'No fue posible cargar residentes.') } }

function openAssistantResident(params) {
  const field=params.get('asistente');
  if(!['propietario','inquilino','contacto'].includes(field))return;
  if(!canManage)return;
  const street=value=>norm(value).replace(/^(?:av|avenida)\.?\s+/,'').replace(/\s+/g,' ');
  const requestedStreet=street(params.get('calle')),requestedNumber=norm(params.get('numero'));
  if(!requestedStreet||!requestedNumber)return;
  const matches=fichas.filter(row=>street(row.calle)===requestedStreet&&norm(row.numero)===requestedNumber);
  if(matches.length!==1){toast('No se encontró una vivienda única. Verifica la calle y el número.');return;}
  const row=matches[0];
  filterText.value='';filterStreet.value=row.calle;filterNumber.value=String(row.numero);
  applyFilters();
  window.MJPadronExcel?.editar(row);
  const id=field==='propietario'?'peOwner':field==='inquilino'?(row.enRenta?'peTenant':'peRental'):'pePhone';
  document.getElementById(id)?.focus();
}

const element = id => document.getElementById(id);
const dialog = element('residentDialog');
let houseDetail = null, detailRequest = 0, savingResident = false, residentMode = 'ALTA', editingResidentId = null;
function formError(message = '') {
  element('residentFormError').textContent = message;
  element('residentFormError').hidden = !message;
}
function configureMode() {
  const edit = residentMode === 'EDITAR';
  element('residentHouse').disabled = edit;
  element('existingResidentLabel').hidden = edit;
  element('sharedResidentNotice').hidden = !edit;
  element('residentDialogTitle').textContent = edit ? 'Editar vivienda' : 'Gestionar vivienda';
  const resident = edit ? houseDetail?.residentes.find(r => String(r.id) === String(editingResidentId)) : null;
  element('residentName').value = resident?.nombreCompleto || '';
  element('residentPhone').value = resident?.telefono || '';
  element('residentEmail').value = resident?.correo || '';
  element('residentContact').checked = edit ? !!resident && houseDetail.casa.nombre === resident.nombreCompleto : !houseDetail?.residentes?.length;
  for (const id of ['residentName', 'residentPhone', 'residentEmail']) element(id).readOnly = false;
  if (!edit) fillExistingResident();
  formError();
}
function fillExistingResident() {
  const select = element('existingResident');
  const attached = new Set((houseDetail?.residentes || []).map(r => String(r.id)));
  const unique = [...new Map(houses.flatMap(h=>(h.condominos||[]).map(c=>({id:c.id,name:c.nombreCompleto,phone:c.telefono,email:c.correo}))).map(r => [String(r.id), r])).values()].filter(r => !attached.has(String(r.id)));
  select.innerHTML = '<option value="">Crear un nuevo condómino</option>' + unique.map(r => `<option value="${esc(r.id)}">#${esc(r.id)} · ${esc(r.name)} · ${esc(r.email || r.phone || 'Sin contacto')}</option>`).join('');
  select.value = '';
}
element('existingResident').addEventListener('change', () => {
  const resident = houses.flatMap(h=>(h.condominos||[]).map(c=>({id:c.id,name:c.nombreCompleto,phone:c.telefono,email:c.correo}))).find(r=>String(r.id)===element('existingResident').value);
  element('residentName').value = resident?.name || '';
  element('residentPhone').value = resident?.phone || '';
  element('residentEmail').value = resident?.email || '';
  for (const id of ['residentName', 'residentPhone', 'residentEmail']) element(id).readOnly = !!resident;
});
async function loadHouseDetail() {
  const requestId = ++detailRequest;
  houseDetail = null;
  element('saveResident').disabled = true;
  formError();
  try {
    const response = await api('/casas/' + element('residentHouse').value + '/residentes');
    if (requestId !== detailRequest || !dialog.open) return;
    houseDetail = response.data;
    const casa = houseDetail.casa;
    element('residentRental').checked = !!casa.enRenta;
    element('tenantName').value=casa.inquilinoNombre||'';element('tenantPhone').value=casa.inquilinoTelefono||'';element('tenantEmail').value=casa.inquilinoCorreo||'';toggleTenant();
    element('residentNotes').value = casa.observaciones || '';
    if (residentMode === 'EDITAR' && !houseDetail.residentes.some(r => String(r.id) === String(editingResidentId))) {
      throw Error('El inquilino ya no está activo en esta vivienda. Actualiza el padrón.');
    }
    configureMode();
    element('saveResident').disabled = false;
  } catch (error) {
    if (requestId === detailRequest && dialog.open) formError(error.message);
  }
}
async function openResidentDialog(mode = 'ALTA', houseId, residentId) {
  if (!canManage || savingResident) return;
  element('residentForm').reset();
  residentMode = mode;
  editingResidentId = mode === 'EDITAR' ? residentId : null;
  houseDetail = null;
  element('residentHouse').innerHTML = houses.map(casa => `<option value="${esc(casa.id)}">${esc(casa.calleCorrecta || casa.calle)} ${esc(casa.numero)}</option>`).join('');
  if (!houses.length) return toast('No hay viviendas disponibles en el padrón.');
  if (houseId) element('residentHouse').value = String(houseId);
  dialog.showModal();
  configureMode();
  await loadHouseDetail();
}
function closeResidentDialog() {
  if (savingResident) return;
  ++detailRequest;
  dialog.close();
}
element('residentForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (savingResident || !houseDetail || element('saveResident').disabled) return;
  const existingId = residentMode === 'ALTA' ? element('existingResident').value : '';
  const body = { modo: existingId ? 'VINCULAR' : residentMode, residenteId: existingId || editingResidentId || undefined,
    nombreCompleto: element('residentName').value, telefono: element('residentPhone').value,
    correo: element('residentEmail').value, enRenta: element('residentRental').checked,
    inquilinoNombre:element('tenantName').value,inquilinoTelefono:element('tenantPhone').value,inquilinoCorreo:element('tenantEmail').value,
    observaciones: element('residentNotes').value, actualizarContacto: element('residentContact').checked };
  savingResident = true;
  element('saveResident').disabled = true;
  element('saveResident').textContent = 'Guardando…';
  const controls = [...element('residentForm').elements];
  const disabledState = controls.map(control => control.disabled);
  controls.forEach(control => { control.disabled = true; });
  formError();
  try {
    await api('/casas/' + houseDetail.casa.id + '/residentes', { method: 'POST', body: JSON.stringify(body) });
    dialog.close();
    await loadResidents(true);
    toast(residentMode === 'EDITAR' ? 'Inquilino actualizado.' : 'Residente guardado.');
  } catch (error) { formError(error.message); }
  finally {
    savingResident = false;
    controls.forEach((control, i) => { control.disabled = disabledState[i]; });
    element('saveResident').disabled = false;
    element('saveResident').textContent = 'Guardar cambios';
  }
});
function toggleTenant(){element('tenantFields').hidden=!element('residentRental').checked;}
element('residentRental').addEventListener('change',toggleTenant);
element('filterRental').addEventListener('change',()=>applyFilters());
element('residentHouse').addEventListener('change', () => loadHouseDetail());
element('manageHouse').addEventListener('click', () => openResidentDialog());
element('closeResidentDialog').addEventListener('click', closeResidentDialog);
element('cancelResidentDialog').addEventListener('click', closeResidentDialog);
dialog.addEventListener('cancel', event => { if (savingResident) event.preventDefault(); else ++detailRequest; });
element('refreshResidents').addEventListener('click', () => loadResidents(true));
element('exportResidents').addEventListener('click', exportResidents);
element('clearResidentsFilters').addEventListener('click', clearFilters);
function selectResidentRow(row) {
  const id=row?.dataset?.residentRow;
  if(id==null)return;
  selectedResidentHouse=String(id);
  for(const item of element('residentsTable').querySelectorAll('tr[data-resident-row]')){
    if(item.dataset.residentRow===selectedResidentHouse)item.setAttribute('aria-current','true');
    else item.removeAttribute('aria-current');
  }
}
element('residentsTable').addEventListener('keydown',event=>{
  if((event.key==='Enter'||event.key===' ')&&event.target.matches('tr[data-resident-row]')){
    event.preventDefault();selectResidentRow(event.target);
  }
});
element('residentsTable').addEventListener('click', event => {
  selectResidentRow(event.target.closest('tr[data-resident-row]'));
  const button = event.target.closest('[data-edit-resident]');
  if (button) return window.MJPadronExcel.editar(fichas.find(x=>String(x.id)===button.dataset.house));
});
element('paginationControls').addEventListener('click', event => {
  const button = event.target.closest('[data-page]');
  if (button && !button.disabled) go(Number(button.dataset.page));
});
['filterText', 'filterNumber'].forEach(id => element(id).addEventListener('input', () => applyFilters()));
['filterStreet', 'filterContact'].forEach(id => element(id).addEventListener('change', () => applyFilters()));
loadResidents();
