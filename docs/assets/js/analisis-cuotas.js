(async()=>{
 if(!await window.MJAccessReady)return;
 const $=id=>document.getElementById(id);
 const API=window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api';
 const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
 const fmt=n=>Number(n||0).toLocaleString('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:0,maximumFractionDigits:0});
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
 const shortMonths=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
 const displayDate=value=>{
  if(!value)return 'Sin fecha';
  let date=String(value);
  if(value instanceof Date||date.includes('T')||/\d\d:\d\d:\d\d/.test(date)){
   const parsed=new Date(value);
   if(!Number.isNaN(parsed.getTime()))date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(parsed);
  }
  const match=/^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match&&Number(match[2])>=1&&Number(match[2])<=12?match[3]+'-'+shortMonths[Number(match[2])-1]+'-'+match[1]:date;
 };
 const mexicoYear=()=>Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',year:'numeric'}).format(new Date()));
 const moment=new Date();$('financeYear').value=moment.getFullYear();$('financeMonth').value=String(moment.getMonth()+1);
 $('expenseDate').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(moment);
 $('expenseStart').value=$('expenseDate').value.slice(0,7);
 $('financeProjectExpenseDate').value=$('expenseDate').value;
 function syncExtraExpense(){
 const project=$('expenseCategory').value==='PROYECTO';
 document.querySelectorAll('.extra-expense-option').forEach(e=>e.hidden=true);
 $('expenseMonths').required=false;$('expenseStart').required=false;
 $('expenseScopeWrap').hidden=project;
 $('expenseFormHint').textContent=project
  ?'Se creará un proyecto con este presupuesto. Registra sus gastos reales en Conceptos dentro del proyecto.'
  :'El egreso se asignará únicamente a '+($('expenseScope').value==='CASA_CLUB'?'Casa Club':'Mantenimiento')+'.';
 $('saveExpense').textContent=project?'Crear proyecto':'Registrar egreso';
}
$('expenseScope').addEventListener('change',syncExtraExpense);
$('expenseCategory').addEventListener('change',syncExtraExpense);syncExtraExpense();
 // Texto de fecha independiente del ancho intrínseco del date picker iOS.
 // El input de tipo date permanece funcional y es el único valor enviado.
 function syncExpenseDateDisplay(input){
  const text=input.previousElementSibling;
  if(!text||!text.classList.contains('mj-date-display'))return;
  const formatted=window.MJDateDisplay?.format(input.value)||'';
  text.textContent=formatted||'Elegir fecha';
  text.classList.toggle('is-empty',!formatted);
 }
 // El input nativo está transparente para mostrar DD-MES-AAAA. En Chrome,
 // tocar la zona de texto solo le da foco; abrir el calendario explícitamente
 // desde la interacción del usuario permite seleccionar cualquier fecha.
 function openExpenseDatePicker(input){
  if(input.disabled||input.readOnly)return;
  if(typeof input.showPicker==='function'){
   try{input.showPicker();return;}catch(_){/* Safari/navegador sin picker programático */}
  }
  input.focus();
 }
 const expenseDateInputs=['expenseDate','expenseFilterFrom','expenseFilterTo'].map($);
 expenseDateInputs.forEach(input=>{
  input.addEventListener('click',()=>openExpenseDatePicker(input));
  input.addEventListener('keydown',event=>{
   if(typeof input.showPicker==='function'&&(event.key==='Enter'||event.key===' ')){
    event.preventDefault();
    openExpenseDatePicker(input);
   }
  });
  input.addEventListener('input',()=>syncExpenseDateDisplay(input));
  input.addEventListener('change',()=>syncExpenseDateDisplay(input));
  syncExpenseDateDisplay(input);
 });
 let data=null;
 // Las confirmaciones asíncronas no pueden autorizar datos distintos a los mostrados.
 function financeDialogState(){
  return [data,activeConcept,activeProyectoId,$('financeYear').value,$('financeMonth').value,
   selectedExpenseCategory,currentHistoryHouseId,activePaymentHouse,currentPaymentQuote,currentAbonoAdeudo,
   receiptDetails,receiptCurrentHouseId,projectProofSource,projectProofProjectId,projectBreakdownProjectId,
   historicalExtraId,bulkProjectId,bulkOriginalSnapshot,projectPreview,
   $('housePaymentMethod').value,$('houseAbonoAdeudoMethod').value,
   $('houseReceiptEmailInput').value,JSON.stringify([...bulkExceptions]),JSON.stringify([...projectExceptions]),
   $('housePaymentType').value,$('houseConceptSelect').value,$('housePaymentAmount').value,$('housePaymentYear').value,$('housePaymentMonth').value,
   $('housePaymentReview').checked,$('housePaymentTariffReconcile').checked,$('houseAbonoAdeudoConfirm').checked,
   $('financeBulkBase').value,$('houseTariffInput').value,$('historicalExtraMonths').value,$('historicalExtraStart').value,
   ...[...document.querySelectorAll('dialog[open],.finance-pay-overlay:not([hidden])')].filter(el=>el.id!=='mjActionDialog')];
 }
 function financeStateUnchanged(before){
  const after=financeDialogState();
  if(window.MJSectionActive!==false&&before.length===after.length&&before.every((value,i)=>Object.is(value,after[i])))return true;
  notice('Los datos cambiaron mientras confirmabas. Revisa los importes y vuelve a iniciar la operación.');
  void window.MJDialogs.notice('warning','Los datos cambiaron mientras confirmabas. No se registró la operación; revisa los importes y vuelve a intentarlo.');
  return false;
 }
 async function financeAsk(key,message){
  const before=financeDialogState();
  return await window.MJDialogs.ask(key,message)&&financeStateUnchanged(before);
 }
 async function financeInput(key,message,initial){
  const before=financeDialogState(),value=await window.MJDialogs.input(key,message,initial);
  return value!==null&&financeStateUnchanged(before)?value:null;
 }

 // Puente de lectura acotado al editor de gastos de Casa Club.
 window.MJFinanceClubExpenseContext=()=>({activeConcept,data,request,load,fmt});
 window.MJFinanceSelectedProject=()=>activeProyectoId;
 let lastSuccessfulFinanceLoad=Date.now(),lastRevisionSeen=null,revisionBusy=false;
 async function refreshWhenChanged(onResume=false){
  if(revisionBusy||window.MJDialogs?.isOpen?.()||window.MJSectionActive===false||document.visibilityState==='hidden'||!data||
   document.querySelector('.finance-pay-overlay:not([hidden])')||
   document.querySelector('#financeProjectRulesModal:not([hidden])')||
   document.querySelector('#financeProjectBulkModal:not([hidden])'))return;
  revisionBusy=true;
  try{
   const response=await request('/revision');
   if(window.MJDialogs?.isOpen?.()||window.MJSectionActive===false)return;
   const version=Number(response.data?.revision);
   if(!Number.isSafeInteger(version))return;
   if(lastRevisionSeen===null){
    lastRevisionSeen=version;
    // Al recuperar la pestaña, no dar por actuales saldos antiguos si aún
    // no teníamos una revisión inicial de referencia.
    if(onResume&&Date.now()-lastSuccessfulFinanceLoad>10000)await load();
    return;
   }
   const changed=version!==lastRevisionSeen;
   if(changed||Date.now()-lastSuccessfulFinanceLoad>=10*60*1000){
    lastRevisionSeen=version;
    $('financeLiveStatus').textContent='Sincronizando cambios de otras sesiones…';
    const ok=await load();
    $('financeLiveStatus').textContent=ok
     ?'Datos sincronizados automáticamente.':'No se pudo sincronizar. Usa Actualizar análisis.';
   }
  }catch(_){$('financeLiveStatus').textContent='Sin conexión. Se reintentará sin consultar repetidamente MySQL.';}
  finally{revisionBusy=false;}
 }

 let housePage=1;
 let houseSort={key:"calle",direction:"asc"};
 let activeConcept='MANTENIMIENTO';
let expensePage=1;
 let activeProyectoId=null;
 let importacionExtraordinaria=null;
 let importacionPrevisualizada=false;
 
 let selectedExpenseCategory=null;
 let expenseMonthlySaving=false;
 let selectedIncomeStreet=null;
 let historyPreviousFocus=null;
 let selectedReceiptHouseId=null;
 // La selección corresponde al concepto y al proyecto, nunca a otra pestaña.
 let receiptSelectionScope=null;
 // Puente de lectura para el módulo DOCUMENTAL aislado. No escribe en pagos,
 // filtros, gráficos ni estados; solo ofrece la vivienda elegida para prellenar.
 window.MJManualReceiptContext=()=>({
  selectedHouseId:selectedReceiptHouseId,
  viviendas:(data?.viviendas||[]).map(h=>({
   casaId:Number(h.casaId),calle:String(h.calle||''),
   numero:String(h.numero||''),nombre:String(h.nombre||'')
  }))
 });

 // Tres viviendas por página únicamente en celular; 12 en otras pantallas.
 const phoneLayout=window.matchMedia('(max-width: 700px)');
 const HOUSE_PAGE_SIZE_DESKTOP=12,HOUSE_PAGE_SIZE_PHONE=3;
 const housePageSize=()=>phoneLayout.matches?HOUSE_PAGE_SIZE_PHONE:HOUSE_PAGE_SIZE_DESKTOP;
 let previousHousePageSize=housePageSize();
 const updateHousePageSize=()=>{
  const firstVisibleIndex=(housePage-1)*previousHousePageSize;
  previousHousePageSize=housePageSize();
  housePage=Math.floor(firstVisibleIndex/previousHousePageSize)+1;
  renderHouses();
 };
 if(phoneLayout.addEventListener)phoneLayout.addEventListener('change',updateHousePageSize);
 else phoneLayout.addListener(updateHousePageSize);

 // Cada gráfica tiene su propio control; en escritorio el CSS deja ambos
 // paneles visibles y oculta estos botones, sin alterar el render financiero.
 document.querySelectorAll('.analysis-chart-toggle').forEach(button=>{
  const card=button.closest('.analysis-chart-card');
  const label=button.querySelector('.analysis-chart-toggle-label');
  const panel=document.getElementById(button.getAttribute('aria-controls'));
  if(!card||!label||!panel)return;
  // Cerrados al cargar en escritorio y móvil. El contenido se sigue
  // actualizando en segundo plano, pero no ocupa espacio hasta abrir.
  card.classList.remove('is-expanded');
  panel.hidden=true;
  button.setAttribute('aria-expanded','false');
  label.textContent='Mostrar';
  button.addEventListener('click',()=>{
   const expanded=card.classList.toggle('is-expanded');
   panel.hidden=!expanded;
   button.setAttribute('aria-expanded',String(expanded));
   label.textContent=expanded?'Ocultar':'Mostrar';
  });
 });

 // En celular las tres tarjetas se navegan con scroll-snap horizontal.
 // Ajustar la altura a la tarjeta activa evita espacio vacío innecesario.
 function setupFinancialCarousel(){
  const slider=$('financeMonthlyColumns');
  if(!slider)return;
  const slides=[...slider.querySelectorAll('.finance-chart-card')];
  const buttons=[...document.querySelectorAll('.finance-monthly-jump')];
  if(slides.length!==3||buttons.length!==3)return;
  let activeSlide=0,scrollScheduled=false;
  const clamp=index=>Math.max(0,Math.min(slides.length-1,index));
  const updateHeight=()=>{
   if(!phoneLayout.matches){slider.style.height='';return;}
   const height=Math.ceil(slides[activeSlide].getBoundingClientRect().height);
   if(height>0)slider.style.height=height+'px';
  };
  const updateButtons=()=>{
   buttons.forEach((button,index)=>{
    const current=phoneLayout.matches&&index===activeSlide;
    button.classList.toggle('is-active',current);
    if(current)button.setAttribute('aria-current','true');
    else button.removeAttribute('aria-current');
   });
   updateHeight();
  };
  const syncSlide=()=>{
   if(!phoneLayout.matches)return;
   const index=clamp(Math.round(slider.scrollLeft/Math.max(1,slider.clientWidth)));
   if(index!==activeSlide){activeSlide=index;updateButtons();}
  };
  const goToSlide=index=>{
   if(!phoneLayout.matches)return;
   activeSlide=clamp(index);
   updateButtons();
   slider.scrollTo({left:activeSlide*slider.clientWidth,
    behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  };
  buttons.forEach((button,index)=>button.addEventListener('click',()=>goToSlide(index)));
  slider.addEventListener('scroll',()=>{
   if(scrollScheduled)return;
   scrollScheduled=true;
   requestAnimationFrame(()=>{scrollScheduled=false;syncSlide();});
  },{passive:true});
  slider.addEventListener('keydown',event=>{
   if(!phoneLayout.matches||!['ArrowLeft','ArrowRight'].includes(event.key))return;
   event.preventDefault();
   goToSlide(activeSlide+(event.key==='ArrowRight'?1:-1));
  });
  const layoutChanged=()=>{
   if(!phoneLayout.matches){slider.style.height='';slider.scrollLeft=0;activeSlide=0;}
   else slider.scrollLeft=activeSlide*slider.clientWidth;
   updateButtons();
  };
  if(phoneLayout.addEventListener)phoneLayout.addEventListener('change',layoutChanged);
  else phoneLayout.addListener(layoutChanged);
  window.addEventListener('resize',()=>{
   if(phoneLayout.matches)slider.scrollLeft=activeSlide*slider.clientWidth;
   updateHeight();
  },{passive:true});
  if(typeof ResizeObserver!=='undefined'){
   const observer=new ResizeObserver(updateHeight);
   slides.forEach(slide=>observer.observe(slide));
  }
  updateButtons();
 }
 setupFinancialCarousel();

 const notice=(msg,kind='error')=>{const el=$('financeNotice');el.textContent=msg;el.hidden=false;el.dataset.kind=kind;};
 async function request(path,body,method=body?'POST':'GET'){
  const response=await fetch(API+'/finanzas'+path,{method,
   headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},
   ...(body?{body:JSON.stringify(body)}:{})});
  const json=await response.json().catch(()=>({}));
  if(response.status===401){location.replace('login.html');throw Error('Sesión expirada');}
  if(!response.ok||!json.ok)throw Error(json.message||'Error consultando el análisis');
  return json;
 }
 function bar(name,value,max,cost=false,suffix=''){
  const pct=Math.max(0,Math.min(100,max?100*value/max:0));
  return '<div class="bar-row"><strong>'+esc(name)+'</strong><div class="track"><div class="fill'+(cost?' cost':'')+'" style="width:'+pct.toFixed(2)+'%"></div></div><b>'+esc(suffix||pct.toFixed(0)+'%')+'</b></div>';
 }
 function canonicalExpenseCategory(value){return ({LUZ:'CFE',AGUA:'SIAPA',PROYECTOS:'CUOTA_EXTRAORDINARIA'})[value]||value;}
 function expenseLabel(value){return {CFE:'CFE',SIAPA:'SIAPA',JARDINERIA:'Jardinería',MANTENIMIENTO:'Mantenimiento',
  CUOTA_EXTRAORDINARIA:'Cuota extraordinaria',PROYECTO:'Proyecto',INTERNET:'Internet',SERVICIOS:'Servicios',OTROS:'Otros'}[canonicalExpenseCategory(value)]||value;}
 function periodTotals(monthly,accumulated){
  return '<span>Este mes: <b>'+esc(fmt(monthly))+'</b></span><span>Acumulado: <b>'+esc(fmt(accumulated))+'</b></span>';
 }
 function financialCard(label,value){
  const isProjectTitle=label==='Proyecto extraordinario';
  return '<div class="metric'+(isProjectTitle?' finance-project-name-card':'')+
   '"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>';
 }
 // El icono es decorativo: toda la tarjeta sigue siendo el mismo botón de Excel.
 const financeDownloadIcon='<span class="finance-export-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M12 3v12m-4-4 4 4 4-4M5 17v3h14v-3"/></svg></span>';
 function downloadableFinancialCard(label,value,tipo){
  return '<button type="button" class="metric finance-export-card" data-finance-export="'+tipo+'" title="Descargar reporte completo en Excel" aria-label="Descargar Excel de '+esc(label)+'"><small>'+financeDownloadIcon+'<span class="finance-export-label">'+esc(label)+'</span></small><strong>'+esc(value)+'</strong></button>';
 }
 function setFinanceHistoryOverlay(id,open){
  const overlay=$(id);
  overlay.hidden=!open;
  overlay.setAttribute('aria-hidden',String(!open));
  if(open){
   overlay.querySelector('.finance-pay-dialog')?.focus();
  }
 }
 function renderExpenseHistory(){
  if(activeConcept!=='MANTENIMIENTO'){selectedExpenseCategory=null;setFinanceHistoryOverlay('financeExpenseHistory',false);return;}
  const rows=data?.egresosPorConcepto?.historialMensual?.[selectedExpenseCategory];
  if(!selectedExpenseCategory||!Array.isArray(rows)){
   setFinanceHistoryOverlay('financeExpenseHistory',false);
   return;
  }
  const name=expenseLabel(selectedExpenseCategory);
  $('financeExpenseHistoryTitle').textContent='Historial de '+name;
  $('financeExpenseHistoryDescription').textContent=
   'Edita el Total pagado de cualquier mes. El cambio se guarda en MySQL como un ajuste contable con folio; no borra los gastos originales.';
  $('financeExpenseHistoryRows').innerHTML=rows.map(r=>
   '<tr data-expense-month="'+esc(r.periodo)+'"><th scope="row">'+esc(r.concepto)+'</th><td>'+esc(r.mes+' '+r.anio)+'</td>'+
   '<td class="finance-expense-month-cell">'+
    '<span class="finance-expense-month-display"><strong>'+esc(fmt(r.totalPagado))+'</strong>'+
     '<button type="button" class="soft finance-expense-month-edit-button" data-edit-expense-month="'+esc(r.periodo)+'" aria-label="Editar total de '+esc(r.concepto+' '+r.mes+' '+r.anio)+'">Editar</button></span>'+
    '<form class="finance-expense-month-form" data-save-expense-month="'+esc(r.periodo)+'" hidden>'+
     '<label class="finance-expense-month-input-label">Importe MXN'+
      '<input type="number" min="0" max="100000000" step="1" required inputmode="numeric" value="'+Math.round(Number(r.totalPagado))+'" aria-label="Nuevo total pagado de '+esc(r.mes+' '+r.anio)+'"></label>'+
     '<div class="finance-expense-month-actions">'+
      '<button type="submit" class="primary">Guardar</button>'+
      '<button type="button" class="soft" data-cancel-expense-month>Cancelar</button></div>'+
    '</form><small class="finance-expense-month-feedback" aria-live="polite"></small>'+
   '</td></tr>'
  ).join('');
  const cents=rows.reduce((sum,r)=>sum+Math.round(Number(r.totalPagado||0)*100),0);
  $('financeExpenseHistoryTotal').innerHTML='<tr><th>Total '+esc(name)+'</th><td>Hasta '+esc(data.periodo)+
   '</td><td>'+esc(fmt(cents/100))+'</td></tr>';
  setFinanceHistoryOverlay('financeExpenseHistory',true);
 }
 function renderIncomeHistory(){
  if(activeConcept!=='MANTENIMIENTO'){selectedIncomeStreet=null;setFinanceHistoryOverlay('financeIncomeHistoryModal',false);return;}
  const street=data?.ingresosMantenimientoCalles?.calles?.find(c=>c.calle===selectedIncomeStreet);
  const rows=street?.historialMensual;
  if(!selectedIncomeStreet||!Array.isArray(rows)){
   setFinanceHistoryOverlay('financeIncomeHistoryModal',false);
   return;
  }
  $('financeIncomeHistoryTitle').textContent='Historial de '+street.calle;
  $('financeIncomeHistoryDescription').textContent=
   'Cuotas cubiertas de '+street.calle+' desde enero hasta '+data.periodo+
   '. Los meses sin pagos muestran $0; cada pago anual se distribuye según los meses que cubre.';
  $('financeIncomeHistoryRows').innerHTML=rows.map(r=>
   '<tr><th scope="row">'+esc(r.calle)+'</th><td>'+esc(r.mes+' '+r.anio)+
   '</td><td>'+esc(fmt(r.totalPagado))+'</td></tr>'
  ).join('');
  const cents=rows.reduce((sum,r)=>sum+Math.round(Number(r.totalPagado||0)*100),0);
  $('financeIncomeHistoryTotal').innerHTML='<tr><th>Total '+esc(street.calle)+'</th><td>Hasta '+esc(data.periodo)+
   '</td><td>'+esc(fmt(cents/100))+'</td></tr>';
  setFinanceHistoryOverlay('financeIncomeHistoryModal',true);
 }
 function closeFinanceHistory(kind){
  if(kind==='income'){
   selectedIncomeStreet=null;
   setFinanceHistoryOverlay('financeIncomeHistoryModal',false);
   $('financeCashChart').querySelectorAll('button[data-income-street]').forEach(b=>b.setAttribute('aria-expanded','false'));
  }else{
   if(expenseMonthlySaving)return;
   selectedExpenseCategory=null;
   setFinanceHistoryOverlay('financeExpenseHistory',false);
   $('financeExpenseChart').querySelectorAll('button[data-expense-concept]').forEach(b=>b.setAttribute('aria-expanded','false'));
  }
  if(historyPreviousFocus?.isConnected)historyPreviousFocus.focus();
  historyPreviousFocus=null;
 }

 function renderMaintenanceDashboard(){
  const houses=data.casas||0;
  const conPago=Number(data.pagadas||0); // Cuota completa, mismo criterio que data.calles y Excel.
  const sinPago=houses-conPago;
  const porcentajePagado=houses?Math.round(conPago*10000/houses)/100:0;
  const porcentajePendiente=houses?Math.round((100-porcentajePagado)*100)/100:0;
  const financialCards=[
   ['Casas en padrón',houses],['Cuotas pagadas',conPago+' · '+porcentajePagado.toFixed(2)+'%'],
   ['Cuotas pendientes',sinPago+' · '+porcentajePendiente.toFixed(2)+'%'],['Total de cuotas recaudadas',data.ingresosMantenimientoCalles?fmt(data.ingresosMantenimientoCalles.mes):'Actualiza API'],
   ['Mantenimiento bancario validado',fmt(data.ingresosReportados.mantenimiento)],
   ['Egresos de mantenimiento',fmt(data.finanzasAmbitos?.MANTENIMIENTO?.egresos)],
   ['Diferencia de mantenimiento',fmt(Number(data.finanzasAmbitos?.MANTENIMIENTO?.ingresos||0)-Number(data.finanzasAmbitos?.MANTENIMIENTO?.egresos||0))]
  ];
  $('financialSummary').innerHTML=financialCards.slice(0,4).map(([n,v],i)=>downloadableFinancialCard(n,v,['padron','pagadas','pendientes','historicas'][i])).join('');
  $('financialSecondary').innerHTML=financialCards.slice(4).map(([n,v])=>financialCard(n,v)).join('');
  $('financeDonut').style.setProperty('--percent',porcentajePagado+'%');
  $('financeDonutText').innerHTML=esc(porcentajePagado.toFixed(2))+'%<small>Pagadas</small>';
  $('financeLegend').innerHTML='<div>Pagadas <b>'+conPago+'</b></div><div>Pendientes <b>'+sinPago+'</b></div><div>Total <b>'+houses+'</b></div>';
  $('financeStreetChart').innerHTML=data.calles.length?data.calles.map(c=>bar(c.calle,c.porcentaje,100,false,c.pagadas+'/'+c.total)).join(''):'Sin datos';
  const padronNote=$('financePadronNote');
  // Ocultar nota auxiliar solo en Mantenimiento; conservar notas de otros conceptos.
  if(padronNote){padronNote.textContent='';padronNote.hidden=true;}
  document.querySelector('#financeCompliancePanel h2').textContent='Casas con cuota pagada';
  document.querySelector('#financeStreetPanel h2').textContent='Porcentaje de viviendas pagadas';
 }
 function renderProjectDashboard(project){
  const houses=(data.viviendasMantenimiento||[]).filter(h=>!h.esPrueba),details=project.viviendasDetalle||[];
  const byId=new Map(details.map(x=>[Number(x.casaId),x]));
  // El padrón de la tarjeta pertenece al proyecto, no al padrón general.
  const excluidas=details.filter(h=>h.estatus==='NO_APLICA'||h.noAplica===true).length;
  const noAplica=Math.max(excluidas,Number(project.noAplica||0));
  const applied=Math.max(0,houses.length-noAplica),complete=Number(project.cumplidos||0);
  const partial=Number(project.parciales||0),registered=complete+partial;
  const incomplete=Math.max(0,applied-complete);
  const pct=applied?Math.round(registered/applied*10000)/100:0;
  const pctSinRegistro=applied?Math.round((100-pct)*100)/100:0;
  const cards=[['Casas en padrón',applied],
   ['Con pago registrado',registered+' · '+pct.toFixed(2)+'%'],
   ['Sin pago completo',Math.max(0,applied-registered)+' · '+pctSinRegistro.toFixed(2)+'%'],
   ['Recaudado del proyecto',fmt(project.recaudado)]];
  $('financialSummary').innerHTML=cards.map(([name,val],index)=>
   downloadableFinancialCard(name,val,['padron','pagadas','pendientes','historicas'][index])).join('');
  $('financialSecondary').innerHTML=[
   ['Proyecto extraordinario',project.nombre],['Meta del proyecto',fmt(project.totalEsperado)],
   ['Recaudado',fmt(project.recaudado)],['Por recaudar',fmt(project.saldoPendiente)],
   ['Presupuesto base',fmt(project.presupuestoBase)],['Costo comprometido',fmt(project.egresosComprometidos)],
   ['Gastos pagados',fmt(project.gastosPagados)],['Presupuesto restante',fmt(project.presupuestoRestante)],
   ['Fondos disponibles después de gastos',fmt(project.fondosDisponibles)],
   ['Saldo a favor',fmt(project.saldoFavor)],['Cuotas completas',complete],
   ['Abonos parciales',partial],['Sin aportaciones',project.pendientes],
   ['No aplica',noAplica],['Casas con cuota',applied]
  ].map(([n,v])=>financialCard(n,v)).join('');
  const completion=applied?Math.round(complete/applied*10000)/100:0;
  $('financeDonut').style.setProperty('--percent',completion+'%');
  $('financeDonutText').innerHTML=esc(completion)+'%<small>PAGADO</small>';
  $('financeLegend').innerHTML='<div>PAGADO <b>'+complete+'</b></div>'+
   '<div>Sin pago completo <b>'+incomplete+'</b></div>'+
   '<div>No aplica <b>'+noAplica+'</b></div>'+
   '<div>Casas con cuota <b>'+applied+'</b></div>';
  const grouped=new Map();
  for(const h of houses){
   const name=String(h.calle||'Sin calle'),detail=byId.get(Number(h.casaId));
   if(!grouped.has(name))grouped.set(name,{total:0,eligible:0,completed:0});
   const x=grouped.get(name);x.total++;
   if(detail?.estatus==='NO_APLICA')continue;
   x.eligible++;if(detail?.estatus==='PAGADO')x.completed++;
  }
  $('financeStreetChart').innerHTML=[...grouped].sort(([a],[b])=>a.localeCompare(b,'es-MX',{numeric:true}))
   .map(([name,x])=>bar(name,x.eligible?x.completed/x.eligible*100:0,100,false,
    x.completed+'/'+x.eligible+(x.total!==x.eligible?' · '+(x.total-x.eligible)+' exenta(s)':''))).join('');
  $('financePadronNote').hidden=false;
  $('financePadronNote').textContent='Datos exclusivos del proyecto «'+project.nombre+
   '». Los porcentajes excluyen casas No aplica; las aportaciones no son cobros de mantenimiento.';
  document.querySelector('#financeCompliancePanel h2').textContent='Viviendas con pago completo';
  document.querySelector('#financeStreetPanel h2').textContent='Cumplimiento del proyecto por calle';
 }

 // El indicador de conexión no se muestra en Análisis de cuotas.
 // Las lecturas históricas de Casa Club y la verificación de Drive en el
 // modal de respaldos mantienen sus mismas llamadas y lógica.
 let driveIntegration=null,driveIntegrationAt=0;
 function updateFinanceConnections(){ /* Sin indicador visual en esta vista. */ }
 function renderClubDashboard(){
  const scope=data?.finanzasAmbitos?.CASA_CLUB||{},houses=Number(data.casas||0);
  const historico=data?.casaClubGoogle2026||{};
  const en2026=Number(data.anio)===2026;
  const conectado=en2026&&historico.disponible===true;
  const resumen=[['Recaudación histórica 2026 · Google',conectado?fmt(historico.total):'No disponible'],
   ['Casas en padrón',houses],
   ['Limpieza',conectado?fmt(historico.limpiezaPrevista):fmt(Number(scope.limpiezaRegistrada||0)+Number(scope.limpiezaPorProvisionar||0))]];
  $('financialSummary').innerHTML=resumen.map(([n,v])=>financialCard(n,v)).join('');
  $('financialSecondary').innerHTML=[
   ['Ámbito','Casa Club · contabilidad independiente'],
   ['Diferencia de cobros verificados',fmt(Number(scope.ingresos||0)-Number(scope.egresos||0))],
   ['Recuperación autorizada del mes',fmt(scope.ingresosAutorizados||0)],
   ['Recuperación aún sin acreditar',fmt(scope.ingresosNoAcreditadosVigentes||0)],
   ['Google Sheets',en2026?(conectado?'Conectado automáticamente · solo lectura':'Conexión pendiente'):'Histórico disponible para 2026'],
   ['Limpieza comprometida · autorizadas',fmt(scope.limpiezaComprometidaVigente||0)],
   ['Garantías reembolsables · autorizadas',fmt(scope.garantiasComprometidasVigentes||0)],
   ...(conectado?[['Cobros históricos únicos',Number(historico.registros||0)],
    ['Registros duplicados excluidos',Number(historico.duplicados||0)]]:[])
  ].map(([n,v])=>financialCard(n,v)).join('');
  $('financeDonut').style.setProperty('--percent','0%');
  $('financeDonutText').innerHTML='Club<small>Independiente</small>';
  $('financeLegend').innerHTML='<div>Reservaciones autorizadas vigentes <b>'+Number(scope.aprobadasVigentes||0)+'</b></div>';
  $('financeStreetChart').textContent='Consulta el desglose acumulado por calle en la tarjeta de Ingresos. Se incluyen únicamente los importes reales de recuperación registrados en Google Sheets.';
  $('financePadronNote').hidden=false;
  $('financePadronNote').textContent=conectado
   ?'Google Sheets: '+Number(historico.registros||0)+' cobros históricos de '+Number(historico.viviendasConRecuperacion||0)+
    ' viviendas vinculadas ('+Number(historico.cantidadSinConciliar||0)+' sin coincidencia segura; '+
    Number(historico.duplicados||0)+' duplicado(s) excluido(s)). Total 2026: '+fmt(historico.total)+'. Consultado: '+
    new Date(historico.actualizadoEn||Date.now()).toLocaleString('es-MX')+
    '. Histórico pendiente de conciliar: no se suma a los cobros MySQL.'
   :en2026
    ?'Google Sheets Casa Club: '+String(historico.mensaje||
      'No hay información del histórico. Verifica los permisos de la cuenta de servicio en Hostinger.')+
      ' No necesitas usar el botón de respaldos de Drive.'
    :'El histórico de Casa Club se consulta automáticamente para 2026.';
  // La aprobación es crédito de visualización, no un movimiento bancario.
  $('financeConceptHint').textContent='Casa Club: PAGADO por autorización administrativa es un estado de gestión. Solo la cuota de recuperación cuenta como ingreso, la limpieza es un costo previsto y la garantía es reembolsable. El pago bancario se confirma por separado.';
  updateFinanceConnections();
  document.querySelector('#financeCompliancePanel h2').textContent='Actividad de Casa Club';
  document.querySelector('#financeStreetPanel h2').textContent='Movimientos de Casa Club';
 }
 function renderBalanceCard(){
 window.MJFinanceAmbitosUI?.render({data,scope:activeConcept,projectId:activeProyectoId,$,fmt,esc,bar});
}
function render(){
  if(!data)return;
  updateFinanceConnections();
  renderMaintenanceDashboard();
  renderBalanceCard();
  renderExpenseHistory();
  renderIncomeHistory();
  renderExpenses();
  const select=$('financeStreet'),selected=select.value;
  select.innerHTML='<option value="">Todas las calles</option>'+[...data.calles].sort((a,b)=>a.calle.localeCompare(b.calle,'es-MX',{numeric:true,sensitivity:'base'})).map(c=>'<option value="'+esc(c.calle)+'">'+esc(c.calle)+'</option>').join('');
  select.value=data.calles.some(x=>x.calle===selected)?selected:'';
  actualizarAniosUltimoPago();
  renderHouses();
 }
 let showAllProjectExpenses=false;
 function renderExpenses(){
 if(!data)return;
 const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const text=normalize($('expenseFilterConcept').value.trim()),category=$('expenseFilterCategory').value;
 const consultaProyectos=activeConcept==='MANTENIMIENTO'&&category==='PROYECTO';
 const {proyecto:project,egresos:projectRows}=window.MJExpenseScope.egresosDelAmbito(
  data,activeConcept,activeProyectoId,category);
 const allProjects=activeConcept==='EXTRAORDINARIO'&&showAllProjectExpenses;
 const rows=allProjects?window.MJExpenseScope.egresosTodosProyectos(data):projectRows;
 const toggle=$('financeAllProjectsExpenses');
 toggle.hidden=activeConcept!=='EXTRAORDINARIO';
 toggle.textContent=allProjects?'Ver proyecto seleccionado':'Ver todos los proyectos';
 toggle.setAttribute('aria-pressed',String(allProjects));
 const from=$('expenseFilterFrom').value,to=$('expenseFilterTo').value,order=$('expenseSort').value;
 $('expenseHistoryTitle').textContent=consultaProyectos?'Movimientos de proyectos':
  allProjects?'Gastos de todos los proyectos':
  activeConcept==='EXTRAORDINARIO'?'Gastos del proyecto seleccionado':
  activeConcept==='CASA_CLUB'?'Movimientos de Casa Club':'Movimientos de mantenimiento';
 $('expenseHistoryScope').textContent=consultaProyectos
  ?'Consulta de proyectos del período seleccionado. No se incluyen en los ingresos, egresos ni balance de mantenimiento.'
  :activeConcept==='EXTRAORDINARIO'
   ?(allProjects?'Conceptos registrados en todos los proyectos, sin sumar presupuestos como pagos.':
      project?'Solo gastos registrados de «'+project.nombre+'».':'Selecciona un proyecto para consultar sus gastos.')
   :activeConcept==='CASA_CLUB'?'Solo gastos de Casa Club; sin mantenimiento ni proyectos.'
   :'Solo gastos de mantenimiento; selecciona Proyectos para consultar sus movimientos por separado.';
 const filtered=rows.filter(e=>(!text||normalize(e.concepto).includes(text))
  &&(!category||consultaProyectos||canonicalExpenseCategory(e.categoria)===category)
  &&(!from||String(e.fecha).slice(0,10)>=from)
  &&(!to||String(e.fecha).slice(0,10)<=to));
 filtered.sort((a,b)=>{
  let cmp=0;
  if(order==='monto_asc')cmp=Number(a.monto)-Number(b.monto);
  else if(order==='monto_desc')cmp=Number(b.monto)-Number(a.monto);
  else if(order==='categoria_asc')cmp=String(a.categoria).localeCompare(String(b.categoria),'es-MX');
  else if(order==='categoria_desc')cmp=String(b.categoria).localeCompare(String(a.categoria),'es-MX');
  else if(order==='fecha_asc')cmp=String(a.fecha).localeCompare(String(b.fecha));
  else cmp=String(b.fecha).localeCompare(String(a.fecha));
  return cmp||String(b.fecha).localeCompare(String(a.fecha))||Number(b.id)-Number(a.id);
 });
 const size=window.matchMedia('(max-width:700px)').matches?3:10;
 const pages=Math.max(1,Math.ceil(filtered.length/size));
 expensePage=Math.max(1,Math.min(expensePage,pages));
 const first=(expensePage-1)*size,shown=filtered.slice(first,first+size);
 $('expenseResultCount').textContent='Mostrando '+(filtered.length?first+1:0)+'–'+(first+shown.length)+
  ' de '+filtered.length+' registros de '+(consultaProyectos?'Proyectos (solo consulta)':
   allProjects?'todos los proyectos':
   activeConcept==='EXTRAORDINARIO'?(project?'«'+project.nombre+'»':'proyecto sin seleccionar'):
   activeConcept==='CASA_CLUB'?'Casa Club':'Mantenimiento');
 const cell=(label,value)=>'<td data-label="'+label+'"><span class="expense-field-value">'+value+'</span></td>';
 $('financeExpenseRows').innerHTML=shown.length?shown.map(e=>'<tr>'+
  cell('Fecha',esc(displayDate(e.fecha)))+cell('Categoría',esc(expenseLabel(e.categoria)))+
  cell('Concepto',esc(e.concepto)+(allProjects?'<small class="expense-project-context">'+esc(e.proyectoNombre||'Proyecto sin nombre')+'</small>':''))+
  cell('Referencia',esc(e.referencia||'—'))+
  cell('Monto',activeConcept==='EXTRAORDINARIO'&&!allProjects?
   '<button type="button" class="soft finance-project-row-breakdown" data-open-project-breakdown title="Ver desglose del presupuesto y editar importes">'+esc(fmt(e.monto))+'</button>':
   consultaProyectos||e.esAjusteMensual||e.tieneCuota?esc(fmt(e.monto)):
   '<span class="finance-expense-edit-amount" data-expense-edit="'+Number(e.id)+
   '" data-amount="'+Number(e.monto)+'" tabindex="0" role="button" title="Doble clic o Enter para editar el monto">'+
   esc(fmt(e.monto))+'</span>')+cell('Comprobante',activeConcept==='MANTENIMIENTO'&&!consultaProyectos&&
   e.ambito==='MANTENIMIENTO'&&!e.esAjusteMensual?
   '<button type="button" class="soft" data-expense-attachments="'+Number(e.id)+'">'+
    (e.comprobanteDisponible?'Ver / agregar comprobantes':'Agregar comprobantes')+'</button>':
   e.comprobanteDisponible?
   '<button type="button" class="soft" data-expense-proof="'+Number(e.id)+'">Descargar comprobante</button>':
   (!consultaProyectos&&!e.esAjusteMensual&&e.categoria==='CUOTA_EXTRAORDINARIA'&&!e.tieneCuota?
   '<button type="button" class="soft" data-extra-expense="'+Number(e.id)+'">Configurar cobro</button>':'—'))+
  cell('Acciones',activeConcept==='MANTENIMIENTO'&&!consultaProyectos&&
   !e.esAjusteMensual&&!e.tieneCuota&&e.ambito==='MANTENIMIENTO'?
   '<button type="button" class="soft" data-delete-maint-expense="'+Number(e.id)+
    '" title="Eliminar este concepto con auditoría">Borrar</button>':'—')+
  '</tr>').join(''):'<tr><td colspan="7">No hay egresos que coincidan con los filtros.</td></tr>';
 $('expensePageInfo').textContent='Página '+expensePage+' de '+pages;
 $('expensePrev').disabled=expensePage===1;$('expenseNext').disabled=expensePage===pages;
}
 
// Resumen ligero desde MySQL; al abrir el detalle se solicita lectura física C3.
 const c3Key=v=>{const value=String(v??'').trim(),digits=value.replace(/\D/g,'');return digits?digits.replace(/^0+(?=\d)/,''):value.toLowerCase();};
 const todayC3=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 function tagStateForHouse(tag,diagnosis){
   if(!diagnosis)return tag.estado||{codigo:'SIN_CONFIRMAR',etiqueta:'Por verificar'};
   const reading=(diagnosis.tarjetas||[]).find(d=>c3Key(d.numeroTarjeta)===c3Key(tag.numeroTarjeta));
   if(!reading||!reading.fisicamenteObservado)return {codigo:'SIN_CONFIRMAR',etiqueta:'No observado en esta lectura'};
   if(reading.estadoFisico==='PRESENTE_AUTORIZACION_DESCONOCIDA')
     return {codigo:'SIN_CONFIRMAR',etiqueta:'Permisos C3 sin confirmar'};
   if(reading.estadoFisico==='PRESENTE_SIN_AUTORIZACION')
     return {codigo:'INACTIVO',etiqueta:'Sin autorización en C3'};
   if(reading.estadoFisico!=='PRESENTE_AUTORIZADO')
     return {codigo:'SIN_CONFIRMAR',etiqueta:'Estado C3 por verificar'};
   if(reading.fechaFinC3&&String(reading.fechaFinC3).slice(0,10)<todayC3())
     return {codigo:'INACTIVO',etiqueta:'Vigencia C3 vencida'};
   return tag.bloqueado
     ? {codigo:'ACTIVO',etiqueta:'ALERTA: autorizado en C3 pese a bloqueo'}
     : {codigo:'ACTIVO',etiqueta:'Autorizado en C3'};
 }
 function tagsView(h){
   const t=h.tags||{detalle:[],controlesNoEnlazados:[]};
   const detail=(t.detalle||[]).map(item=>({...item,estadoVista:tagStateForHouse(item,h.tagDiagnostico),
     lecturaC3:(h.tagDiagnostico?.tarjetas||[]).find(r=>c3Key(r.numeroTarjeta)===c3Key(item.numeroTarjeta))||null}));
   return {detail,unlinked:t.controlesNoEnlazados||[],
     activos:detail.filter(x=>x.estadoVista.codigo==='ACTIVO').length,
     inactivos:detail.filter(x=>x.estadoVista.codigo==='INACTIVO').length,
     sinConfirmar:detail.filter(x=>x.estadoVista.codigo==='SIN_CONFIRMAR').length};
 }
 function tagMismatch(h,view){
   if(activeConcept!=='MANTENIMIENTO')return '';
   if(Number(h.saldoPendiente)>0&&view.activos>0)return 'Revisar: deuda y TAG activo';
   if(Number(h.saldoPendiente)===0&&view.inactivos>0)return 'Revisar: sin deuda y TAG inactivo';
   return '';
 }
 // El filtro usa exactamente las mismas alertas que el botón pastel y el modal.
 // Los TAGs SIN_CONFIRMAR nunca se presumen activos/inactivos.
 function isProjectNoAplica(h){
  return activeConcept==='EXTRAORDINARIO'&&Boolean(activeProyectoId)&&
   String(h?.estatus||'').toUpperCase()==='NO_APLICA';
 }
 function houseMatchesStatus(h,status){
   if(!status)return true;
   if(status==='EN_REVISION')return pendingBankFor(h).length>0;
   if(pendingBankFor(h).length&&['PENDIENTE','PAGO_PARCIAL','ABONO_CON_ADEUDO'].includes(status))return false;
   if(status==='NO_APLICA')return isProjectNoAplica(h);
   if(status==='ADVERTENCIAS')return Boolean(tagMismatch(h,tagsView(h)));
   if(status==='ABONO_CON_ADEUDO')return activeConcept==='MANTENIMIENTO' && Boolean(h.abonoConAdeudo) && Number(h.saldoPendiente)>0;
   if(status==='PAGO_ANUAL')return Boolean(h.ultimoMesPagado?.pagoAnual)&&
     String(h.estatus||'').toUpperCase()==='PAGADO';
   const pagadoCompleto=String(h.estatus||'').toUpperCase()==='PAGADO';
   if(status==='PAGADO')return pagadoCompleto;
   if(status==='PAGO_PARCIAL')return activeConcept==='EXTRAORDINARIO'&&String(h.estatus||'').toUpperCase()==='PAGO_PARCIAL';
   if(status==='PENDIENTE')return activeConcept==='EXTRAORDINARIO'
    ?String(h.estatus||'').toUpperCase()==='PENDIENTE'
    :['PENDIENTE','PAGO_PARCIAL'].includes(String(h.estatus||'').toUpperCase());
   return false;
 }
 function renderHouseTagCell(h){
   const v=tagsView(h),count=v.detail.length;
   const parts=[v.activos?v.activos+' activos':'',v.inactivos?v.inactivos+' inactivos':'',
     v.sinConfirmar?v.sinConfirmar+' sin confirmar':'',v.unlinked.length?v.unlinked.length+' sin enlazar':''].filter(Boolean);
   const alert=tagMismatch(h,v);
   const description=['Ver '+count+' '+(count===1?'TAG':'TAGs')+' de '+h.calle+' '+h.numero,
     ...parts,alert].filter(Boolean).join('. ');
   // La celda muestra solo el contador: detalles y alertas se conservan
   // en el modal y en la descripción accesible del botón.
   return '<button type="button" class="house-tags-button'+(alert?' is-warning':'')+
     '" data-tags-house="'+Number(h.casaId)+'" aria-label="'+esc(description)+
     '"><strong>'+count+' '+(count===1?'TAG':'TAGs')+'</strong></button>';
 }
 function renderHousePayCell(h){
   if(isProjectNoAplica(h))
    return '<span class="house-not-applicable-pay" title="Esta vivienda no tiene cuota en el proyecto seleccionado">No aplica</span>';
   // Reutiliza openHousePayment(casaId); no duplica la lógica de cobro.
   const houseName=[h.calle,h.numero].filter(x=>x!==null&&x!==undefined).join(' ');
   return '<button type="button" class="house-pay-button" data-pay-house="'+Number(h.casaId)+
     '" aria-label="Registrar pago para '+esc(houseName)+'">Registrar pago</button>';
 }
 let openedTagsHouse=null;
 let tagVerificationSequence=0;
 const tagsModal=$('houseTagsModal');
 function renderTagsModal(){
   const h=openedTagsHouse;
   if(!h)return;
   const v=tagsView(h);
   const mismatch=tagMismatch(h,v);
   $('houseTagsAddress').textContent=h.calle+' '+h.numero+' · '+(h.nombre||'Sin residente');
   const summary=$('houseTagsSummary');
   summary.textContent=v.detail.length+' TAG(s) · '+v.activos+' activos · '+v.inactivos+
     ' inactivos · '+v.sinConfirmar+' sin confirmar';
   if(mismatch){
     const warning=document.createElement('strong');
     warning.className='tags-summary-alert';
     warning.textContent=mismatch;
     summary.append(' · ',warning);
   }
   // Los tres encabezados se presentan una única vez, sobre todas las filas.
   $('houseTagsColumns').hidden=!v.detail.length;
   $('houseTagsRows').innerHTML=v.detail.length?v.detail.map(t=>{
     const estado=t.estadoVista;
     const cls=estado.codigo==='ACTIVO'?'is-active':estado.codigo==='INACTIVO'?'is-inactive':'is-unknown';
     const fisica=t.lecturaC3?.fisicamenteObservado?String(t.lecturaC3.fechaFinC3||'').slice(0,10):'';
     const guardada=String(t.fechaFin||'').slice(0,10);
     const vigencias='<div class="tags-dates"><strong'+(fisica?'':' class="tags-date-unverified"')+'>'+
       (fisica?'C3: '+esc(displayDate(fisica)):'C3: sin fecha física confirmada')+'</strong>'+
       '<small>MySQL: '+esc(displayDate(guardada))+'</small></div>';
     return '<article class="tags-detail-item">'+
       '<strong class="tags-number">'+esc(t.numeroTarjeta)+'</strong>'+
       '<span class="tags-state '+cls+'">'+esc(estado.etiqueta)+'</span>'+
       vigencias+'</article>';
   }).join(''):'<p class="tags-empty">Esta vivienda no tiene TAGs vinculados en MySQL.</p>';
   if(v.unlinked.length)$('houseTagsRows').innerHTML+='<p class="tags-check-note">Controles registrados sin vínculo confirmado: '+
     esc(v.unlinked.join(', '))+'. Revisa la asignación en ZKTeco.</p>';
 }
 async function verifyHouseTags(){
   const h=openedTagsHouse;
   if(!h)return;
   const requestId=++tagVerificationSequence;
   $('houseTagsC3Status').textContent='Consultando ahora el inventario y las autorizaciones físicas del C3-200…';
   $('houseTagsRefresh').disabled=true;
   try{
     const response=await fetch(API+'/zkteco/diagnostico/viviendas/'+Number(h.casaId),{
       headers:{Authorization:'Bearer '+token},cache:'no-store'
     });
     const json=await response.json().catch(()=>({}));
     if(!response.ok||!json.ok)throw Error([json.message,json.error].filter((value,index,parts)=>value&&parts.indexOf(value)===index).join(' · ')||'No fue posible verificar el C3');
     if(requestId!==tagVerificationSequence||openedTagsHouse!==h)return;
     h.tagDiagnostico=json.data;
     $('houseTagsC3Status').textContent=json.data?.panel?.permisosConfiables
       ? 'Lectura directa del C3 completada. Los TAGs no observados siguen como sin confirmar; una lectura parcial no demuestra su baja.'
       : 'C3 leído, pero las autorizaciones no fueron comprobables. Los estados dudosos se muestran sin confirmar.';
     renderTagsModal();renderHouses();
   }catch(error){
     if(requestId!==tagVerificationSequence||openedTagsHouse!==h)return;
     h.tagDiagnostico=null;
     $('houseTagsC3Status').textContent='No se pudo verificar el C3: '+error.message+
       '. Mostrando únicamente la última información guardada; no se confirma el acceso físico.';
     renderTagsModal();renderHouses();
   }finally{
     if(requestId===tagVerificationSequence)$('houseTagsRefresh').disabled=false;
   }
 }
 function openHouseTags(casaId){
   const h=data?.viviendas?.find(item=>Number(item.casaId)===Number(casaId));
   if(!h)return;
   openedTagsHouse=h;
   tagsModal.hidden=false;
   $('houseTagsC3Status').textContent='Datos guardados en MySQL; esperando verificación física C3.';
   renderTagsModal();
   $('houseTagsClose').focus();
   verifyHouseTags();
 }
 function closeHouseTags(){
   ++tagVerificationSequence;
   tagsModal.hidden=true;
   openedTagsHouse=null;
   $('houseTagsRefresh').disabled=false;
 }
 $('houseTagsClose').addEventListener('click',closeHouseTags);
 $('houseTagsRefresh').addEventListener('click',verifyHouseTags);
 tagsModal.addEventListener('click',event=>{if(event.target===tagsModal)closeHouseTags();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!tagsModal.hidden)closeHouseTags();});
 $('houseTagsEdit').addEventListener('click',()=>{
   const h=openedTagsHouse;if(!h)return;
   const params=new URLSearchParams({casaId:String(h.casaId),calle:h.calle,numero:String(h.numero),from:'analisis'});
   try{sessionStorage.setItem('mj_analisis_return_v1',JSON.stringify({
    at:Date.now(),concept:activeConcept,projectId:activeProyectoId,
    year:$('financeYear').value,month:$('financeMonth').value,
    search:$('financeSearch').value,street:$('financeStreet').value,
    status:$('financeStatus').value,registration:$('financeRegistrationOrder').value,
    paidMonth:$('financeLastPaidMonth').value,paidYear:$('financeLastPaidYear').value,
    page:housePage,sort:houseSort,selectedHouse:Number(h.casaId)
   }));}catch(_){}
   window.location.assign('zkteco.html?'+params.toString());
 });
// Las mensualidades adelantadas se comparan por año y mes real, sin
// condicionar el último pago al año/mes de la gráfica actual.
function indiceUltimoMesPagado(ultimo){
  const year=Number(ultimo?.anio);
  const month=monthsES.findIndex(name=>name.toUpperCase()===String(ultimo?.mes||'').trim().toUpperCase())+1;
  if(!Number.isInteger(year)||year<2020||year>2100||month<1)return null;
  return year*12+month-1;
}
function actualizarAniosUltimoPago(){
  const select=$('financeLastPaidYear'),previous=Number(select.value)||moment.getFullYear();
  const pagos=(data?.viviendas||[]).map(h=>indiceUltimoMesPagado(h.ultimoMesPagado))
    .filter(index=>index!==null).map(index=>Math.floor(index/12));
  const first=Math.max(2020,Math.min(2026,moment.getFullYear(),...pagos));
  const last=Math.min(2100,Math.max(moment.getFullYear()+3,...pagos));
  select.innerHTML=Array.from({length:last-first+1},(_,i)=>first+i)
    .map(year=>'<option value="'+year+'">'+year+'</option>').join('');
  select.value=String(previous>=first&&previous<=last?previous:moment.getFullYear());
}
function cumpleUltimoPago(h,month,year){
  if(!month)return true;
  const actual=indiceUltimoMesPagado(h.ultimoMesPagado);
  return actual!==null&&actual>=year*12+month-1;
}
function elegirConcepto(concepto,{resetPage=true}={}){
  if(!data)return;
  const registros=data.viviendasConceptos?.[concepto];
  if(concepto!=='MANTENIMIENTO'&&!Array.isArray(registros)){
    notice('El servidor todavía no ofrece el análisis de '+(concepto==='CASA_CLUB'?'Casa club':'Cuotas extraordinarias')+'. Despliega también el backend para consultar saldos reales.');
    return;
  }
  const proyectos=data.proyectosExtraordinarios||[];
  $('financeProjectPanel').hidden=concepto!=='EXTRAORDINARIO';
  
  let seleccionado=null;
  if(concepto==='EXTRAORDINARIO'){
   seleccionado=proyectos.find(p=>Number(p.id)===Number(activeProyectoId))||proyectos[0]||null;
   activeProyectoId=seleccionado?.id||null;
   $('financeProjectSelect').innerHTML=proyectos.length
    ?proyectos.map(p=>'<option value="'+Number(p.id)+'">'+esc(p.nombre)+'</option>').join('')
    :'<option value="">Aún no hay proyectos configurados</option>';
   $('financeProjectSelect').value=String(activeProyectoId||'');
   $('financeProjectSelect').dataset.hasSelection=String(Boolean(seleccionado));
   $('financeProjectSelect').title=seleccionado?'Proyecto seleccionado: '+seleccionado.nombre:'Selecciona un proyecto';
   $('financeProjectRulesEdit').disabled=!seleccionado;
   $('financeProjectRenameOpen').disabled=!seleccionado;
   $('financeProjectRulesEdit').title=seleccionado?'Modificar las cuotas de '+seleccionado.nombre:'Selecciona un proyecto para editar sus importes';
   $('financeProjectMetrics').innerHTML=seleccionado?[
    ['Meta',fmt(seleccionado.totalEsperado)],
    ['Recaudado',fmt(seleccionado.recaudado)],
    ['Por recaudar',fmt(seleccionado.saldoPendiente)],
    ['Casas cumplidas',String(seleccionado.cumplidos)+' / '+String(seleccionado.viviendas-Number(seleccionado.noAplica||0))],
    ['Sin aportaciones',String(seleccionado.pendientes)],
    ['Avance',String(seleccionado.porcentaje)+'%']
   ].map(([label,value])=>'<div><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>').join('')
    :'<p class="hint">Crea un proyecto para configurar el presupuesto y sus 231 viviendas.</p>';
   $('financeProjectInfo').textContent=seleccionado
    ?'Proyecto: '+seleccionado.nombre+'. Los importes son independientes del mantenimiento y no bloquean TAGs.'+
     (seleccionado.sinCargo?' Atención: '+seleccionado.sinCargo+' viviendas sin cargo.':'')+
     (seleccionado.noAplica?' · '+seleccionado.noAplica+' vivienda(s) No aplica.':'')
    :'Las aportaciones se registran por proyecto sin modificar mantenimiento ni TAGs.';
  }
  const registrosProyecto=seleccionado?.viviendasDetalle||null;
  const financial=new Map((registrosProyecto||registros||[]).map(h=>[String(h.casaId),h]));
  if(concepto!=='MANTENIMIENTO'&&data.viviendasMantenimiento.some(h=>!h.esPrueba&&!financial.has(String(h.casaId)))){
    notice('Faltan movimientos por vivienda en la respuesta del servidor. No se mostrarán importes incompletos.');
    return;
  }
  activeConcept=concepto;
  // Al cambiar de concepto o de proyecto, no arrastrar la fila ni su recibo.
  // Una recarga del MISMO proyecto sí conserva la selección que siga visible.
  const nextSelectionScope=concepto==='EXTRAORDINARIO'
   ?'EXTRAORDINARIO:'+String(activeProyectoId||''):concepto;
  if(receiptSelectionScope!==nextSelectionScope){
   selectedReceiptHouseId=null;expensePage=1;
   // Cada pestaña y proyecto tiene sus filtros de consulta independientes.
   for(const id of ['expenseFilterConcept','expenseFilterCategory','expenseFilterFrom','expenseFilterTo'])
    $(id).value='';
   $('expenseSort').value='fecha_desc';
   expenseDateInputs.forEach(syncExpenseDateDisplay);
  }
  receiptSelectionScope=nextSelectionScope;
  const esProyecto=concepto==='EXTRAORDINARIO';
  for(const option of $('expenseFilterCategory').options){
   const disponible=!option.value||(esProyecto?option.value==='PROYECTO':
    concepto==='MANTENIMIENTO'||option.value!=='PROYECTO');
   option.hidden=!disponible;option.disabled=!disponible;
  }
  $('expenseHistoryTitle').textContent=esProyecto?'Gastos del proyecto seleccionado':
   concepto==='CASA_CLUB'?'Movimientos de Casa Club':'Movimientos de mantenimiento';
  $('expenseHistoryScope').textContent=esProyecto
   ?(seleccionado?'Solo gastos registrados de «'+seleccionado.nombre+'».':'Selecciona un proyecto para consultar sus gastos.')
   :concepto==='CASA_CLUB'?'Solo gastos de Casa Club; sin mantenimiento ni proyectos.'
   :'Solo gastos de mantenimiento; usa el filtro Proyectos para verlos por separado.';
  if(concepto==='CASA_CLUB')selectedReceiptHouseId=null;
  $('financeReceiptToolbar').hidden=concepto==='CASA_CLUB';
  $('financeHousePanel').classList.toggle('maintenance-receipt-active',concepto==='MANTENIMIENTO');
  $('financeHousePanel').classList.toggle('extraordinary-receipt-active',concepto==='EXTRAORDINARIO'&&!!seleccionado);
  data.viviendas=data.viviendasMantenimiento.filter(h=>concepto==='MANTENIMIENTO'||!h.esPrueba).map(h=>concepto==='MANTENIMIENTO'?h:{...h,...financial.get(String(h.casaId)),
   ...(concepto==='EXTRAORDINARIO'&&seleccionado?{ultimoMesPagado:null}: {})}); 
  updateFinanceConnections();
  if(concepto==='EXTRAORDINARIO'&&seleccionado)renderProjectDashboard(seleccionado);
  else if(concepto==='CASA_CLUB')renderClubDashboard();
  else renderMaintenanceDashboard();
  if(['MANTENIMIENTO','CASA_CLUB'].includes(concepto)){$('expenseScope').value=concepto;syncExtraExpense();}
  renderBalanceCard();renderExpenses();
  $('financeLastPeriodTitle').textContent=concepto==='EXTRAORDINARIO'&&seleccionado?'Último abono':concepto==='CASA_CLUB'?'Última recuperación':'Último mes pagado';
  if(concepto==='EXTRAORDINARIO'){
   $('financeLastPaidMonth').value='';
   const periodFilter=document.querySelector('.paid-through-filter');
   if(periodFilter)periodFilter.hidden=!!seleccionado;
  }else{
   const periodFilter=document.querySelector('.paid-through-filter');
   if(periodFilter)periodFilter.hidden=false;
  }
  document.querySelectorAll('[data-finance-concept]').forEach(tab=>{
    const selected=tab.dataset.financeConcept===concepto;
    tab.classList.toggle('active',selected);
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    if(selected)$('financeHousePanel').setAttribute('aria-labelledby',tab.id);
  });
  // El filtro usa los mismos estados visibles de la columna Estado.
  const projectStatuses=concepto==='EXTRAORDINARIO';
  const reviewOption=$('financeStatus').querySelector('option[value="EN_REVISION"]');
  if(reviewOption){reviewOption.hidden=reviewOption.disabled=concepto!=='MANTENIMIENTO';if(reviewOption.disabled&&$('financeStatus').value==='EN_REVISION')$('financeStatus').value='';}
  const paidOption=$('financeStatus').querySelector('option[value="PAGADO"]');
  const pendingOption=$('financeStatus').querySelector('option[value="PENDIENTE"]');
  const partialOption=$('financeStatus').querySelector('option[value="PAGO_PARCIAL"]');
  paidOption.textContent=projectStatuses?'PAGADO':'Pagadas';
  pendingOption.textContent=projectStatuses?'Sin aportes':'Pendientes';
  partialOption.hidden=!projectStatuses;partialOption.disabled=!projectStatuses;
  const noAplicaOption=$('financeStatus').querySelector('option[value="NO_APLICA"]');
  if(noAplicaOption){
   noAplicaOption.hidden=concepto!=='EXTRAORDINARIO';
   noAplicaOption.disabled=concepto!=='EXTRAORDINARIO';
  }
  for(const choice of ['ADVERTENCIAS','PAGO_ANUAL','ABONO_CON_ADEUDO']){
   const option=$('financeStatus').querySelector('option[value="'+choice+'"]');
   if(option)option.disabled=concepto!=='MANTENIMIENTO';
  }
  if(concepto!=='EXTRAORDINARIO'&&['NO_APLICA','PAGO_PARCIAL'].includes($('financeStatus').value))$('financeStatus').value='';
  if(concepto!=='MANTENIMIENTO'&&['ADVERTENCIAS','PAGO_ANUAL','ABONO_CON_ADEUDO'].includes($('financeStatus').value))
   $('financeStatus').value='';
  $('financeConceptHint').textContent={
    MANTENIMIENTO:'Mantenimiento: pagos mensuales, recargos y saldos acumulados hasta el período seleccionado.',
    EXTRAORDINARIO:'Selecciona un proyecto para consultar sus aportaciones, cuotas especiales y saldos. El proyecto es independiente de mantenimiento y TAGs.',
    CASA_CLUB:'Casa club: solo reservas aprobadas. El saldo vence en la fecha límite de pago, no en la fecha del evento.'
  }[concepto];
  // En extraordinarias y Casa Club se ocultan indicadores secundarios; Casa Club tampoco usa gráficas de cumplimiento.
  const extras=document.querySelector('.analysis-more');
  const charts=document.querySelector('.analysis-columns');
  if(extras)extras.hidden=concepto!=='MANTENIMIENTO';
  if(charts)charts.hidden=concepto==='CASA_CLUB';
  // Cambio explícito de pestaña: página 1. La recarga de datos tras
  // editar, anular o registrar un pago preserva la página actual.
  if(resetPage)housePage=1;
  actualizarAniosUltimoPago();
  renderHouses();
}
function syncHouseSort(){
  const labels={calle:'Calle',numero:'Casa',nombre:'Residente registrado',estatus:'Estado',pagado:'Pagado',registro:'Fecha de registro',mes:'Último mes pagado',saldo:'Saldo pendiente',tags:'TAGs',pago:'Pago'};
  document.querySelectorAll('[data-house-sort]').forEach(button=>{
   const active=button.dataset.houseSort===houseSort.key;
   button.closest('th').setAttribute('aria-sort',active?(houseSort.direction==='desc'?'descending':'ascending'):'none');
   button.querySelector('[data-sort-indicator]').textContent=active?(houseSort.direction==='desc'?'↓':'↑'):'↓';
  });
  $('financeColumnSort').value=houseSort.key;
  $('financeRegistrationOrder').value=houseSort.key==='registro'?'registro_'+houseSort.direction:'';
  $('financeColumnDirection').textContent=houseSort.direction==='desc'?'Descendente ↓':'Ascendente ↑';
  $('financeSortStatus').textContent='Orden: '+labels[houseSort.key]+', '+(houseSort.direction==='desc'?'descendente':'ascendente')+'. '+(houseSort.key==='registro'?'Los registros sin fecha aparecen al final.':'Presiona de nuevo para invertir.');
}
function orderHouses(key){
 houseSort=window.MJHouseSort.nextSort(houseSort,key);
 housePage=1;renderHouses();
}

 // Alta rápida en el padrón: usa el ID estable de vivienda, no su nombre visible.
 const residentModal=$('financeResidentModal');
 let openedResidentHouseId=null;
 let residentPreviousFocus=null;
 let residentSaving=false;
 const hasResident=h=>h?.residenteRegistrado===false?false:Boolean(String(h?.nombre||'').trim());
 function residentCell(h){
   if(hasResident(h))return esc(h.nombre);
   return '<button type="button" class="finance-resident-register" data-resident-register="'+Number(h.casaId)+'"'
     +' aria-label="Registrar residente en '+esc(h.calle+' '+h.numero)+'">+ Registrar residente</button>';
 }
 function openResidentRegistration(houseId,trigger){
   const id=Number(houseId);
   if(!Number.isSafeInteger(id)||id<1||residentSaving)return;
   const house=data?.viviendas?.find(h=>Number(h.casaId)===id);
   if(!house)return;
   if(hasResident(house)){
     notice('La vivienda '+house.calle+' '+house.numero+' ya tiene un residente registrado. Actualiza el análisis para consultarlo.');
     return;
   }
   openedResidentHouseId=id;
   residentPreviousFocus=trigger||document.activeElement;
   $('financeResidentForm').reset();
   $('financeResidentHouse').textContent='Vivienda: '+house.calle+' '+house.numero;
   $('financeResidentStatus').textContent='';
   $('financeResidentSubmit').disabled=false;
   residentModal.hidden=false;
   $('financeResidentName').focus();
 }
 function closeResidentRegistration(){
   if(residentSaving)return;
   residentModal.hidden=true;
   openedResidentHouseId=null;
   $('financeResidentForm').reset();
   $('financeResidentStatus').textContent='';
   if(residentPreviousFocus?.isConnected)residentPreviousFocus.focus();
   residentPreviousFocus=null;
 }
 $('financeResidentClose').addEventListener('click',closeResidentRegistration);
 $('financeResidentCancel').addEventListener('click',closeResidentRegistration);
 residentModal.addEventListener('click',event=>{
   if(event.target===residentModal)closeResidentRegistration();
 });
 document.addEventListener('keydown',event=>{
   if(residentModal.hidden)return;
   if(event.key==='Escape'){event.preventDefault();closeResidentRegistration();return;}
   if(event.key!=='Tab')return;
   const enabled=[...residentModal.querySelectorAll('button:not([disabled]),input:not([disabled])')]
     .filter(element=>!element.closest('[hidden]'));
   const first=enabled[0],last=enabled.at(-1);
   if(!first||!last)return;
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 });
 $('financeResidentForm').addEventListener('submit',async event=>{
   event.preventDefault();
   if(residentSaving||!openedResidentHouseId)return;
   const casaId=openedResidentHouseId;
   const nombreCompleto=$('financeResidentName').value.trim().replace(/\s+/g,' ');
   if(nombreCompleto.length<2||nombreCompleto.length>150){
     $('financeResidentStatus').textContent='Escribe el nombre completo del residente (de 2 a 150 caracteres).';
     return;
   }
   residentSaving=true;
   $('financeResidentSubmit').disabled=true;
   $('financeResidentStatus').textContent='Guardando residente…';
   try{
     const response=await request('/viviendas/'+casaId+'/registrar-residente',{nombreCompleto});
     const saved=response.data;
     // No repetir jamás la escritura si falla solo la posterior actualización.
     if(data?.viviendas){
       const house=data.viviendas.find(h=>Number(h.casaId)===casaId);
       if(house){house.nombre=saved.nombre;house.residenteRegistrado=true;}
     }
     residentSaving=false;
     closeResidentRegistration();
     const refreshed=await load();
     if(!refreshed)renderHouses();
     notice('Residente "'+saved.nombre+'" registrado en '+(data?.viviendas?.find(h=>Number(h.casaId)===casaId)?.calle||'la vivienda')+
       '. Nombre guardado en MySQL.'+(refreshed?'':' No se pudo recargar el análisis; no repitas el registro.'),'success');
   }catch(error){
     $('financeResidentStatus').textContent=error.message;
     residentSaving=false;
     $('financeResidentSubmit').disabled=false;
   }
 });

function renderHouses(){
  if(!data)return;
  const query=$('financeSearch').value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),
    street=$('financeStreet').value,status=$('financeStatus').value;
  const ultimoMes=Number($('financeLastPaidMonth').value)||0;
  const ultimoAnio=Number($('financeLastPaidYear').value);
  const filtered=data.viviendas.filter(h=>{
   const hay=[h.calle,h.numero,h.nombre].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   return (!query||hay.includes(query))&&(!street||h.calle===street)&&
     houseMatchesStatus(h,status)&&cumpleUltimoPago(h,ultimoMes,ultimoAnio);
  }).sort((a,b)=>{
   if(activeConcept==='CASA_CLUB'){
    // Prioridad exclusiva para Casa Club: cobros conciliados al inicio.
    const paidA=Number(a.recuperacionHistoricaGoogle||0);
    const paidB=Number(b.recuperacionHistoricaGoogle||0);
    if(Boolean(paidA)!==Boolean(paidB))return paidA>0?-1:1;
    if(paidA!==paidB)return paidB-paidA;
   }
   return window.MJHouseSort.compareHouses(a,b,houseSort);
  });
  syncHouseSort();
  const pageSize=housePageSize();
  const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
  housePage=Math.min(Math.max(housePage,1),totalPages);
  const visible=filtered.slice((housePage-1)*pageSize,housePage*pageSize);
  const selectionAvailable=activeConcept==='MANTENIMIENTO'||(activeConcept==='EXTRAORDINARIO'&&!!activeProyectoId);
  if(!selectionAvailable||!visible.some(h=>Number(h.casaId)===selectedReceiptHouseId))selectedReceiptHouseId=null;
  const selected=visible.find(h=>Number(h.casaId)===selectedReceiptHouseId);
  $('financeGenerateReceipt').disabled=!selected||isProjectNoAplica(selected);
  $('financeGenerateReceipt').title=selected
    ?'Generar recibo de '+selected.calle+' '+selected.numero
    :'Selecciona una vivienda de la tabla para generar su recibo';
  $('financeGenerateReceipt').setAttribute('aria-label',$('financeGenerateReceipt').title);
  $('financeReceiptSelection').textContent=selected
    ? (isProjectNoAplica(selected)
       ? 'Vivienda seleccionada: '+selected.calle+' '+selected.numero+' · No aplica; no hay recibo por generar.'
       : 'Vivienda seleccionada: '+selected.calle+' '+selected.numero+' · '+(selected.nombre||'Sin residente'))
    : 'Selecciona una sola vivienda para generar el recibo de su último pago registrado.';
  const houseCell=(label,value)=>'<td data-label="'+label+'"><span class="house-field-value">'+value+'</span></td>';
  const clubApprovalBadge=()=>''; 
  const clubApprovedAmount=h=>data?.casaClubGoogle2026?.disponible!==true?'No disponible':
   Number(h.recuperacionHistoricaGoogle||0)>0?fmt(h.recuperacionHistoricaGoogle):'No recuperado';
  const clubLastRecovery=h=>(h.movimientosHistoricosGoogle||[]).at(-1)?.mes||'';
  $('financeHouseRows').innerHTML=visible.length?visible.map(h=>'<tr data-receipt-row="'+Number(h.casaId)+'"'+' class="'+[(Number(h.casaId)===selectedReceiptHouseId?'house-receipt-selected':''),(activeConcept==='MANTENIMIENTO'&&Number(h.saldoPendiente)>0&&String(h.estatus||'').toUpperCase()!=='PAGADO'?'house-row-overdue':'')].filter(Boolean).join(' ')+'"'+(selectionAvailable?' tabindex="0" aria-selected="'+(Number(h.casaId)===selectedReceiptHouseId)+'" aria-label="Seleccionar vivienda '+esc(h.calle+' '+h.numero)+' para generar recibo"':'')+'>'+
    houseCell('Calle',esc(h.calle))+houseCell('Casa',esc(h.numero))+
    houseCell('Residente',residentCell(h))+
    houseCell('Estado',pendingBankFor(h).length
      ?'<button type="button" class="status-pending bank-review-badge" data-bank-review-house="'+Number(h.casaId)+'" aria-label="Ver seguimiento de comprobantes en revisión">EN REVISIÓN</button>'
      :activeConcept==='MANTENIMIENTO'&&h.abonoConAdeudo&&Number(h.saldoPendiente)>0
      ?'<span class="house-abono-debt-tag" title="Tiene un pago registrado y todavía conserva adeudos pendientes">Abono con adeudo</span>'
      :'<span class="'+(isProjectNoAplica(h)?'house-no-aplica-tag':h.estatus==='SIN CARGOS'?'status-neutral':String(h.estatus||'').toUpperCase()==='PAGADO'?'status-paid':'status-pending')+'">'+esc(activeConcept==='EXTRAORDINARIO'&&activeProyectoId
       ?({PENDIENTE:'SIN APORTES',PAGO_PARCIAL:'ABONANDO',PAGADO:'PAGADO',NO_APLICA:'No aplica'}[h.estatus]||h.estatus)
       :h.estatus)+'</span>'+clubApprovalBadge(h))+
    houseCell('Pagado','<button type="button" class="house-paid-history'+(isProjectNoAplica(h)?' is-no-aplica':h.estatus==='SIN CARGOS'?' is-neutral':String(h.estatus||'').toUpperCase()==='PAGADO'?'':' is-pending')+'" data-paid-history="'+Number(h.casaId)+'" aria-label="Ver historial de pagos de '+esc(h.calle+' '+h.numero)+'" title="'+(activeConcept==='CASA_CLUB'&&Number(h.recuperacionesHistoricasGoogle)>0?
      esc(String(h.recuperacionesHistoricasGoogle)+' cobro(s) de Google Sheets 2026'):
      'Consultar historial de pagos')+'"><strong>'+esc(activeConcept==='EXTRAORDINARIO'&&activeProyectoId
       ?(isProjectNoAplica(h)?'No aplica':Number(h.montoPagado)>0?fmt(h.montoPagado):'Sin pagos')
       :(activeConcept==='CASA_CLUB'?clubApprovedAmount(h):
         (Number(h.ultimoPago?.monto||0)>0?fmt(h.ultimoPago.monto):'Sin pagos')))+'</strong></button>')+
    houseCell(activeConcept==='CASA_CLUB'?'Última recuperación':'Último mes pagado',
     activeConcept==='CASA_CLUB'?
      esc(clubLastRecovery(h)?clubLastRecovery(h)+' 2026':'Sin recuperación'):
     activeConcept==='EXTRAORDINARIO'&&activeProyectoId
      ?esc(isProjectNoAplica(h)?'No aplica':h.ultimoPago?.fecha?displayDate(h.ultimoPago.fecha):'Sin abono')
      :h.ultimoMesPagado?.pagoAnual?
       '<span class="house-annual-label" title="Hasta diciembre de '+esc(h.ultimoMesPagado.anio)+'">Pago anual</span>':
       esc(h.ultimoMesPagado?h.ultimoMesPagado.mes+' '+h.ultimoMesPagado.anio:'Sin pago'))+
    houseCell('Saldo pendiente',isProjectNoAplica(h)
      ?'<span class="house-amount-no-aplica">No aplica</span>'
      :'<span class="house-amount'+(String(h.estatus||'').toUpperCase()==='PENDIENTE'&&Number(h.saldoPendiente)>0?' is-overdue':'')+'">'+esc(fmt(h.saldoPendiente))+'</span>')+
    houseCell('TAGs',renderHouseTagCell(h))+
    houseCell('Pago',renderHousePayCell(h))+'</tr>').join(''):'<tr><td colspan="9">No hay viviendas que coincidan con estos filtros.</td></tr>';
  $('financePageInfo').textContent=filtered.length ? 'Página '+housePage+' de '+totalPages+' · '+filtered.length+' viviendas'+
   (activeConcept==='CASA_CLUB'&&data?.casaClubGoogle2026?.disponible
     ?' · '+Number(data.casaClubGoogle2026.viviendasConRecuperacion||0)+' casas con recuperación':'')
    : 'Sin resultados';
  $('financePrev').disabled=housePage===1;
  $('financeNext').disabled=housePage>=totalPages;
 }
 let activePaymentHouse=null;
 let currentPaymentQuote=null;
 let annualPaymentSelected=false;
 function selectAnnualPayment(selected){
   annualPaymentSelected=Boolean(selected);
   $('housePaymentAnnual').setAttribute('aria-pressed',String(annualPaymentSelected));
   $('housePaymentAnnual').classList.toggle('active',annualPaymentSelected);
 }
 let confirmedPaymentTarget=null;
 let quoteSequence=0;
 const paymentModal=$('housePaymentModal');
 let currentAbonoAdeudo=null;
 let abonoSequence=0,abonoPending=null,openingAbono=false;
 function checkAbonoAdeudo(){
   const seq=++abonoSequence,house=activePaymentHouse;
   currentAbonoAdeudo=null;
   const maintenance=Boolean(house&&$('housePaymentType').value==='MANTENIMIENTO');
   $('houseAbonoAdeudoOpen').hidden=true;
   $('houseAbonoAdeudoOpen').title='Consulta las condiciones del abono con adeudo';
   if(!maintenance){abonoPending=null;return Promise.resolve(null);}
   // El servidor usa el mismo corte vencido que Seguridad, no el mes
   // elegido en el análisis. La disponibilidad de cobro es independiente.
   abonoPending=(async()=>{
     try{
       const response=await request('/pagos-vivienda/'+Number(house.casaId)+'/abono-con-adeudo');
       if(seq!==abonoSequence||activePaymentHouse!==house||$('housePaymentType').value!=='MANTENIMIENTO')return null;
       currentAbonoAdeudo=response.data||null;
       $('houseAbonoAdeudoOpen').hidden=currentAbonoAdeudo?.mostrarBoton!==true;
       return currentAbonoAdeudo;
     }catch(_){return null;}
     finally{if(seq===abonoSequence)abonoPending=null;}
   })();
   return abonoPending;
 }
 function syncAbonoAdeudoConfirm(){
   $('houseAbonoAdeudoSave').disabled = !Boolean(activePaymentHouse && currentAbonoAdeudo?.disponible && $('houseAbonoAdeudoConfirm').checked);
 }
 async function showAbonoAdeudo(){
   const house=activePaymentHouse;
   if(!house||paymentModal.hidden||$('housePaymentType').value!=='MANTENIMIENTO'||openingAbono||window.MJDialogs.isOpen())return;
   openingAbono=true;
   try{
     const pending=abonoPending||(!currentAbonoAdeudo?checkAbonoAdeudo():null);
     const seq=abonoSequence;
     const quote=currentAbonoAdeudo||await pending;
     const same=()=>seq===abonoSequence&&activePaymentHouse===house&&!paymentModal.hidden&&
       $('housePaymentType').value==='MANTENIMIENTO'&&window.MJSectionActive!==false;
     if(!same()||quote?.mostrarBoton!==true)return;
     const warning='Un abono con adeudo reconoce únicamente el pago del mes actual.\n\n'+
       'Los adeudos de meses anteriores seguirán pendientes, la vivienda no quedará al corriente y no se ampliarán las vigencias de los TAGs. El recibo indicará “Deudas pendientes por aclarar”.';
     if(!quote?.disponible){
       const reason=quote?.motivo||'No se pudo comprobar la disponibilidad del abono. Vuelve a intentarlo.';
       await window.MJDialogs.notice('warning',warning+'\n\n'+house.calle+' '+house.numero+': '+reason+'\n\nNo se registrará ningún cobro desde este aviso.');
       return;
     }
     const detail=warning+'\n\nVivienda: '+house.calle+' '+house.numero+
       '\nMes: '+quote.nombreMes+' '+quote.anio+' · Importe: '+fmt(quote.importe)+
       '\n\nContinuar solo abre el formulario; todavía no se registra ningún pago.';
     if(!await financeAsk('abonoAdeudo',detail)||!same()||currentAbonoAdeudo!==quote)return;
     openAbonoAdeudoForm();
   }finally{openingAbono=false;}
 }
 function openAbonoAdeudoForm(){
   if(!currentAbonoAdeudo?.disponible || !activePaymentHouse)return;
   $('housePaymentForm').hidden=true;
   $('houseAbonoAdeudoPanel').hidden=false;
   $('houseAbonoAdeudoPeriod').value=currentAbonoAdeudo.nombreMes+' '+currentAbonoAdeudo.anio;
   $('houseAbonoAdeudoAmount').value=String(currentAbonoAdeudo.importe);
   $('houseAbonoAdeudoMethod').value=$('housePaymentMethod').value;
   $('houseAbonoAdeudoConfirm').checked=false;
   syncAbonoAdeudoConfirm();
   $('houseAbonoAdeudoStatus').textContent='';
   $('houseAbonoAdeudoConfirm').focus();
 }
 function backFromAbonoAdeudo(){
   $('houseAbonoAdeudoSave').disabled=true;
   $('houseAbonoAdeudoConfirm').checked=false;
   $('houseAbonoAdeudoPanel').hidden=true;
   $('housePaymentForm').hidden=false;
   $('houseAbonoAdeudoStatus').textContent='';
 }
 async function saveAbonoAdeudo(event){
   event.preventDefault();
   const house=activePaymentHouse;
   const quote=currentAbonoAdeudo;
   if(!house || !quote?.disponible || !$('houseAbonoAdeudoConfirm').checked || $('houseAbonoAdeudoSave').disabled)return;
   const confirmText='¿Confirmas que recibiste '+fmt(quote.importe)+' de '+house.calle+' '+house.numero+
     ' correspondiente a '+quote.nombreMes+' '+quote.anio+'?'+
     '\nLos adeudos anteriores continuarán pendientes y NO se actualizarán los TAGs.';
   const payload={casaId:Number(house.casaId),anio:quote.anio,mes:quote.mes,monto:quote.importe,formaPago:$('houseAbonoAdeudoMethod').value,confirmarAdeudo:true};
   if(!await financeAsk("contribution",confirmText))return;
   if(activePaymentHouse!==house||currentAbonoAdeudo!==quote||!$('houseAbonoAdeudoConfirm').checked||$('houseAbonoAdeudoSave').disabled)return;
   const button=$('houseAbonoAdeudoSave');
   button.disabled=true;
   $('houseAbonoAdeudoStatus').textContent='Registrando el abono…';
   try{
     const response=await request('/pagos-vivienda/abono-con-adeudo',payload);
     const result=response.data;
     const casaId=Number(house.casaId);
     closeHousePayment();
     const refreshed=await load();
     let verificado=false;
     try{
       const historial=(await request('/pagos-vivienda/'+casaId+'/historial?concepto=MANTENIMIENTO')).data;
       verificado=(historial.movimientos||[]).some(p=>p.referencia===result.referencia &&
         p.fuente==='ABONO_CON_ADEUDO' &&
         Math.round(Number(p.monto)*100)===Math.round(Number(result.monto)*100));
     }catch(_){/* El movimiento exitoso no debe registrarse otra vez si falla la consulta. */}
     notice('Abono con adeudo registrado para '+result.nombreMes+' '+result.anio+
       '. Los meses anteriores siguen pendientes. Sin cambios en TAGs.'+
       (refreshed?'':' No se pudo actualizar la tabla; no repitas el pago.')+
       (verificado?' El movimiento aparece en el historial de mantenimiento.':
       ' No se pudo comprobar el historial; revísalo antes de intentar otro cobro.'),'success');
     try{await openHouseReceipt(casaId,result.referencia);}
     catch(_){notice('El abono se registró. Abre el historial para generar el recibo con su referencia.','success');}
   }catch(error){
     $('houseAbonoAdeudoStatus').textContent=error.message;
     syncAbonoAdeudoConfirm();
     void checkAbonoAdeudo();
   }
 }
 $('houseAbonoAdeudoOpen').addEventListener('click',showAbonoAdeudo);
 $('houseAbonoAdeudoBack').addEventListener('click',backFromAbonoAdeudo);
 $('houseAbonoAdeudoPanel').addEventListener('submit',saveAbonoAdeudo);
 $('houseAbonoAdeudoConfirm').addEventListener('change',syncAbonoAdeudoConfirm);

 const historyModal=$('houseHistoryModal');
 let historySequence=0;
 let historyReturnFocus=null;
 let currentHistoryHouseId=null;
 let historyMovements=[];
 const tariffPanel=$('houseTariffPanel');
 const projectNoAplicaButton=$('houseProjectNoAplica');
 const projectNoAplicaStatus=$('houseProjectNoAplicaStatus');
 let projectNoAplicaSaving=false;
 let savedTariffSettings=null;
 function syncProjectNoAplica(house){
  const isProject=activeConcept==='EXTRAORDINARIO'&&Boolean(activeProyectoId);
  const exempt=isProject&&isProjectNoAplica(house);
  const hasPaid=isProject&&Number(house?.montoPagado||0)>0;
  projectNoAplicaButton.hidden=!isProject;
  projectNoAplicaButton.setAttribute('aria-pressed',String(Boolean(exempt)));
  projectNoAplicaButton.disabled=!isProject||Boolean(exempt)||Boolean(hasPaid)||projectNoAplicaSaving;
  projectNoAplicaButton.title=exempt
   ?'Esta vivienda ya está exenta. Utiliza Modificar cuota del proyecto para asignar otro importe.'
   :hasPaid?'La vivienda tiene aportaciones registradas. No se puede exentar sin conciliarlas.'
   :'Dejar la cuota de esta vivienda en $0 para el proyecto seleccionado.';
  projectNoAplicaStatus.hidden=!exempt&&!hasPaid;
  projectNoAplicaStatus.textContent=exempt
   ?'No aplica: esta vivienda no debe pagar este proyecto. Para volver a cobrar, usa Modificar cuota del proyecto.'
   :hasPaid?'No es posible marcar No aplica: existen aportaciones registradas.':'';
 }

 const houseHasNoFee=house=>{
  const mes=todayC3().slice(0,7);
  return Array.isArray(house?.exencionesRecargo)&&house.exencionesRecargo.some(r=>r?.desde<=mes&&(!r.hasta||r.hasta>=mes));
 };
 function paintTariffSavedIndicator(state){
  const badge=$('houseTariffSavedState');
  const project=activeConcept==='EXTRAORDINARIO';
  const labels=project?{active:'Cuota guardada',pending:'Cambios sin guardar',unknown:'Sin verificar'}:
   {exempt:'Exención guardada',active:'Recargo activo · Guardado',pending:'Cambios sin guardar',unknown:'Sin verificar'};
  badge.dataset.state=state;
  $('houseTariffSavedText').textContent=labels[state]||labels.unknown;
 }
 function syncTariffIndicator(){
  if(!savedTariffSettings||currentHistoryHouseId!==savedTariffSettings.casaId||
     savedTariffSettings.tipo!==activeConcept){paintTariffSavedIndicator('unknown');return;}
  const changed=Math.round(Number($('houseTariffInput').value)*100)!==Math.round(savedTariffSettings.tarifa*100)||
   (activeConcept==='MANTENIMIENTO'&&$('houseTariffNoFee').checked!==savedTariffSettings.sinRecargo);
  paintTariffSavedIndicator(changed?'pending':activeConcept==='MANTENIMIENTO'&&savedTariffSettings.sinRecargo?'exempt':'active');
 }
 function showSavedTariff(house){
  const project=activeConcept==='EXTRAORDINARIO';
  const amount=Number(project?house.montoCuota:(house.tarifaMensual||300));
  savedTariffSettings={casaId:Number(house.casaId),tarifa:amount,
   sinRecargo:project?false:houseHasNoFee(house),tipo:activeConcept,proyectoId:project?Number(activeProyectoId):null};
  $('houseTariffAddress').textContent=house.calle+' '+house.numero+
   (project?' · '+((data?.proyectosExtraordinarios||[]).find(p=>Number(p.id)===Number(activeProyectoId))?.nombre||'Proyecto'):'');
  $('houseTariffConceptLabel').textContent=project?'CUOTA EXTRAORDINARIA POR VIVIENDA':'TARIFA POR VIVIENDA';
  $('houseTariffTitle').textContent=project?'Modificar cuota del proyecto':'Modificar cuotas';
  $('houseTariffAmountLabel').textContent=project?'Importe por aportar al proyecto (MXN)':'Cuota mensual de mantenimiento (MXN)';
  $('houseTariffInput').min=project?'0':'1';
  $('houseTariffInput').max=project?'10000000':'10000';
  $('houseTariffInput').step=project?'0.01':'1';
  $('houseTariffInput').value=String(amount);
  $('houseTariffNoFeeWrap').hidden=project;
  $('houseProjectTariffInfo').hidden=!project;
  $('houseTariffSave').textContent=project?'Guardar cuota del proyecto':'Guardar cuota mensual';
  $('houseTariffNoFee').checked=savedTariffSettings.sinRecargo;
  syncTariffIndicator();
 }
 function conceptTitle(type){return {MANTENIMIENTO:'Mantenimiento',EXTRAORDINARIO:'Cuotas extraordinarias',CASA_CLUB:'Casa club'}[type]||type;}
 function debtPeriod(value){
  const match=/^(\d{4})-(\d{2})/.exec(String(value||''));
  return match&&Number(match[2])>=1&&Number(match[2])<=12?
   monthsES[Number(match[2])-1]+' '+match[1]:(value||'Sin período');
 }
 function closeHouseHistory(){
  tariffPanel.hidden=true;
  projectNoAplicaStatus.hidden=true;
  currentHistoryHouseId=null;
  historyMovements=[];
  ++historySequence;
  historyModal.hidden=true;
  historyReturnFocus?.focus();
  historyReturnFocus=null;
 }
 async function openHouseHistory(casaId,trigger){
  const house=data?.viviendas?.find(h=>Number(h.casaId)===Number(casaId));
  if(!house)return;
  const seq=++historySequence;
  historyReturnFocus=trigger||null;
  currentHistoryHouseId=Number(casaId);
  tariffPanel.hidden=true;
  $('houseTariffOpen').hidden=activeConcept==='CASA_CLUB'||(activeConcept==='EXTRAORDINARIO'&&!activeProyectoId);
  $('houseTariffOpen').textContent=activeConcept==='EXTRAORDINARIO'?'Modificar cuota del proyecto':'Modificar cuotas';
  syncProjectNoAplica(house);
  historyModal.hidden=false;
  $('houseHistoryTitle').textContent='Historial de '+conceptTitle(activeConcept).toLowerCase();
  $('houseHistoryAddress').textContent=house.calle+' '+house.numero+' · '+(house.nombre||'Sin residente');
  $('houseHistorySummary').textContent='Consultando pagos y saldos confirmados…';
  $('houseHistoryTimeline').innerHTML='';
  $('houseHistoryDebts').innerHTML='';
  $('houseHistoryDeleteStatus').textContent='';
  $('houseHistoryClose').focus();
  try{
   const {data:detail}=await request('/pagos-vivienda/'+Number(casaId)+'/historial?concepto='+activeConcept+
    (activeConcept==='EXTRAORDINARIO'&&activeProyectoId?'&proyectoId='+Number(activeProyectoId):''));
   if(seq!==historySequence||historyModal.hidden)return;
   const movements=detail.movimientos||[],debts=detail.deudas||[];
   historyMovements=movements;
   const total=movements.reduce((n,p)=>n+Number(p.monto||0),0);
   $('houseHistorySummary').innerHTML='<div class="history-stat"><small>Último pago registrado</small><strong>'+esc(fmt(movements[0]?.monto||0))+'</strong></div>'+
    '<div class="history-stat"><small>Total en movimientos</small><strong>'+esc(fmt(total))+'</strong></div>'+
    '<div class="history-stat debt"><small>Saldo pendiente actual</small><strong>'+esc(fmt(detail.saldoPendiente))+'</strong></div>'+ '<div class="history-stat credit"><small>Saldo a favor</small><strong>'+esc(fmt(detail.saldoFavor||0))+'</strong></div>';
   $('houseHistoryTimeline').innerHTML=movements.length?movements.map((p,index)=>{
    const months=(p.periodos||[]).map(x=>x.mes+' '+x.anio);
    return '<article class="history-event"><div class="history-dot" aria-hidden="true"></div><div class="history-event-card">'+
      '<div class="history-event-top"><strong>'+esc(fmt(p.monto))+'</strong><time>'+esc(displayDate(p.fecha))+'</time></div>'+
      '<p class="history-concept">'+esc(p.fuente==='ABONO_CON_ADEUDO'?'Abono con adeudo · Mantenimiento':conceptTitle(activeConcept))+(p.pagoAnual?' · Pago anual '+(p.periodos?.at(-1)?.anio||''):'')+(p.meses?' · '+p.meses+' '+(p.meses===1?'mes cubierto':'meses cubiertos'):'')+'</p>'+
      (months.length?'<div class="history-months">'+months.map(name=>'<span>'+esc(name)+'</span>').join('')+'</div>':'')+
      (Number(p.recargo)>0?'<p class="history-penalty">Incluye '+esc(fmt(p.recargo))+' de recargo por pago tardío.</p>':'')+
      '<div class="history-event-footer"><small>'+esc(p.formaPago||'Pago registrado')+(p.referencia?' · Ref. '+esc(p.referencia):'')+'</small>'+
      (['MANTENIMIENTO','EXTRAORDINARIO'].includes(activeConcept)?'<button type="button" class="history-receipt-button" data-history-receipt="'+index+'"'+(p.referencia?'':' disabled title="No hay referencia verificable para este movimiento"')+' aria-label="Generar recibo del pago de '+esc(fmt(p.monto))+' del '+esc(displayDate(p.fecha))+'">Generar recibo</button>':'')+
      (activeConcept==='MANTENIMIENTO'?'<button type="button" class="history-delete-button" data-history-delete="'+index+'" aria-label="Borrar pago de '+esc(fmt(p.monto))+' del '+esc(displayDate(p.fecha))+'" title="Verificar y anular este movimiento de mantenimiento">Borrar</button>':'')+
       (activeConcept==='EXTRAORDINARIO'?'<button type="button" class="history-delete-button" data-extra-history-delete="'+index+'"'+
        (!['APORTACION','MANUAL'].includes(p.origenTipo)||!Number.isSafeInteger(Number(p.movimientoId))?
         ' disabled title="Comprobante bancario o movimiento sin identificador: requiere conciliación."':
         ' title="Anular con auditoría solo esta aportación del proyecto"')+
        ' aria-label="Borrar aportación de '+esc(fmt(p.monto))+' del '+esc(displayDate(p.fecha))+'">Borrar</button>':'')+'</div></div></article>';
   }).join(''):'<div class="history-empty">Esta vivienda todavía no tiene pagos confirmados de este concepto.</div>';
   $('houseHistoryDebts').innerHTML='<h3>Deudas pendientes ('+debts.length+')</h3>'+
    (debts.length?'<div class="history-debt-list">'+debts.map(d=>'<div class="history-debt"><div><strong>'+esc(d.concepto||conceptTitle(activeConcept))+'</strong><small>'+esc(debtPeriod(d.periodo))+(d.estado==='EN_REVISION'?' · Comprobante en revisión':'')+'</small></div><div><b>'+esc(fmt(d.monto))+'</b>'+
      (Number(d.recargo)>0?'<small>Incluye '+esc(fmt(d.recargo))+' de recargo por atraso</small>':'')+'</div></div>').join('')+'</div>':'<p class="history-paid-up">Sin deudas pendientes actualmente.</p>');
  }catch(error){
   if(seq===historySequence)$('houseHistorySummary').textContent='No fue posible consultar el historial: '+error.message;
  }
 }
 $('houseHistoryClose').addEventListener('click',closeHouseHistory);
 // Exención del proyecto: reutiliza el PATCH auditado de cuota individual.
 // El backend no permite exentar si existen aportaciones o comprobantes en revisión.
 projectNoAplicaButton.addEventListener('click',async()=>{
  const id=Number(currentHistoryHouseId),pid=Number(activeProyectoId);
  if(projectNoAplicaSaving||historyModal.hidden||activeConcept!=='EXTRAORDINARIO'||
     !Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(pid)||pid<1)return;
  if(!tariffPanel.hidden){
   projectNoAplicaStatus.hidden=false;
   projectNoAplicaStatus.textContent='Cierra la edición de cuota antes de seleccionar No aplica.';
   return;
  }
  const house=data?.viviendas?.find(h=>Number(h.casaId)===id);
  if(!house||isProjectNoAplica(house)||Number(house.montoPagado||0)>0)return;
  const project=(data?.proyectosExtraordinarios||[]).find(x=>Number(x.id)===pid);
  if(!project)return;
  const question='¿Marcar '+house.calle+' '+house.numero+' como «No aplica» en «'+project.nombre+'»?\n\n'+
   'Su cuota extraordinaria quedará en $0, no tendrá saldo pendiente y no aparecerá como pagada.'+
   '\nLos pagos previos o en revisión impiden esta acción.'+
   '\nNo se modifican mantenimiento, TAGs ni otros proyectos.'+
   '\n\nPodrás asignarle una cuota nuevamente desde «Modificar cuota del proyecto».';
  if(!await financeAsk("noFee",question))return;
  projectNoAplicaSaving=true;
  projectNoAplicaButton.disabled=true;
  projectNoAplicaStatus.hidden=false;
  projectNoAplicaStatus.textContent='Guardando la exención del proyecto…';
  let saved=false;
  try{
   await request('/proyectos-extraordinarios/'+pid+'/viviendas/'+id,{monto:0},'PATCH');
   saved=true;
   const refreshed=await load();
   if(!refreshed){
    projectNoAplicaStatus.textContent='La exención se guardó, pero no pudo verificarse al recargar. Actualiza la página antes de volver a intentar.';
    notice(projectNoAplicaStatus.textContent,'success');
    return;
   }
   if(historyModal.hidden||currentHistoryHouseId!==id||activeConcept!=='EXTRAORDINARIO'||
      Number(activeProyectoId)!==pid){
    notice('Se guardó No aplica para '+house.calle+' '+house.numero+'.','success');return;
   }
   const current=data?.viviendas?.find(h=>Number(h.casaId)===id);
   if(!isProjectNoAplica(current)){
    projectNoAplicaStatus.textContent='La API guardó el cambio pero no confirmó el estado No aplica. Vuelve a consultar el proyecto.';
    return;
   }
   const focus=historyReturnFocus;
   await openHouseHistory(id,focus);
   if(!historyModal.hidden&&currentHistoryHouseId===id){
    projectNoAplicaStatus.hidden=false;
    projectNoAplicaStatus.textContent='No aplica guardado. Cuota $0; sin cobro ni deuda de este proyecto.';
   }
   notice('La vivienda '+house.calle+' '+house.numero+' quedó como No aplica para este proyecto.','success');
  }catch(error){
   projectNoAplicaStatus.hidden=false;
   projectNoAplicaStatus.textContent='No se pudo marcar No aplica: '+error.message;
   notice(error.message);
  }finally{
   projectNoAplicaSaving=false;
   if(saved)projectNoAplicaButton.disabled=true;
   else if(currentHistoryHouseId===id&&activeConcept==='EXTRAORDINARIO'&&Number(activeProyectoId)===pid){
    const current=data?.viviendas?.find(h=>Number(h.casaId)===id);
    projectNoAplicaButton.disabled=!current||isProjectNoAplica(current)||Number(current.montoPagado||0)>0;
   }
  }
 });
 $('houseTariffOpen').addEventListener('click',()=>{
  if(!currentHistoryHouseId||!['MANTENIMIENTO','EXTRAORDINARIO'].includes(activeConcept))return;
  const h=data?.viviendas?.find(x=>Number(x.casaId)===currentHistoryHouseId);
  if(!h)return;
  showSavedTariff(h);
  $('houseTariffStatus').textContent='';
  tariffPanel.hidden=false;
  $('houseTariffInput').focus();
 });
 $('houseTariffClose').addEventListener('click',()=>{
  tariffPanel.hidden=true;
  $('houseTariffOpen').focus();
 });
 $('houseTariffInput').addEventListener('input',syncTariffIndicator);
 $('houseTariffNoFee').addEventListener('change',syncTariffIndicator);
 $('houseTariffForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const casaId=currentHistoryHouseId;
  const cuota=Number($('houseTariffInput').value);
  if(activeConcept==='EXTRAORDINARIO'){
   if(!casaId||!activeProyectoId||$('houseTariffInput').value.trim()===''||!Number.isFinite(cuota)||cuota<0||cuota>10000000||
      Math.abs(cuota*100-Math.round(cuota*100))>0.001){
    $('houseTariffStatus').textContent='Ingresa un importe válido con máximo dos decimales.';
    return;
   }
   const house=data?.viviendas?.find(h=>Number(h.casaId)===casaId);
   if(!house)return;
   if(Math.round(cuota*100)<Math.round(Number(house.montoPagado||0)*100)){
    $('houseTariffStatus').textContent='El importe no puede ser menor a '+fmt(house.montoPagado)+' ya aportados.';
    return;
   }
   const pid=Number(activeProyectoId);
   if(!await financeAsk("fee",'¿Actualizar la cuota extraordinaria de '+house.calle+' '+house.numero+' a '+fmt(cuota)+'? No se alterarán ni los pagos, ni el mantenimiento, ni los TAGs.'))return;
   const button=$('houseTariffSave');button.disabled=true;
   $('houseTariffStatus').textContent='Guardando cuota del proyecto…';
   
   try{
    await request('/proyectos-extraordinarios/'+pid+'/viviendas/'+casaId,{monto:cuota},'PATCH');
    const updated=await load();
    if(historyModal.hidden||currentHistoryHouseId!==casaId)return;
    if(!updated){
     paintTariffSavedIndicator('unknown');
     $('houseTariffStatus').textContent='Se guardó el cambio, pero no se pudo comprobar al recargar. Verifica antes de repetirlo.';
     return;
    }
    const focus=historyReturnFocus;
    await openHouseHistory(casaId,focus);
    if(historyModal.hidden||currentHistoryHouseId!==casaId)return;
    tariffPanel.hidden=false;
    const actual=data?.viviendas?.find(h=>Number(h.casaId)===casaId);
    if(actual)showSavedTariff(actual);
    const ok=Number(activeProyectoId)===pid&&Math.round(Number(actual?.montoCuota||0)*100)===Math.round(cuota*100);
    $('houseTariffStatus').textContent=ok
     ?'Cuota extraordinaria de '+fmt(cuota)+' guardada. Se recalcularon los saldos y metas.'
     :'No se pudo confirmar el importe en la lectura nueva. Revisa el proyecto.';
    if(!ok)paintTariffSavedIndicator('unknown');
   }catch(error){$('houseTariffStatus').textContent=error.message;}
   finally{button.disabled=false;}
   return;
  }
  if(!casaId||!Number.isInteger(cuota)||cuota<1||cuota>10000){
   $('houseTariffStatus').textContent='Ingresa una cuota mensual entera de $1 a $10,000.';
   return;
  }
  const boton=$('houseTariffSave');
  boton.disabled=true;
  $('houseTariffStatus').textContent='Guardando cuota de la vivienda…';
  try{
   const sinRecargo=$('houseTariffNoFee').checked;
   await request('/viviendas/'+casaId+'/cuota-por-cobrar',{cuotaPorCobrar:cuota,sinRecargo},'PATCH');
   // Solo mostrar «guardado» cuando la nueva lectura de la API coincida con lo enviado.
   const actualizado=await load();
   if(historyModal.hidden||currentHistoryHouseId!==casaId)return;
   if(!actualizado){
    paintTariffSavedIndicator('unknown');
    $('houseTariffStatus').textContent='Se envió el cambio, pero no se pudo comprobar al recargar. Vuelve a abrir para verificar.';
    return;
   }
   const foco=historyReturnFocus;
   await openHouseHistory(casaId,foco);
   if(historyModal.hidden||currentHistoryHouseId!==casaId)return;
   tariffPanel.hidden=false;
   const casaActual=data?.viviendas?.find(h=>Number(h.casaId)===casaId);
   const confirmado=Boolean(casaActual)&&Number(casaActual.tarifaMensual)===cuota&&houseHasNoFee(casaActual)===sinRecargo;
   if(casaActual)showSavedTariff(casaActual);
   if(confirmado){
    const mensajeRecargo=sinRecargo
     ? 'Se exentó el recargo de $50 por mora.'
     : 'Se habilitó el recargo de $50 por mora.';
    $('houseTariffStatus').textContent='Tarifa de '+fmt(cuota)+' guardada. '+mensajeRecargo+' Se actualizó el adeudo sin borrar pagos.';
   }else{
    paintTariffSavedIndicator('unknown');
    $('houseTariffStatus').textContent='No se pudo confirmar la configuración guardada. Vuelve a consultar esta vivienda.';
   }
   $('houseTariffInput').focus();
  }catch(error){$('houseTariffStatus').textContent=error.message;}
  finally{boton.disabled=false;}
 });
 historyModal.addEventListener('click',e=>{if(e.target===historyModal)closeHouseHistory();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!historyModal.hidden&&receiptModal.hidden){if(!tariffPanel.hidden){tariffPanel.hidden=true;$('houseTariffOpen').focus();}else closeHouseHistory();}});
 function receiptRecipientBadge(id,tipo){
    const el=$(id);el.hidden=false;el.dataset.tipo=tipo||'';
    el.textContent=tipo==='INQUILINO'?'Inquilino':tipo==='PROPIETARIO'?'Propietario':'Sin verificar';
    el.setAttribute('aria-label','Destinatario de recibos: '+el.textContent);
  }
  let paymentRecipientSequence=0;
  async function consultarDestinatarioPago(house){
    const seq=++paymentRecipientSequence;
    const id=Number(house.casaId),address=house.calle+' '+house.numero;
    receiptRecipientBadge('housePaymentRecipient',null);
    $('housePaymentHouse').textContent=address;
    try{
      const {data:recipient}=await request('/viviendas/'+id+'/destinatario-recibo');
      if(seq!==paymentRecipientSequence||paymentModal.hidden||Number(activePaymentHouse?.casaId)!==id)return;
      receiptRecipientBadge('housePaymentRecipient',recipient.tipo);
      $('housePaymentHouse').textContent=address+' · '+(recipient.nombre||'Nombre sin registrar');
    }catch(_){if(seq===paymentRecipientSequence&&!paymentModal.hidden)$('housePaymentHouse').textContent=address+' · Destinatario no disponible';}
  }
  const receiptModal=$('houseReceiptModal');
 let receiptObjectUrl=null;
 let receiptBlob=null;
 let receiptDetails=null;
 let receiptSequence=0;
 let receiptReturnFocus=null;
 let receiptCurrentHouseId=null;
 let receiptEmailSending=false;
 let receiptPhoneSaving=false,receiptEmailSavingContact=false;
 let receiptSavedPhone='',receiptSavedEmail='';
 let receiptPhoneSavedHere=false,receiptEmailSavedHere=false;
 let receiptEmailToastTimeout=null;
 function showReceiptEmailCenterSuccess(destino){
  const toast=$('financeReceiptEmailSuccess');
  $('financeReceiptEmailSuccessDestination').textContent='Enviado a '+String(destino||'');
  toast.hidden=false;
  if(receiptEmailToastTimeout)clearTimeout(receiptEmailToastTimeout);
  receiptEmailToastTimeout=setTimeout(()=>{toast.hidden=true;receiptEmailToastTimeout=null;},4200);
 }
 const validReceiptEmail=value=>{
  const text=String(value||'').trim();
  return text.length<=150&&text.length>=3&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(text);
 };
 function updateReceiptEmail(){
  const input=$('houseReceiptEmailInput');
  const valid=validReceiptEmail(input.value);
  input.setAttribute('aria-invalid',String(Boolean(input.value.trim())&&!valid));
  const dirty=valid&&input.value.trim()!==receiptSavedEmail;
  $('houseReceiptEmailHint').dataset.saved=String(receiptEmailSavedHere&&!dirty);
  $('houseReceiptEmailHint').textContent=input.value.trim()&&!valid
   ?'Escribe un solo correo electrónico válido de máximo 150 caracteres.'
   :dirty?'Correo listo. Pulsa Guardar correo para conservarlo o envía solo este recibo.'
   :receiptEmailSavedHere?'Correo guardado en la vivienda para los próximos recibos.'
   :'Puedes editar el correo para este envío o pulsar Guardar correo para conservarlo.';
  $('houseReceiptEmailSave').disabled=!receiptBlob||!receiptCurrentHouseId||
   receiptEmailSavingContact||!dirty;
  $('houseReceiptEmailSend').disabled=receiptEmailSending||!receiptBlob||!valid;
 }
 $('houseReceiptEmailInput').addEventListener('input',updateReceiptEmail);
 const receiptIsMobile=()=>Boolean(navigator.userAgentData?.mobile)||/Android.+Mobile|iPhone|iPod/i.test(navigator.userAgent||'');
 const receiptWhatsAppLabel=receiptIsMobile()?'Enviar recibo por WhatsApp':'Enviar recibo por WhatsApp Web';
 $('houseReceiptWhatsApp').textContent=receiptWhatsAppLabel;
 function normalizeReceiptPhone(value){
  const digits=String(value||'').replace(/\D/g,'');
  if(/^\d{10}$/.test(digits))return '52'+digits;
  if(/^52\d{10}$/.test(digits))return digits;
  if(/^521\d{10}$/.test(digits))return '52'+digits.slice(3);
  return null;
 }
 function updateReceiptPhone(){
  const input=$('houseReceiptPhoneInput');
  const valid=Boolean(normalizeReceiptPhone(input.value));
  input.setAttribute('aria-invalid',String(input.value.length>0&&!valid));
  const dirty=valid&&normalizeReceiptPhone(input.value)!==receiptSavedPhone;
  $('houseReceiptPhoneHint').dataset.saved=String(receiptPhoneSavedHere&&!dirty);
  $('houseReceiptPhoneHint').textContent=input.value&&!valid
   ?'Escribe 10 dígitos de México, o 52 seguido de los 10 dígitos.'
   :dirty?'Número listo. Pulsa Guardar teléfono para conservarlo en la vivienda.'
   :receiptPhoneSavedHere?'Teléfono guardado en la vivienda para los próximos recibos.'
   :'Puedes usarlo una vez o pulsar Guardar teléfono para conservarlo.';
  $('houseReceiptPhoneSave').disabled=!receiptBlob||!receiptCurrentHouseId||
   receiptPhoneSaving||!dirty;
  $('houseReceiptWhatsApp').disabled=!receiptBlob||!valid;
 }
 async function guardarContactoDelRecibo(campo){
  const isPhone=campo==='telefono';
  const input=$(isPhone?'houseReceiptPhoneInput':'houseReceiptEmailInput');
  const button=$(isPhone?'houseReceiptPhoneSave':'houseReceiptEmailSave');
  const valor=input.value.trim(),houseId=Number(receiptCurrentHouseId),seq=receiptSequence;
  const valido=isPhone?Boolean(normalizeReceiptPhone(valor)):validReceiptEmail(valor);
  if(!receiptBlob||!Number.isSafeInteger(houseId)||houseId<1||!valido||
    receiptPhoneSaving||receiptEmailSavingContact)return;
  const label=button.textContent;
  if(isPhone)receiptPhoneSaving=true;else receiptEmailSavingContact=true;
  input.disabled=true;button.disabled=true;button.textContent='Guardando…';
  try{
   const response=await request('/viviendas/'+houseId+'/contacto-recibo/'+campo,
    {valor,destinatarioEsperado:receiptDetails?.destinatarioRecibo},'PATCH');
   if(response.data?.guardado!==true)throw Error('El servidor no confirmó el guardado.');
   if(seq!==receiptSequence||receiptModal.hidden||receiptCurrentHouseId!==houseId)return;
   input.value=response.data.valor;
   if(isPhone){
    receiptSavedPhone=response.data.valor;
    receiptPhoneSavedHere=true;
   }else{
    receiptSavedEmail=response.data.valor;
    receiptEmailSavedHere=true;
    if(receiptDetails)receiptDetails.correo=response.data.valor;
   }
   receiptStatus((isPhone?'Teléfono':'Correo')+' guardado correctamente en esta vivienda.','success');
  }catch(error){
   if(seq===receiptSequence&&!receiptModal.hidden&&receiptCurrentHouseId===houseId)
    receiptStatus('No se pudo guardar '+(isPhone?'el teléfono':'el correo')+': '+error.message,'error');
  }finally{
   if(isPhone)receiptPhoneSaving=false;else receiptEmailSavingContact=false;
   input.disabled=false;button.textContent=label;
   if(!receiptModal.hidden){updateReceiptPhone();updateReceiptEmail();}
  }
 }
 $('houseReceiptPhoneSave').addEventListener('click',()=>void guardarContactoDelRecibo('telefono'));
 $('houseReceiptEmailSave').addEventListener('click',()=>void guardarContactoDelRecibo('correo'));
 function receiptStatus(message,kind='info'){
  const el=$('houseReceiptStatus');el.textContent=message;el.dataset.kind=kind;
 }
 function closeHouseReceipt(){
  ++receiptSequence;
  receiptModal.hidden=true;
  $('houseReceiptPreview').src='about:blank';
  $('houseReceiptPreview').hidden=true;
  if(receiptObjectUrl)URL.revokeObjectURL(receiptObjectUrl);
  receiptObjectUrl=null;receiptBlob=null;receiptDetails=null;
  $('houseReceiptEmailSend').disabled=true;
  $('houseReceiptEmailInput').value='';
  receiptSavedPhone='';receiptSavedEmail='';
  receiptPhoneSavedHere=false;receiptEmailSavedHere=false;
  $('houseReceiptPhoneSave').disabled=true;
  $('houseReceiptEmailSave').disabled=true;
  receiptCurrentHouseId=null;
  receiptReturnFocus?.focus();receiptReturnFocus=null;
 }
 function guardarRecibo(){
  if(!receiptBlob||!receiptObjectUrl||!receiptDetails)return;
  const link=document.createElement('a');
  link.href=receiptObjectUrl;
  link.download=String(receiptDetails.folio||'Mantenimiento').replace(/[^a-zA-Z0-9._-]/g,'_')+'.pdf';
  document.body.appendChild(link);link.click();link.remove();
 }
 async function cargarPdfDelPeriodo(casaId,periodo,referencia=null){
  const seq=++receiptSequence;
  if(receiptObjectUrl)URL.revokeObjectURL(receiptObjectUrl);
  receiptObjectUrl=null;receiptBlob=null;receiptDetails=null;
  $('houseReceiptPreview').src='about:blank';
  $('houseReceiptPreview').hidden=true;
  $('houseReceiptDownload').disabled=true;
  $('houseReceiptWhatsApp').disabled=true;
  $('houseReceiptEmailSend').disabled=true;
  $('houseReceiptPhoneSave').disabled=true;
  $('houseReceiptEmailSave').disabled=true;
  receiptStatus('Generando el recibo del mes seleccionado…');
  const qs=new URLSearchParams();if(activeConcept==='EXTRAORDINARIO'){qs.set('concepto','EXTRAORDINARIO');qs.set('proyectoId',activeProyectoId);}if(referencia)qs.set('referencia',referencia);else if(periodo&&activeConcept==='MANTENIMIENTO')qs.set('periodo',periodo);const query=qs.toString()?'?'+qs:'';
  try{
   const {data:detail}=await request('/pagos-vivienda/'+casaId+'/recibo/datos'+query);
   if(seq!==receiptSequence||receiptModal.hidden)return;
   const response=await fetch(API+'/finanzas/pagos-vivienda/'+casaId+'/recibo'+query,{
    headers:{Authorization:'Bearer '+token},cache:'no-store'
   });
   if(response.status===401){location.replace('login.html');throw Error('Sesión expirada');}
   if(!response.ok){const error=await response.json().catch(()=>({}));throw Error(error.message||'No se pudo generar el PDF');}
   const pdf=await response.blob();
   if(seq!==receiptSequence||receiptModal.hidden)return;
   if(pdf.type!=='application/pdf'&&!pdf.type.includes('pdf'))throw Error('El servidor no devolvió un archivo PDF');
   receiptBlob=pdf;
   receiptDetails=detail;
   receiptRecipientBadge('houseReceiptRecipient',detail.destinatarioRecibo);
   receiptSavedPhone=(detail.telefonos||[]).find(p=>/^52\d{10}$/.test(String(p.numero)))?.numero||'';
   $('houseReceiptPhoneInput').value=receiptSavedPhone;
   receiptSavedEmail=String(detail.correo||'').trim();
   $('houseReceiptEmailInput').value=receiptSavedEmail;
   updateReceiptEmail();
   receiptObjectUrl=URL.createObjectURL(pdf);
   // Chrome descarga con UUID cuando el iframe recibe blob:. Esta URL
   // temporal devuelve Content-Disposition con el folio del recibo.
   const {data:vista}=await request('/pagos-vivienda/'+casaId+'/recibo/vista'+query);
   if(seq!==receiptSequence||receiptModal.hidden)return;
   if(!vista?.url||!vista.url.startsWith('/api/recibo-vista/'))throw Error('No fue posible abrir la vista protegida del PDF');
   $('houseReceiptPreview').referrerPolicy='no-referrer';
   $('houseReceiptPreview').src=new URL(vista.url,new URL(API).origin).href;
   $('houseReceiptPreview').hidden=false;
   $('houseReceiptAddress').textContent=detail.calle+' '+detail.numero+' · '+(detail.nombre||'Sin residente');
   $('houseReceiptTitle').textContent='Recibo '+detail.folio;
   receiptStatus((detail.pagoAnual?'Pago ANUAL registrado: ':'Pago registrado: ')+fmt(detail.monto)+' · '+(detail.periodo||'')+' · '+(detail.sello||'PAGADO'));
   $('houseReceiptDownload').disabled=false;
   updateReceiptPhone();
   updateReceiptEmail();
   if(!$('houseReceiptPhoneInput').value){
    receiptStatus('Recibo listo para guardar. Ingresa un número celular para enviarlo por WhatsApp.');
   }
  }catch(error){
   if(seq===receiptSequence)receiptStatus(error.message,'error');
  }
 }
 async function openHouseReceipt(casaId=selectedReceiptHouseId,referencia=null,trigger=document.activeElement){
  if(!['MANTENIMIENTO','EXTRAORDINARIO'].includes(activeConcept)||!Number.isSafeInteger(Number(casaId))||Number(casaId)<1||(activeConcept==='EXTRAORDINARIO'&&!activeProyectoId))return;
  casaId=Number(casaId);
  const seq=++receiptSequence;
  receiptCurrentHouseId=casaId;
  receiptReturnFocus=trigger;
  receiptModal.hidden=false;
   receiptRecipientBadge('houseReceiptRecipient',null);
  $('houseReceiptTitle').textContent=activeConcept==='EXTRAORDINARIO'?'Generar recibo del proyecto':'Generar recibo de mantenimiento';
  $('houseReceiptAddress').textContent='Consultando vivienda…';
  receiptStatus(referencia?'Consultando el pago del historial seleccionado…':'Buscando los meses pagados y los teléfonos registrados…');
  $('houseReceiptPeriod').hidden=true;
  $('houseReceiptMonth').innerHTML='';
  $('houseReceiptSendSection').hidden=true;
  receiptSavedPhone='';receiptSavedEmail='';
  receiptPhoneSavedHere=false;receiptEmailSavedHere=false;
  $('houseReceiptPhoneInput').value='';
  $('houseReceiptEmailInput').value='';
  $('houseReceiptPhoneSave').disabled=true;
  $('houseReceiptEmailSave').disabled=true;
  $('houseReceiptEmailSend').disabled=true;
  updateReceiptPhone();
  $('houseReceiptDownload').disabled=true;
  $('houseReceiptWhatsApp').disabled=true;
  $('houseReceiptPreview').hidden=true;
  $('houseReceiptClose').focus();
  try{
   const qs=new URLSearchParams();if(referencia)qs.set('referencia',referencia);if(activeConcept==='EXTRAORDINARIO'){qs.set('concepto','EXTRAORDINARIO');qs.set('proyectoId',activeProyectoId);}const {data:detail}=await request('/pagos-vivienda/'+casaId+'/recibo/datos'+(qs.toString()?'?'+qs:''));
   if(seq!==receiptSequence||receiptModal.hidden)return;
   receiptRecipientBadge('houseReceiptRecipient',detail.destinatarioRecibo);
   const periodos=detail.periodosDisponibles||[];
   if(!referencia&&periodos.length){
    $('houseReceiptMonth').innerHTML=periodos.map(p=>'<option value="'+esc(p.valor)+'">'+esc(p.etiqueta)+'</option>').join('');
    $('houseReceiptMonth').value=detail.periodoSeleccionado||periodos[0].valor;
    $('houseReceiptPeriod').hidden=false;
   }
   const phones=(detail.telefonos||[]).filter(p=>/^52\d{10}$/.test(String(p.numero)));
   receiptSavedPhone=phones[0]?.numero||'';
   $('houseReceiptPhoneInput').value=receiptSavedPhone;
   $('houseReceiptSendSection').hidden=false;
   updateReceiptPhone();
   await cargarPdfDelPeriodo(casaId,referencia?null:($('houseReceiptMonth').value||null),referencia);
  }catch(error){if(seq===receiptSequence)receiptStatus(error.message,'error');}
 }
 $('financeGenerateReceipt').addEventListener('click',()=>void openHouseReceipt());
 // Reutilizar el visor PDF existente para la referencia exacta del movimiento.
 historyModal.addEventListener('click',event=>{
  const button=event.target.closest('button[data-history-receipt]');
  if(!button||!historyModal.contains(button)||historyModal.hidden||!['MANTENIMIENTO','EXTRAORDINARIO'].includes(activeConcept))return;
  const index=Number(button.dataset.historyReceipt);
  if(!Number.isSafeInteger(index)||index<0||!currentHistoryHouseId)return;
  const movement=historyMovements[index];
  if(!movement?.referencia)return;
  void openHouseReceipt(currentHistoryHouseId,movement.referencia,button);
 });
 $('houseReceiptMonth').addEventListener('change',()=>{
  if(!receiptModal.hidden&&receiptCurrentHouseId)void cargarPdfDelPeriodo(receiptCurrentHouseId,$('houseReceiptMonth').value);
 });
 $('houseReceiptClose').addEventListener('click',closeHouseReceipt);
 receiptModal.addEventListener('click',e=>{if(e.target===receiptModal)closeHouseReceipt();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!receiptModal.hidden)closeHouseReceipt();});
 $('houseReceiptDownload').addEventListener('click',guardarRecibo);
 $('houseReceiptPhoneInput').addEventListener('input',()=>{
  const input=$('houseReceiptPhoneInput');
  input.value=input.value.replace(/\D/g,'').slice(0,13);
  updateReceiptPhone();
 });
 $('houseReceiptWhatsApp').addEventListener('click',()=>{
  const phone=normalizeReceiptPhone($('houseReceiptPhoneInput').value);
  if(!receiptBlob||!receiptDetails||!phone)return;
  const message='Hola, te compartimos tu recibo de '+(activeConcept==='EXTRAORDINARIO'?'proyecto extraordinario':'mantenimiento')+' de Misión Jardines, folio '+receiptDetails.folio+'. Adjunto el documento PDF.';
  const link=receiptIsMobile()
   ? 'https://wa.me/'+encodeURIComponent(phone)+'?text='+encodeURIComponent(message)
   : 'https://web.whatsapp.com/send?phone='+encodeURIComponent(phone)+'&text='+encodeURIComponent(message);
  guardarRecibo();
  const chat=window.open(link,'_blank');
  if(chat)chat.opener=null;
  const destino=receiptIsMobile()?'WhatsApp':'WhatsApp Web';
  receiptStatus(!chat?'El PDF se descargó. Permite abrir '+destino+' y adjuntar el recibo.':'PDF descargado y chat abierto en '+destino+'. Adjunta el archivo y confirma el envío.');
 });
 $('houseReceiptEmailSend').addEventListener('click',async()=>{
  if(receiptEmailSending||!receiptBlob||!receiptDetails||!receiptCurrentHouseId)return;
  const emailField=$('houseReceiptEmailInput');
  const correoDestino=emailField.value.trim();
  if(!validReceiptEmail(correoDestino)){
   emailField.focus();
   updateReceiptEmail();
   receiptStatus('Escribe un correo de destino válido antes de enviar.','error');
   return;
  }
  const houseId=Number(receiptCurrentHouseId),folio=receiptDetails.folio;
  const concept=activeConcept,projectId=concept==='EXTRAORDINARIO'?Number(activeProyectoId):null;
  const referencia=String(receiptDetails.referencia||'').trim();
  if(!referencia){receiptStatus('No se identificó la referencia del recibo. Reabre el historial.','error');return;}
  const destinatarioEsperado=receiptDetails.destinatarioRecibo;
  if(!await financeAsk("send",'¿Enviar el recibo '+folio+' a '+correoDestino+
   '?\n\nConfirma que esta dirección pertenece al destinatario correcto. El correo guardado de la vivienda no se modificará.'))return;
  receiptEmailSending=true;
  const button=$('houseReceiptEmailSend');button.disabled=true;
  receiptStatus('Enviando recibo oficial por correo…');
  try{
   const response=await request('/pagos-vivienda/'+houseId+'/recibo/enviar-correo',{
    concepto:concept,proyectoId:projectId,referencia,correoDestino,destinatarioEsperado
   });
   if(response.data?.enviado!==true)throw Error('El servidor no confirmó la entrega a SMTP.');
   if(!receiptModal.hidden&&receiptCurrentHouseId===houseId&&receiptDetails?.folio===folio){
    receiptStatus('Recibo enviado correctamente a '+response.data.correo+'.','success');
   }
   showReceiptEmailCenterSuccess(response.data.correo);
  }catch(err){
   if(!receiptModal.hidden&&receiptCurrentHouseId===houseId)
    receiptStatus('No se envió el recibo: '+err.message,'error');
   notice('Error enviando recibo: '+err.message);
  }finally{
   receiptEmailSending=false;
   updateReceiptEmail();
  }
 });

 $('financialSummary').addEventListener('click',async event=>{
  const card=event.target.closest('[data-finance-export]');
  if(!card||!data)return;
  card.disabled=true;
  try{
   if(activeConcept==='EXTRAORDINARIO'){
    const pid=Number(activeProyectoId),snapshot=data;
    const project=snapshot.proyectosExtraordinarios?.find(x=>Number(x.id)===pid);
    if(!project||!window.MJFinanceExcelProyectos?.prepararReporteProyecto)
     throw Error('Selecciona un proyecto o vuelve a cargar el generador del Excel.');
    const result=(await request('/proyectos-extraordinarios/'+pid+'/movimientos-exportacion')).data;
    if(Number(result.proyectoId)!==pid)throw Error('El servidor devolvió otro proyecto.');
    const report=window.MJFinanceExcelProyectos.prepararReporteProyecto(
     snapshot,card.dataset.financeExport,pid,result.movimientos);
    await window.MJFinanceExport.descargarReporte(snapshot,card.dataset.financeExport,window.ExcelJS,{report});
    notice('Excel de «'+project.nombre+'» generado con todas sus viviendas, aportaciones y gráficas.','success');
   }else{
    await window.MJFinanceExport.descargarReporte(data,card.dataset.financeExport,window.ExcelJS);
    notice('Excel completo generado para el período '+data.periodo+'.','success');
   }
  }catch(error){notice('No se pudo descargar el Excel: '+error.message);}
  finally{card.disabled=false;}
 });

 // Acciones financieras: un botón no es funcional si no tiene un listener registrado.
 const backupModal=$('financeBackupModal');
 const backupPeriod=$('financeBackupPeriod');
 const backupStatus=$('financeBackupStatus');
 const backupConfirm=$('financeBackupConfirm');
 const backupAllMonths=$('financeBackupAllMonths');
 const backupPeriodHint=$('financeBackupPeriodsNote');
 let backupAction=null;
 let backupBusy=false;
 let backupAvailablePeriods=[];
 let drivePickerLoading=null;
 let drivePickerActive=false;
 const backupMonths=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
 const backupSelectedPeriod=()=>String($('financeYear').value)+'-'+String($('financeMonth').value).padStart(2,'0');
 const validBackupPeriod=value=>/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(value||''));
 function setBackupStatus(message,kind='info'){
  backupStatus.textContent=message;
  backupStatus.dataset.kind=kind;
 }
 function setBackupBusy(value){
  backupBusy=value;
  backupConfirm.disabled=value || (backupAction!=='connect'&&!backupPeriod.value);
  $('financeBackupClose').disabled=value;
  backupPeriod.disabled=value;
  backupAllMonths.disabled=value;
  $('financeDriveChooseFolder').disabled=value;
 }
 function setDrivePickerActive(active){
  drivePickerActive=Boolean(active);
  // Google Picker no expone un método público confiable para z-index.
  // Se oculta solo visualmente este overlay mientras se usa Google Picker.
  backupModal.classList.toggle('finance-picker-active',drivePickerActive);
  if(drivePickerActive)backupModal.setAttribute('aria-hidden','true');
  else backupModal.removeAttribute('aria-hidden');
 }
 function closeBackupModal(){
  if(backupBusy||drivePickerActive)return;
  backupModal.hidden=true;
  backupAction=null;
 }
 async function loadBackupPeriods(){
  const initial=backupSelectedPeriod();
  backupPeriod.innerHTML='<option value="">Consultando meses disponibles…</option>';
  backupPeriod.value='';
  setBackupBusy(true);
  try{
   const projectQuery=activeConcept==='EXTRAORDINARIO'&&activeProyectoId?'?proyectoId='+encodeURIComponent(activeProyectoId):'';
   const response=await request('/recibos-masivos/periodos'+projectQuery);
   if(backupModal.hidden||backupAction==='connect')return;
   const periods=(response.data?.periodos||[]).filter(validBackupPeriod).sort().reverse();
   backupAvailablePeriods=periods;
   backupPeriod.innerHTML=periods.map(p=>{
    const year=p.slice(0,4),month=Number(p.slice(5,7));
    return '<option value="'+p+'">'+backupMonths[month-1]+' '+year+'</option>';
   }).join('')||'<option value="">No hay mensualidades pagadas</option>';
   backupPeriod.value=periods.includes(initial)?initial:periods[0]||'';
   backupPeriodHint.textContent=periods.length
    ?'Hay '+periods.length+' meses con pagos registrados. Selecciona el mes del que necesitas los PDF.'
    :'Todavía no hay meses con pagos confirmados para descargar.';
   setBackupStatus(periods.length?'Selecciona el mes y pulsa continuar.':'No hay recibos disponibles.',periods.length?'info':'error');
  }catch(error){
   backupPeriod.innerHTML='<option value="">No se pudieron consultar meses</option>';
   backupPeriodHint.textContent='';
   setBackupStatus('No fue posible consultar los meses disponibles: '+error.message,'error');
  }finally{
   setBackupBusy(false);
  }
 }
 function openBackupModal(mode){
  backupAction=mode;
  backupModal.hidden=false;
  $('financeDriveFolderSection').hidden=mode!=='drive';
  if(mode==='drive')void refreshDriveFolder();
  backupAllMonths.checked=false;
  backupAllMonths.parentElement.hidden=mode!=='drive';
  backupPeriod.parentElement.hidden=mode==='connect';
  backupPeriodHint.hidden=mode==='connect';
  $('financeDriveConfig').hidden=mode!=='connect';
  $('financeBackupTitle').textContent=mode==='zip'?'Descargar todos los recibos':mode==='drive'?'Generar respaldo en Google Drive':'Vincular Drive para respaldos';
  $('financeBackupDescription').textContent=mode==='zip'
   ?'Elige el mes para descargar los PDF de '+(activeConcept==='EXTRAORDINARIO'?'aportaciones del proyecto':'mantenimiento')+'.'
   :mode==='drive'
    ?'Guarda PDF individuales en Drive, '+(activeConcept==='EXTRAORDINARIO'?'separados por proyecto y año.':'en la carpeta del año junto con el Excel del padrón.')
    :'Autoriza una cuenta Google. Las credenciales OAuth se configuran en Hostinger; no las escribas aquí.';
  backupConfirm.textContent=mode==='zip'?'Descargar ZIP':mode==='drive'?'Generar respaldo':'Autorizar con Google';
  backupPeriod.innerHTML='';
  backupPeriod.value='';
  backupPeriodHint.textContent='';
  setBackupStatus(mode==='connect'?'Se abrirá el consentimiento de Google.':'Cargando meses disponibles…');
  backupConfirm.disabled=mode!=='connect';
  if(mode!=='connect')void loadBackupPeriods();
  else backupConfirm.focus();
 }
 async function downloadZip(periodo){
  const extraQuery=activeConcept==='EXTRAORDINARIO'&&activeProyectoId?'&proyectoId='+encodeURIComponent(activeProyectoId):'';
  const response=await fetch(API+'/finanzas/recibos-masivos/zip?periodo='+encodeURIComponent(periodo)+extraQuery,{
   headers:{Authorization:'Bearer '+token,Accept:'application/zip'}
  });
  if(response.status===401){location.replace('login.html');throw Error('Sesión expirada');}
  if(!response.ok){
   const result=await response.json().catch(()=>({}));
   throw Error(result.message||'No se pudo generar el ZIP ('+response.status+').');
  }
  const blob=await response.blob();
  if(!blob.size)throw Error('El servidor devolvió un ZIP vacío');
  const total=Number(response.headers.get('X-Recibos-Count')||0);
  const link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.href=url;
  link.download='MJ_'+(activeConcept==='EXTRAORDINARIO'?'Proyecto_':'Recibos_')+periodo+'.zip';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  return total;
 }
 async function excelForDrive(periodo){
  if(!window.MJFinanceExport?.descargarReporte||!window.ExcelJS||!window.JSZip)
   throw Error('El módulo Excel aún no terminó de cargar. Recarga la página.');
  const [year,month]=periodo.split('-').map(Number);
  const periodoData=Number(data?.anio)===year&&Number(data?.mes)===month
   ?data:(await request('/analisis?anio='+year+'&mes='+month)).data;
  const array=await window.MJFinanceExport.descargarReporte(periodoData,'padron',window.ExcelJS,{returnBuffer:true});
  const bytes=new Uint8Array(array);
  let binary='';
  for(let offset=0;offset<bytes.length;offset+=8192)
   binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
  return btoa(binary);
 }

 function updateDriveFolderLink(url){
  const link=$('financeDriveFolderLink');
  if(typeof url==='string'&&/^https:\/\/drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]{12,150}$/.test(url)){
   link.href=url;link.hidden=false;
  }else{link.hidden=true;link.removeAttribute('href');}
 }
 async function refreshDriveFolder(){
  const el=$('financeDriveFolderStatus');
  el.textContent='Consultando cuenta y carpeta de Drive…';
  updateDriveFolderLink(null);
  try{
   const state=(await request('/drive/status')).data;
   driveIntegration={connected:Boolean(state?.connected),folderConfigured:Boolean(state?.folderConfigured)};
   driveIntegrationAt=Date.now();updateFinanceConnections();
   if(backupAction!=='drive'||backupModal.hidden)return;
   el.textContent=!state.connected
    ?'Para guardar respaldos, vincula tu cuenta desde «Vincular Drive para respaldos».'
    :state.folderConfigured
     ?'Destino autorizado: Mision Jardines - Administración / 02_Recibos_PDF / 2026.'
     :'Cuenta conectada. Ahora selecciona la carpeta 02_Recibos_PDF de tu Drive para autorizarla.';
   updateDriveFolderLink(state.folderUrl);
  }catch(error){el.textContent='No se pudo consultar el destino: '+error.message;}
 }
 function ensureGooglePicker(){
  if(window.google?.picker?.PickerBuilder)return Promise.resolve();
  if(drivePickerLoading)return drivePickerLoading;
  drivePickerLoading=new Promise((resolve,reject)=>{
   const load=()=>{
    if(!window.gapi?.load){reject(Error('No se pudo cargar Google APIs'));return;}
    window.gapi.load('picker',{callback:resolve,onerror:()=>reject(Error('Google Picker no pudo iniciar'))});
   };
   if(window.gapi){load();return;}
   const script=document.createElement('script');
   script.src='https://apis.google.com/js/api.js';
   script.onload=load;
   script.onerror=()=>reject(Error('No se pudo descargar Google Picker'));
   document.head.appendChild(script);
  }).catch(e=>{drivePickerLoading=null;throw e;});
  return drivePickerLoading;
 }
 async function pickDriveFolder(){
  const button=$('financeDriveChooseFolder');
  if(backupBusy||button.disabled||drivePickerActive)return;
  button.disabled=true;
  $('financeDriveFolderStatus').textContent='Abriendo selector de carpetas de Google…';
  try{
   const {data:config}=await request('/drive/selector');
   if(!config?.accessToken||!config.apiKey||!config.appId)
    throw Error('Faltan los datos del selector Google Picker');
   await ensureGooglePicker();
   const pickerApi=window.google?.picker;
   if(!pickerApi?.PickerBuilder||!pickerApi?.DocsView)
    throw Error('No se cargó la biblioteca Google Picker');
   const folderView=new pickerApi.DocsView(pickerApi.ViewId.FOLDERS)
    .setIncludeFolders(true).setSelectFolderEnabled(true);
   const picker=new pickerApi.PickerBuilder()
    .addView(folderView)
    .setOAuthToken(config.accessToken)
    .setDeveloperKey(config.apiKey)
    .setAppId(config.appId)
    .setOrigin(window.location.origin)
    .setTitle('Elige Mision Jardines - Administración / 02_Recibos_PDF')
    .setCallback(async result=>{
     const action=result?.[pickerApi.Response.ACTION];
     // LOADED no debe restaurar el modal; esperar CANCEL o PICKED.
     if(action!==pickerApi.Action.CANCEL&&action!==pickerApi.Action.PICKED)return;
     if(!drivePickerActive)return;
     // Restaurar el formulario al cerrar el selector (también al cancelar).
     setDrivePickerActive(false);
     if(action===pickerApi.Action.CANCEL){
      $('financeDriveFolderStatus').textContent='Selección cancelada. Puedes volver a elegir la carpeta.';
      button.disabled=false;
      return;
     }
     const doc=result[pickerApi.Response.DOCUMENTS]?.[0];
     const folderId=doc?.[pickerApi.Document.ID]||doc?.id;
     if(!folderId){
      $('financeDriveFolderStatus').textContent='No se recibió una carpeta válida de Google.';
      button.disabled=false;
      return;
     }
     $('financeDriveFolderStatus').textContent='Verificando permisos para guardar recibos…';
     try{
      const response=await request('/drive/carpeta',{folderId});
      $('financeDriveFolderStatus').textContent='Carpeta seleccionada: 02_Recibos_PDF. Los recibos se subirán a la subcarpeta 2026.';
      updateDriveFolderLink(response.data?.url);
      setBackupStatus('Carpeta configurada correctamente. Selecciona un mes y pulsa Generar respaldo.','success');
     }catch(error){
      $('financeDriveFolderStatus').textContent='No se configuró la carpeta: '+error.message;
      setBackupStatus(error.message,'error');
     }finally{button.disabled=false;}
    }).build();
   // El overlay original tiene z-index 10090: tapaba Google Picker.
   setDrivePickerActive(true);
   picker.setVisible(true);
  }catch(error){
   setDrivePickerActive(false);
   $('financeDriveFolderStatus').textContent='No se pudo abrir el selector: '+error.message;
   setBackupStatus(error.message,'error');
  }finally{
   if(!drivePickerActive)button.disabled=false;
  }
 }
 $('financeDriveChooseFolder').addEventListener('click',()=>void pickDriveFolder());
 async function respaldarPdfDrive(periodo,allMonths){
  const months=allMonths?backupAvailablePeriods.slice().sort():[periodo];
  if(!months.length)throw Error('No hay meses con mantenimiento pagado');
  let pdfCount=0,created=0,updated=0,finalUrl=null;
  for(const month of months){
   let offset=0,rounds=0;
   do{
    if(rounds++>300)throw Error('Se detuvo el respaldo por demasiados lotes');
    setBackupStatus('Subiendo recibos de '+month+' (procesados '+offset+')…');
    const {data:page}=await request('/drive/recibos',{periodo:month,offset,...(activeConcept==='EXTRAORDINARIO'?{proyectoId:activeProyectoId}:{})});
    if(!Number.isSafeInteger(page?.nextOffset)||page.nextOffset<=offset)
     throw Error('La API no avanzó al siguiente lote de '+month);
    pdfCount+=Number(page.procesados||0);
    created+=Number(page.creados||0);
    updated+=Number(page.actualizados||0);
    finalUrl=page.folderUrl||finalUrl;
    offset=page.nextOffset;
    if(page.terminado)break;
   }while(true);
  }
  updateDriveFolderLink(finalUrl);
  return {pdfCount,created,updated,months:months.length};
 }

 const backupJobStorageKey='mj_drive_backup_job_20261116';
 let backupJobId=null,backupJobChecking=false;
 try{backupJobId=sessionStorage.getItem(backupJobStorageKey);}catch(_){}
 async function refreshBackupJob(){
  if(!backupJobId||backupJobChecking||document.visibilityState==='hidden')return;
  backupJobChecking=true;
  const banner=$('financeBackupJobBanner'),info=$('financeBackupJobText'),link=$('financeBackupJobLink');
  // El seguimiento del respaldo continúa sin mostrar una franja permanente.
  try{
   const {data:job}=await request('/drive/respaldos-estado/'+encodeURIComponent(backupJobId));
   info.textContent=job.estado==='COMPLETADO'
    ?'Respaldo verificado: '+job.verificados+' PDF en Drive'+(job.excelGuardado?' y Excel del padrón.':'.')
    :job.estado==='ERROR'
     ?'Respaldo incompleto ('+job.verificados+' PDF verificados): '+job.error
     :'Respaldo en segundo plano · '+job.actual+' · '+job.verificados+' PDF verificados.';
   banner.dataset.status=job.estado;
   const folderUrl=job.carpetaUrl||job.excelUrl;
   if(/^https:\/\/drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]{12,150}$/.test(String(folderUrl||''))){
    link.href=folderUrl;link.hidden=false;
   }else link.hidden=true;
   if(job.estado!=='EN_PROCESO'){
    backupJobId=null;
    try{sessionStorage.removeItem(backupJobStorageKey);}catch(_){}
   }
  }catch(err){
   info.textContent='No fue posible verificar el progreso del respaldo: '+err.message;
   banner.dataset.status='ERROR';backupJobId=null;
  }finally{backupJobChecking=false;}
 }
 if(backupJobId)void refreshBackupJob();
 window.setInterval(()=>{if(backupJobId)void refreshBackupJob();},5000);
 document.addEventListener('visibilitychange',()=>{if(backupJobId&&!document.hidden)void refreshBackupJob();});
 $('financeDownloadAllReceipts').addEventListener('click',()=>openBackupModal('zip'));
 $('financeDriveConnect').addEventListener('click',()=>openBackupModal('connect'));
 $('financeDriveBackup').addEventListener('click',()=>openBackupModal('drive'));
 $('financeBackupClose').addEventListener('click',closeBackupModal);
 backupModal.addEventListener('click',event=>{if(event.target===backupModal)closeBackupModal();});
 backupPeriod.addEventListener('change',()=>{backupConfirm.disabled=backupBusy||!backupPeriod.value;});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!backupModal.hidden)closeBackupModal();});
 backupConfirm.addEventListener('click',async()=>{
  if(backupBusy||!backupAction)return;
  const action=backupAction,periodo=backupPeriod.value;
  if(action!=='connect'&&!validBackupPeriod(periodo)){
   setBackupStatus('Elige un mes válido antes de continuar.','error');return;
  }
  // Abrir la pestaña en el gesto original: evita el bloqueo del navegador
  // cuando la solicitud de autorización tarda en contestar.
  const googleTab=action==='connect'?window.open('about:blank','_blank'):null;
  setBackupBusy(true);
  setBackupStatus(action==='zip'?'Preparando PDFs y comprimiendo ZIP…'
   :action==='drive'?'Creando Excel y enviando respaldo a Drive…':'Preparando autorización de Google…');
  try{
   if(action==='connect'){
    const result=await request('/drive/conectar');
    if(!result.data?.url)throw Error('El servidor no proporcionó la URL de Google');
    if(googleTab&&!googleTab.closed){
     googleTab.opener=null;
     googleTab.location.replace(result.data.url);
     setBackupStatus('Autoriza en la nueva pestaña. Al terminar, vuelve aquí para generar el respaldo.','success');
    }else{
     setBackupStatus('Se abrirá Google para autorizar tu cuenta.','info');
     window.location.assign(result.data.url);
    }
   }else if(action==='zip'){
    const count=await downloadZip(periodo);
    setBackupStatus('Descarga iniciada: '+count+' PDF de '+periodo+'.','success');
   }else{
    const estado=(await request('/drive/status')).data;
    if(!estado?.connected)throw Error('Para respaldos, usa "Vincular Drive para respaldos" y autoriza tu cuenta.');
    if(!estado.folderConfigured)throw Error('Antes de respaldar pulsa "Elegir carpeta 02_Recibos_PDF".');
    const months=backupAllMonths.checked?backupAvailablePeriods.slice().sort():[periodo];
    if(!months.length)throw Error('No hay meses con recibos disponibles.');
    setBackupStatus('Preparando el respaldo; después podrás seguir usando la plataforma…');
    const projectId=activeConcept==='EXTRAORDINARIO'?activeProyectoId:null;
    const xlsx=projectId?null:await excelForDrive(periodo);
    const result=await request('/drive/respaldos-iniciar',{
     periodos:months,proyectoId:projectId,periodoExcel:periodo,xlsx
    });
    backupJobId=result.data?.id;
    if(!backupJobId)throw Error('El servidor no devolvió el identificador del respaldo.');
    try{sessionStorage.setItem(backupJobStorageKey,backupJobId);}catch(_){}
    backupModal.hidden=true;backupAction=null;
    // Sin banner permanente; el trabajo y su seguimiento permanecen activos.
    $('financeBackupJobText').textContent='Respaldo iniciado en segundo plano. Verificando PDF en Drive…';
    void refreshBackupJob();
    notice('Respaldo iniciado. Puedes seguir usando la página; revisa el progreso junto a la tabla.','success');
   }
  }catch(error){
   if(googleTab&&!googleTab.closed)googleTab.close();
   setBackupStatus('No se completó la operación: '+error.message,'error');
  }finally{
   setBackupBusy(false);
  }
 });
 // Delegación: los movimientos del historial se renderizan después de cada carga.
 historyModal.addEventListener('click',async event=>{
  const button=event.target.closest('button[data-history-delete]');
  if(!button||historyModal.hidden||activeConcept!=='MANTENIMIENTO'||!historyModal.contains(button))return;
  event.preventDefault();
  const index=Number(button.dataset.historyDelete);
  const casaId=currentHistoryHouseId;
  const movimiento=historyMovements[index];
  const status=$('houseHistoryDeleteStatus');
  if(!Number.isSafeInteger(index)||!casaId||!movimiento)return;
  if(!movimiento.referencia){
   status.textContent='Este pago no tiene referencia identificable. No se borró ningún dato; necesita conciliación.';
   return;
  }
  if(button.disabled)return;
  button.disabled=true;
  status.textContent='Verificando el pago, los movimientos posteriores y la vigencia de los TAGs…';
  try{
   const path='/pagos-vivienda/'+Number(casaId)+'/anulacion';
   const preview=(await request(path+'?referencia='+encodeURIComponent(movimiento.referencia))).data;
   if(historyModal.hidden||currentHistoryHouseId!==casaId)return;
   if(!await financeAsk("annul",'¿Anular '+fmt(preview.importe)+' de '+preview.periodos.join(', ')+'? '+
   'Se guardará una auditoría del movimiento y se actualizarán las cuotas. '+
   (preview.tags?'Los TAGs requerirán verificar la fecha '+displayDate(preview.fechaObjetivo)+'.':
    'Esta vivienda no tiene TAGs para actualizar.'))) {
    status.textContent='Operación cancelada; no se modificó ningún dato.';return;
   }
   if(await financeInput("annulCode",'Escribe ANULAR para confirmar que este pago es incorrecto:')!=='ANULAR'){
    status.textContent='Operación cancelada; no se modificó ningún dato.';return;
   }
   status.textContent='Anulando el pago y programando la corrección de ZKTeco…';
   const result=(await request(path,{referencia:movimiento.referencia,confirmacion:'ANULAR'})).data;
   const message='Pago anulado; '+result.periodosRestaurados+' período(s) restaurados. C3: '+result.restauracionC3.estado+'. Verifica el TAG físicamente.';
   await load();
   if(!historyModal.hidden&&currentHistoryHouseId===casaId){
    await openHouseHistory(casaId,null);
    status.textContent=message;
   }
   notice(message,'success');
  }catch(error){
   status.textContent='No se borró el pago: '+error.message;
  }finally{
   button.disabled=false;
  }
 });


 // La reversión de proyectos no modifica las cuotas de mantenimiento ni las vigencias C3.
 historyModal.addEventListener('click',async event=>{
  const button=event.target.closest('button[data-extra-history-delete]');
  if(!button||button.disabled||historyModal.hidden||activeConcept!=='EXTRAORDINARIO'||
     !historyModal.contains(button)||!activeProyectoId)return;
  event.preventDefault();
  const index=Number(button.dataset.extraHistoryDelete),casaId=Number(currentHistoryHouseId),
   projectId=Number(activeProyectoId),movimiento=historyMovements[index],
   status=$('houseHistoryDeleteStatus');
  if(!Number.isSafeInteger(index)||index<0||!Number.isSafeInteger(casaId)||casaId<1||
     !Number.isSafeInteger(projectId)||projectId<1||!movimiento)return;
  const source=String(movimiento.origenTipo||''),id=Number(movimiento.movimientoId);
  if(!['APORTACION','MANUAL'].includes(source)||!Number.isSafeInteger(id)||id<1){
   status.textContent='Este movimiento requiere conciliación antes de anular.';return;
  }
  button.disabled=true;
  status.textContent='Verificando la aportación y los saldos del proyecto…';
  const route='/proyectos-extraordinarios/'+projectId+'/viviendas/'+casaId+
   '/aportaciones/'+encodeURIComponent(source)+'/'+id+'/anulacion';
  try{
   const preview=(await request(route)).data;
   if(historyModal.hidden||currentHistoryHouseId!==casaId||
      Number(activeProyectoId)!==projectId||activeConcept!=='EXTRAORDINARIO')return;
   if(!await financeAsk("annul",'¿Anular la aportación de '+fmt(preview.monto)+' del proyecto «'+preview.proyecto+'»?'+
      '\nReferencia: '+preview.referencia+'\n\n'+preview.advertencia+
      '\nEl adeudo se recalculará sin alterar mantenimiento ni TAGs.\n'+preview.avisoRecibos)){
    status.textContent='Cancelado; ningún abono fue modificado.';return;
   }
   if(await financeInput("annulCode",'Escribe ANULAR para confirmar que registraste este abono por error:')!=='ANULAR'){
    status.textContent='Cancelado; ningún abono fue modificado.';return;
   }
   status.textContent='Archivando el abono y actualizando el saldo…';
   const result=(await request(route,{confirmacion:'ANULAR',referencia:preview.referencia,monto:preview.monto})).data;
   if(!result?.anulado)throw Error('El servidor no confirmó la anulación; verifica antes de repetir.');
   const refreshed=await load();
   const msg=refreshed?'Aportación de '+fmt(preview.monto)+' anulada y archivada. Saldo actualizado.':
    'Anulación confirmada en el servidor. No se pudo recargar; verifica el historial antes de intentarlo otra vez.';
   if(!historyModal.hidden&&currentHistoryHouseId===casaId&&
      Number(activeProyectoId)===projectId&&activeConcept==='EXTRAORDINARIO'){
    await openHouseHistory(casaId,null);status.textContent=msg;
   }
   notice(msg,'success');
  }catch(error){status.textContent='No se anuló la aportación: '+error.message;}
  finally{button.disabled=false;}
 });

 function initializePaymentYears(){
  const now=mexicoYear(),yearSelect=$('housePaymentYear');
  yearSelect.innerHTML=Array.from({length:Math.max(0,2098-now+1)},(_,i)=>now+i).map(y=>'<option value="'+y+'">'+y+'</option>').join('');
  yearSelect.value=String(now);
 }
 initializePaymentYears();
 let otherConcepts={EXTRAORDINARIO:[],CASA_CLUB:[]};
 const isOther=()=>$('housePaymentType').value!=='MANTENIMIENTO';
 function renderOtherConcept(){
  const type=$('housePaymentType').value;
  const items=(otherConcepts[type]||[]).filter(c=>type!=='EXTRAORDINARIO'||!activeProyectoId||
    Number(c.cuotaExtraordinariaId)===Number(activeProyectoId));
  $('houseConceptSelect').innerHTML=items.length?items.map(c=>'<option value="'+Number(c.id)+'">'+esc(c.concepto)+' · '+esc(c.periodo)+' · '+esc(fmt(c.monto))+(c.estado==='EN_REVISION'?' · Comprobante en revisión':'')+'</option>').join(''):'<option value="">Sin cobros disponibles</option>';
  previewOtherConcept();
 }
 function previewOtherConcept({resetAmount=true}={}){
  const type=$('housePaymentType').value;
  const item=(otherConcepts[type]||[]).find(c=>String(c.id)===$('houseConceptSelect').value);
  if(resetAmount)$('housePaymentAmount').value=item?Number(type==='EXTRAORDINARIO'
    ?item.montoDisponible??item.monto:item.monto).toFixed(0):'';
  $('housePaymentAmount').readOnly=type!=='EXTRAORDINARIO';
  const amount=Number($('housePaymentAmount').value);
  const valid=Boolean(item)&&Number.isFinite(amount)&&amount>0&&
   Math.round(amount*100)<=Math.round(Number(type==='EXTRAORDINARIO'
      ?item.montoDisponible??item.monto:item.monto)*100);
  $('housePaymentSubmit').disabled=!valid||(type==='CASA_CLUB'&&item?.estado==='EN_REVISION');
  $('housePaymentPreview').textContent=item?(type==='CASA_CLUB'&&item.estado==='EN_REVISION'
   ?'Existe un comprobante de Casa Club en revisión.'
   :(type==='EXTRAORDINARIO'?
    'Meta de la vivienda: '+fmt(item.montoOriginal)+'. Ya aportado: '+fmt(item.montoPagado)+
    '. Falta para la meta: '+fmt(item.monto)+'. En revisión: '+fmt(item.pendienteValidacion||0)+
    '. Disponible para abonar ahora: '+fmt(item.montoDisponible??item.monto)+'. ':
    'Total por cubrir: '+fmt(item.monto)+'. ')+
    'Abono que registrarás: '+(Number.isFinite(amount)?fmt(amount):'inválido')+'.'+
    (!valid?' Ingresa cualquier importe positivo hasta el disponible.':'')+
    ' Sin fechas obligatorias, recargos ni cambios a TAGs.')
   :'No hay aportaciones disponibles de este proyecto.';
 }
 async function switchPaymentType(){
  const other=isOther();
  if(other)selectAnnualPayment(false);
  document.querySelectorAll('[data-maintenance-only]').forEach(el=>el.hidden=other);
  $('houseConceptWrap').hidden=!other;
  $('housePaymentTitle').textContent=other?'Registrar '+( $('housePaymentType').value==='CASA_CLUB'?'Casa club':'cuota extraordinaria'):'Registrar mensualidades pagadas';
  $('housePaymentYear').required=!other;
  if(!other){$('housePaymentAmount').readOnly=false;void quoteHousePayment();void checkAbonoAdeudo();return;}
  ++abonoSequence;
  abonoPending=null;currentAbonoAdeudo=null;
  $('houseAbonoAdeudoOpen').hidden=true;
  $('housePaymentSubmit').disabled=true;
  $('housePaymentPreview').textContent='Consultando cargos de la vivienda…';
  try{otherConcepts=(await request('/pagos-concepto/'+Number(activePaymentHouse.casaId))).data;renderOtherConcept();}
  catch(e){$('housePaymentPreview').textContent=e.message;}
 }
 const monthsES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
 function paymentPreview(){
   if(isOther()){previewOtherConcept({resetAmount:false});return;}
   const output=$('housePaymentPreview'),submit=$('housePaymentSubmit');
   submit.disabled=true;
   if(!currentPaymentQuote){output.textContent='Consultando el historial de cuotas…';return;}
   const q=currentPaymentQuote;
   const total=Number($('housePaymentAmount').value);
   const valid=Number.isFinite(total)&&Math.round(total*100)>=Math.round(q.montoMinimo*100) &&
     Math.round(total*100)<=Math.round(q.montoMaximo*100);
   const names=q.periodos.map(p=>p.mes+' '+p.anio);
   const errors=q.periodos.filter(p=>!p.registrable).map(p=>p.mes+' '+p.anio+': '+p.motivo);
   output.textContent=(annualPaymentSelected?'Pago anual '+$('housePaymentYear').value+'. Se registrarán solo los meses pendientes. ':'')+
     'Mensualidades: '+names.join(', ')+'. Total sugerido: '+fmt(q.montoSugerido)+
     '. Importe recibido: '+(Number.isFinite(total)?fmt(total):'inválido')+
     '. Fecha final solicitada para todos los TAGs: '+q.fechaFinObjetivo+'.'+
     (!valid?' El monto para '+q.meses+' meses debe estar entre '+fmt(q.montoMinimo)+' y '+fmt(q.montoMaximo)+'.':'')+
     (errors.length?' BLOQUEADO: '+errors.join(' | '):'');
   if(q.requiereConciliacionTarifa&&!$('housePaymentTariffReconcile').checked)
     output.textContent+=' Antes de confirmar, autoriza expresamente la conciliación de los abonos anteriores mostrados abajo.';
   submit.disabled=!valid||q.bloqueado||
     (q.requiereRevision&&!$('housePaymentReview').checked)||
     (q.requiereConciliacionTarifa&&!$('housePaymentTariffReconcile').checked);
 }
 async function quoteHousePayment({resetAmount=true}={}){
   if(!activePaymentHouse||isOther())return;
   const seq=++quoteSequence;
   currentPaymentQuote=null;
   $('housePaymentCount').value='0';
   $('houseLastPayment').textContent='Consultando el último mes pagado en MySQL…';
   $('housePaymentStatus').textContent='';
   $('housePaymentReviewWrap').hidden=true;
   $('housePaymentReview').checked=false;
   $('housePaymentTariffReconcileWrap').hidden=true;
   $('housePaymentTariffReconcile').checked=false;
   paymentPreview();
   const year=Number($('housePaymentYear').value),month=Number($('housePaymentMonth').value);
   if(!Number.isInteger(year)||String(year).length!==4||year<mexicoYear()||year>2098||month<1||month>12){
    $('houseLastPayment').textContent='El año debe tener cuatro dígitos y ser igual o mayor al actual.';
    $('housePaymentPreview').textContent='Selecciona un mes y un año válidos para calcular el pago.';
    return;
   }
   try{
     const response=await request('/pagos-vivienda/'+Number(activePaymentHouse.casaId)+
       '/cotizar?anio='+year+'&mes='+month);
     if(seq!==quoteSequence||!activePaymentHouse)return;
     const q=response.data;
     currentPaymentQuote=q;
     $('housePaymentNotice').textContent='Se calcula desde el último mes completamente pagado hasta el mes seleccionado. Tarifa de esta vivienda: '+fmt(q.tarifaMensual)+' por mes. Se puede agregar hasta '+fmt(50)+' de recargo por mes. Los pagos parciales, comprobantes y cobros previos requieren conciliación; los TAGs se verifican por separado y su fecha se ajustará al corte confirmado, incluso si la vigencia actual es posterior.';
     $('houseLastPayment').textContent='Último mes completamente pagado: '+
       (q.ultimoMesPagado?q.ultimoMesPagado.mes+' '+q.ultimoMesPagado.anio:
         'sin pago anterior confirmado en el historial')+
       '. Meses a cobrar: '+q.meses+' ('+q.desde.nombre+' '+q.desde.anio+' a '+
       q.hasta.nombre+' '+q.hasta.anio+').';
     $('housePaymentCount').value=String(q.meses);
     $('housePaymentTariffReconcileWrap').hidden=!q.requiereConciliacionTarifa;
     $('housePaymentTariffReconcileHint').textContent=(q.conciliacionesTarifa||[]).map(
       p=>p.mes+' '+p.anio+': abonados '+fmt(p.montoPagado)+' el '+displayDate(p.fechaPago)+
       '; tarifa especial '+fmt(q.tarifaMensual)+' · se reconocerá como pagado sin cobrar de nuevo.'
     ).join(' | ');
     if(resetAmount)$('housePaymentAmount').value=String(Number(q.montoSugerido));
     $('housePaymentReviewWrap').hidden=!q.requiereRevision;
     $('housePaymentReviewHint').textContent=q.periodos.filter(p=>p.requiereRevision).map(
       p=>p.mes+' '+p.anio+': '+p.advertencia).join(' | ');
     if(q.bloqueado)$('housePaymentStatus').textContent=
       'Hay un registro que requiere conciliación antes de confirmar: '+
       q.periodos.filter(p=>!p.registrable).map(p=>p.mes+' '+p.anio+': '+p.motivo).join(' | ');
     paymentPreview();
   }catch(error){
     if(seq!==quoteSequence)return;
     $('houseLastPayment').textContent=error.message.includes('ya está cubierto')?
       'La fecha seleccionada está completamente pagada. Elige un mes posterior.':
       'No fue posible cotizar esta fecha: '+error.message;
     $('housePaymentPreview').textContent=error.message;
     $('housePaymentSubmit').disabled=true;
   }
 }
 function openHousePayment(casaId){
   const house=data?.viviendas?.find(h=>Number(h.casaId)===Number(casaId));
   if(!house)return;
   activePaymentHouse=house;
   $('housePaymentHouse').textContent=house.calle+' '+house.numero;
    void consultarDestinatarioPago(house);
   const now=mexicoYear(),last=indiceUltimoMesPagado(house.ultimoMesPagado);
   const calendar=new Date();
   const currentMonth=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',month:'numeric'}).format(calendar));
   const target=Math.max(now*12+currentMonth-1,last===null?0:last+1);
   const targetYear=Math.floor(target/12);
   $('housePaymentYear').value=String(Math.min(2098,targetYear));
   $('housePaymentMonth').value=String(target%12+1);
   $('housePaymentCount').value='0';
   $('housePaymentAmount').value='';
   $('housePaymentMethod').value='EFECTIVO';
   $('housePaymentType').value=activeConcept;
   backFromAbonoAdeudo();
   $('houseAbonoAdeudoOpen').hidden=true;
   selectAnnualPayment(false);
   $('housePaymentStatus').textContent='';
   paymentModal.hidden=false;
   switchPaymentType();
   $('housePaymentMonth').focus();
   if(activeConcept!=='MANTENIMIENTO')$('houseConceptSelect').focus();
 }
 function closeHousePayment(){
   ++paymentRecipientSequence;
   ++quoteSequence;
   ++abonoSequence;
   currentAbonoAdeudo=null;abonoPending=null;
   backFromAbonoAdeudo();
   $('houseAbonoAdeudoOpen').hidden=true;
   confirmedPaymentTarget=null;
   paymentModal.hidden=true;
   activePaymentHouse=null;
   currentPaymentQuote=null;
   selectAnnualPayment(false);
 }
 async function refreshHousePaymentC3(){
   if(!activePaymentHouse)return;
   const el=$('housePaymentStatus'),btn=$('housePaymentRefreshC3');
   btn.disabled=true;el.textContent='Consultando la sincronización de los TAGs…';
   try{
     const result=await request('/pagos-vivienda/'+Number(activePaymentHouse.casaId)+'/estado-c3');
     const state=result.data;
     const distinct=[...new Set((state.fechasTags||[]).map(t=>t.fechaFinal||'Sin fecha'))];
     const target=confirmedPaymentTarget||currentPaymentQuote?.fechaFinObjetivo;
     const equal=Boolean(target)&&state.fechasTags?.length>0&&
       state.fechasTags.every(t=>String(t.fechaFinal)===target);
     el.textContent=state.tags?
       'ZKTeco: '+(state.sincronizacion||'Sin estado')+' · '+state.tags+' TAG(s) · '+
       (state.fechaFinal?'Fecha común: '+state.fechaFinal:'Fechas diferentes: '+distinct.join(', '))+
       (equal&&state.sincronizacion==='COMPLETADO'?' · Todas las fechas coinciden con el corte solicitado.':' · Aún no se confirma el corte solicitado en todos los TAGs.')+
       (state.errorSincronizacion?' · Error: '+state.errorSincronizacion:''):
       'Esta vivienda no tiene TAGs asociados.';
   }catch(error){el.textContent='No fue posible consultar el C3: '+error.message;}
   finally{btn.disabled=false;}
 }
 async function submitHousePayment(event){
   event.preventDefault();
   if($('housePaymentSubmit').disabled)return;
   if(isOther()){
    const type=$('housePaymentType').value;
    const item=(otherConcepts[type]||[]).find(c=>String(c.id)===$('houseConceptSelect').value);
    if(!activePaymentHouse||!item||(type==='CASA_CLUB'&&item.estado==='EN_REVISION'))return;
    const abono=Number($('housePaymentAmount').value);
    if(!Number.isFinite(abono)||abono<=0||Math.round(abono*100)>Math.round(Number(type==='EXTRAORDINARIO'
      ?item.montoDisponible??item.monto:item.monto)*100)){
     $('housePaymentStatus').textContent='El abono no puede superar '+fmt(item.monto)+'.';return;
    }
    const payload={casaId:Number(activePaymentHouse.casaId),tipoPago:type,conceptoId:Number(item.id),monto:abono,formaPago:$('housePaymentMethod').value};
    if(!await financeAsk("payment",'¿Confirmas que recibiste '+fmt(abono)+' de '+activePaymentHouse.calle+' '+activePaymentHouse.numero+' para '+item.concepto+'?'))return;
    $('housePaymentSubmit').disabled=true;
    try{
     const result=await request('/pagos-concepto',payload);
     closeHousePayment();await load();notice(result.message+' Referencia: '+result.data.referencia,'success');
    }catch(e){$('housePaymentStatus').textContent=e.message;await switchPaymentType();}
    return;
   }
   if(!activePaymentHouse||!currentPaymentQuote||Number($('housePaymentYear').value)<mexicoYear())return;
   const payload={casaId:Number(activePaymentHouse.casaId),
     anio:Number($('housePaymentYear').value),mes:Number($('housePaymentMonth').value),
     mesesEsperados:currentPaymentQuote.meses,montoTotal:Number($('housePaymentAmount').value),
     formaPago:$('housePaymentMethod').value,pagoAnual:annualPaymentSelected,
     confirmarHistorico:$('housePaymentReview').checked,
     confirmarConciliacionTarifa:$('housePaymentTariffReconcile').checked};
   if(!await financeAsk("payment",'¿Confirmas que recibiste '+fmt(payload.montoTotal)+' de '+
     activePaymentHouse.calle+' '+activePaymentHouse.numero+' para '+
     currentPaymentQuote.periodos.map(p=>p.mes+' '+p.anio).join(', ')+
     '?\n'+(payload.pagoAnual?'Se registrará el cierre anual '+payload.anio+'. ':'')+
     'Se guardarán '+currentPaymentQuote.meses+' cuotas y se solicitará fecha final '+
     currentPaymentQuote.fechaFinObjetivo+' en todos sus TAGs.'+
     ' Si algún TAG tiene vigencia posterior, esta se reemplazará por '+currentPaymentQuote.fechaFinObjetivo+'.'+
     (payload.confirmarConciliacionTarifa?' Se conciliará además el historial abonado anteriormente, sin duplicar ingresos.':'')))return;
   const btn=$('housePaymentSubmit');btn.disabled=true;
   $('housePaymentStatus').textContent='Registrando el movimiento en MySQL…';
   try{
     const result=await request('/pagos-vivienda',payload);
     // Cerramos SOLO después del éxito confirmado por el backend. A partir de
     // aquí ningún error al refrescar la tabla debe interpretarse como error
     // del pago ni provocar otro intento de registro.
     const message=result.message+' Referencia: '+result.data.referencia+
       '. Verifica por separado las vigencias físicas en ZKTeco.';
     closeHousePayment();
     const refreshed=await load();
     if(!refreshed){
       notice(message+' El pago fue confirmado, pero no se pudo refrescar la tabla. Consulta nuevamente el historial.','success');
       return;
     }
     const updated=data?.viviendasMantenimiento?.find(h=>Number(h.casaId)===payload.casaId);
     const ultimo=indiceUltimoMesPagado(updated?.ultimoMesPagado);
     const esperado=payload.anio*12+payload.mes-1;
     if(ultimo===null||ultimo<esperado){
       notice(message+' Atención: la nueva consulta aún no refleja los meses pagados. Revisa el historial y la respuesta del servidor antes de intentar otro cobro.','success');
       return;
     }
     let historialConfirmado=false;
     try{
       const historial=(await request('/pagos-vivienda/'+payload.casaId+'/historial?concepto=MANTENIMIENTO')).data;
       historialConfirmado=(historial.movimientos||[]).some(m=>m.referencia===result.data.referencia);
     }catch(_error){/* No revertir ni repetir un pago ya confirmado. */}
     notice(message+(historialConfirmado?' El movimiento también aparece en el historial.':
       ' No se pudo verificar todavía el movimiento en el historial; no repitas el cobro sin comprobarlo.'),'success');
   }catch(error){
     $('housePaymentStatus').textContent=error.message;
     await quoteHousePayment({resetAmount:false});
     // Preservar el error después de refrescar la cotización.
     $('housePaymentStatus').textContent=error.message;
   }finally{btn.disabled=true;}
 }
 function openClubGoogleHistory(house){
  const dialog=$('financeClubGoogleHistory');
  $('financeClubGoogleHistoryTitle').textContent='Recuperación histórica · '+house.calle+' '+house.numero;
  $('financeClubGoogleHistoryTotal').textContent=fmt(house.recuperacionHistoricaGoogle||0)+
   ' · '+Number(house.recuperacionesHistoricasGoogle||0)+' cobro(s) de 2026';
  $('financeClubGoogleHistoryRows').innerHTML=(house.movimientosHistoricosGoogle||[]).map(m=>
   '<tr><td>'+esc(m.mes||'—')+'</td><td>'+esc(m.fecha||'—')+'</td><td>'+esc(m.folio||'—')+
   '</td><td class="finance-club-google-amount">'+esc(fmt(m.monto))+'</td></tr>').join('');
  dialog.showModal();
 }
 $('financeClubGoogleHistoryClose').addEventListener('click',()=>$('financeClubGoogleHistory').close());
 $('financeClubGoogleHistory').addEventListener('click',event=>{
  if(event.target===$('financeClubGoogleHistory'))event.target.close();
 });
 $('financeHouseRows').addEventListener('click',async event=>{
  const reviewButton=event.target.closest('[data-bank-review-house]');
  if(reviewButton){void openBankReview(Number(reviewButton.dataset.bankReviewHouse));return;}
  const registerButton=event.target.closest('[data-resident-register]');
  if(registerButton){openResidentRegistration(registerButton.dataset.residentRegister,registerButton);return;}
  const historyButton=event.target.closest('[data-paid-history]');
  if(historyButton){
   const house=data?.viviendas?.find(h=>Number(h.casaId)===Number(historyButton.dataset.paidHistory));
   if(activeConcept==='CASA_CLUB'&&house?.movimientosHistoricosGoogle?.length){
    openClubGoogleHistory(house);return;
   }
   void openHouseHistory(historyButton.dataset.paidHistory,historyButton);return;
  }
  const tagButton=event.target.closest('[data-tags-house]');
  if(tagButton){openHouseTags(tagButton.dataset.tagsHouse);return;}
  const btn=event.target.closest('[data-pay-house]');
  if(btn){openHousePayment(btn.dataset.payHouse);return;}
  if(event.target.closest('input,button,a,select,label'))return;
  const row=event.target.closest('[data-receipt-row]');
  if(row&&(activeConcept==='MANTENIMIENTO'||(activeConcept==='EXTRAORDINARIO'&&activeProyectoId))){
   selectedReceiptHouseId=Number(row.dataset.receiptRow);renderHouses();
  }
 });
 $('financeHouseRows').addEventListener('keydown',event=>{
  if(!['MANTENIMIENTO','EXTRAORDINARIO'].includes(activeConcept)||!['Enter',' '].includes(event.key))return;
  const row=event.target.closest('[data-receipt-row]');
  if(!row||event.target!==row)return;
  event.preventDefault();
  selectedReceiptHouseId=Number(row.dataset.receiptRow);
  renderHouses();
  $('financeHouseRows').querySelector('[data-receipt-row="'+selectedReceiptHouseId+'"]').focus();
 });
 $('housePaymentClose').addEventListener('click',closeHousePayment);
 paymentModal.addEventListener('click',event=>{if(event.target===paymentModal)closeHousePayment();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!paymentModal.hidden)closeHousePayment();});
 $('housePaymentForm').addEventListener('submit',submitHousePayment);
 $('housePaymentRefreshC3').addEventListener('click',refreshHousePaymentC3);
 $('housePaymentAnnual').addEventListener('click',()=>{
  if(!activePaymentHouse||isOther())return;
  $('housePaymentYear').value=String(mexicoYear());
  $('housePaymentMonth').value='12';
  selectAnnualPayment(true);
  void quoteHousePayment();
 });
 for(const id of ['housePaymentMonth','housePaymentYear'])
  $(id).addEventListener('change',()=>{selectAnnualPayment(false);void quoteHousePayment();});
 $('housePaymentAmount').addEventListener('input',paymentPreview);
 $('housePaymentType').addEventListener('change',switchPaymentType);
 $('houseConceptSelect').addEventListener('change',previewOtherConcept);
 $('housePaymentReview').addEventListener('change',paymentPreview);
 $('housePaymentTariffReconcile').addEventListener('change',paymentPreview);
 async function load(){
  $('updateFinance').disabled=true;$('financeNotice').hidden=true;
  try{
   const year=Number($('financeYear').value),month=Number($('financeMonth').value);
   const response=await request('/analisis?anio='+year+'&mes='+month);
   data=response.data;
   data.viviendasMantenimiento=data.viviendas;
   if(activeConcept!=='MANTENIMIENTO'&&!Array.isArray(data.viviendasConceptos?.[activeConcept]))activeConcept='MANTENIMIENTO';
   render();
   elegirConcepto(activeConcept,{resetPage:false});
   lastSuccessfulFinanceLoad=Date.now();
   return true;
  }catch(e){notice(e.message);return false;}
  finally{$('updateFinance').disabled=false;}
 }
 $('updateFinance').addEventListener('click',load);
 document.querySelectorAll('[data-finance-concept]').forEach(tab=>{
  tab.addEventListener('click',()=>elegirConcepto(tab.dataset.financeConcept));
  tab.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   const tabs=[...document.querySelectorAll('[data-finance-concept]')];
   const index=tabs.indexOf(tab);
   const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:
     (index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
   event.preventDefault();
   elegirConcepto(tabs[next].dataset.financeConcept);
   tabs.find(t=>t.getAttribute('aria-selected')==='true')?.focus();
  });
 });
 $('financeCashChart').addEventListener('click',event=>{
  const btn=event.target.closest('button[data-income-street]');
  if(!btn)return;
  const calle=btn.dataset.incomeStreet;
  if(!Array.isArray(data?.ingresosMantenimientoCalles?.calles?.find(c=>c.calle===calle)?.historialMensual)){
   notice('Actualiza el backend de Hostinger para consultar el historial de '+calle+'.');return;
  }
  historyPreviousFocus=btn;
  selectedIncomeStreet=calle;
  renderIncomeHistory();
 });
 $('financeExpenseChart').addEventListener('click',event=>{
  const btn=event.target.closest('button[data-expense-concept]');
  if(!btn)return;
  const categoria=btn.dataset.expenseConcept;
  if(!Array.isArray(data?.egresosPorConcepto?.historialMensual?.[categoria])){
   notice('Actualiza el backend de Hostinger para consultar el histórico de '+categoria+'.');return;
  }
  historyPreviousFocus=btn;
  selectedExpenseCategory=categoria;
  renderExpenseHistory();
 });
 $('financeIncomeHistoryClose').addEventListener('click',()=>closeFinanceHistory('income'));
 $('financeExpenseHistoryClose').addEventListener('click',()=>closeFinanceHistory('expense'));
 // Edición por mes con validación del total previo para evitar cambios perdidos.
 $('financeExpenseHistoryRows').addEventListener('click',event=>{
  if(expenseMonthlySaving)return;
  const edit=event.target.closest('[data-edit-expense-month]');
  const cancel=event.target.closest('[data-cancel-expense-month]');
  if(!edit&&!cancel)return;
  const row=event.target.closest('tr[data-expense-month]');
  if(!row)return;
  if(edit){
   $('financeExpenseHistoryRows').querySelectorAll('tr[data-expense-month]').forEach(other=>{
    const form=other.querySelector('form[data-save-expense-month]');
    const label=other.querySelector('.finance-expense-month-display');
    form.hidden=true;label.hidden=false;
   });
   const form=row.querySelector('form[data-save-expense-month]');
   row.querySelector('.finance-expense-month-display').hidden=true;
   form.hidden=false;
   row.querySelector('.finance-expense-month-feedback').textContent='';
   form.querySelector('input').focus();
   form.querySelector('input').select();
  }else{
   row.querySelector('form[data-save-expense-month]').hidden=true;
   row.querySelector('.finance-expense-month-display').hidden=false;
   row.querySelector('[data-edit-expense-month]')?.focus();
  }
 });
 $('financeExpenseHistoryRows').addEventListener('submit',async event=>{
  const form=event.target.closest('form[data-save-expense-month]');
  if(!form)return;
  event.preventDefault();
  if(expenseMonthlySaving||!selectedExpenseCategory)return;
  const periodo=form.dataset.saveExpenseMonth,categoria=selectedExpenseCategory;
  const current=data?.egresosPorConcepto?.historialMensual?.[selectedExpenseCategory]
   ?.find(r=>r.periodo===periodo);
  if(!current)return;
  const input=form.querySelector('input');
  if(!input.reportValidity())return;
  const nuevo=Number(input.value),anterior=Number(current.totalPagado);
  const feedback=form.closest('td').querySelector('.finance-expense-month-feedback');
  if(!Number.isFinite(nuevo)||nuevo<0||nuevo>100000000||!Number.isInteger(nuevo)){
   feedback.textContent='Escribe un monto válido en pesos enteros, sin valores negativos.';
   return;
  }
  if(Math.round(nuevo*100)===Math.round(anterior*100)){
   form.hidden=true;
   form.closest('td').querySelector('.finance-expense-month-display').hidden=false;
   return;
  }
  if(!await financeAsk("adjust",'¿Actualizar '+expenseLabel(selectedExpenseCategory)+' de '+
   current.mes+' '+current.anio+' de '+fmt(anterior)+' a '+fmt(nuevo)+
   '? Se creará un ajuste contable auditable, conservando los gastos originales.'))return;
  expenseMonthlySaving=true;
  feedback.textContent='Guardando el ajuste en MySQL…';
  form.querySelectorAll('input,button').forEach(el=>el.disabled=true);
  const table=form.closest('.finance-historical-table');
  const scrollTop=table?.scrollTop||0;
  try{
   const result=await request('/egresos/resumen-mensual',{
    categoria,periodo,
    totalAnterior:anterior.toFixed(2),totalPagado:nuevo.toFixed(2)
   },'PUT');
   // La escritura ya se confirmó, aun si falla la recarga posterior.
   feedback.textContent=result.message||'Ajuste registrado.';
   const refreshed=await load();
   if(refreshed){
    $('financeExpenseHistory').querySelector('.finance-historical-table').scrollTop=scrollTop;
    notice((result.message||'Total actualizado')+(result.data?.referencia
     ?' Referencia: '+result.data.referencia:'')+'.','success');
   }else{
    notice('El ajuste se guardó en MySQL, pero la consulta no se pudo actualizar. No lo registres otra vez; actualiza la página.','success');
   }
  }catch(error){
   feedback.textContent=error.message;
   if(/cambió desde que abriste/.test(error.message))
    notice('Los egresos cambiaron. Vuelve a consultar el análisis antes de editar de nuevo.','error');
  }finally{
   expenseMonthlySaving=false;
   if(form.isConnected)form.querySelectorAll('input,button').forEach(el=>el.disabled=false);
  }
 });

 for(const [id,kind] of [['financeIncomeHistoryModal','income'],['financeExpenseHistory','expense']]){
  $(id).addEventListener('click',event=>{
   if(event.target===$(id))closeFinanceHistory(kind);
  });
 }
 document.addEventListener('keydown',event=>{
  const kind=!$('financeIncomeHistoryModal').hidden?'income':
   !$('financeExpenseHistory').hidden?'expense':null;
  if(!kind)return;
  if(event.key==='Escape'){
   event.preventDefault();closeFinanceHistory(kind);
  }else if(event.key==='Tab'){
   // Mantener la navegación por teclado de Guardar/Cancelar/Editar,
   // y contener el foco dentro del diálogo cuando está abierto.
   const modal=$(kind==='income'?'financeIncomeHistoryModal':'financeExpenseHistory');
   const elements=[...modal.querySelectorAll('button:not([disabled]),input:not([disabled])')]
    .filter(el=>!el.closest('[hidden]')&&el.getClientRects().length>0);
   if(!elements.length)return;
   const first=elements[0],last=elements[elements.length-1];
   if(!modal.contains(document.activeElement)){
    event.preventDefault();first.focus();
   }else if(event.shiftKey&&document.activeElement===first){
    event.preventDefault();last.focus();
   }else if(!event.shiftKey&&document.activeElement===last){
    event.preventDefault();first.focus();
   }
  }
 });
 $('expenseFilterConcept').addEventListener('input',()=>{expensePage=1;renderExpenses();});
 for(const id of ['expenseFilterCategory','expenseFilterFrom','expenseFilterTo','expenseSort'])
  $(id).addEventListener('change',()=>{expensePage=1;renderExpenses();});
 // Algunos selectores nativos notifican primero input; reflejar el rango en
 // la tabla sin esperar a que el usuario cierre o pierda foco.
 for(const id of ['expenseFilterFrom','expenseFilterTo'])
  $(id).addEventListener('input',()=>{expensePage=1;renderExpenses();});
 $('expenseClearFilters').addEventListener('click',()=>{
  for(const id of ['expenseFilterConcept','expenseFilterCategory','expenseFilterFrom','expenseFilterTo'])$(id).value='';
  expenseDateInputs.forEach(syncExpenseDateDisplay);
  $('expenseSort').value='fecha_desc';expensePage=1;
  renderExpenses();
 });
 $('expensePrev').addEventListener('click',()=>{expensePage--;renderExpenses();});
