'use strict';
const ZONA='America/Mexico_City';
const INTERVALO=5*60*1000;
const formato=new Intl.DateTimeFormat('en-GB',{timeZone:ZONA,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function reloj(ahora){
 const p=Object.fromEntries(formato.formatToParts(ahora).map(({type,value})=>[type,value]));
 return {dia:p.year+'-'+p.month+'-'+p.day,hora:Number(p.hour),minuto:Number(p.minute)};
}
function ventana(ahora){
 const {hora}=reloj(ahora);
 // El plazo existente termina al finalizar el día límite (23:59).
 // Nunca se envía de madrugada; comenzar a las 20:00 deja casi 4 horas.
 return hora>=20&&hora<=23;
}
function elegible(row,ahora,plazoEfectivo,emailValido){
 return Boolean(row&&row.estatus==='PENDIENTE'&&!row.pagado&&row.fechaBloqueada===row.fecha&&
  !row.recordatorioPagoEnviadoEn&&row.fechaLimitePago&&emailValido(String(row.correo||''))&&
  ventana(ahora)&&plazoEfectivo(row)===reloj(ahora).dia&&row.fecha>reloj(ahora).dia);
}
function fechaVisible(fecha){
 const [a,m,d]=fecha.split('-');
 return d+'/'+m+'/'+a;
}
function mensaje(row,limite,vivienda){
 const evento=fechaVisible(row.fecha),vence=fechaVisible(limite),folio='CC-'+row.id;
 const texto=[
  'Hola.',
  '',
  'El tiempo límite para registrar y confirmar tu pago de Casa Club está a punto de vencer.',
  'Fecha de tu evento: '+evento+'.',
  'Folio: '+folio+'.',
  'Por favor, realiza y registra tu pago hoy, '+vence+', a más tardar a las 23:59 (hora de Guadalajara). De lo contrario, perderás el apartado de Casa Club para el '+evento+'.',
  '',
  'Puedes cargar tu comprobante desde la aplicación o desde el enlace privado de tu correo original, o pagar en efectivo con Administración para que registre el pago.',
  'Si ya enviaste el comprobante, no realices otro pago: consulta su estado y contacta a Administración si sigue en revisión. El apartado se libera si el pago no se confirma antes del vencimiento.',
  '',
  'Atentamente,',
  'Administración de Misión Jardines'
 ].join('\n');
 return {destinatario:row.correo,asunto:require('./casa-club-correo-estado.service').asunto('PENDIENTE',vivienda),texto};
}
// Se inyectan dependencias para probar sin MySQL ni SMTP real.
function crearProcesador({Reserva,db,Op,plazoEfectivo,emailValido,enviar,vivienda=async()=>'',ahora=()=>new Date(),avisar=()=>{}}){
 let ocupado=false;
 async function ejecutar(){
  if(ocupado||!ventana(ahora()))return;
  ocupado=true;
  try{
   const dia=reloj(ahora()).dia;
   const candidatos=await Reserva.findAll({where:{estatus:'PENDIENTE',pagado:false,
    fechaBloqueada:{[Op.ne]:null},fechaLimitePago:{[Op.gte]:dia},recordatorioPagoEnviadoEn:null},
    attributes:['id'],order:[['id','ASC']]});
   for(const item of candidatos){
    if(!ventana(ahora()))break;
    try{
     // Releer con bloqueo: no enviar si Administración o el banco ya confirmó.
     // Mantener el bloqueo hasta registrar aceptación SMTP evita duplicados
     // entre instancias y reinicios normales. No altera ningún estado de pago.
     await db.transaction(async transaction=>{
      const row=await Reserva.findByPk(item.id,{transaction,lock:transaction.LOCK.UPDATE});
      const instante=ahora();
      if(!elegible(row,instante,plazoEfectivo,emailValido))return;
      const domicilio=await vivienda(row,transaction);
      if(!elegible(row,ahora(),plazoEfectivo,emailValido))return;
      const resultado=await enviar(mensaje(row,plazoEfectivo(row),domicilio));
      if(resultado===false)throw Error('SMTP no aceptó el aviso');
      await row.update({recordatorioPagoEnviadoEn:ahora()},{transaction});
     });
    }catch(error){
     // Si falla SMTP o MySQL, la siguiente revisión vuelve a intentarlo
     // dentro de la ventana permitida. No registrar correos ni datos privados.
     avisar(item.id,error);
    }
   }
  }finally{ocupado=false;}
 }
 return ejecutar;
}
let timer;
function start(){
 if(timer)return;
 const {Op}=require('sequelize');
 const {plazoEfectivo}=require('./casa-club-plazo-efectivo.service');
 const {emailValido}=require('./casa-club-avisos.service');
 const ejecutar=crearProcesador({Reserva:require('../models/ReservaCasaClub'),
  db:require('../config/database'),Op,plazoEfectivo,emailValido,
  enviar:require('./email.service').enviarAvisoCasaClub,
  vivienda:require('./casa-club-correo-estado.service').vivienda,
  avisar:id=>console.warn('[Casa Club] Recordatorio pendiente de reintento CC-'+id)});
 const revisar=()=>ejecutar().catch(()=>console.warn('[Casa Club] No fue posible revisar recordatorios; se reintentará.'));
 timer=setInterval(revisar,INTERVALO);
 timer.unref?.();
 revisar();
}
module.exports={reloj,ventana,elegible,mensaje,crearProcesador,start};
