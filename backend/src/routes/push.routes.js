'use strict';
const router=require('express').Router();
const {autenticarToken}=require('../middlewares/auth.middleware');
const push=require('../services/push-comunidad.service');
router.use(autenticarToken);
router.get('/config',(_req,res)=>{
 res.set('Cache-Control','private, no-store');
 const c=push.config();return res.json({ok:true,enabled:!!c,publicKey:c?.publicKey||null});
});
router.post('/suscripcion',async(req,res)=>{
 try{await push.suscribir(req.body,req.usuario);return res.json({ok:true});}
 catch(e){return res.status(e.status||400).json({ok:false,message:'No se pudo activar la notificación.'});}
});
router.delete('/suscripcion',async(req,res)=>{
 try{await push.cancelar(req.body,req.usuario);return res.json({ok:true});}
 catch{return res.status(400).json({ok:false,message:'No se pudo retirar la suscripción.'});}
});
module.exports=router;