$('expenseNext').addEventListener('click',()=>{expensePage++;renderExpenses();});
window.addEventListener('resize',()=>{if(data)renderExpenses();});
let historicalExtraId=null;

 // Editar el monto original en BD: nunca se corrigen importes solo en el DOM.
 let expenseAmountSaving=false;
 async function editExpenseAmount(id,amount){
  if(expenseAmountSaving)return;
  const old=Number(amount);
  const input=await financeInput("amount",'Nuevo importe del egreso en pesos enteros (antes: '+fmt(old)+')',String(Math.round(old)));
  if(input===null)return;
  const next=Number(input.trim());
  if(!/^\d+$/.test(input.trim())||!Number.isSafeInteger(next)||next<0||next>100000000)
   return notice('Introduce un importe válido en pesos, sin centavos.');
  if(next===Math.round(old))return;
  if(!await financeAsk("adjust",'¿Cambiar el egreso '+fmt(old)+' a '+fmt(next)+'? Se recalcularán los balances.'))return;
  expenseAmountSaving=true;
  try{
   await request('/egresos/'+Number(id)+'/monto',{monto:next,montoAnterior:Math.round(old)},'PATCH');
   await load();notice('Importe actualizado correctamente.','success');
  }catch(err){notice(err.message);}
  finally{expenseAmountSaving=false;}
 }
 function selectedProject(){
  return activeConcept==='EXTRAORDINARIO'?
   data?.proyectosExtraordinarios?.find(x=>Number(x.id)===Number(activeProyectoId)):null;
 }

 // Desglose de proyecto: mismo patrón de tabla con botón Editar utilizado por mantenimiento.
 const projectBreakdownModal=$('financeProjectBreakdownModal');
 let projectBreakdownFocus=null,projectBreakdownSaving=false,projectBreakdownProjectId=null;
 function closeProjectBreakdown(){
  if(projectBreakdownSaving)return;
  projectBreakdownModal.hidden=true;
  projectBreakdownModal.setAttribute('aria-hidden','true');
  projectBreakdownProjectId=null;
  if(projectBreakdownFocus?.isConnected&&!projectBreakdownFocus.closest('[hidden]'))
   projectBreakdownFocus.focus();
  projectBreakdownFocus=null;
 }
 function renderProjectBreakdown(){
  if(projectBreakdownModal.hidden)return;
  const project=selectedProject();
  if(!project||Number(project.id)!==Number(projectBreakdownProjectId)){
   closeProjectBreakdown();return;
  }
  const costs=window.MJCostosProyecto?.resumen(project);
  const budget=Math.round(Number(costs?.presupuesto??project.presupuestoBase??project.totalEsperado??0));
  const additional=Math.round(Number(costs?.adicionales??project.gastosAdicionales??0));
  const total=budget+additional;
  const concepts=project.gastosConceptos||[];
  $('financeProjectBreakdownProject').textContent=project.nombre;
  const line=(type,id,name,kind,amount,editable=true)=>{
   const key=type==='expense'?Number(id):type;
   const current=Math.round(Number(amount||0));
   const code=String(key);
   return '<tr data-project-breakdown-row="'+esc(code)+'" data-project-breakdown-type="'+type+'">'+
    '<th scope="row">'+esc(name)+'</th><td>'+esc(kind)+'</td>'+
    '<td class="finance-expense-month-cell"><span class="finance-expense-month-display">'+
     '<strong>'+esc(fmt(current))+'</strong>'+
     (editable?'<button type="button" class="soft finance-expense-month-edit-button" data-breakdown-edit="'+esc(code)+'">Editar</button>':'')+
    '</span>'+
    (editable?'<form class="finance-expense-month-form" data-breakdown-save="'+esc(code)+'" hidden>'+
     '<label class="finance-expense-month-input-label">Importe MXN'+
      '<input type="number" min="0" max="100000000" step="1" required inputmode="numeric" value="'+current+'" aria-label="Nuevo importe de '+esc(name)+'"></label>'+
     '<div class="finance-expense-month-actions"><button type="submit" class="primary">Guardar</button>'+
      '<button type="button" class="soft" data-breakdown-cancel>Cancelar</button></div>'+
    '</form>':'')+
    '<small class="finance-expense-month-feedback" aria-live="polite"></small></td></tr>';
  };
  let rows=line('budget',null,'Presupuesto base','Monto autorizado',budget);
  rows+=concepts.map(e=>line('expense',e.id,e.concepto,
   (e.incluidoPresupuesto===false?'Adicional':'Incluido')+
   (e.pagado===false?' · Pendiente':' · Pagado'),e.monto)).join('');
  $('financeProjectBreakdownRows').innerHTML=rows;
  $('financeProjectBreakdownTotals').innerHTML=
   '<tr><th>Costo total comprometido</th><td>Presupuesto + adicionales</td>'+
    '<td class="finance-expense-month-cell"><span class="finance-expense-month-display"><strong>'+esc(fmt(total))+'</strong>'+
     '<button type="button" class="soft finance-expense-month-edit-button" data-breakdown-edit="total">Editar</button></span>'+
     '<form class="finance-expense-month-form" data-breakdown-save="total" hidden>'+
      '<label class="finance-expense-month-input-label">Nuevo costo total MXN'+
       '<input type="number" min="'+additional+'" max="100000000" step="1" required inputmode="numeric" value="'+total+'"></label>'+
      '<div class="finance-expense-month-actions"><button type="submit" class="primary">Guardar</button>'+
       '<button type="button" class="soft" data-breakdown-cancel>Cancelar</button></div></form>'+
     '<small class="finance-expense-month-feedback" aria-live="polite"></small></td></tr>'+
   '<tr><th>Gastos registrados</th><td>Incluidos + adicionales</td><td>'+esc(fmt(costs?.gastosReales??project.egresosReales??0))+'</td></tr>'+
   '<tr><th>Pagado a proveedores</th><td>Conceptos con estado Pagado</td><td>'+esc(fmt(costs?.pagados??project.gastosPagados??0))+'</td></tr>'+
   '<tr><th>Presupuesto restante</th><td>Costo comprometido menos pagos</td><td><strong>'+esc(fmt(costs?.presupuestoRestante??project.presupuestoRestante??0))+'</strong></td></tr>';
 }
 function openProjectBreakdown(trigger){
  const project=selectedProject();
  if(!project)return notice('Selecciona primero un proyecto extraordinario.');
  if(!projectBreakdownModal.hidden)return;
  projectBreakdownProjectId=Number(project.id);
  projectBreakdownFocus=trigger||document.activeElement;
  $('financeProjectBreakdownStatus').textContent='';
  projectBreakdownModal.hidden=false;
  projectBreakdownModal.setAttribute('aria-hidden','false');
  renderProjectBreakdown();
  $('financeProjectBreakdownClose').focus();
 }
 $('financeExpenseChart').addEventListener('click',e=>{
  const budget=e.target.closest('[data-project-budget]');
  if(budget&&activeConcept==='EXTRAORDINARIO')openProjectBreakdown(budget);
 });
 for(const id of ['financeExpenseFooter','financeBalanceExpense']){
  $(id).addEventListener('click',e=>{
   if(activeConcept==='EXTRAORDINARIO')openProjectBreakdown(e.currentTarget);
  });
  $(id).addEventListener('keydown',e=>{
   if(activeConcept==='EXTRAORDINARIO'&&['Enter',' '].includes(e.key)){
    e.preventDefault();openProjectBreakdown(e.currentTarget);
   }
  });
 }
 $('financeProjectBreakdownClose').addEventListener('click',closeProjectBreakdown);
 $('financeProjectBreakdownDone').addEventListener('click',closeProjectBreakdown);
 projectBreakdownModal.addEventListener('click',e=>{
  if(e.target===projectBreakdownModal)closeProjectBreakdown();
 });
 document.addEventListener('keydown',e=>{
  if(projectBreakdownModal.hidden)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeProjectBreakdown();return;}
  if(e.key!=='Tab')return;
  const elements=[...projectBreakdownModal.querySelectorAll('button:not([hidden]):not([disabled]),input:not([disabled])')]
   .filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));
  if(!elements.length)return;
  const first=elements[0],last=elements[elements.length-1];
  if(!projectBreakdownModal.contains(document.activeElement)){
   e.preventDefault();(e.shiftKey?last:first).focus();
  }else if(e.shiftKey&&document.activeElement===first){
   e.preventDefault();last.focus();
  }else if(!e.shiftKey&&document.activeElement===last){
   e.preventDefault();first.focus();
  }
 });
 function cancelProjectBreakdownRow(row){
  row.querySelector('[data-breakdown-save]').hidden=true;
  row.querySelector('.finance-expense-month-display').hidden=false;
  row.querySelector('[data-breakdown-edit]')?.focus();
 }
 projectBreakdownModal.addEventListener('click',e=>{
  if(projectBreakdownSaving)return;
  const edit=e.target.closest('[data-breakdown-edit]');
  const cancel=e.target.closest('[data-breakdown-cancel]');
  if(!edit&&!cancel)return;
  const row=e.target.closest('tr');
  if(!row)return;
  if(cancel){cancelProjectBreakdownRow(row);return;}
  projectBreakdownModal.querySelectorAll('[data-breakdown-save]:not([hidden])').forEach(form=>{
   cancelProjectBreakdownRow(form.closest('tr'));
  });
  row.querySelector('.finance-expense-month-display').hidden=true;
  const form=row.querySelector('[data-breakdown-save]');form.hidden=false;
  row.querySelector('.finance-expense-month-feedback').textContent='';
  form.querySelector('input').focus();form.querySelector('input').select();
 });
 projectBreakdownModal.addEventListener('submit',async e=>{
  const form=e.target.closest('[data-breakdown-save]');if(!form)return;
  e.preventDefault();
  if(projectBreakdownSaving)return;
  const project=selectedProject();
  if(!project||Number(project.id)!==projectBreakdownProjectId)return;
  const kind=form.dataset.breakdownSave;
  const row=form.closest('tr'),input=form.querySelector('input');
  if(!input.reportValidity())return;
  const amount=Number(input.value);
  const currentCosts=window.MJCostosProyecto?.resumen(project);
  const additional=Math.round(Number(currentCosts?.adicionales??project.gastosAdicionales??0));
  const base=Math.round(Number(currentCosts?.presupuesto??project.presupuestoBase??project.totalEsperado??0));
  const oldTotal=base+additional;
  if(!/^\d+$/.test(input.value)||!Number.isSafeInteger(amount)||amount>100000000)
   return notice('Ingresa pesos enteros válidos, sin centavos.');
  const isExpense=kind!=='budget'&&kind!=='total';
  const expense=isExpense?project.gastosConceptos?.find(item=>Number(item.id)===Number(kind)):null;
  if(isExpense&&!expense)return notice('El concepto ya no está disponible.');
  const old=isExpense?Math.round(Number(expense.monto)):kind==='total'?oldTotal:base;
  const newBase=kind==='total'?amount-additional:amount;
  if(newBase<0)return notice('El costo total no puede ser inferior a los conceptos adicionales: '+fmt(additional));
  if(amount===old){cancelProjectBreakdownRow(row);return;}
  const message=isExpense?
   '¿Cambiar «'+expense.concepto+'» de '+fmt(old)+' a '+fmt(amount)+'?':
   '¿Cambiar '+(kind==='total'?'costo total comprometido':'presupuesto base')+
   ' de '+fmt(old)+' a '+fmt(amount)+'? Las cuotas de las viviendas NO se modifican.';
  if(!await financeAsk("save",message))return;
  projectBreakdownSaving=true;
  form.querySelectorAll('button,input').forEach(el=>el.disabled=true);
  const feedback=row.querySelector('.finance-expense-month-feedback');
  feedback.textContent='Guardando…';
  const scroller=projectBreakdownModal.querySelector('.finance-project-breakdown-scroll');
  const scrollTop=scroller.scrollTop;
  try{
   if(isExpense){
    await request('/egresos/'+Number(expense.id)+'/monto',
     {monto:amount,montoAnterior:old},'PATCH');
   }else{
    await request('/proyectos-extraordinarios/'+Number(project.id)+'/presupuesto',
     {monto:newBase,montoAnterior:base},'PATCH');
   }
   const refreshed=await load();
   if(refreshed){
    renderProjectBreakdown();
    scroller.scrollTop=scrollTop;
    $('financeProjectBreakdownStatus').textContent='Cambios guardados en MySQL. Los cálculos se actualizaron.';
   }else{
    $('financeProjectBreakdownStatus').textContent='El cambio fue guardado, pero no se pudo actualizar la consulta. Recarga antes de intentar editar de nuevo.';
   }
  }catch(error){
   feedback.textContent=error.message;
   $('financeProjectBreakdownStatus').textContent=error.message;
  }finally{
   projectBreakdownSaving=false;
   form.querySelectorAll('button,input').forEach(el=>el.disabled=false);
  }
 });
 async function editMaintenanceTotal(){
  if(expenseAmountSaving)return;
  const old=Math.round(Number(data?.finanzasAmbitos?.MANTENIMIENTO?.egresos||0)),anio=Number($('financeYear').value),mes=Number($('financeMonth').value);
  const input=await financeInput("amount",'Nuevo total de egresos de mantenimiento del período (ajuste auditado)',String(old));
  if(input===null)return;
  const next=Number(input.trim());
  if(!/^\d+$/.test(input.trim())||!Number.isSafeInteger(next)||next<0||next>100000000)
   return notice('Introduce un total válido, sin decimales.');
  if(old===next)return;
  if(!await financeAsk("adjust",'¿Ajustar el total de mantenimiento de '+fmt(old)+' a '+fmt(next)+
   '? Se registrará un movimiento compensatorio; no se modificarán gastos individuales.'))return;
  expenseAmountSaving=true;
  try{
   await request('/egresos/total-mantenimiento',{anio,mes,monto:next,montoAnterior:old},'PUT');
   await load();notice('Total de mantenimiento actualizado con ajuste registrado.','success');
  }catch(error){notice(error.message);}
  finally{expenseAmountSaving=false;}
 }
 // La edición de Cuotas extraordinarias es exclusivamente desde el modal
 // de desglose con botones Editar. Mantenimiento conserva su comportamiento anterior.
 async function handleMaintenanceExpenseEdit(event){
  if(activeConcept!=='MANTENIMIENTO'||$('expenseFilterCategory').value==='PROYECTO')return;
  if(event.target.closest('#financeExpenseFooter')){await editMaintenanceTotal();return;}
  const target=event.target.closest('[data-expense-edit]');
  if(!target)return;
  const item=data?.egresos?.find(e=>Number(e.id)===Number(target.dataset.expenseEdit));
  if(item)await editExpenseAmount(item.id,item.monto);
 }
 $('financeExpenseRows').addEventListener('click',async event=>{
  const button=event.target.closest('[data-delete-maint-expense]');
  if(!button||activeConcept!=='MANTENIMIENTO')return;
  const item=data?.egresos?.find(e=>Number(e.id)===Number(button.dataset.deleteMaintExpense));
  if(!item||item.ambito!=='MANTENIMIENTO'||item.proyectoId||item.esAjusteMensual||item.tieneCuota)
   return notice('Este egreso no puede eliminarse desde mantenimiento.');
  if(!await financeAsk("deleteExpense",'¿Eliminar definitivamente el concepto «'+item.concepto+'» por '+fmt(item.monto)+
   '? Quedará constancia en auditoría. No se borrarán pagos de viviendas.'))return;
  button.disabled=true;
  try{
   await request('/egresos/'+Number(item.id)+'/mantenimiento',
    {anterior:{monto:Number(item.monto),fecha:String(item.fecha).slice(0,10),concepto:item.concepto}},'DELETE');
   await load();notice('Egreso eliminado y documentado en auditoría.','success');
  }catch(error){notice(error.message);button.disabled=false;}
 });
 $('financeAllProjectsExpenses').addEventListener('click',()=>{
  if(activeConcept!=='EXTRAORDINARIO')return;
  showAllProjectExpenses=!showAllProjectExpenses;
  expensePage=1;renderExpenses();
 });
 $('financeExpenseRows').addEventListener('click',e=>{
  if(activeConcept==='EXTRAORDINARIO'&&e.target.closest('[data-open-project-breakdown]'))
   openProjectBreakdown(e.target.closest('[data-open-project-breakdown]'));
 });
 $('financeExpenseRows').addEventListener('dblclick',handleMaintenanceExpenseEdit);
 $('financeExpenseFooter').addEventListener('dblclick',handleMaintenanceExpenseEdit);
 $('financeBalanceExpense').addEventListener('dblclick',()=>{
  if(activeConcept==='MANTENIMIENTO')editMaintenanceTotal();
 });
 $('financeExpenseRows').addEventListener('keydown',event=>{
  if(activeConcept==='MANTENIMIENTO'&&event.key==='Enter'&&event.target.closest('[data-expense-edit]')){
   event.preventDefault();handleMaintenanceExpenseEdit(event);
  }
 });
 $('financeExpenseRows').addEventListener('click',event=>{
  const upload=event.target.closest('[data-expense-attachments]');
  if(upload){openExpenseAttachments(Number(upload.dataset.expenseAttachments));return;}
  const proof=event.target.closest('[data-expense-proof]');if(proof){descargarComprobante(proof.dataset.expenseProof);return;}
  const b=event.target.closest('[data-extra-expense]');if(!b)return;
  const item=data?.egresos?.find(e=>Number(e.id)===Number(b.dataset.extraExpense));if(!item)return;
  historicalExtraId=item.id;
  $('historicalExtraName').textContent=item.concepto+' · '+fmt(item.monto);
  $('historicalExtraStart').value=$('expenseDate').value.slice(0,7);
  $('historicalExtraStatus').textContent='';$('historicalExtraModal').hidden=false;
 });
 $('historicalExtraClose').addEventListener('click',()=>$('historicalExtraModal').hidden=true);
 $('historicalExtraForm').addEventListener('submit',async event=>{
  event.preventDefault();if(!historicalExtraId)return;
   const expenseId=Number(historicalExtraId);
   const meses=Number($('historicalExtraMonths').value),fechaInicio=$('historicalExtraStart').value+'-01';
  if(!await financeAsk("generate",'¿Generar '+meses+' mensualidad(es) del proyecto entre 231 viviendas?'))return;
  const button=event.target.querySelector('[type=submit]');button.disabled=true;
  try{await request('/egresos/'+expenseId+'/activar-cuota',{meses,fechaInicio});$('historicalExtraModal').hidden=true;await load();notice('Se generaron los cargos mensuales sin alterar los TAGs.','success');}
  catch(e){$('historicalExtraStatus').textContent=e.message;}
  finally{button.disabled=false;}
 });
 document.querySelectorAll('[data-house-sort]').forEach(button=>button.addEventListener('click',()=>orderHouses(button.dataset.houseSort)));
 $('financeColumnSort').addEventListener('change',()=>orderHouses($('financeColumnSort').value));
 $('financeColumnDirection').addEventListener('click',()=>orderHouses(houseSort.key));
 $('financeRegistrationOrder').addEventListener('change',event=>{
  const choice=event.target.value;
  if(choice==='registro_asc'||choice==='registro_desc')houseSort={key:'registro',direction:choice.slice(9)};
  else houseSort={key:'calle',direction:'asc'};
  housePage=1;renderHouses();
 });
 for(const id of ['financeSearch','financeStreet','financeStatus','financeLastPaidMonth','financeLastPaidYear'])
  $(id).addEventListener(id==='financeSearch'?'input':'change',()=>{housePage=1;renderHouses();});
 $('financePrev').addEventListener('click',()=>{housePage=Math.max(1,housePage-1);renderHouses();});
 $('financeNext').addEventListener('click',()=>{housePage++;renderHouses();});
 $('financeClear').addEventListener('click',()=>{
  ['financeSearch','financeStreet','financeStatus','financeLastPaidMonth'].forEach(id=>$(id).value='');
  $('financeLastPaidYear').value=String(moment.getFullYear());
  houseSort={key:'calle',direction:'asc'};
  $('financeRegistrationOrder').value='';
  housePage=1;renderHouses();
 });
 $('newExpense').addEventListener('submit',async e=>{
 e.preventDefault();
 const body={fecha:$('expenseDate').value,categoria:$('expenseCategory').value,
  ambito:$('expenseScope').value,monto:Number($('expenseAmount').value),concepto:$('expenseConcept').value.trim()};
 if(!Number.isInteger(body.monto)||body.monto<=0)return notice('Ingresa un monto sin decimales.');
 const comprobantesGasto=[...($('expenseFiles').files||[])];
 if(comprobantesGasto.length>12)return notice('Selecciona máximo 12 comprobantes de gasto.');
 if(body.categoria==='PROYECTO'&&comprobantesGasto.length)
  return notice('Crea primero el proyecto. Después adjunta varios comprobantes a cada gasto concreto.');
 const project=body.categoria==='PROYECTO';
 if(!await financeAsk("register",'¿Confirmas '+(project?'crear el proyecto':'registrar este egreso')+
  ' por '+fmt(body.monto)+' de '+body.concepto+'?'))return;
 $('saveExpense').disabled=true;
 try{
  const saved=await request('/egresos',body);
  let archivosRegistrados=0,erroresArchivos=[];
  for(const file of comprobantesGasto){
   try{
    const comprobante=await encodeProjectExpenseFile(file);
    await request('/egresos/'+Number(saved.id)+'/comprobantes',{nombre:file.name,comprobante});
    archivosRegistrados++;
   }catch(error){erroresArchivos.push(file.name+': '+error.message);}
  }
  if(project&&saved.proyectoId){activeConcept='EXTRAORDINARIO';activeProyectoId=saved.proyectoId;}
  $('newExpense').reset();syncExtraExpense();
  $('expenseDate').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  expenseDateInputs.forEach(syncExpenseDateDisplay);expensePage=1;
  await load();
  notice(erroresArchivos.length
   ?'Egreso guardado con '+archivosRegistrados+' comprobante(s). Pendientes: '+erroresArchivos.join('; ')
   :project?'Proyecto creado: disponible en el selector de cuotas extraordinarias.'
   :'Egreso y comprobantes registrados. Referencia: '+(saved.referencia||'generada'),
   erroresArchivos.length?'error':'success');
 }catch(error){notice(error.message);}
 finally{$('saveExpense').disabled=false;}
});
 

