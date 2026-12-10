'use strict';
const {createHash}=require('node:crypto');
const transport=require('./web-push-transporte.service');
const hash=s=>createHash('sha256').update(s).digest('hex');
let ready=false,running=false,timer;
const db=()=>require('../config/database');
const enabled=()=>process.env.MJ_PUSH_ENABLED==='true';
const config=()=>enabled()&&ready?transport.configuracion():null;
async function init(){
 if(!enabled())return false;
 try{
  transport.configuracion();
  await db().query(`CREATE TABLE IF NOT EXISTS mj_push_dispositivos (
   id CHAR(64) PRIMARY KEY, usuario_id BIGINT UNSIGNED NOT NULL, sesion_version INT UNSIGNED NOT NULL,
   suscripcion JSON NOT NULL, actualizado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
   INDEX (usuario_id)
  ) ENGINE=InnoDB`);
  await db().query(`CREATE TABLE IF NOT EXISTS mj_push_entregas (
   evento VARCHAR(100) NOT NULL, dispositivo CHAR(64) NOT NULL, payload JSON NOT NULL,
   intentos INT NOT NULL DEFAULT 0, proximo DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
   vence DATETIME NOT NULL, PRIMARY KEY(evento,dispositivo), INDEX (proximo,vence)
  ) ENGINE=InnoDB`);
  ready=true;return true;
 }catch{console.error('[push] Configuración o esquema no disponible');return false;}
}
async function suscribir(data,user){
 if(!config())throw Object.assign(Error('Notificaciones aún no disponibles'),{status:503});
 const s=transport.validarSuscripcion(data);
 await db().query(`INSERT INTO mj_push_dispositivos(id,usuario_id,sesion_version,suscripcion)
 VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE usuario_id=VALUES(usuario_id),sesion_version=VALUES(sesion_version),suscripcion=VALUES(suscripcion)`,
 {replacements:[hash(s.endpoint),user.usuarioId,Number(user.sesionVersion||0),JSON.stringify(s)]});
}
async function cancelar(data,user){
 if(!ready)return;
 const endpoint=transport.endpointValido(data?.endpoint).href;
 await db().query('DELETE FROM mj_push_dispositivos WHERE id=? AND usuario_id=?',{replacements:[hash(endpoint),user.usuarioId]});
}
function mensaje(tipo,id,title,detail=''){
 if(!['aviso','evento'].includes(tipo)||!/^\d{1,20}$/.test(String(id)))throw Error('Evento push inválido');
 const limpiar=(s,n)=>String(s||'').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
 return {id:tipo+':'+id,title:tipo==='aviso'?'Nuevo aviso de Misión Jardines':'Nuevo evento de Misión Jardines',
  body:limpiar(title,180)+(detail?' · '+limpiar(detail,80):''),page:tipo==='aviso'?'anuncios.html':'calendario.html'};
}
async function publicar(tipo,id,title,detail){
 if(!enabled()||!ready)return;
 try{
  const payload=mensaje(tipo,id,title,detail);
  await db().query(`INSERT IGNORE INTO mj_push_entregas(evento,dispositivo,payload,vence)
   SELECT ?,id,?,DATE_ADD(NOW(), INTERVAL 1 DAY) FROM mj_push_dispositivos`,
   {replacements:[payload.id,JSON.stringify(payload)]});
 }catch{console.error('[push] No se pudo encolar la notificación comunitaria');}
}
async function run(){
 if(running||!ready)return;
 running=true;
 try{
  const c=config();if(!c)return;
  await db().query('DELETE FROM mj_push_entregas WHERE vence<=NOW() OR intentos>=6');
  const [rows]=await db().query(`SELECT evento,dispositivo,payload FROM mj_push_entregas
    WHERE proximo<=NOW() AND vence>NOW() ORDER BY proximo LIMIT 30`);
  const {Usuario,Rol}=require('../models');
  const borrar=(r,transaction)=>db().query('DELETE FROM mj_push_entregas WHERE evento=? AND dispositivo=?',{replacements:[r.evento,r.dispositivo],transaction});
  // Claim by row lock. Keep the lock across the bounded request so two workers cannot send simultaneously.
  for(const r of rows)await db().transaction(async transaction=>{
   const [jobs]=await db().query('SELECT * FROM mj_push_entregas WHERE evento=? AND dispositivo=? AND proximo<=NOW() AND vence>NOW() FOR UPDATE',{replacements:[r.evento,r.dispositivo],transaction});
   if(!jobs.length)return;
   const [devices]=await db().query('SELECT * FROM mj_push_dispositivos WHERE id=?',{replacements:[r.dispositivo],transaction});
   const device=devices[0];
   if(!device)return borrar(r,transaction);
   const user=await Usuario.findByPk(device.usuario_id,{attributes:['id','estatus','cuentaAceptada','sesionVersion'],include:[{model:Rol,as:'rol',attributes:['activo']}],transaction});
   if(!user||user.estatus!=='ACTIVO'||user.cuentaAceptada===false||!user.rol?.activo||Number(user.sesionVersion)!==Number(device.sesion_version)){
    await db().query('DELETE FROM mj_push_dispositivos WHERE id=?',{replacements:[r.dispositivo],transaction});
    return borrar(r,transaction);
   }
   let status=0;
   try{
    const json=v=>typeof v==='string'?JSON.parse(v):v;
    status=await transport.enviar(json(device.suscripcion),json(jobs[0].payload),c);
   }catch{}
   if(status>=200&&status<300)return borrar(r,transaction);
   if(status===404||status===410){
    await db().query('DELETE FROM mj_push_dispositivos WHERE id=?',{replacements:[r.dispositivo],transaction});return borrar(r,transaction);
   }
   await db().query('UPDATE mj_push_entregas SET intentos=intentos+1,proximo=DATE_ADD(NOW(),INTERVAL 5 MINUTE) WHERE evento=? AND dispositivo=?',{replacements:[r.evento,r.dispositivo],transaction});
  });
 }catch{console.error('[push] Entregas pendientes; se reintentará');}
 finally{running=false;}
}
function start(){if(!ready||timer)return;timer=setInterval(()=>void run(),15000);timer.unref?.();void run();}
module.exports={init,config,suscribir,cancelar,mensaje,publicar,run,start};
