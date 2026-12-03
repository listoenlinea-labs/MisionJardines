'use strict';
const Reserva=require('../models/ReservaCasaClub');
const {Casa}=require('../models');
const club=require('./casa-club.controller');
const eventos=require('../services/casa-club-eventos.service');
const {Op}=require('sequelize');
const staff=req=>['SUPER_ADMIN','ADMINISTRADOR','SEGURIDAD'].includes(req.usuario?.rol);
function fechas(req,res){
 if(!staff(req))return res.status(403).json({ok:false,message:'Acceso restringido'});
 const {desde,hasta}=req.query;
 if(!eventos.rangoValido(desde,hasta))return res.status(400).json({ok:false,message:'Rango de fechas inválido'});
 // Reutiliza el cálculo oficial, incluida la sincronización y expiración
 // automáticas existentes. Esta ruta no permite solicitar ni gestionar reservas.
 return club.fechas(req,res);
}
async function detalle(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(!staff(req))return res.status(403).json({ok:false,message:'Acceso restringido'});
 const fecha=req.params.fecha,today=eventos.hoy();
 if(!eventos.fechaValida(fecha)||fecha<today||fecha>eventos.ultimoDia(today))return res.status(400).json({ok:false,message:'Fecha no disponible'});
 try{
  const reserva=await Reserva.findOne({where:{fecha,fechaBloqueada:fecha,estatus:{[Op.in]:['APROBADA','PENDIENTE']}},attributes:['fecha','fechaBloqueada','estatus','casaId','pagado','fechaLimitePago','creadoEn']});
  if(!eventos.bloquea(reserva,fecha,today))return res.json({ok:true,data:{casa:null}});
  const casa=await Casa.findByPk(reserva.casaId,{attributes:['calle','calleCorrecta','numero']});
  // Lista blanca estricta: no devolver identificadores, nombre, teléfono,
  // correo, comprobantes, importes, motivos o datos de pago.
  return res.json({ok:true,data:{casa:eventos.domicilio(casa)}});
 }catch(_){return res.status(503).json({ok:false,message:'No fue posible consultar la vivienda'});}
}
module.exports={fechas,detalle};