// Comprobantes de conceptos de egresos: Mantenimiento (complemento posterior al alta).
 const attachmentDialog=$('expenseAttachmentsModal'),attachmentStatus=$('expenseAttachmentsStatus');
 let attachmentId=null,attachmentBusy=false,attachmentUrl=null,attachmentRows=[];
 function clearAttachmentPreview(){
  $('expenseAttachmentsPreview').replaceChildren();
  $('expenseAttachmentsPreview').hidden=true;
  if(attachmentUrl){URL.revokeObjectURL(attachmentUrl);attachmentUrl=null;}
 }
 function closeExpenseAttachments(){
  if(attachmentBusy)return;
  clearAttachmentPreview();
  attachmentDialog.close();attachmentId=null;attachmentRows=[];
  $('expenseAttachmentsForm').reset();
 }
 $('expenseAttachmentsClose').addEventListener('click',closeExpenseAttachments);
 $('expenseAttachmentsCancel').addEventListener('click',closeExpenseAttachments);
 attachmentDialog.addEventListener('cancel',event=>{
  if(attachmentBusy){event.preventDefault();return;}
  clearAttachmentPreview();attachmentId=null;attachmentRows=[];
 });
 async function loadExpenseAttachments(){
  const id=attachmentId;
  if(!id)return;
  const result=await request('/egresos/'+id+'/comprobantes');
  if(!attachmentDialog.open||attachmentId!==id)return;
  attachmentRows=result.data||[];
  const target=$('expenseAttachmentsList');target.replaceChildren();clearAttachmentPreview();
  attachmentStatus.textContent=attachmentRows.length
   ?'Comprobantes guardados: '+attachmentRows.length
   :'No hay comprobantes adjuntos a este gasto.';
  for(const row of attachmentRows){
   const button=document.createElement('button');button.type='button';button.className='soft';
   button.textContent=row.nombre||'Comprobante '+row.id;
   button.style.margin='4px';
   button.addEventListener('click',async()=>{
    const current=attachmentId;
    try{
     const response=await fetch(API+'/finanzas/egresos/'+current+'/comprobantes/'+Number(row.id),
      {headers:{Authorization:'Bearer '+token},cache:'no-store'});
     if(!response.ok)throw Error('No se pudo abrir el comprobante.');
     const blob=await response.blob();
     if(!['application/pdf','image/png','image/jpeg'].includes(blob.type))throw Error('Formato no admitido.');
     if(!attachmentDialog.open||attachmentId!==current)return;
     clearAttachmentPreview();
     attachmentUrl=URL.createObjectURL(blob);
     const viewer=document.createElement(blob.type==='application/pdf'?'iframe':'img');
     viewer.src=attachmentUrl;
     if(blob.type==='application/pdf')viewer.title='Comprobante del gasto';
     else viewer.alt='Comprobante '+String(row.nombre||'');
     $('expenseAttachmentsPreview').append(viewer);
     $('expenseAttachmentsPreview').hidden=false;
    }catch(error){attachmentStatus.textContent=error.message;}
   });target.append(button);
  }
 }
 async function openExpenseAttachments(id){
  const expense=data?.egresos?.find(e=>Number(e.id)===id);
  if(!expense||expense.ambito!=='MANTENIMIENTO'||expense.esAjusteMensual)
   return notice('El gasto seleccionado no admite adjuntos.');
  if(attachmentDialog.open)return;
  attachmentId=id;$('expenseAttachmentsTitle').textContent=expense.concepto;
  attachmentDialog.showModal();
  try{await loadExpenseAttachments();}catch(error){attachmentStatus.textContent=error.message;}
 }
 $('expenseAttachmentsForm').addEventListener('submit',async event=>{
  event.preventDefault();
  if(!attachmentId||attachmentBusy)return;
  const files=[...($('expenseAttachmentsFiles').files||[])];
  const existing=attachmentRows.filter(row=>!row.heredado).length;
  if(!files.length)return attachmentStatus.textContent='Selecciona comprobantes.';
  if(existing+files.length>12)
   return attachmentStatus.textContent='Máximo 12 archivos nuevos por concepto. Ya tienes '+existing+'.';
  attachmentBusy=true;
  for(const name of ['expenseAttachmentsSave','expenseAttachmentsClose','expenseAttachmentsCancel'])
   $(name).disabled=true;
  let saved=0;
  try{
   for(const file of files){
    await request('/egresos/'+attachmentId+'/comprobantes',
     {nombre:file.name,comprobante:await encodeProjectExpenseFile(file)});
    saved++;
   }
   $('expenseAttachmentsForm').reset();
   await loadExpenseAttachments();
   // Agregar documentos no altera importes: no repetir las consultas de
   // Análisis de cuotas ni la lectura histórica de Google Sheets.
   const current=data?.egresos?.find(e=>Number(e.id)===Number(attachmentId));
   if(current)current.comprobanteDisponible=true;
   renderExpenses();
   attachmentStatus.textContent='Se agregaron '+saved+' comprobantes y se conservaron los anteriores.';
  }catch(error){
   const message='Se agregaron '+saved+' de '+files.length+' archivos. '+error.message+
    ' Puedes volver a subir solo los faltantes.';
   try{
    await loadExpenseAttachments();
    if(saved){
     const current=data?.egresos?.find(e=>Number(e.id)===Number(attachmentId));
     if(current)current.comprobanteDisponible=true;
     renderExpenses();
    }
   }catch(_){}
   attachmentStatus.textContent=message;
  }finally{
   attachmentBusy=false;
   for(const name of ['expenseAttachmentsSave','expenseAttachmentsClose','expenseAttachmentsCancel'])
    $(name).disabled=false;
  }
 });

 // Visor seguro de comprobantes de proyectos: no expone tokens ni enlaces públicos.
