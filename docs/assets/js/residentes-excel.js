(() => {
'use strict';
const $=id=>document.getElementById(id), editor=$('padronEdit'),preview=$('padronPreview');
const headers=['ID vivienda','Calle','Número','Propietario','Teléfono propietario','Correo propietario','En renta','Inquilino','Teléfono inquilino','Correo inquilino','Destinatario de recibos','Fecha de registro','Estado','Versión (no modificar)'];
const labels={destinatarioRecibo:'Destinatario de recibos',propietario:'Propietario',telefono:'Teléfono propietario',correo:'Correo propietario',correoInquilino:'Correo inquilino',enRenta:'En renta',inquilino:'Inquilino',telefonoInquilino:'Teléfono inquilino'};
let editing=null, pending=null,busy=false;
function workbook(){if(!window.ExcelJS?.Workbook)throw Error('No se cargó Excel. Actualiza la página.');return new ExcelJS.Workbook();}
async function exportar(rows){
 if(!rows.length)throw Error('No hay viviendas para exportar.');
 const wb=workbook(), ws=wb.addWorksheet('Residentes',{views:[{state:'frozen',ySplit:1}]});
 ws.columns=headers.map((header,i)=>({header,width:[13,24,12,34,24,36,13,34,24,36,23,20,15,23][i],style:{numFmt:'@'}}));
 ws.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF315A45'}};
 for(const r of rows){const row=ws.addRow([String(r.id),r.calle,String(r.numero),r.propietario,r.telefono,r.correo,r.enRenta?'Sí':'No',r.enRenta?r.inquilino:'N/A',r.enRenta?r.telefonoInquilino:'N/A',r.enRenta?(r.correoInquilino||''):'N/A',r.destinatarioRecibo==='INQUILINO'?'Inquilino':'Propietario',r.fechaRegistro?formatDate(r.fechaRegistro):'',r.activo?'Activo':'Sin registrar',r.version||'']);row.eachCell({includeEmpty:true},c=>{c.numFmt='@';});row.alignment={vertical:'middle'};}
 ws.autoFilter={from:'A1',to:'M'+ws.rowCount};ws.getColumn(14).hidden=true;
 ws.dataValidations.add('G2:G'+ws.rowCount,{type:'list',allowBlank:false,formulae:['"Sí,No"'],showErrorMessage:true,error:'Selecciona Sí o No.'});
 ws.dataValidations.add('K2:K'+ws.rowCount,{type:'list',allowBlank:false,formulae:['"Propietario,Inquilino"'],showErrorMessage:true,error:'Selecciona Propietario o Inquilino.'});
 const info=wb.addWorksheet('Instrucciones');info.getColumn(1).width=115;
 ['Edita únicamente propietario, teléfono y correo del propietario, En renta, nombre, teléfono y correo del inquilino y destinatario de recibos. Si En renta es No, el destinatario debe ser Propietario.','No cambies ID vivienda, calle, número ni la columna oculta de versión. Fecha y estado son informativos.','Para finalizar renta: indica No y borra los datos del inquilino o escribe N/A.','Una fila por vivienda. Las filas eliminadas del Excel no eliminan viviendas.','Los campos editables vacíos se guardan vacíos; valida la vista previa antes de confirmar.','Si alguien cambió la vivienda desde la descarga, descarga una nueva copia. No compartas el archivo fuera de Administración.'].forEach(t=>info.addRow([t]));
 const blob=new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download='Mision-Jardines-Residentes-'+new Date().toISOString().slice(0,10)+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function scalar(cell,row){const v=cell.value;if(v==null)return '';if(typeof v==='string'||typeof v==='number')return String(v).trim();throw Error('Fila '+row+': no se admiten fórmulas, enlaces ni valores especiales en los campos editables.');}
async function leer(file){
 if(!file||!/\.xlsx$/i.test(file.name)||file.size>2*1024*1024)throw Error('Selecciona un Excel .xlsx de máximo 2 MB.');
 // Inspección de tamaño descomprimido en el directorio central del ZIP antes de ExcelJS.
 const buffer=await file.arrayBuffer(),v=new DataView(buffer);let e=-1;
 for(let i=v.byteLength-22;i>=Math.max(0,v.byteLength-65557);i--){if(v.getUint32(i,true)===0x06054b50){e=i;break;}}
 if(e<0)throw Error('Archivo Excel inválido.');
 const count=v.getUint16(e+10,true);if(v.getUint16(e+4,true)!==0||v.getUint16(e+6,true)!==0)throw Error('Archivo Excel inválido.');let offset=v.getUint32(e+16,true), total=0;
 if(count>200||count<1)throw Error('Archivo Excel demasiado complejo.');
 for(let i=0;i<count;i++){if(offset+46>v.byteLength||v.getUint32(offset,true)!==0x02014b50)throw Error('Archivo Excel inválido.');total+=v.getUint32(offset+24,true);if(total>20*1024*1024)throw Error('Archivo Excel demasiado grande al descomprimir.');offset+=46+v.getUint16(offset+28,true)+v.getUint16(offset+30,true)+v.getUint16(offset+32,true);}
 const wb=workbook();await wb.xlsx.load(buffer);const ws=wb.getWorksheet('Residentes');
 if(!ws||ws.rowCount>501||ws.columnCount>30)throw Error('Usa el archivo exportado, con un máximo de 500 viviendas.');
 if(headers.some((h,i)=>scalar(ws.getRow(1).getCell(i+1),1)!==h))throw Error('Descarga un Excel nuevo con ambas columnas de correo. No modifiques sus encabezados.');
 const rows=[];
 for(let n=2;n<=ws.rowCount;n++){const row=ws.getRow(n);if(!row.hasValues)continue;const val=i=>scalar(row.getCell(i),n);
 const rental=val(7).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(!['si','no'].includes(rental))throw Error('Fila '+n+': En renta debe ser Sí o No.');
 const na=s=>/^n\/a$/i.test(s)?'':s;
 rows.push({id:Number(val(1)),calle:val(2),numero:val(3),propietario:val(4),telefono:val(5),enRenta:rental==='si',inquilino:na(val(8)),telefonoInquilino:na(val(9)),correoInquilino:na(val(10)),correo:val(6),destinatarioRecibo:val(11).toUpperCase(),version:val(14)});
 }
 if(!rows.length)throw Error('El Excel no contiene viviendas.');return rows;
}
function showValue(value){return typeof value==='boolean'?(value?'Sí':'No'):value||'Vacío';}
function addChange(parent,c){const div=document.createElement('div');div.style.padding='10px 0';div.style.borderBottom='1px solid #e0e5eb';const title=document.createElement('strong');title.textContent=c.calle+' '+c.numero;div.append(title);for(const change of c.campos){const p=document.createElement('p');p.style.margin='5px 0';p.textContent=labels[change.campo]+': '+showValue(change.antes)+' → '+showValue(change.despues);div.append(p);}parent.append(div);}
async function enviar(filas,confirmar){return (await api('/casas/padron/fichas',{method:'POST',body:JSON.stringify({filas,confirmar})})).data;}
async function preparar(file){if(busy)return;busy=true;pending=null;$('previewRows').replaceChildren();$('previewError').textContent='';$('previewSummary').textContent='Validando archivo…';$('previewSave').disabled=true;preview.showModal();try{const rows=await leer(file),result=await enviar(rows,false);pending=rows;$('previewSummary').textContent=result.revisadas+' viviendas revisadas · '+result.modificadas+' con cambios. No se ha guardado nada.';for(const c of result.cambios)addChange($('previewRows'),c);$('previewSave').disabled=!result.modificadas;}catch(e){$('previewSummary').textContent='No se aplicaron cambios.';$('previewError').textContent=e.message;}finally{busy=false;}}
function closePreview(){if(!busy){pending=null;preview.close();}}
$('previewClose').onclick=closePreview;$('previewCancel').onclick=closePreview;preview.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
$('previewSave').onclick=async()=>{if(busy||!pending)return;busy=true;$('previewSave').disabled=true;$('previewError').textContent='';try{const d=await enviar(pending,true);pending=null;preview.close();await loadResidents(true);toast(d.modificadas+' viviendas actualizadas.');}catch(e){$('previewError').textContent=e.message;$('previewSave').disabled=false;}finally{busy=false;}};
$('importResidents').onclick=()=>{if(canManage&&!busy)$('residentExcelFile').click();};$('residentExcelFile').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file&&canManage)preparar(file);};
function toggle(){const on=$('peRental').value==='si';$('peRecipient').disabled=!on;if(!on)$('peRecipient').value='PROPIETARIO';$('peTenantLabel').hidden=!on;$('peTenantPhoneLabel').hidden=!on;$('peTenantEmailLabel').hidden=!on;}
$('peRental').onchange=()=>{$('peRecipient').value=$('peRental').value==='si'?'INQUILINO':'PROPIETARIO';toggle();};
function editar(row){if(!row||!canManage||busy)return;editing=row;$('padronEditTitle').textContent='Editar · '+row.calle+' '+row.numero;$('peOwner').value=row.propietario;$('pePhone').value=row.telefono;$('peEmail').value=row.correo;$('peRental').value=row.enRenta?'si':'no';$('peRecipient').value=row.enRenta?(row.destinatarioRecibo||'INQUILINO'):'PROPIETARIO';$('peTenant').value=row.inquilino;$('peTenantPhone').value=row.telefonoInquilino;$('peTenantEmail').value=row.correoInquilino||'';$('peError').textContent='';toggle();editor.showModal();}
function closeEdit(){if(!busy)editor.close();}$('padronEditClose').onclick=closeEdit;$('padronEditCancel').onclick=closeEdit;editor.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
$('padronEditForm').onsubmit=async e=>{e.preventDefault();if(busy||!editing)return;const enRenta=$('peRental').value==='si',row={...editing,propietario:$('peOwner').value.trim(),telefono:$('pePhone').value.trim(),correo:$('peEmail').value.trim(),enRenta,inquilino:enRenta?$('peTenant').value.trim():'',telefonoInquilino:enRenta?$('peTenantPhone').value.trim():'',correoInquilino:enRenta?$('peTenantEmail').value.trim():'',destinatarioRecibo:enRenta?$('peRecipient').value:'PROPIETARIO'};busy=true;$('peSave').disabled=true;$('peError').textContent='';try{await enviar([row],true);editor.close();await loadResidents(true);toast('Vivienda actualizada.');}catch(e){$('peError').textContent=e.message;}finally{busy=false;$('peSave').disabled=false;}};
window.MJPadronExcel={exportar,editar};
})();