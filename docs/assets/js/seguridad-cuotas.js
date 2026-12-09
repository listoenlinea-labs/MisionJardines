(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const status=el('segCuotasStatus');
  if(!status)return;
  const API=(window.MJ_API_URL||'https://api-misionjardines.listoenlinea.host/api').replace(/\/$/,'');
  const token=localStorage.getItem('misionJardinesToken')||sessionStorage.getItem('misionJardinesToken');
  const cmp=(a,b)=>String(a).localeCompare(String(b),'es-MX',{numeric:true,sensitivity:'base'});
  const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/^(?:avenida|avda|av)\s+/,'');
  const exterior=new Set(['guadalajara','atotonilco','valle de mexico','exterior']);
  const group=v=>exterior.has(normal(v.calle))?'Exterior':v.calle;
  const states={AL_CORRIENTE:['Al corriente','paid'],DEUDOR:['Deudor','due'],SIN_DATOS:['Sin historial','unknown']};
  const dialog=el('segCuotasDialog');
  let rows=[],active='',sequence=0,selected=null,returnFocus=null;
  const button=(text)=>{const b=document.createElement('button');b.type='button';b.textContent=text;return b;};
  function render(){
    const streets=[...new Set(rows.map(group))].sort(cmp);
    if(!streets.includes(active))active=streets[0]||'';
    const tabs=el('segCuotasStreets'),grid=el('segCuotasRows');
    tabs.textContent='';grid.textContent='';
    grid.classList.toggle('seg-home-exterior',active==='Exterior');
    for(const street of streets){
      const b=button(street);
      b.setAttribute('aria-pressed',String(street===active));
      b.addEventListener('click',()=>{active=street;render();[...tabs.children].find(x=>x.textContent===street)?.focus();});
      tabs.appendChild(b);
    }
    const houses=rows.filter(v=>group(v)===active).sort((a,b)=>cmp(a.numero,b.numero)||cmp(a.calle,b.calle));
    el('segCuotasStreetTitle').textContent=active||'Sin viviendas';
    el('segCuotasHouseCount').textContent=houses.length+' '+(houses.length===1?'domicilio':'domicilios');
    for(const v of houses){
      const b=button('');
      b.setAttribute('aria-label',v.calle+' '+v.numero);
      if(active==='Exterior'){const small=document.createElement('small');small.textContent=v.calle;b.appendChild(small);}
      const number=document.createElement('span');number.textContent=v.numero;b.appendChild(number);
      b.addEventListener('click',()=>show(v,b));
      grid.appendChild(b);
    }
  }
  function show(v,trigger){
    selected=v;returnFocus=trigger;
    el('segCuotasDetailStreet').textContent=v.calle;
    el('segCuotasDetailNumber').textContent=v.numero;
    const state=states[v.estado]||['Sin historial','unknown'];
    const pill=el('segCuotasDetailState');pill.textContent=state[0];pill.className='seg-detail-pill '+state[1];
    // El servidor omite ambos campos para el rol Seguridad.
    for(const [key,rowId,valueId,fallback] of [
      ['ultimaFechaPago','segCuotasDetailDateRow','segCuotasDetailDate','Sin fecha'],
      ['ultimoMesPagado','segCuotasDetailMonthRow','segCuotasDetailMonth','Sin registro']
    ]){
      const visible=Object.prototype.hasOwnProperty.call(v,key);
      el(rowId).hidden=!visible;el(valueId).textContent=visible?(v[key]||fallback):'';
    }
    el('segCuotasDetailError').textContent='';
    el('segCuotasManageRed').disabled=!Number(v.casaId);
    dialog.showModal();
    el('segCuotasClose').focus();
  }
  async function refresh(){
    const current=++sequence;
    status.textContent='Consultando estado de cuotas…';
    el('segCuotasRefresh').disabled=true;
    try{
      const response=await fetch(API+'/seguridad-cuotas/cuotas-viviendas?vista=selector',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
      const json=await response.json().catch(()=>({}));
      if(current!==sequence)return;
      if(!response.ok||!json.ok||!Array.isArray(json.viviendas))throw Error(json.message||'No fue posible consultar el padrón');
      if(json.viviendas.length!==Number(json.total))throw Error('El padrón está incompleto. Actualiza el sistema y vuelve a intentar.');
      rows=json.viviendas;render();
      status.textContent=rows.length+' viviendas · '+json.periodo;
    }catch(e){
      if(current!==sequence)return;
      rows=[];render();status.textContent=e.message;
    }finally{if(current===sequence)el('segCuotasRefresh').disabled=false;}
  }
  el('segCuotasRefresh').addEventListener('click',refresh);
  el('segCuotasClose').addEventListener('click',()=>dialog.close());
  el('segCuotasCloseIcon').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{if(returnFocus&&returnFocus.isConnected)returnFocus.focus();});
  el('segCuotasManageRed').addEventListener('click',async()=>{
    const v=selected,b=el('segCuotasManageRed');
    if(!v||b.disabled)return;
    b.disabled=true;
    try{
      const red=window.MJSeguridadRojas;
      if(!red)throw Error('No se pudo cargar la gestión de tarjetas.');
      await red.actualizar();
      await red.mostrar(v.casaId);
      dialog.close();
    }catch(e){el('segCuotasDetailError').textContent=e.message;}
    finally{b.disabled=false;}
  });
  refresh();
})();