const projectProofModal=$('financeProjectProofModal');
const projectProofPreview=$('financeProjectProofPreview');
const projectProofDownload=$('financeProjectProofDownload');
let projectProofSource=null,projectProofProjectId=null,projectProofUrl=null,projectProofMime=null,projectProofFocus=null,projectProofAbort=null,projectProofSequence=0;
let projectProofClickTimer=null;

function closeProjectProofModal(){
 if(projectProofModal.hidden)return;
 projectProofModal.hidden=true;
 ++projectProofSequence;
 projectProofAbort?.abort();
 projectProofAbort=null;
 projectProofPreview.replaceChildren();
 projectProofPreview.hidden=true;
 projectProofDownload.hidden=true;
 if(projectProofUrl)URL.revokeObjectURL(projectProofUrl);
 projectProofUrl=null;projectProofMime=null;projectProofSource=null;projectProofProjectId=null;
 $('financeProjectProofEditForm').hidden=true;
 $('financeProjectProofEditOpen').setAttribute('aria-expanded','false');
 $('financeProjectProofPaymentForm').hidden=false;
 if(projectProofFocus?.isConnected&&!projectProofFocus.closest('[hidden]'))projectProofFocus.focus();
 projectProofFocus=null;
}
async function openProjectProofModal(id,trigger){
 const project=activeConcept==='EXTRAORDINARIO'?
  data?.proyectosExtraordinarios?.find(p=>Number(p.id)===Number(activeProyectoId)):null;
 const expense=project?.gastosConceptos?.find(e=>Number(e.id)===Number(id));
 if(!project||!expense)return;
 closeProjectProofModal();
 projectProofFocus=trigger||document.activeElement;
 projectProofSource=expense;
 projectProofProjectId=Number(project.id);
 const seq=++projectProofSequence;
 $('financeProjectProofProject').textContent=project.nombre;
 $('financeProjectProofConcept').textContent=expense.concepto||'Sin concepto';
 $('financeProjectProofAmount').textContent=fmt(expense.monto);
 $('financeProjectProofDate').textContent=displayDate(expense.fecha);
 $('financeProjectProofIncluded').textContent=expense.incluidoPresupuesto===false?'Adicional al presupuesto':'Incluido en presupuesto';
 $('financeProjectProofReference').textContent=expense.referencia||'Sin referencia';
 $('financeProjectProofPaymentStatus').textContent=expense.pagado===false?'Pendiente de pago':'Pagado';
 $('financeProjectProofPaid').checked=expense.pagado!==false;
 $('financeProjectProofUploadForm').reset();
 $('financeProjectProofEditForm').hidden=true;
 $('financeProjectProofEditOpen').setAttribute('aria-expanded','false');
 $('financeProjectProofPaymentForm').hidden=false;
 projectProofPreview.replaceChildren();projectProofPreview.hidden=true;projectProofDownload.hidden=true;
 $('financeProjectProofStatus').textContent=expense.comprobanteDisponible?
  'Cargando comprobante…':'Este egreso no tiene recibo o comprobante visual adjunto.';
 projectProofModal.hidden=false;
 $('financeProjectProofClose').focus();
 const filesArea=$('financeProjectProofFiles');filesArea.replaceChildren();
 const controller=new AbortController();projectProofAbort=controller;
 try{
  const base=API+'/finanzas/egresos/'+Number(expense.id)+'/comprobantes';
  const response=await fetch(base,{headers:{Authorization:'Bearer '+token},signal:controller.signal,cache:'no-store'});
  const list=await response.json().catch(()=>({}));
  if(!response.ok||!list.ok)throw Error(list.message||'No fue posible consultar comprobantes.');
  if(seq!==projectProofSequence||projectProofModal.hidden)return;
  const rows=list.data||[];
  if(!rows.length){
   $('financeProjectProofStatus').textContent='Este egreso no tiene comprobantes adjuntos.';
   return;
  }
  $('financeProjectProofStatus').textContent=rows.length+' comprobante(s) disponibles.';
  for(const item of rows){
   const button=document.createElement('button');button.type='button';button.className='soft';
   button.textContent=item.nombre||'Comprobante '+item.id;button.style.margin='4px';
   button.addEventListener('click',async()=>{
    const currentSeq=projectProofSequence;
    try{
     const data=await fetch(base+'/'+Number(item.id),{headers:{Authorization:'Bearer '+token},cache:'no-store'});
     if(!data.ok)throw Error('No se pudo abrir el comprobante.');
     const blob=await data.blob();
     if(!['application/pdf','image/png','image/jpeg'].includes(blob.type))
      throw Error('El formato del archivo no permite previsualización.');
     if(currentSeq!==projectProofSequence||projectProofModal.hidden)return;
     if(projectProofUrl)URL.revokeObjectURL(projectProofUrl);
     projectProofUrl=URL.createObjectURL(blob);projectProofMime=blob.type;
     const viewer=document.createElement(blob.type==='application/pdf'?'iframe':'img');
     viewer.src=projectProofUrl;
     if(blob.type==='application/pdf'){viewer.title='Comprobante PDF del gasto';}
     else viewer.alt='Comprobante de '+expense.concepto;
     projectProofPreview.replaceChildren(viewer);
     projectProofPreview.hidden=false;projectProofDownload.hidden=false;
     $('financeProjectProofStatus').textContent='Visualizando '+(item.nombre||'comprobante')+'.';
    }catch(error){
     if(currentSeq===projectProofSequence)$('financeProjectProofStatus').textContent=error.message;
    }
   });
   filesArea.append(button);
  }
  filesArea.firstElementChild?.click();
 }catch(error){
  if(controller.signal.aborted||seq!==projectProofSequence)return;
  $('financeProjectProofStatus').textContent=error.message;
 }finally{if(projectProofAbort===controller)projectProofAbort=null;}
}
 // Los adjuntos pueden llegar después del alta del gasto. Se usa el mismo
