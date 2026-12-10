'use strict';
const {fechaMexico}=require('./vigencia-calculo');
const {fechaDesdeCuotas}=require('./cuotas-mantenimiento-calculo');
const ANTES='2026-12-10', DESPUES='2026-12-11';
// La excepción no es una reactivación ni una repetición de pagos.
function candidato({tag,cuotas,actual}){
 return Boolean(tag && tag.enControlador && !tag.bloqueado && !tag.fechaFinOriginal &&
   fechaDesdeCuotas(cuotas)===ANTES && tag.fechaFin===ANTES &&
   actual?.fechaFinal===ANTES && String(actual.pin)===String(tag.pinDispositivo) &&
   actual.autorizaciones && actual.autorizaciones!=='[]');
}
function ventana(hoy){return hoy===ANTES||hoy===DESPUES;}
async function ejecutar({aplicar=false,env=process.env,now=()=>new Date()}={}){
 if(!ventana(fechaMexico(now())))throw new Error('Prórroga cerrada: solo 10 y 11 de diciembre 2026.');
 if(aplicar && env.ZKTECO_DRY_RUN!=='false')throw new Error('La escritura requiere ZKTECO_DRY_RUN=false.');
 const db=require('../config/database');
 const Casa=require('../models/Casa'), Cuota=require('../models/Cuota'), Tags=require('../models/ZkTarjeta');
 const Eventos=require('../models/PagoAccesoC3');
 const {Op}=require('sequelize');
 const direct=require('./zkteco-direct.service');
 const padron=await require('./cargos-extraordinarios.service').padronOficial();
 const candidatos=await Tags.findAll({where:{casaId:{[Op.in]:padron.map(c=>c.id)},enControlador:true,bloqueado:false,fechaFin:ANTES,fechaFinOriginal:null},attributes:['id','casaId'],order:[['casaId','ASC'],['id','ASC']]});
 const resumen={modo:aplicar?'APLICAR':'SIMULACION',evaluados:0,elegibles:0,actualizados:0,omitidos:0,errores:0};
 for(const t of candidatos){
  if(!ventana(fechaMexico(now())))throw new Error('Terminó la ventana autorizada.');
  resumen.evaluados++;
  try{
   const estado=await db.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
    const casa=await Casa.findByPk(t.casaId,{transaction,lock:transaction.LOCK.UPDATE});
    if(!casa)return 'omitidos';
    const tag=await Tags.findByPk(t.id,{transaction,lock:transaction.LOCK.UPDATE});
    if(!tag||Number(tag.casaId)!==Number(casa.id)||tag.bloqueado||tag.fechaFinOriginal||tag.fechaFin!==ANTES||!tag.enControlador)return 'omitidos';
    // Evita interferir con un intento de pago ya preparado o pendiente.
    if(await Eventos.findOne({where:{casaId:casa.id,estado:{[Op.notIn]:['COMPLETADO','SIN_TAGS','ANULADO']}},transaction}))return 'omitidos';
    const cuotas=await Cuota.findAll({where:{casaId:casa.id},transaction});
    if(fechaDesdeCuotas(cuotas)!==ANTES)return 'omitidos';
    const actual=await direct.readUserValidity(tag.numeroTarjeta);
    if(!candidato({tag,cuotas,actual}))return 'omitidos';
    if(!aplicar)return 'elegibles';
    if(!ventana(fechaMexico(now())))throw new Error('Terminó la ventana autorizada.');
    await direct.writeUserValidity(tag.numeroTarjeta,null,DESPUES,{mode:'DIRECT',expectedEnd:ANTES,expectedPin:actual.pin});
    const verificado=await direct.readUserValidity(tag.numeroTarjeta);
    if(verificado.fechaFinal!==DESPUES||verificado.pin!==actual.pin||verificado.autorizaciones!==actual.autorizaciones)throw new Error('No se verificó la prórroga física.');
    await tag.update({fechaFin:DESPUES,ultimaLectura:now()},{transaction});
    return 'actualizados';
   });
   resumen[estado]++;
   if(estado==='actualizados')resumen.elegibles++;
   console.log('[prórroga diciembre] vivienda',t.casaId,'TAG id',t.id,estado);
  }catch(e){resumen.errores++;console.error('[prórroga diciembre] vivienda',t.casaId,'TAG id',t.id,'requiere revisión:',e.message);}
 }
 return resumen;
}
module.exports={candidato,ventana,ejecutar};
