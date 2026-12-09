'use strict';
const {Op}=require('sequelize');
const {Casa,PagoReportado,CuotaExtraordinaria}=require('../models');
const reparto=require('../services/pagos-reparto.service');
const datosReparto=require('../services/pagos-reparto-datos');
const contables=require('../services/recibos-residente-confirmados.service');
const {preparar}=require('../services/pagos-historial-vivienda.service');
const {esViviendaVisible,normalizarCalle}=require('../services/viviendas-visibles.service');
const idValido=(x,negativo=false)=>Number.isSafeInteger(Number(x))&&(negativo?Number(x)!==0:Number(x)>0);
const permitido=req=>['SUPER_ADMIN','ADMINISTRADOR'].includes(req.usuario?.rol);
const visible=c=>esViviendaVisible(c)&&!normalizarCalle(c.calleCorrecta||c.calle).startsWith('prueba');
function error(res,e){return res.status(e.status||503).json({ok:false,message:e.status?e.message:'No fue posible consultar el historial de la vivienda.'});}
function fail(status,message){throw Object.assign(new Error(message),{status});}
function privado(res){res.setHeader('Cache-Control','private, no-store');}
async function casa(req){
 if(!permitido(req))fail(403,'Solo Administración puede consultar estos pagos.');
 if(!idValido(req.params.casaId))fail(400,'Vivienda inválida.');
 const c=await Casa.findByPk(Number(req.params.casaId),{attributes:['id','calle','calleCorrecta','numero','nombre']});
 if(!c||!visible(c))fail(404,'Vivienda no encontrada.');
 return c;
}
async function catalogo(req,res){
 try{
  if(!permitido(req))fail(403,'Solo Administración puede consultar estos pagos.');
  const rows=await Casa.findAll({attributes:['id','calle','calleCorrecta','numero','nombre'],order:[['calle','ASC'],['numero','ASC']],raw:true});
  privado(res);return res.json({ok:true,data:rows.filter(visible).map(c=>({id:c.id,calle:c.calleCorrecta||c.calle,numero:c.numero,nombre:c.nombre}))});
 }catch(e){return error(res,e);}
}
const campos=['id','casaId','tipoPago','folioReporte','reciboFolio','folioOperacion','fechaOperacion','concepto','monto','recargo','estatus','aplicacionCuotas','verificacionBancaria'];
async function historial(req,res){
 try{
  const c=await casa(req);
  const [reportados,manuales]=await Promise.all([
   PagoReportado.findAll({where:reparto.condicionCasa(c.id),attributes:campos,raw:true}),
   contables.listar(c.id)
  ]);
  const propios=datosReparto.paraCasa(reportados,c.id);
  const data=preparar(propios,manuales);
  privado(res);return res.json({ok:true,data:{casa:{id:c.id,calle:c.calleCorrecta||c.calle,numero:c.numero,nombre:c.nombre},registros:data}});
 }catch(e){return error(res,e);}
}
async function comprobante(req,res){
 try{
  const c=await casa(req);if(!idValido(req.params.id))fail(404,'Comprobante no encontrado.');
  const row=await PagoReportado.findOne({where:{...reparto.condicionCasa(c.id),id:Number(req.params.id)},attributes:['comprobanteData','comprobanteNombre','comprobanteMime'],raw:true});
  if(!row||!row.comprobanteData)fail(404,'No hay un comprobante original guardado.');
  privado(res);return res.json({ok:true,data:row});
 }catch(e){return error(res,e);}
}
async function recibo(req,res){
 try{
  const c=await casa(req);if(!idValido(req.params.id,true))fail(404,'Recibo no encontrado.');
  const id=Number(req.params.id);
  const p=id<0?(await contables.listar(c.id)).find(x=>Number(x.id)===id):await PagoReportado.findOne({
   where:{...reparto.condicionCasa(c.id),id},
   attributes:[...campos,'fechaEmisionRecibo','nombreReportante','calleSnapshot','numeroCasaSnapshot'],
   include:[{model:CuotaExtraordinaria,as:'cuotaExtraordinaria',required:false,attributes:['id','concepto','monto']}]
  });
  if(!p)fail(404,'Recibo no encontrado.');
  const pdf=await require('../services/pago-reportado-pdf.service').generarReciboPagoReportado(p);
  privado(res);res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition','inline; filename="'+String(pdf.fileName||'recibo.pdf').replace(/[^a-zA-Z0-9_.-]/g,'_')+'"');
  return res.send(pdf.buffer);
 }catch(e){return error(res,e);}
}
module.exports={catalogo,historial,comprobante,recibo};