// almacenamiento privado y validación de tipos que el alta original.
async function encodeProjectExpenseFile(file){
 if(!file)throw Error('Selecciona el comprobante del concepto.');
 if(file.size>1024*1024||file.size===0)
  throw Error('El comprobante debe pesar entre 1 byte y 1 MB.');
 if(!['image/jpeg','image/png','application/pdf'].includes(file.type))
  throw Error('Solo se permiten archivos PDF, PNG, JPG o JPEG.');
 const bytes=new Uint8Array(await file.arrayBuffer()),chunks=[];
 for(let i=0;i<bytes.length;i+=8192)
  chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
 return {mime:file.type,base64:btoa(chunks.join(''))};
}
function findProjectExpenseTrigger(id){
 return $('financeExpenseChart').querySelector('[data-project-expense-detail="'+Number(id)+'"]');
}
let projectProofUploadSaving=false,projectProofStatusSaving=false;
$('financeProjectProofUploadForm').addEventListener('submit',async event=>{
 event.preventDefault();
 if(projectProofModal.hidden||projectProofUploadSaving||projectProofStatusSaving)return;
 const id=Number(projectProofSource?.id);
 if(!Number.isSafeInteger(id)||id<1)return;
 const button=$('financeProjectProofUploadSave');
 const files=[...($('financeProjectProofUploadFile').files||[])];
 const status=$('financeProjectProofStatus');
 if(!files.length)return status.textContent='Selecciona uno o varios PDF o imágenes.';
 if(files.length>12)return status.textContent='Selecciona máximo 12 comprobantes.';
 projectProofUploadSaving=true;button.disabled=true;
 try{
  let uploaded=0;
  for(const file of files){
   const comprobante=await encodeProjectExpenseFile(file);
   try{
    await request('/egresos/'+id+'/comprobantes',{nombre:file.name,comprobante});
    uploaded++;
   }catch(error){
    throw Error('Se adjuntaron '+uploaded+' de '+files.length+
     ' archivos. '+error.message+' Puedes volver a cargar solo los faltantes.');
   }
  }
  status.textContent=uploaded+' comprobante(s) guardados. Actualizando archivos…';
  // Solo cambiar el indicador documental local: ni cuotas ni balances cambian.
  if(projectProofSource)projectProofSource.comprobanteDisponible=true;
  const inAnalysis=data?.egresos?.find(x=>Number(x.id)===id);
  if(inAnalysis)inAnalysis.comprobanteDisponible=true;
  if(!projectProofModal.hidden&&Number(projectProofSource?.id)===id)
   await openProjectProofModal(id,findProjectExpenseTrigger(id));
  notice(uploaded+' comprobante(s) nuevos adjuntados al concepto.','success');
 }catch(error){
  if(!projectProofModal.hidden)status.textContent=error.message;
  notice(error.message);
 }finally{projectProofUploadSaving=false;button.disabled=false;}
});
 $('financeProjectProofPaymentForm').addEventListener('submit',async event=>{
 event.preventDefault();
 if(projectProofModal.hidden||projectProofStatusSaving||projectProofUploadSaving)return;
 const id=Number(projectProofSource?.id),old=projectProofSource?.pagado!==false;
 const next=$('financeProjectProofPaid').checked;
 if(!Number.isSafeInteger(id)||id<1)return;
 if(next===old)return $('financeProjectProofStatus').textContent='El estado de pago no cambió.';
 if(!await financeAsk("status",'¿Marcar este concepto como '+(next?'PAGADO':'PENDIENTE DE PAGO')+
  '? El presupuesto restante se recalculará.'))return;
 const button=$('financeProjectProofPaymentSave');
 projectProofStatusSaving=true;button.disabled=true;
 try{
  await request('/egresos/'+id+'/pagado',{pagado:next,pagadoAnterior:old},'PATCH');
  const ok=await load();
  if(!ok)throw Error('Estado guardado; no se pudo refrescar el análisis.');
  if(!projectProofModal.hidden && Number(projectProofSource?.id)===id)
   await openProjectProofModal(id,findProjectExpenseTrigger(id));
  notice('Estado del concepto actualizado.','success');
 }catch(error){
  $('financeProjectProofStatus').textContent=error.message;
  notice(error.message);
 }finally{projectProofStatusSaving=false;button.disabled=false;}
});
// Edición y eliminación de un único concepto desde su detalle. Se envía una
// copia de los valores originales para detectar modificaciones simultáneas.
let projectProofMutationSaving=false;
const projectProofSnapshot=expense=>({
 concepto:String(expense.concepto||'').trim(),
 fecha:String(expense.fecha||'').slice(0,10),
 monto:Math.round(Number(expense.monto||0)),
 incluidoPresupuesto:expense.incluidoPresupuesto!==false,
 pagado:expense.pagado!==false
});
function projectProofEditing(openEditor){
 const form=$('financeProjectProofEditForm');
 if(openEditor&&!projectProofSource)return;
 if(openEditor){
  const source=projectProofSnapshot(projectProofSource);
  $('financeProjectProofEditName').value=source.concepto;
  $('financeProjectProofEditAmount').value=String(source.monto);
  $('financeProjectProofEditDate').value=source.fecha;
  $('financeProjectProofEditIncluded').checked=source.incluidoPresupuesto;
  $('financeProjectProofEditPaid').checked=source.pagado;
 }
 form.hidden=!openEditor;
 $('financeProjectProofPaymentForm').hidden=openEditor;
 $('financeProjectProofEditOpen').setAttribute('aria-expanded',String(openEditor));
 if(openEditor){
  form.scrollIntoView({block:'nearest',behavior:'instant'});
  $('financeProjectProofEditName').focus({preventScroll:true});
 }else $('financeProjectProofEditOpen').focus({preventScroll:true});
}
function projectProofMutationControls(locked){
 for(const id of ['financeProjectProofEditOpen','financeProjectProofDelete',
  'financeProjectProofEditSave','financeProjectProofEditCancel',
  'financeProjectProofPaymentSave','financeProjectProofUploadSave']){
  $(id).disabled=locked;
 }
}
$('financeProjectProofEditOpen').addEventListener('click',()=>{
 if(projectProofModal.hidden||projectProofMutationSaving||projectProofUploadSaving||projectProofStatusSaving)return;
 projectProofEditing($('financeProjectProofEditForm').hidden);
});
$('financeProjectProofEditCancel').addEventListener('click',()=>{
 if(!projectProofMutationSaving)projectProofEditing(false);
});
$('financeProjectProofEditForm').addEventListener('submit',async event=>{
 event.preventDefault();
 if(projectProofModal.hidden||!projectProofSource||projectProofMutationSaving||
  projectProofUploadSaving||projectProofStatusSaving)return;
 const id=Number(projectProofSource.id),proyectoId=Number(projectProofProjectId);
 const anterior=projectProofSnapshot(projectProofSource);
 const nuevo={
  concepto:$('financeProjectProofEditName').value.trim(),
  fecha:$('financeProjectProofEditDate').value,
  monto:Number($('financeProjectProofEditAmount').value),
  incluidoPresupuesto:$('financeProjectProofEditIncluded').checked,
  pagado:$('financeProjectProofEditPaid').checked
 };
 if(!nuevo.concepto||nuevo.concepto.length>250||!Number.isSafeInteger(nuevo.monto)||
  nuevo.monto<1||nuevo.monto>100000000||!/^\d{4}-\d{2}-\d{2}$/.test(nuevo.fecha))
  return $('financeProjectProofStatus').textContent='Completa nombre, fecha e importe entero válido.';
 if(Object.keys(anterior).every(field=>anterior[field]===nuevo[field])){
  projectProofEditing(false);
  return $('financeProjectProofStatus').textContent='No hay cambios por guardar.';
 }
 if(!await financeAsk("save",'¿Guardar los cambios del concepto «'+anterior.concepto+
  '»? Se actualizarán los cálculos y se registrará la edición.'))return;
 projectProofMutationSaving=true;projectProofMutationControls(true);
 try{
  await request('/egresos/'+id+'/concepto',{proyectoId,anterior,nuevo},'PATCH');
  const ok=await load();
  if(!ok)throw Error('Los cambios se guardaron, pero el análisis no se actualizó. Recarga para ver los valores nuevos.');
  if(!projectProofModal.hidden&&Number(projectProofSource?.id)===id)
   await openProjectProofModal(id,findProjectExpenseTrigger(id));
  notice('Concepto actualizado y cifras recalculadas.','success');
 }catch(error){
  if(!projectProofModal.hidden)$('financeProjectProofStatus').textContent=error.message;
  notice(error.message);
 }finally{projectProofMutationSaving=false;projectProofMutationControls(false);}
});
$('financeProjectProofDelete').addEventListener('click',async()=>{
 if(projectProofModal.hidden||!projectProofSource||projectProofMutationSaving||
  projectProofUploadSaving||projectProofStatusSaving)return;
 const id=Number(projectProofSource.id),proyectoId=Number(projectProofProjectId);
 const anterior=projectProofSnapshot(projectProofSource);
 const project=data?.proyectosExtraordinarios?.find(p=>Number(p.id)===proyectoId);
 const aviso='¿Eliminar definitivamente el concepto «'+anterior.concepto+'» por '+
  fmt(anterior.monto)+' del proyecto «'+String(project?.nombre||'seleccionado')+'»?'+
  '\n\nSe eliminará también su comprobante adjunto, si existe. La acción quedará auditada y no se puede deshacer. '+
  'No se borrarán el presupuesto base ni los pagos de los residentes.';
 if(!await financeAsk("deleteExpense",aviso))return;
 projectProofMutationSaving=true;projectProofMutationControls(true);
 try{
  await request('/egresos/'+id+'/concepto',{proyectoId,anterior},'DELETE');
  closeProjectProofModal();
  const ok=await load();
  if(!ok)throw Error('El concepto se eliminó, pero el análisis no se actualizó. Recarga para ver las cifras nuevas.');
  notice('Concepto eliminado; balances y presupuesto restante actualizados.','success');
 }catch(error){
  if(!projectProofModal.hidden)$('financeProjectProofStatus').textContent=error.message;
  notice(error.message);
 }finally{projectProofMutationSaving=false;projectProofMutationControls(false);}
});

