'use strict';
const crypto=require('node:crypto');
const {Op}=require('sequelize');
const db=require('../config/database');
const {Casa,Condomino,CondominoVivienda}=require('../models');
const {esViviendaVisible}=require('./viviendas-visibles.service');
const {domicilioDesdeCasa}=require('./vivienda-conmutador-correspondencia.service');
const agenda=require('./conmutador-padron.service');
const destino=require('./destinatario-recibo.service');
const campos=['destinatarioRecibo','propietario','telefono','correo','enRenta','inquilino','telefonoInquilino','correoInquilino'];
const fail=(status,message)=>Object.assign(new Error(message),{status});
const str=v=>String(v??'').trim();
function ficha(casa,personas=[]){
 const matches=personas.filter(p=>str(p.nombreCompleto)===str(casa.nombre)&&str(casa.nombre));
 const owner=matches.length===1?matches[0]:(casa.nombre==null&&personas.length===1?personas[0]:null);
 const result={id:Number(casa.id),calle:str(casa.calleCorrecta||casa.calle),numero:str(casa.numero),
   propietario:str(casa.nombre ?? owner?.nombreCompleto),telefono:str(casa.telefono ?? owner?.telefono),correo:str(casa.correo ?? owner?.correo),
   destinatarioRecibo:destino.tipo(casa),enRenta:!!casa.enRenta,inquilino:casa.enRenta?str(casa.inquilinoNombre):'',telefonoInquilino:casa.enRenta?str(casa.inquilinoTelefono):'',correoInquilino:casa.enRenta?str(casa.inquilinoCorreo):'',
   fechaRegistro:owner?.fechaRegistro||null,activo:!!owner||!!str(casa.nombre),residenteId:owner?.id||null};
 result.version=crypto.createHash('sha256').update(JSON.stringify([result.id,result.calle,result.numero,...campos.map(k=>result[k]),result.residenteId])).digest('hex');
 return result;
}
async function listar(){
 const casas=await Casa.findAll({attributes:['id','calle','calleCorrecta','numero','nombre','telefono','correo','enRenta','inquilinoNombre','inquilinoTelefono','inquilinoCorreo','destinatarioRecibo'],
 include:[{model:Condomino,as:'condominos',through:{attributes:[],where:{activo:true}},where:{activo:true},required:false,attributes:['id','nombreCompleto','telefono','correo','fechaRegistro']}],order:[['calleCorrecta','ASC'],['numero','ASC']]});
 return casas.filter(esViviendaVisible).map(c=>ficha(c,c.condominos||[]));
}
function validarFila(row,i){
 const label='Fila '+(i+2)+': ';
 if(!row||typeof row!=='object'||!Number.isSafeInteger(row.id)||row.id<1||typeof row.version!=='string'||!/^[a-f0-9]{64}$/.test(row.version))throw fail(400,label+'ID o versión inválidos. Descarga nuevamente el Excel.');
 function t(k,max){if(typeof row[k]!=='string'||row[k].length>max||/[\u0000-\u001f\u007f]/.test(row[k]))throw fail(400,label+'campo '+k+' inválido');return row[k].trim();}
 const calle=t('calle',100),numero=t('numero',20),propietario=t('propietario',150),correo=t('correo',150),telefono=t('telefono',25),inquilino=t('inquilino',150),telefonoInquilino=t('telefonoInquilino',25),correoInquilino=t('correoInquilino',150);
 if(!calle||!numero||typeof row.enRenta!=='boolean')throw fail(400,label+'domicilio o estado de renta inválidos');
 if(!row.enRenta&&(inquilino||telefonoInquilino||correoInquilino))throw fail(400,label+'si En renta es No, deja los datos del inquilino vacíos o N/A');
 const destinatarioRecibo=row.destinatarioRecibo??(row.enRenta?'INQUILINO':'PROPIETARIO');
 if(!['PROPIETARIO','INQUILINO'].includes(destinatarioRecibo)||(!row.enRenta&&destinatarioRecibo!=='PROPIETARIO'))throw fail(400,label+'destinatario de recibos inválido');
 return {id:row.id,version:row.version,calle,numero,propietario,telefono,correo,enRenta:row.enRenta,inquilino,telefonoInquilino,correoInquilino,destinatarioRecibo};
}
function validarLote(body){
 if(!body||!Array.isArray(body.filas)||body.filas.length<1||body.filas.length>500||typeof body.confirmar!=='boolean')throw fail(400,'Envía entre 1 y 500 viviendas y el indicador de confirmación.');
 const filas=body.filas.map(validarFila),ids=new Set();
 for(const r of filas){if(ids.has(r.id))throw fail(400,'ID de vivienda duplicado: '+r.id);ids.add(r.id);}
 return filas.sort((a,b)=>a.id-b.id);
}
function validarCambios(row,current){
 for(const k of ['telefono','telefonoInquilino'])if(row[k]!==current[k]&&row[k]&&agenda.telefonoContactoValido(row[k])===null)throw fail(400,'Teléfono inválido en '+row.calle+' '+row.numero);
 for(const k of ['correo','correoInquilino'])if(row[k]!==current[k]&&row[k]&&!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(row[k]))throw fail(400,(k==='correo'?'Correo del propietario':'Correo del inquilino')+' inválido en '+row.calle+' '+row.numero);
}
async function actualizar(body,actor){
 if(!['ADMINISTRADOR','SUPER_ADMIN'].includes(actor?.rol))throw fail(403,'Solo Administración');
 const filas=validarLote(body);
 // El DDL de la agenda se prepara fuera de la transacción, para no provocar commit implícito.
 if(body.confirmar)await Promise.all([agenda.asegurarContactosAdministrados(),agenda.asegurarNombresConmutador()]);
 return db.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
 const options={transaction,lock:transaction.LOCK.UPDATE};
 const casas=await Casa.findAll({where:{id:{[Op.in]:filas.map(r=>r.id)}},order:[['id','ASC']],...options});
 const porId=new Map(casas.map(c=>[Number(c.id),c]));
 const cambios=[],planes=[];
 for(const row of filas){
  const casa=porId.get(row.id);
  if(!casa||!esViviendaVisible(casa))throw fail(404,'Vivienda no disponible: '+row.id);
  const links=await CondominoVivienda.findAll({where:{viviendaId:row.id,activo:true},...options});
  const personas=links.length?await Condomino.findAll({where:{id:{[Op.in]:links.map(l=>l.condominoId)},activo:true},...options}):[];
  const current=ficha(casa,personas);
  if(row.calle!==current.calle||row.numero!==current.numero||row.version!==current.version)throw fail(409,'La vivienda '+current.calle+' '+current.numero+' cambió desde la descarga. Descarga nuevamente antes de importar.');
  validarCambios(row,current);
  const keys=campos.filter(k=>row[k]!==current[k]);
  if(!keys.length)continue;
  const fields={};
  const mapping={destinatarioRecibo:'destinatarioRecibo',propietario:'nombre',telefono:'telefono',correo:'correo',enRenta:'enRenta',inquilino:'inquilinoNombre',telefonoInquilino:'inquilinoTelefono',correoInquilino:'inquilinoCorreo'};
  for(const k of keys)fields[mapping[k]]=k==='enRenta'?row[k]:['propietario','telefono','correo'].includes(k)?row[k]:row[k]||null;
  if(!row.enRenta){fields.inquilinoNombre=null;fields.inquilinoTelefono=null;fields.inquilinoCorreo=null;fields.destinatarioRecibo=null;}
  if(row.enRenta&&!current.enRenta)fields.destinatarioRecibo=row.destinatarioRecibo;
  const owner=personas.find(p=>Number(p.id)===Number(current.residenteId));
  // No cambiar la identidad de una persona compartida con otra vivienda.
  const ownerKeys=keys.filter(k=>['propietario','telefono','correo'].includes(k));
  let personFields=null;
  if(owner&&ownerKeys.length){
   const memberships=await CondominoVivienda.findAll({where:{condominoId:owner.id,activo:true},...options});
   if(memberships.length===1&&row.propietario){
    personFields={};
    const m={propietario:'nombreCompleto',telefono:'telefono',correo:'correo'};
    for(const k of ownerKeys)personFields[m[k]]=row[k]||null;
    if(keys.includes('propietario')&&personas.some(p=>p.id!==owner.id&&str(p.nombreCompleto).toLowerCase()===row.propietario.toLowerCase()))throw fail(409,'Ya existe otro propietario con ese nombre en '+row.calle+' '+row.numero);
   }
  }
  const domicilio=domicilioDesdeCasa(casa);
  if(domicilio&&ownerKeys.some(k=>['propietario','telefono'].includes(k))){
    const unica=await agenda.casaDeDomicilioConmutador(domicilio,transaction);
    if(!unica||Number(unica.id)!==row.id)throw fail(409,'No hay correspondencia única con la agenda en '+row.calle+' '+row.numero);
  }
  cambios.push({id:row.id,calle:row.calle,numero:row.numero,campos:keys.map(k=>({campo:k,antes:current[k],despues:row[k]}))});
  planes.push({casa,row,keys,fields,owner,personFields,domicilio});
 }
 if(body.confirmar){
  for(const p of planes){
   if(p.domicilio&&p.keys.includes('telefono')){
     const saved=await agenda.obtenerContactosAdministrados(p.domicilio,transaction);
     const anteriores=saved===null?await agenda.buscarTelefonosConmutador(p.domicilio):saved;
     const primary=agenda.telefonoContactoValido(p.row.telefono)||'';
     const extras=[...new Set(anteriores.slice(1).map(agenda.telefonoNacionalCompartido).filter(t=>t&&t!==primary))].slice(0,3);
     await agenda.guardarContactosAdministrados(p.domicilio,[primary,...extras],actor.usuarioId,transaction,true);
   }
   if(p.domicilio&&p.keys.includes('propietario'))await agenda.guardarNombreConmutador(p.domicilio,p.row.propietario,actor.usuarioId,transaction);
   await p.casa.update(p.fields,{transaction});
   if(p.personFields)await p.owner.update({...p.personFields,actualizadoEn:new Date()},{transaction});
  }
 }
 return {revisadas:filas.length,modificadas:cambios.length,cambios,guardado:body.confirmar};
 });
}
module.exports={ficha,validarFila,validarLote,validarCambios,listar,actualizar};
