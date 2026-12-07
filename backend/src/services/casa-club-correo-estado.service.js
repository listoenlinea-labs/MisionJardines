'use strict';
// Estado de notificación persistido en la misma escritura de la reserva.
// No se recorren reservas históricas: sólo las transiciones nuevas encoladas.
const URL='https://listoenlinea-labs.github.io/MisionJardines/casa-club.html';
const x=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const meses=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
function fecha(v){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v||''));return m?m[3]+'-'+meses[Number(m[2])-1]+'-'+m[1]:'—';}
const pesos=n=>Number(n||0).toLocaleString('es-MX',{style:'currency',currency:'MXN'});
function asunto(estado,domicilio){
 if(!['PENDIENTE','ALERTA','CONFIRMADA'].includes(estado))throw Error('Estado de correo inválido');
 const casa=String(domicilio||'Vivienda registrada').replace(/[\r\n]+/g,' ').trim().toLocaleLowerCase('es-MX').replace(/^\p{L}/u,c=>c.toLocaleUpperCase('es-MX'));
 return 'Fwd: Misión Jardines | '+estado+' - Su reservación de Casa Club – '+casa;
}
function encolar(estado,motivo=null){
 return {avisoEstadoPendiente:estado,avisoEstadoMotivo:motivo,avisoEstadoEnviadoEn:null};
}
function vigente(row){
 if(row.avisoEstadoPendiente==='CONFIRMADA')return row.estatus==='APROBADA'&&Boolean(row.pagado)&&row.fechaBloqueada===row.fecha;
 if(row.avisoEstadoPendiente==='ALERTA')return ['CANCELADA','RECHAZADA'].includes(row.estatus)&&!row.fechaBloqueada;
 return false;
}
function mensaje(estado,row,domicilio,banco={},tarifa=row){
 const confirmada=estado==='CONFIRMADA',pagada=Boolean(row.pagado),folio='CC-'+row.id;
 const titulo=confirmada?'¡Tu reservación está confirmada!':'Tu apartado fue liberado';
 const intro=confirmada?'Tu pago ha sido verificado y la fecha de tu evento quedó reservada definitivamente.':
  'Lamentamos cualquier inconveniente. Sabemos que la nueva plataforma requiere un periodo de adaptación.';
 const motivo=String(row.avisoEstadoMotivo||'La fecha fue liberada.');
 const datos=[['Folio',folio],['Fecha del evento',fecha(row.fecha)],['Vivienda',domicilio],
  ['Estado',confirmada?'Confirmada · Pago verificado':'Apartado liberado']];
 if(confirmada&&row.fechaPago)datos.push(['Fecha de pago',fecha(row.fechaPago)]);
 if(!confirmada&&row.fechaLimitePago)datos.push(['Fecha límite anterior',fecha(row.fechaLimitePago)+' · 23:59 h']);
 if(!confirmada)datos.push(['Motivo',motivo]);
 const montos=[['Recuperación',pesos(tarifa.cuotaRecuperacion)],['Garantía',pesos(tarifa.depositoGarantia)],['Limpieza',pesos(tarifa.limpieza)],
  [confirmada?'TOTAL PAGADO':'TOTAL DE UNA NUEVA RESERVACIÓN',pesos(Number(tarifa.cuotaRecuperacion||0)+Number(tarifa.depositoGarantia||0)+Number(tarifa.limpieza||0))+' MXN']];
 const cuenta=[['Banco',banco.banco],['Titular',banco.titular],['Cuenta',banco.cuenta],['CLABE',banco.clabe],['Tarjeta',banco.tarjeta],['Concepto',domicilio]].filter(([,v])=>v);
 const instruccion=confirmada?'No necesitas realizar otro pago por este folio. Conserva este correo y consulta Casa Club para conocer las indicaciones de tu evento.':
  'Si deseas reservar nuevamente, verifica primero la disponibilidad y genera una nueva solicitud. Puedes pagar en efectivo con Administración o transferir a la cuenta oficial y adjuntar el comprobante desde el nuevo correo. La nueva fecha se confirma al verificar el pago.';
 const aviso=confirmada?'Tu reservación quedó registrada. ¡Esperamos que disfrutes tu evento!':
  (pagada?'Tu pago anterior requiere revisión de Administración y, en su caso, devolución. No realices otro depósito hasta aclararlo.':'Si ya realizaste un pago o tu comprobante sigue en revisión, consulta a Administración antes de volver a pagar.');
 const tabla=(t,filas)=>'<h2 style="font-size:14px;color:#203850;margin:22px 0 10px">'+x(t)+'</h2><table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e8ecf1;border-collapse:collapse;background:#f8fafb;font-size:13px">'+filas.map(([k,v])=>'<tr><td style="padding:11px 13px;border-bottom:1px solid #edf1f3;color:#667487">'+x(k)+'</td><td style="padding:11px 13px;text-align:right;border-bottom:1px solid #edf1f3;color:#20374c;font-weight:bold">'+x(v)+'</td></tr>').join('')+'</table>';
 const boton=(label)=>'<a href="'+URL+'" style="display:inline-block;background:#d8741c;padding:14px 19px;border-radius:11px;color:#fff;font-size:14px;font-weight:bold;text-decoration:none">'+x(label)+'</a>';
 const saludo='Hola '+String(row.solicitante||'')+'.';
 const html='<!doctype html><html lang="es"><body style="margin:0;background:#f2f6f9;font-family:Arial,Helvetica,sans-serif;color:#2a3850"><table role="presentation" width="100%" style="background:#f2f6f9"><tr><td align="center" style="padding:24px 10px"><table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;max-width:640px;background:#fff;border:1px solid #e0e8ee;border-radius:18px;overflow:hidden"><tr><td style="background:#20374c;padding:27px 28px;color:#fff"><div style="font-size:12px;font-weight:bold;letter-spacing:.12em;color:#f6a052">MISIÓN JARDINES · CASA CLUB</div><h1 style="font-size:24px;margin:12px 0 0">'+x(titulo)+'</h1></td></tr><tr><td style="padding:25px 28px;font-size:14px;line-height:1.6"><p>'+x(saludo)+'</p><p>'+x(intro)+'</p>'+tabla('RESERVACIÓN',datos)+tabla(confirmada?'DETALLE DEL PAGO':'DETALLE DEL DEPÓSITO',montos)+(!confirmada?tabla('CUENTA OFICIAL DE DEPÓSITO',cuenta):'')+'<p>'+x(instruccion)+'</p><p style="padding:14px;border-radius:12px;border:1px solid '+(confirmada?'#bcdccb;background:#edf8f0;color:#22603d':'#f0dfbd;background:#fff7ea;color:#83571c')+'">'+x(aviso)+'</p><div style="text-align:center;margin:25px 0">'+boton(confirmada?'Ir a Casa Club':'Hacer nueva reservación')+'</div><p>Gracias por tu confianza. Estamos a tu disposición.</p></td></tr><tr><td style="padding:17px 28px;background:#f6f9fa;color:#69798a;font-size:12px">Administración de Misión Jardines</td></tr></table></td></tr></table></body></html>';
 const texto=[saludo,titulo,intro,...datos.map(a=>a.join(': ')),...montos.map(a=>a.join(': ')),...(!confirmada?cuenta.map(a=>a.join(': ')):[]),instruccion,aviso,URL,'Administración de Misión Jardines'].join('\n');
 return {destinatario:row.correo,asunto:asunto(estado,domicilio),texto,html};
}
async function vivienda(row,transaction){
 const casa=await require('../models/Casa').findByPk(row.casaId,{attributes:['calle','calleCorrecta','numero'],transaction});
 const domicilio=require('./pagos-cuenta-oficial.service').conceptoVivienda(casa);
 if(!domicilio)throw Error('Vivienda sin domicilio válido');
 return domicilio;
}
function crearEntrega({Reserva,db,enviar,domicilio,cuenta,tarifas}){
 return async id=>db.transaction(async transaction=>{
  const row=await Reserva.findByPk(id,{transaction,lock:transaction.LOCK.UPDATE});
  if(!row||!row.avisoEstadoPendiente)return false;
  if(!vigente(row)){await row.update({avisoEstadoPendiente:null},{transaction});return false;}
  if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(String(row.correo||''))){
   await row.update({avisoEstadoPendiente:null},{transaction});return false;
  }
  const estado=row.avisoEstadoPendiente;
  const casa=await domicilio(row,transaction);
  const datos=estado==='ALERTA'?await tarifas({transaction}):row;
  const resultado=await enviar(mensaje(estado,row,casa,estado==='ALERTA'?cuenta():{},datos));
  if(resultado===false)throw Error('SMTP no aceptó aviso');
  await row.update({avisoEstadoPendiente:null,avisoEstadoEnviadoEn:new Date()},{transaction});
  return true;
 });
}
async function intentar(id){
 try{
  return await crearEntrega({Reserva:require('../models/ReservaCasaClub'),db:require('../config/database'),
   enviar:require('./email.service').enviarAvisoCasaClub,domicilio:vivienda,
   cuenta:require('./pagos-cuenta-oficial.service').obtener,tarifas:require('./casa-club-tarifas.service').obtener})(id);
 }catch(_){console.warn('[Casa Club] Aviso de estado pendiente de reintento CC-'+id);return false;}
}
let timer,ocupado=false;
async function revisar(){
 if(ocupado)return;
 ocupado=true;
 try{
  // Caducidad sin depender de una visita al calendario.
  await require('../controllers/casa-club.controller').expirarReservas();
  const {Op}=require('sequelize');
  const pendientes=await require('../models/ReservaCasaClub').findAll({where:{avisoEstadoPendiente:{[Op.ne]:null}},
   attributes:['id'],order:[['id','ASC']]});
  for(const r of pendientes)await intentar(r.id);
 }finally{ocupado=false;}
}
function start(){
 if(timer)return;
 const tick=()=>revisar().catch(()=>console.warn('[Casa Club] Revisión de avisos pendiente de reintento.'));
 timer=setInterval(tick,60000);timer.unref?.();tick();
}
module.exports={asunto,encolar,vigente,mensaje,vivienda,crearEntrega,intentar,start};
