'use strict';
const {generarReciboPagoReportado}=require('./pago-reportado-pdf.service');
const {componer}=require('./folio-recibo-mj.service');
function camposConfirmacion(pago,now=new Date()){
 let folio=pago.reciboFolio;
 if(!folio){
  try{folio=componer({fechaOperacion:String(pago.fechaOperacion),calle:pago.calleSnapshot,numero:pago.numeroCasaSnapshot,tipoPago:pago.tipoPago});}
  catch(_){folio=pago.folioReporte;}
 }
 return {reciboFolio:folio,fechaEmisionRecibo:now,reciboPdfData:null,reciboPdfNombre:null,reciboPdfMime:null};
}
async function regenerarConfirmado(id){
 const {PagoReportado,CuotaExtraordinaria}=require('../models');
 const p=await PagoReportado.findByPk(id,{include:[{model:CuotaExtraordinaria,as:'cuotaExtraordinaria',required:false,attributes:['id','concepto','monto']}]});
 if(!p||p.estatus!=='VALIDADO')return;
 const pdf=await generarReciboPagoReportado(p);
 await PagoReportado.update({reciboPdfData:pdf.buffer,reciboPdfNombre:pdf.fileName,reciboPdfMime:pdf.mimeType},
  {where:{id,estatus:'VALIDADO',reciboFolio:p.reciboFolio}});
}
function programar(id,transaction){
 transaction.afterCommit(()=>{setImmediate(()=>{void regenerarConfirmado(id).catch(e=>console.warn('[Recibos] Pago confirmado; PDF se regenerará al abrirlo:',e.name));});});
}
module.exports={camposConfirmacion,programar,regenerarConfirmado};