$('financeProjectProofClose').addEventListener('click',closeProjectProofModal);
$('financeProjectProofDone').addEventListener('click',closeProjectProofModal);
projectProofModal.addEventListener('click',event=>{
 if(event.target===projectProofModal)closeProjectProofModal();
});
document.addEventListener('keydown',event=>{
 if(projectProofModal.hidden)return;
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeProjectProofModal();return;}
 if(event.key!=='Tab')return;
 const elements=[...projectProofModal.querySelectorAll('button:not([hidden]):not([disabled]),input:not([hidden]):not([disabled])')]
  .filter(el=>el.getClientRects().length);
 if(!elements.length)return;
 const first=elements[0],last=elements[elements.length-1];
 if(!projectProofModal.contains(document.activeElement)){
  event.preventDefault();(event.shiftKey?last:first).focus();
 }else if(event.shiftKey&&document.activeElement===first){
  event.preventDefault();last.focus();
 }else if(!event.shiftKey&&document.activeElement===last){
  event.preventDefault();first.focus();
 }
});
projectProofDownload.addEventListener('click',()=>{
 if(!projectProofUrl||!projectProofSource)return;
 const extension=projectProofMime==='application/pdf'?'.pdf':
  projectProofMime==='image/png'?'.png':'.jpg';
 const anchor=document.createElement('a');
 anchor.href=projectProofUrl;
 anchor.download='comprobante-egreso-'+Number(projectProofSource.id)+extension;
 document.body.append(anchor);anchor.click();anchor.remove();
});
// El doble clic de escritorio sigue reservado a la edición del importe.
// Esperar el intervalo de doble clic evita abrir el visor por accidente.
$('financeExpenseChart').addEventListener('click',event=>{
 const row=event.target.closest('[data-project-expense-detail]');
 if(!row||activeConcept!=='EXTRAORDINARIO')return;
 if(projectProofClickTimer)clearTimeout(projectProofClickTimer);
 projectProofClickTimer=setTimeout(()=>{
  projectProofClickTimer=null;
  openProjectProofModal(Number(row.dataset.projectExpenseDetail),row);
 },240);
});
$('financeExpenseChart').addEventListener('dblclick',()=>{
 if(projectProofClickTimer)clearTimeout(projectProofClickTimer);
 projectProofClickTimer=null;
});
$('financeExpenseChart').addEventListener('keydown',event=>{
 const row=event.target.closest('[data-project-expense-detail]');
 if(!row||!['Enter',' '].includes(event.key))return;
 event.preventDefault();openProjectProofModal(Number(row.dataset.projectExpenseDetail),row);
});

