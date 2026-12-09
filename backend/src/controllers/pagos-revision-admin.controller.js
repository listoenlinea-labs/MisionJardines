'use strict';
// Solo se monta en rutas de Administración. No se acredita ningún pago aquí.
const {PagoReportado}=require('../models');
const banco=require('../services/banco-correo.service');
const servicio=require('../services/pagos-reintento-validacion.service');
const bitacora=require('../services/pagos-bitacora-validacion.service');
const attrs=['bitacoraValidacion','id','casaId','tipoPago','estatus','fechaOperacion','monto','folioReporte','reciboFolio','calleSnapshot','numeroCasaSnapshot','verificacionBancaria','observacionesRevision','actualizadoEn'];
function respuesta(res,data){res.setHeader('Cache-Control','private, no-store');return res.json({ok:true,data});}
function error(res,e){return res.status(e.status||503).json({ok:false,message:e.status?e.message:'No fue posible consultar o reintentar el pago.'});}
function idValido(raw){const id=Number(raw);return Number.isSafeInteger(id)&&id>0&&String(id)===String(raw)?id:null;}
function seguro(pago){
 const p=pago.toJSON();const v=servicio.diagnosticoAnterior(p.verificacionBancaria);
 const b=bitacora.objeto(p.bitacoraValidacion);
 const ultimo=Array.isArray(b.historial)?b.historial.at(-1):null;
 const codigo=bitacora.causa(v)||(v.etapa==='DATOS_INCOMPLETOS'&&ultimo?.origen?.startsWith('OCR')?ultimo.codigo:null);
 return {...p,verificacionBancaria:v,buzonConfigurado:banco.configurado(),bitacoraValidacion:b,
  causaActual:codigo?{codigo,etiqueta:bitacora.etiquetas[codigo]}:null,
  incidenciasRecientes:(Array.isArray(b.historial)?b.historial:[]).slice().reverse().map(x=>({...x,etiqueta:bitacora.etiquetas[x.codigo]||x.codigo}))};
}
async function listar(req,res){
 try{
  const rows=await PagoReportado.findAll({where:{tipoPago:'MANTENIMIENTO',estatus:'PENDIENTE_VALIDACION'},attributes:['id','casaId','fechaOperacion','monto'],order:[['id','ASC']]});
  return respuesta(res,rows.map(p=>p.toJSON()));
 }catch(e){return error(res,e);}
}
async function buscar(req){const id=idValido(req.params.id);if(!id)return null;return PagoReportado.findOne({where:{id,tipoPago:'MANTENIMIENTO'},attributes:attrs});}
async function detalle(req,res){
 try{const p=await buscar(req);if(!p)return res.status(404).json({ok:false,message:'Comprobante no encontrado.'});return respuesta(res,seguro(p));}
 catch(e){return error(res,e);}
}
async function reintentar(req,res){
 try{
  const p=await buscar(req);if(!p)return res.status(404).json({ok:false,message:'Comprobante no encontrado.'});
  const data=await servicio.solicitarActualizacionPendiente({pagoId:Number(p.id),casaId:Number(p.casaId),administracion:true});
  return respuesta(res,data);
 }catch(e){return error(res,e);}
}
async function confirmarDirecto(req,res){
 try{
  const id=idValido(req.params.id);if(!id)return res.status(404).json({ok:false,message:'Comprobante no encontrado.'});
  const data=await require('./pagos.controller').confirmarPagoDirectoAdministracion(id,req.body||{},Number(req.usuario?.usuarioId));
  return respuesta(res,data);
 }catch(e){if(e.name==='SequelizeUniqueConstraintError')return res.status(409).json({ok:false,message:'Esta operación bancaria ya está acreditada.'});return error(res,e);}
}
async function estadisticas(req,res){
 try{
  const {Op}=require('sequelize');
  const rows=await PagoReportado.findAll({where:{bitacoraValidacion:{[Op.ne]:null}},attributes:['estatus','bitacoraValidacion'],raw:true});
  return respuesta(res,bitacora.resumen(rows));
 }catch(e){return error(res,e);}
}
async function candidatosManual(req,res){
 try{const id=idValido(req.params.id);if(!id)return res.status(404).json({ok:false,message:'Reporte inválido'});
 return respuesta(res,await require('../services/pagos-vinculo-manual.service').consultar(id));}catch(e){return error(res,e);}
}
async function vincularManual(req,res){
 try{const id=idValido(req.params.id);if(!id)return res.status(404).json({ok:false,message:'Reporte inválido'});
 return respuesta(res,await require('../services/pagos-vinculo-manual.service').vincular(id,req.body||{},Number(req.usuario?.usuarioId)));}catch(e){if(e.name==='SequelizeUniqueConstraintError')return res.status(409).json({ok:false,message:'La operación ya está vinculada a otro comprobante.'});return error(res,e);}
}
module.exports={listar,detalle,reintentar,confirmarDirecto,estadisticas,candidatosManual,vincularManual};
