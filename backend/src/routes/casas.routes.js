const express = require('express');

const {
    obtenerCasas,
    actualizarAccesosCasa
} = require('../controllers/casas.controller');

const {
    autenticarToken
} = require('../middlewares/auth.middleware');

const {
    autorizarRoles
} = require('../middlewares/roles.middleware');

const router = express.Router();
const { obtenerDetalle, guardarResidente } = require('../controllers/residentes.controller');
const administracion = autorizarRoles('SUPER_ADMIN', 'ADMINISTRADOR');
const fichas = require('../services/residentes-fichas.service');
router.get('/padron/fichas', autenticarToken, administracion, async (req,res)=>{
    res.set('Cache-Control','private, no-store');
    try{return res.json({ok:true,data:await fichas.listar()});}
    catch(error){return res.status(503).json({ok:false,message:'No fue posible consultar las fichas de viviendas'});}
});
router.post('/padron/fichas', autenticarToken, administracion, async (req,res)=>{
    res.set('Cache-Control','private, no-store');
    try{return res.json({ok:true,data:await fichas.actualizar(req.body,req.usuario)});}
    catch(error){return res.status(error.status||503).json({ok:false,message:error.status?error.message:'No fue posible guardar. No se aplicaron cambios.'});}
});
router.get('/:id/residentes', autenticarToken, administracion, obtenerDetalle);
router.post('/:id/residentes', autenticarToken, administracion, guardarResidente);

router.get(
    '/',
    autenticarToken,
    autorizarRoles(
        'SUPER_ADMIN',
        'ADMINISTRADOR',
        'MESA_DIRECTIVA',
        'SEGURIDAD'
    ),
    obtenerCasas
);

router.patch(
    '/:id/accesos',
    autenticarToken,
    autorizarRoles(
        'SUPER_ADMIN',
        'ADMINISTRADOR',
        'MESA_DIRECTIVA',
        'SEGURIDAD'
    ),
    actualizarAccesosCasa
);

module.exports = router;