async function descargarComprobante(id){
 try{
  const num=Number(id);if(!Number.isSafeInteger(num)||num<1)throw Error('Comprobante inválido.');
  const listResponse=await fetch(API+'/finanzas/egresos/'+num+'/comprobantes',
   {headers:{Authorization:'Bearer '+token},cache:'no-store'});
  const list=await listResponse.json().catch(()=>({}));
  if(!listResponse.ok||!list.ok)throw Error(list.message||'No se pudieron consultar comprobantes.');
  const files=list.data||[];
  if(!files.length)throw Error('Este gasto no tiene comprobantes para descargar.');
  let selected=files[0];
  if(files.length>1){
   const options=files.map((f,i)=>(i+1)+'. '+(f.nombre||'Comprobante')).join('\n');
   const choice=await financeInput("proof",'Selecciona el comprobante a descargar:\n'+options,'1');
   if(choice===null)return;
   const index=Number(choice)-1;
   if(!Number.isSafeInteger(index)||index<0||index>=files.length)
    throw Error('El número seleccionado no corresponde a un comprobante.');
   selected=files[index];
  }
  const response=await fetch(API+'/finanzas/egresos/'+num+'/comprobantes/'+Number(selected.id),
   {headers:{Authorization:'Bearer '+token},cache:'no-store'});
  if(!response.ok)throw Error('No se pudo descargar el comprobante.');
  const blob=await response.blob();
  const extension=blob.type==='application/pdf'?'pdf':blob.type==='image/png'?'png':'jpg';
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');
  anchor.href=url;anchor.download='comprobante-egreso-'+num+'-'+Number(selected.id)+'.'+extension;
  document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),15000);
 }catch(error){notice(error.message);}
}
 $('financeExpenseChart').addEventListener('click',e=>{
 const proof=e.target.closest('[data-expense-proof]');
 if(proof)descargarComprobante(proof.dataset.expenseProof);
});
// El editor de conceptos queda fuera del carrusel para no recortarse en móviles.
const projectExpenseModal=$('financeProjectExpenseModal');
const projectExpenseTrigger=$('financeProjectExpenseOpen');
let projectExpensePreviousFocus=null,projectExpenseSaving=false;
function closeProjectExpenseModal({force=false}={}){
 if(projectExpenseSaving&&!force)return;
 projectExpenseModal.hidden=true;
 projectExpenseTrigger.setAttribute('aria-expanded','false');
 if(projectExpensePreviousFocus?.isConnected&&!projectExpensePreviousFocus.closest('[hidden]'))
  projectExpensePreviousFocus.focus();
 projectExpensePreviousFocus=null;
}
function openProjectExpenseModal(){
 const project=activeConcept==='EXTRAORDINARIO'
  ?data?.proyectosExtraordinarios?.find(p=>Number(p.id)===Number(activeProyectoId)):null;
 if(!project)return notice('Selecciona un proyecto para agregar el gasto.');
 projectExpensePreviousFocus=document.activeElement;
 $('financeProjectExpenseForm').reset();
 $('financeProjectExpenseIncluded').checked=true;
 $('financeProjectExpensePaid').checked=true;
 $('financeProjectExpenseDate').value=$('expenseDate').value;
 $('financeProjectExpenseStatus').textContent='';
 $('financeProjectExpenseProjectName').textContent=project.nombre;
 projectExpenseModal.dataset.proyectoId=String(project.id);
 projectExpenseModal.hidden=false;
 projectExpenseTrigger.setAttribute('aria-expanded','true');
 $('financeProjectExpenseName').focus();
}
projectExpenseTrigger.addEventListener('click',openProjectExpenseModal);
$('financeProjectExpenseClose').addEventListener('click',()=>closeProjectExpenseModal());
$('financeProjectExpenseCancel').addEventListener('click',()=>closeProjectExpenseModal());
projectExpenseModal.addEventListener('click',e=>{
 if(e.target===projectExpenseModal)closeProjectExpenseModal();
});
document.addEventListener('keydown',e=>{
 if(projectExpenseModal.hidden)return;
 if(e.key==='Escape'){
  e.preventDefault();e.stopPropagation();closeProjectExpenseModal();return;
 }
 if(e.key!=='Tab')return;
 const focusables=[...projectExpenseModal.querySelectorAll(
  'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])'
 )].filter(el=>el.getClientRects().length);
 if(!focusables.length)return;
 const first=focusables[0],last=focusables[focusables.length-1];
 if(!projectExpenseModal.contains(document.activeElement)){
  e.preventDefault();(e.shiftKey?last:first).focus();
 }else if(e.shiftKey&&document.activeElement===first){
  e.preventDefault();last.focus();
 }else if(!e.shiftKey&&document.activeElement===last){
  e.preventDefault();first.focus();
 }
});
$('financeProjectExpenseForm').addEventListener('submit',async e=>{
 e.preventDefault();
 if(projectExpenseModal.hidden||projectExpenseSaving)return;
 if(activeConcept!=='EXTRAORDINARIO'||!activeProyectoId||
   Number(projectExpenseModal.dataset.proyectoId)!==Number(activeProyectoId))
  return notice('El proyecto cambió. Abre el formulario del proyecto seleccionado.');
 const btn=$('financeProjectExpenseSave'),files=[...($('financeProjectExpenseProof').files||[])];
 if(files.length>12)return notice('Selecciona máximo 12 comprobantes por gasto.');
 const body={fecha:$('financeProjectExpenseDate').value,categoria:'PROYECTO',proyectoId:activeProyectoId,
  concepto:$('financeProjectExpenseName').value.trim(),monto:Number($('financeProjectExpenseAmount').value),
  incluidoPresupuesto:$('financeProjectExpenseIncluded').checked,
  pagado:$('financeProjectExpensePaid').checked};
 if(!Number.isInteger(body.monto)||body.monto<=0)return notice('El costo debe expresarse en pesos enteros.');
 if(!await financeAsk("register",'¿Registrar '+body.concepto+' por '+fmt(body.monto)+' en este proyecto?'))return;
 projectExpenseSaving=true;btn.disabled=true;
 try{
  const saved=await request('/egresos',body);
  let cargados=0,errores=[];
  for(const file of files){
   try{
    await request('/egresos/'+Number(saved.id)+'/comprobantes',
     {nombre:file.name,comprobante:await encodeProjectExpenseFile(file)});
    cargados++;
   }catch(error){errores.push(file.name+': '+error.message);}
  }
  $('financeProjectExpenseForm').reset();
  $('financeProjectExpenseDate').value=$('expenseDate').value;expensePage=1;
  closeProjectExpenseModal({force:true});
  await load();
  notice(errores.length
   ?'Concepto guardado con '+cargados+' comprobante(s). Algunos adjuntos faltaron: '+errores.join('; ')
   :body.pagado?'Concepto pagado registrado y comprobantes adjuntados.':'Concepto registrado como pendiente de pago y comprobantes adjuntados.',
   errores.length?'error':'success');
 }catch(error){$('financeProjectExpenseStatus').textContent=error.message;notice(error.message);}
 finally{projectExpenseSaving=false;btn.disabled=false;}
});

// Proyecto extraordinario: el alta se configura en un único modal con 231 viviendas.
 $('financeProjectSelect').addEventListener('change',()=>{
  const id=Number($('financeProjectSelect').value);
  activeProyectoId=Number.isSafeInteger(id)&&id>0?id:null;expensePage=1;
  elegirConcepto('EXTRAORDINARIO');
 });

 const renameModal=$('financeProjectRenameModal');
 let renameProjectId=0,renameProjectBefore='',renameSaving=false;
 const closeRename=()=>{if(!renameSaving&&renameModal.open)renameModal.close();};
 $('financeProjectRenameOpen').addEventListener('click',()=>{
  const project=(data?.proyectosExtraordinarios||[]).find(p=>Number(p.id)===Number(activeProyectoId));
  if(!project)return notice('Selecciona un proyecto para modificar su nombre.');
  renameProjectId=Number(project.id);renameProjectBefore=String(project.nombre||'');
  $('financeProjectRenameName').value=renameProjectBefore;
  $('financeProjectRenameStatus').textContent='';
  renameModal.showModal();$('financeProjectRenameName').focus();
 });
 $('financeProjectRenameClose').addEventListener('click',closeRename);
 $('financeProjectRenameCancel').addEventListener('click',closeRename);
 $('financeProjectRenameForm').addEventListener('submit',async event=>{
  event.preventDefault();if(renameSaving)return;
  const name=$('financeProjectRenameName').value.trim().replace(/\s+/g,' ');
  if(!name||name.length>300)return $('financeProjectRenameStatus').textContent='Ingresa un nombre de hasta 300 caracteres.';
  if(name===renameProjectBefore)return closeRename();
  renameSaving=true;$('financeProjectRenameSave').disabled=true;
  try{
   await request('/proyectos-extraordinarios/'+renameProjectId+'/nombre',
    {nombreAnterior:renameProjectBefore,nombre:name},'PATCH');
   renameModal.close();
   const loaded=await load();
   if(!loaded)notice('Nombre guardado. Actualiza el análisis para ver el cambio.');
   else notice('Nombre del proyecto actualizado en todas las tarjetas.','success');
  }catch(error){$('financeProjectRenameStatus').textContent=error.message;}
  finally{renameSaving=false;$('financeProjectRenameSave').disabled=false;}
 });

 const projectModal=$('financeProjectRulesModal');
 const projectMoney=new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',minimumFractionDigits:0,maximumFractionDigits:0});
 const projectMoneyText=value=>projectMoney.format(Number(value||0));
 const projectHouses=()=>[...(data?.viviendasMantenimiento||[])].filter(h=>!h.esPrueba).sort((a,b)=>
  String(a.calle).localeCompare(String(b.calle),'es',{numeric:true})||
  String(a.numero).localeCompare(String(b.numero),'es',{numeric:true}));
 let projectExceptions=new Map(),projectPreview=null,projectSaving=false,projectPreviousFocus=null;
 const projectBudgetValid=value=>{
  const n=Number(value);
  return String(value??'').trim()!==''&&Number.isFinite(n)&&Number.isInteger(n)&&n>0&&n<=10000000;
 };
 function computeProjectPreview(){
  if(!projectBudgetValid($('financeRulesQuota').value))return null;
  if(!window.MJProjectBudget?.distribuirPorCuota)throw Error('El reparto de cuotas no está disponible. Actualiza la página.');
  const exceptions=[...projectExceptions].map(([casaId,monto])=>({casaId,monto}));
  if(exceptions.some(({monto})=>String(monto).trim()===''||!Number.isInteger(Number(monto))))
   throw Error('Las cuotas excepcionales deben expresarse en pesos enteros.');
  return window.MJProjectBudget.distribuirPorCuota(
   projectHouses(),Number($('financeRulesQuota').value),exceptions
  );
 }
 function renderProjectModal(){
  const houses=projectHouses();
  const term=$('financeRulesSearch').value.trim().toLocaleLowerCase('es');
  let error='';
  try{projectPreview=computeProjectPreview();}catch(e){projectPreview=null;error=e.message;}
  const amounts=new Map((projectPreview?.rows||[]).map(r=>[r.casaId,r]));
  $('financeRulesBudgetDisplay').textContent=projectPreview
   ?projectMoneyText(projectPreview.totalCentavos/100):'Pendiente';
  $('financeRulesBudget').value=projectPreview?String(projectPreview.totalCentavos/100):'';
  $('financeRulesHouses').textContent=projectPreview?String(projectPreview.casasIncluidas):'—';
  $('financeRulesSpecialCount').textContent=String(projectExceptions.size);
  $('financeRulesDiff').textContent=projectPreview?String(projectPreview.noAplica):'Pendiente';
  $('financeRulesRows').innerHTML=houses.filter(h=>
   (h.calle+' '+h.numero+' '+(h.nombre||'')).toLocaleLowerCase('es').includes(term))
   .map(h=>{
    const id=Number(h.casaId),current=amounts.get(id),isException=projectExceptions.has(id);
    return '<tr data-project-house="'+id+'"><td>'+esc(h.calle+' '+h.numero)+
     (h.nombre?' <span class="finance-rules-resident">'+esc(h.nombre)+'</span>':'')+'</td>'+
     '<td>'+esc(current?projectMoneyText(current.montoCentavos/100):'—')+'</td>'+
     '<td>'+(isException?
       '<label class="finance-project-exception-label">Importe fijo <input type="number" min="0" max="10000000" step="1" inputmode="numeric" aria-label="Cuota excepcional de '+esc(h.calle+' '+h.numero)+'" data-exception-amount="'+id+'" value="'+esc(projectExceptions.get(id))+'"></label>'+
       ' <button type="button" class="soft" data-exception-remove="'+id+'">Quitar</button>':
       '<button type="button" class="soft" data-exception-add="'+id+'"'+(!projectPreview||projectExceptions.size>=230?' disabled':'')+'>Generar excepción</button>')+
     '</td></tr>';
   }).join('')||'<tr><td colspan="3">No hay viviendas con ese filtro.</td></tr>';
  $('financeRulesStatus').textContent=error;
  const name=$('financeNewProjectName').value.trim(),month=$('financeNewProjectMonth').value;
  $('financeRulesApply').disabled=projectSaving||!projectPreview||houses.length!==231||
   name.length<8||name.length>300||!/^20\d{2}-(?:0[1-9]|1[0-2])$/.test(month);
 }
 function closeProjectModal(){
  if(projectSaving)return;
  projectModal.hidden=true;
  projectPreviousFocus?.focus();projectPreviousFocus=null;
 }
 function openProjectModal(){
  if(projectHouses().length!==231){notice('No es posible crear el proyecto: el padrón no tiene exactamente 231 viviendas.');return;}
  projectPreviousFocus=document.activeElement;
  projectExceptions=new Map();projectSaving=false;projectPreview=null;
  $('financeNewProjectName').value='';
  $('financeRulesBudget').value='';
  $('financeRulesQuota').value='';
  $('financeNewProjectMonth').value=$('expenseDate').value.slice(0,7);
  $('financeRulesSearch').value='';
  $('financeRulesStatus').textContent='';
  projectModal.hidden=false;
  renderProjectModal();
  $('financeNewProjectName').focus();
 }
 $('financeNewProjectToggle').addEventListener('click',openProjectModal);
 $('financeRulesClose').addEventListener('click',closeProjectModal);
 $('financeRulesCancel').addEventListener('click',closeProjectModal);
 projectModal.addEventListener('click',e=>{if(e.target===projectModal)closeProjectModal();});
 document.addEventListener('keydown',e=>{
  if(projectModal.hidden||projectSaving)return;
  if(e.key==='Escape'){e.preventDefault();closeProjectModal();return;}
  if(e.key!=='Tab')return;
  const list=[...projectModal.querySelectorAll('button:not([disabled]),input:not([disabled])')]
   .filter(el=>el.getClientRects().length);
  if(!list.length)return;
  const first=list[0],last=list[list.length-1];
  if(!projectModal.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)){
   e.preventDefault();(e.shiftKey?last:first).focus();
  }else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 for(const field of ['financeNewProjectName','financeRulesQuota','financeNewProjectMonth','financeRulesSearch'])
  $(field).addEventListener('input',renderProjectModal);
 $('financeNewProjectMonth').addEventListener('change',renderProjectModal);
 $('financeRulesRows').addEventListener('click',e=>{
  if(projectSaving)return;
  const add=e.target.closest('[data-exception-add]');
  const remove=e.target.closest('[data-exception-remove]');
  if(add&&projectPreview){
   const casaId=Number(add.dataset.exceptionAdd);
   if(projectExceptions.size>=230)return;
   const amount=projectPreview.rows.find(row=>row.casaId===casaId)?.montoCentavos;
   if(!amount)return;
   projectExceptions.set(casaId,(amount/100).toFixed(0));
   renderProjectModal();
   $('financeRulesRows').querySelector('[data-exception-amount="'+casaId+'"]')?.focus();
  }else if(remove){
   const casaId=Number(remove.dataset.exceptionRemove);
   projectExceptions.delete(casaId);
   renderProjectModal();
  }
 });
 $('financeRulesRows').addEventListener('input',e=>{
  const input=e.target.closest('[data-exception-amount]');
  if(!input||projectSaving)return;
  projectExceptions.set(Number(input.dataset.exceptionAmount),input.value);
  // Actualiza el resumen al escribir sin reconstruir el input ni perder el foco.
  let preview=null;
  try{preview=computeProjectPreview();$('financeRulesStatus').textContent='';}
  catch(err){$('financeRulesStatus').textContent=err.message;}
  projectPreview=preview;
  $('financeRulesSpecialCount').textContent=String(projectExceptions.size);
  $('financeRulesDiff').textContent=preview?String(preview.noAplica):'Pendiente';
  $('financeRulesHouses').textContent=preview?String(preview.casasIncluidas):'—';
  $('financeRulesBudget').value=preview?String(preview.totalCentavos/100):'';
  $('financeRulesBudgetDisplay').textContent=preview
   ?projectMoneyText(preview.totalCentavos/100):'Pendiente';
  // Mostrar en vivo el nuevo reparto de las demás viviendas sin reemplazar
  // el input que se está editando (mantiene el foco y el valor 0).
  const amounts=new Map((preview?.rows||[]).map(h=>[h.casaId,h.montoCentavos]));
  $('financeRulesRows').querySelectorAll('tr[data-project-house]').forEach(row=>{
   const id=Number(row.dataset.projectHouse);
   const value=amounts.get(id);
   const cell=row.querySelector('td:nth-child(2)');
   if(cell)cell.textContent=value===undefined?'—':projectMoneyText(value/100);
  });
  const name=$('financeNewProjectName').value.trim(),month=$('financeNewProjectMonth').value;
  $('financeRulesApply').disabled=projectSaving||!preview||
   name.length<8||name.length>300||!/^20\d{2}-(?:0[1-9]|1[0-2])$/.test(month);
 });
 $('financeRulesRows').addEventListener('change',e=>{
  if(e.target.closest('[data-exception-amount]'))renderProjectModal();
 });
 $('financeRulesApply').addEventListener('click',async()=>{
  if(projectSaving)return;
  renderProjectModal();
  const name=$('financeNewProjectName').value.trim(),month=$('financeNewProjectMonth').value;
  if(!projectPreview||projectHouses().length!==231||name.length<8||
     !/^20\d{2}-(?:0[1-9]|1[0-2])$/.test(month)){
   $('financeRulesStatus').textContent='Completa el nombre (mínimo 8 caracteres), la cuota por casa, el mes y las excepciones válidas.';
   return;
  }
  const budget=projectPreview.totalCentavos/100,quota=Number($('financeRulesQuota').value),
   count=projectPreview.casasIncluidas,exceptions=[...projectExceptions].map(([casaId,monto])=>({casaId,monto:Number(monto)}));
  if(!await financeAsk("create",'¿Crear «'+name+'» con meta de '+projectMoneyText(budget)+' para '+count+
   ' casas que pagan y '+projectPreview.noAplica+' No aplica? Se crearán 231 cargos, incluidos los $0.'))return;
  projectSaving=true;renderProjectModal();
  $('financeRulesStatus').textContent='Guardando proyecto y cuotas de las 231 viviendas…';
  try{
   const result=await request('/proyectos-extraordinarios',{
    nombre:name,fechaInicio:month+'-01',cuotaPorCasa:quota,excepciones
   });
   activeProyectoId=result.data?.proyectos?.[0]?.id||null;
   projectSaving=false;closeProjectModal();
   const refreshed=await load();
   notice(refreshed?'Proyecto creado. Se guardaron las cuotas y exenciones, con la meta recalculada.':
    'El proyecto se guardó, pero la tabla no se pudo actualizar. Vuelve a consultar antes de intentar crearlo otra vez.','success');
  }catch(err){$('financeRulesStatus').textContent=err.message;notice(err.message);}
  finally{projectSaving=false;renderProjectModal();}
 });


 // Editor masivo original de cuotas por vivienda. Independiente del modal de presupuesto
 // para nuevos proyectos y del editor individual en el Historial de pagos.
 const bulkModal=$('financeProjectBulkModal');
 let bulkProjectId=null,bulkProjectName='',bulkExceptions=new Map(),bulkPaid=new Map(),
  bulkSaving=false,bulkPreviousFocus=null,bulkOpening=false,bulkOriginalSnapshot=null;
 const bulkHouses=()=>[...(data?.viviendasMantenimiento||[])].filter(h=>!h.esPrueba).sort((a,b)=>
  String(a.calle).localeCompare(String(b.calle),'es',{numeric:true})||
  String(a.numero).localeCompare(String(b.numero),'es',{numeric:true}));
 const bulkCents=value=>{
  const raw=String(value??'').trim(),number=Number(raw),centavos=Math.round(number*100);
  return raw!==''&&Number.isFinite(number)&&Number.isSafeInteger(centavos)&&
   number>=0&&number<=10000000&&Math.abs(number*100-centavos)<0.001
   ?centavos:null;
 };
 const bulkBase=()=>bulkCents($('financeBulkBase').value);
 const bulkAmount=id=>bulkExceptions.has(Number(id))
  ?bulkCents(bulkExceptions.get(Number(id))):bulkBase();
 function bulkCompute(){
  const houses=bulkHouses(),base=bulkBase();
  if(houses.length!==231||base===null||bulkExceptions.size>231)return null;
  const allowed=new Set(houses.map(h=>Number(h.casaId)));
  let sum=0;
  for(const [id,raw] of bulkExceptions){
   if(!allowed.has(id)||bulkCents(raw)===null)return null;
  }
  for(const house of houses){
   const amount=bulkAmount(house.casaId);
   if(amount===null)return null;
   sum+=amount;
  }
  return {total:sum,base};
 }
 function bulkSummary(){
  const computed=bulkCompute(),houses=bulkHouses();
  $('financeBulkTotal').textContent=computed
   ?houses.length+' en padrón · '+houses.filter(h=>bulkAmount(h.casaId)>0).length+' que pagan · '+bulkExceptions.size+' excepciones · Meta: '+fmt(computed.total/100)
   :houses.length+' viviendas · Revisa la cuota general y las excepciones antes de guardar.';
  $('financeBulkApply').disabled=bulkSaving||!computed;
  return computed;
 }
 function bulkRender(){
  const term=$('financeBulkSearch').value.trim().toLocaleLowerCase('es');
  const houses=bulkHouses();
  $('financeBulkRows').innerHTML=houses.filter(h=>
   (h.calle+' '+h.numero+' '+(h.nombre||'')).toLocaleLowerCase('es').includes(term))
   .map(h=>{
    const id=Number(h.casaId),special=bulkExceptions.has(id),amount=bulkAmount(id),
     paid=bulkPaid.get(id)||0;
    return '<tr'+(special?' class="has-exception"':'')+'><td>'+esc(h.calle+' '+h.numero)+'</td>'+
     '<td>'+(amount===null?'—':esc(fmt(amount/100)))+' <small>Abonado '+esc(fmt(paid/100))+'</small></td>'+
     '<td>'+(special
      ?'<input type="number" min="0" step="1" max="10000000" inputmode="numeric" data-bulk-amount="'+id+'" aria-label="Cuota excepcional de '+esc(h.calle+' '+h.numero)+'" value="'+esc(bulkExceptions.get(id))+'"> <button type="button" class="soft" data-bulk-remove="'+id+'">Quitar</button>'
      :'<button type="button" class="soft" data-bulk-add="'+id+'"'+(bulkBase()===null?' disabled':'')+'>Generar excepción</button>')+
     '</td></tr>';
   }).join('')||'<tr><td colspan="3">No hay viviendas que coincidan con la búsqueda.</td></tr>';
  bulkSummary();
 }
 function closeBulk(){
  if(bulkSaving||bulkOpening)return;
  bulkModal.hidden=true;
  bulkProjectId=null;bulkOriginalSnapshot=null;bulkPreviousFocus?.focus();bulkPreviousFocus=null;
 }
 async function openBulk(){
  if(bulkOpening||bulkSaving)return;
  if(activeConcept!=='EXTRAORDINARIO'||!activeProyectoId){notice('Selecciona un proyecto extraordinario.');return;}
  bulkOpening=true;
  const originalId=Number(activeProyectoId),button=$('financeProjectRulesEdit');
  bulkPreviousFocus=button;
  button.disabled=true;
  try{
   // La vista del historial individual y este editor parten de la MISMA lectura fresca.
   const updated=await load();
   if(!updated)throw Error('No se pudo consultar el estado actual de cuotas. Actualiza e inténtalo de nuevo.');
   if(Number(activeProyectoId)!==originalId||activeConcept!=='EXTRAORDINARIO')
    throw Error('El proyecto seleccionado cambió. Vuelve a abrir sus importes.');
   const project=(data?.proyectosExtraordinarios||[]).find(p=>Number(p.id)===originalId);
   const houses=bulkHouses(),cargos=project?.viviendasDetalle||[];
   if(!project||houses.length!==231||cargos.length!==231||
      new Set(cargos.map(c=>Number(c.casaId))).size!==231)
    throw Error('El proyecto y el padrón deben contener los mismos 231 cargos. No se cambiarán importes.');
   const amount=bulkCents(project.cuotaBase);
   if(amount===null)throw Error('La cuota general del proyecto no es válida. Revisa su configuración.');
   bulkExceptions=new Map();bulkPaid=new Map();
   for(const row of cargos){
    const id=Number(row.casaId),value=bulkCents(row.montoCuota),paid=Math.round(Number(row.montoPagado||0)*100);
    if(value===null||!Number.isSafeInteger(paid)||paid<0)
     throw Error('Los datos de cuota o aportaciones contienen un importe inválido.');
    bulkPaid.set(id,paid);
    if(value!==amount)bulkExceptions.set(id,(value/100).toFixed(0));
   }
   bulkProjectId=originalId;bulkProjectName=project.nombre;
   bulkOriginalSnapshot={cuotaBase:amount/100,
    cargos:cargos.map(c=>({casaId:Number(c.casaId),monto:Number(c.montoCuota)}))};
   $('financeBulkBase').value=(amount/100).toFixed(0);
   $('financeBulkSearch').value='';
   $('financeBulkTitle').textContent='Modificar metas de '+project.nombre;
   $('financeBulkStatus').textContent='';
   bulkModal.hidden=false;bulkRender();$('financeBulkClose').focus();
  }catch(e){notice(e.message);}
  finally{
   bulkOpening=false;
   button.disabled=!(data?.proyectosExtraordinarios||[]).some(p=>Number(p.id)===Number(activeProyectoId));
  }
 }
 $('financeProjectRulesEdit').addEventListener('click',()=>void openBulk());
 $('financeBulkClose').addEventListener('click',closeBulk);
 $('financeBulkCancel').addEventListener('click',closeBulk);
 bulkModal.addEventListener('click',e=>{if(e.target===bulkModal)closeBulk();});
 document.addEventListener('keydown',e=>{
  if(bulkModal.hidden||bulkSaving||bulkOpening)return;
  if(e.key==='Escape'){e.preventDefault();closeBulk();return;}
  if(e.key!=='Tab')return;
  const focusable=[...bulkModal.querySelectorAll('button:not([disabled]),input:not([disabled])')]
   .filter(el=>el.getClientRects().length&&el.offsetParent!==null);
  const first=focusable[0],last=focusable[focusable.length-1];
  if(!first)return;
  if(!bulkModal.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)){
   e.preventDefault();(e.shiftKey?last:first).focus();
  }else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 $('financeBulkSearch').addEventListener('input',bulkRender);
 $('financeBulkBase').addEventListener('input',bulkRender);
 $('financeBulkRows').addEventListener('click',e=>{
  if(bulkSaving)return;
  const add=e.target.closest('[data-bulk-add]'),remove=e.target.closest('[data-bulk-remove]');
  if(add){
   const id=Number(add.dataset.bulkAdd),base=bulkBase();
   if(base===null)return;
   bulkExceptions.set(id,(base/100).toFixed(0));
   bulkRender();
   $('financeBulkRows').querySelector('[data-bulk-amount="'+id+'"]')?.focus();
  }else if(remove){
   bulkExceptions.delete(Number(remove.dataset.bulkRemove));bulkRender();
  }
 });
 $('financeBulkRows').addEventListener('input',e=>{
  const input=e.target.closest('[data-bulk-amount]');
  if(!input||bulkSaving)return;
  bulkExceptions.set(Number(input.dataset.bulkAmount),input.value);
  const summary=bulkSummary(),id=Number(input.dataset.bulkAmount);
  const row=input.closest('tr');
  const amount=bulkAmount(id);
  const quota=row?.querySelector('td:nth-child(2)');
  if(quota)quota.innerHTML=(amount===null?'—':esc(fmt(amount/100)))+
   ' <small>Abonado '+esc(fmt((bulkPaid.get(id)||0)/100))+'</small>';
  if(summary)$('financeBulkStatus').textContent='';
 });
 $('financeBulkRows').addEventListener('change',e=>{
  const input=e.target.closest('[data-bulk-amount]');
  if(!input||bulkSaving)return;
  const amount=bulkCents(input.value);
  if(amount===null||!Number.isInteger(Number(input.value))){
   input.setCustomValidity('Ingresa un importe entre $0 y $10,000,000 en pesos enteros.');
   input.reportValidity();
   return;
  }
  input.setCustomValidity('');
  const id=Number(input.dataset.bulkAmount),base=bulkBase();
  if(amount===base)bulkExceptions.delete(id);
  else bulkExceptions.set(id,(amount/100).toFixed(0));
  bulkRender();
 });
 $('financeBulkApply').addEventListener('click',async()=>{
  if(bulkSaving||!bulkProjectId)return;
  const computed=bulkCompute();
  if(!computed){
   $('financeBulkStatus').textContent='Revisa la cuota general y los importes especiales.';
   return;
  }
  const houses=bulkHouses();
  for(const h of houses){
   const amount=bulkAmount(h.casaId),paid=bulkPaid.get(Number(h.casaId))||0;
   if(amount===null||amount<paid){
    $('financeBulkStatus').textContent='La cuota de '+h.calle+' '+h.numero+
     ' no puede ser menor a '+fmt(paid/100)+' ya aportados.';
    return;
   }
  }
  const projectId=bulkProjectId;
   const payload={cuotaBase:computed.base/100,excepciones:[...bulkExceptions].map(([casaId,value])=>({casaId,monto:bulkCents(value)/100})),snapshot:JSON.parse(JSON.stringify(bulkOriginalSnapshot))};
   if(!await financeAsk("save",'¿Guardar las cuotas de las 231 viviendas de «'+bulkProjectName+'»? La nueva meta será '+
   fmt(computed.total/100)+'. Los abonos anteriores y las modificaciones individuales se conservan con auditoría.'))return;
  bulkSaving=true;bulkSummary();$('financeBulkStatus').textContent='Guardando cuotas y actualizando la meta del proyecto…';
  try{
   const result=await request('/proyectos-extraordinarios/'+projectId+'/cuotas',payload,'PATCH');
   bulkSaving=false;closeBulk();
   const refreshed=await load();
   notice(refreshed?(result.message||'Cuotas del proyecto actualizadas')+' Meta: '+fmt(computed.total/100)+'.':
    'Se guardaron las cuotas pero no se pudo actualizar la pantalla. Recarga antes de intentar guardar de nuevo.','success');
  }catch(err){
   $('financeBulkStatus').textContent=err.message;
   notice(err.message);
  }finally{bulkSaving=false;bulkSummary();}
 });
 // Seguimiento bancario independiente de los totales contables.
 let pendingBankRows=[],bankSummaryBusy=false,bankSummaryReady=false,bankNeedsFinanceRefresh=false;
 const reviewDialog=$('financeBankReviewModal');
 let reviewId=null,reviewBusy=false,reviewEpoch=0;
 function pendingBankFor(h){
  if(activeConcept!=='MANTENIMIENTO'||Number(h.saldoPendiente)<=0)return [];
  return pendingBankRows.filter(p=>Number(p.casaId)===Number(h.casaId));
 }
 async function bankRequest(path,post=false,body={}){
  const response=await fetch(API+'/pagos/revision-admin'+path,{method:post?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,...(post?{'Content-Type':'application/json'}:{})},...(post?{body:JSON.stringify(body)}:{})});
  const json=await response.json().catch(()=>({}));
  if(!response.ok||!json.ok)throw Error(json.message||'No se pudo consultar el seguimiento bancario.');
  return json.data;
 }
 async function syncBankSummary(){
  if(bankSummaryBusy||window.MJSectionActive===false||document.hidden||!data)return;
  bankSummaryBusy=true;
  try{
   const rows=await bankRequest('');
   if(!Array.isArray(rows))throw Error('Respuesta inválida.');
   const before=JSON.stringify(pendingBankRows),after=JSON.stringify(rows);
   if(bankSummaryReady&&pendingBankRows.some(p=>!rows.some(q=>String(q.id)===String(p.id))))bankNeedsFinanceRefresh=true;
   pendingBankRows=rows;bankSummaryReady=true;
   if(bankNeedsFinanceRefresh&&!$('updateFinance').disabled&&!window.MJDialogs?.isOpen?.()&&!document.querySelector('.finance-pay-overlay:not([hidden]),#financeProjectRulesModal:not([hidden]),#financeProjectBulkModal:not([hidden])')){
    // Recargar datos, no la página; solo el servidor determina saldo y PAGADO.
    if(await load())bankNeedsFinanceRefresh=false;
   }else if(before!==after&&activeConcept==='MANTENIMIENTO')renderHouses();
  }catch(_){/* Conservar los últimos estados si la red falla. */}
  finally{bankSummaryBusy=false;}
 }
 let statsBusy=false;
 async function cargarIncidencias(){
  if(statsBusy)return;statsBusy=true;
  $('financeBankStatsText').textContent='Consultando incidencias registradas…';
  try{
   const s=await bankRequest('/estadisticas');
   $('financeBankStatsText').textContent=s.comprobantes+' comprobante(s) afectados · '+s.intentos+' intentos sin confirmar · '+s.enRevision+' siguen en revisión';
   $('financeBankStatsCauses').innerHTML=s.causas.map(c=>'<p><strong>'+esc(c.etiqueta)+'</strong> · '+Number(c.comprobantes)+' comprobante(s), '+Number(c.intentos)+' intentos</p>').join('')||'<p>Sin incidencias registradas desde la actualización.</p>';
  }catch(e){$('financeBankStatsText').textContent=e.message;}
  finally{statsBusy=false;}
 }
 $('financeBankStats').addEventListener('toggle',()=>{if($('financeBankStats').open)void cargarIncidencias();});
 $('financeBankStatsRefresh').addEventListener('click',()=>void cargarIncidencias());
 function bankReviewSteps(p){
  const v=p.verificacionBancaria||{},etapa=v.etapa||'RECIBIDO',c=v.cotejoAvisos||{},ok=p.estatus==='VALIDADO',failed=p.estatus==='RECHAZADO';
  const directo=v.metodoVinculo==='CONFIRMACION_ADMINISTRATIVA_DIRECTA';
  const reviewed=Boolean(v.fechaRevision)&&!['ERROR_BUZON','REINTENTO_OCR','REINTENTO_TITAN'].includes(etapa);
  const ocrState=etapa==='REINTENTO_OCR'?'En proceso':etapa==='DATOS_INCOMPLETOS'?'Requiere revisión':v.ocrReleido||ok?'Completado':'Comprobante guardado';
  const count=(n)=>Number.isFinite(Number(n))&&n!=null?String(Number(n)):'Sin resultado';
  const rows=[
   ['Comprobante recibido','Guardado · '+(p.reciboFolio||p.folioReporte||'')],
   ['Lectura OCR',ocrState],
   ['Consulta del buzón Titan',p.buzonConfigurado===false?'No configurado':etapa==='ERROR_BUZON'?'Error de conexión':reviewed?'Consultado':etapa==='REINTENTO_TITAN'?'En proceso':'Pendiente'],
   ['Remitente autorizado',reviewed?count(v.avisosAutenticados)+' aviso(s) autenticado(s)':'Pendiente'],
   ['Comparación bancaria',ok?(directo?'Confirmado directamente en banco':'Coincidencia confirmada'):c.filtroBloqueante?'Pendiente: '+({DESTINO:'cuenta destino',IMPORTE:'importe',FECHA:'fecha',IDENTIFICADOR:'identificador bancario'}[c.filtroBloqueante]||c.filtroBloqueante):etapa==='COINCIDENCIA_VERIFICADA'?'Coincidencia encontrada':'Pendiente de confirmación'],
   ['Aplicación del pago',ok?(directo?'Validado por Administración':'Validado por el banco'):failed?'No validado':'Todavía sin acreditar']
  ];
  $('financeBankReviewSteps').innerHTML=rows.map(([title,detail],i)=>'<li><strong>'+esc((i+1)+'. '+title)+'</strong><span>'+esc(detail)+'</span></li>').join('');
  $('financeBankReviewReason').textContent=p.buzonConfigurado===false&&!ok?'La validación bancaria está desactivada o falta configuración del buzón. '+(v.detalle||''):v.detalle||p.observacionesRevision||'Esperando diagnóstico de la conciliación bancaria.';
  const b=p.bitacoraValidacion||{};
  $('financeBankReviewIncidents').textContent=(p.causaActual&&!ok?'Motivo específico: '+p.causaActual.etiqueta+'. ':'')+'Incidencias registradas: '+Number(b.total||0)+(b.ultimoEn?' · Última incidencia: '+new Date(b.ultimoEn).toLocaleString('es-MX',{timeZone:'America/Mexico_City'}):'');
  const history=Array.isArray(p.incidenciasRecientes)?p.incidenciasRecientes:[];
  $('financeBankReviewHistory').hidden=!history.length;
  $('financeBankReviewHistoryRows').innerHTML=history.map(x=>'<li><strong>'+esc(x.etiqueta)+'</strong><span>'+esc(new Date(x.fecha).toLocaleString('es-MX',{timeZone:'America/Mexico_City'}))+' · '+esc(x.origen)+'</span></li>').join('');
  $('financeBankReviewMeta').textContent=fmt(p.monto)+' · '+(p.fechaOperacion||'')+' · '+(ok?'PAGADO / VALIDADO':failed?'FALLIDO':'EN REVISIÓN')+(v.fechaRevision?' · Última consulta: '+new Date(v.fechaRevision).toLocaleString('es-MX',{timeZone:'America/Mexico_City'}):'');
  $('financeBankReviewRetry').disabled=ok||failed||reviewBusy||p.buzonConfigurado===false;
  $('financeBankDirect').hidden=ok||failed;
  $('financeBankDirectSubmit').disabled=ok||failed||reviewBusy||!$('financeBankDirectChecked').checked;
 }
 async function refreshBankReview(post=false){
  if(!reviewDialog.open||!reviewId||reviewBusy)return;
  const id=reviewId,epoch=reviewEpoch;
  reviewBusy=true;$('financeBankReviewRetry').disabled=true;$('financeBankReviewSelect').disabled=true;
  try{
   if(post){$('financeBankReviewFeedback').textContent='Solicitando una nueva comprobación del archivo original…';const result=await bankRequest('/'+id+'/reintentar',true);if(epoch!==reviewEpoch)return;$('financeBankReviewFeedback').textContent=result.mensaje||'Reintento solicitado. El seguimiento se actualizará automáticamente.';}
   const p=await bankRequest('/'+id);
   if(epoch!==reviewEpoch||!reviewDialog.open)return;
   reviewBusy=false;bankReviewSteps(p);
   if(p.estatus!=='PENDIENTE_VALIDACION')void syncBankSummary();
  }catch(e){if(epoch===reviewEpoch){$('financeBankReviewFeedback').textContent=e.message;$('financeBankReviewRetry').disabled=false;}}
  finally{reviewBusy=false;$('financeBankReviewSelect').disabled=false;}
 }
 function resetDirectReview(){
  $('financeBankDirect').open=false;
  $('financeBankDirect').hidden=true;
  for(const id of ['financeBankDirectKey','financeBankDirectDate','financeBankDirectAmount','financeBankDirectReason','financeBankDirectStatus']){
   const el=$(id);if(id.endsWith('Status'))el.textContent='';else el.value='';
  }
  $('financeBankDirectChecked').checked=false;$('financeBankDirectSubmit').disabled=true;
 }
 $('financeBankDirectChecked').addEventListener('change',()=>{$('financeBankDirectSubmit').disabled=reviewBusy||!$('financeBankDirectChecked').checked;});
 $('financeBankDirectSubmit').addEventListener('click',async()=>{
  if(reviewBusy||!reviewId||!$('financeBankDirectChecked').checked)return;
  const id=reviewId,epoch=reviewEpoch;
  reviewBusy=true;$('financeBankDirectSubmit').disabled=true;$('financeBankReviewRetry').disabled=true;$('financeBankReviewSelect').disabled=true;
  try{
   $('financeBankDirectStatus').textContent='Acreditando el movimiento comprobado…';
   const confirmado=await bankRequest('/'+id+'/confirmar-directo',true,{claveRastreo:$('financeBankDirectKey').value,fechaOperacion:$('financeBankDirectDate').value,monto:$('financeBankDirectAmount').value,motivo:$('financeBankDirectReason').value,confirmadoEnBanco:true});
   if(epoch===reviewEpoch){$('financeBankReviewFeedback').textContent='Depósito confirmado por Administración. Recibo '+(confirmado.reciboFolio||'disponible en el historial')+'. Actualizando saldo…';}
   bankNeedsFinanceRefresh=true;void syncBankSummary();if($('financeBankStats').open)void cargarIncidencias();
  }catch(e){if(epoch===reviewEpoch)$('financeBankDirectStatus').textContent=e.message;}
  finally{reviewBusy=false;$('financeBankReviewSelect').disabled=false;if(epoch===reviewEpoch)void refreshBankReview();}
 });
 async function openBankReview(casaId){
  const rows=pendingBankRows.filter(p=>Number(p.casaId)===casaId);
  if(!rows.length)return;
  const h=data?.viviendas?.find(x=>Number(x.casaId)===casaId);
  $('financeBankReviewTitle').textContent='Validación bancaria · '+(h?h.calle+' '+h.numero:'Vivienda');
  $('financeBankReviewSelect').innerHTML=rows.map(p=>'<option value="'+esc(p.id)+'">'+esc(fmt(p.monto)+' · '+p.fechaOperacion+' · #'+p.id)+'</option>').join('');
  reviewId=String(rows[0].id);reviewEpoch++;resetDirectReview();$('financeBankReviewSteps').innerHTML='';$('financeBankReviewMeta').textContent='';$('financeBankReviewReason').textContent='Consultando diagnóstico…';$('financeBankReviewFeedback').textContent='';
  reviewDialog.showModal();await refreshBankReview();
 }
 $('financeBankReviewClose').addEventListener('click',()=>reviewDialog.close());
 reviewDialog.addEventListener('close',()=>{reviewId=null;reviewEpoch++;});
 $('financeBankReviewSelect').addEventListener('change',()=>{reviewId=$('financeBankReviewSelect').value;reviewEpoch++;resetDirectReview();$('financeBankReviewSteps').innerHTML='';$('financeBankReviewReason').textContent='Consultando diagnóstico…';$('financeBankReviewFeedback').textContent='';void refreshBankReview();});
 $('financeBankReviewRetry').addEventListener('click',()=>void refreshBankReview(true));
 setInterval(()=>{if(!document.hidden&&window.MJSectionActive!==false){void syncBankSummary();if(reviewDialog.open)void refreshBankReview();}},4000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void syncBankSummary();});
 let returnState=null;
 try{
  if(new URLSearchParams(location.search).get('from')==='zkteco'){
   const value=JSON.parse(sessionStorage.getItem('mj_analisis_return_v1')||'null');
   if(value&&Date.now()-Number(value.at)<30*60*1000)returnState=value;
   sessionStorage.removeItem('mj_analisis_return_v1');
  }
 }catch(_){}
 if(returnState){
  $('financeYear').value=String(returnState.year||$('financeYear').value);
  $('financeMonth').value=String(returnState.month||$('financeMonth').value);
  if(['MANTENIMIENTO','EXTRAORDINARIO','CASA_CLUB'].includes(returnState.concept))
   activeConcept=returnState.concept;
  const pid=Number(returnState.projectId);
  activeProyectoId=Number.isSafeInteger(pid)&&pid>0?pid:null;
 }
 await load();
 void syncBankSummary();
 if(returnState&&data){
  $('financeSearch').value=String(returnState.search||'').slice(0,160);
  $('financeStreet').value=String(returnState.street||'');
  $('financeStatus').value=String(returnState.status||'');
  $('financeRegistrationOrder').value=String(returnState.registration||'');
  $('financeLastPaidMonth').value=String(returnState.paidMonth||'');
  $('financeLastPaidYear').value=String(returnState.paidYear||$('financeLastPaidYear').value);
  if(returnState.sort&&['calle','numero','nombre','estatus','montoPagado','saldoPendiente','tags'].includes(returnState.sort.key))
   houseSort={key:returnState.sort.key,direction:returnState.sort.direction==='desc'?'desc':'asc'};
  selectedReceiptHouseId=Number(returnState.selectedHouse)||null;
  housePage=Math.max(1,Number(returnState.page)||1);
  renderHouses();
  notice('Se restauraron los filtros de Análisis de cuotas.','success');
 }
 // El contador consultado cada 20 s es memoria Node, NO una query SQL.
 // Respaldo cada 10 min si hay varias instancias en Hostinger.
 // Mantener las vistas de vuelta casi instantáneas; sincronizar importes
 // en segundo plano solo cuando el usuario realmente ve esta sección.
 window.addEventListener('mj:shell-activated',event=>{
  if(event.detail?.fromCache&&data)void refreshWhenChanged(true);
 });
 setInterval(()=>{if(window.MJSectionActive!==false)void refreshWhenChanged();},20000);
 document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){
   void refreshWhenChanged();
  }
 });
 window.addEventListener('storage',event=>{
  if(event.key!=='mj_casa_club_aprobacion_revision'||document.visibilityState==='hidden')return;
  void load();
 });
})();

