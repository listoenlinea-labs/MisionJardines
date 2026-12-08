const express = require('express');
const {
    obtenerEventos,
    crearEvento,
    actualizarEvento,
    eliminarEvento
} = require('../controllers/eventos.controller');
const { autenticarToken } = require('../middlewares/auth.middleware');
const { autorizarRoles } = require('../middlewares/roles.middleware');

const router = express.Router();

router.get('/', autenticarToken, obtenerEventos);
router.post(
    '/',
    autenticarToken,
    autorizarRoles('SUPER_ADMIN', 'ADMINISTRADOR'),
    crearEvento
);
router.put('/:id', autenticarToken, autorizarRoles('SUPER_ADMIN', 'ADMINISTRADOR'), actualizarEvento);
router.delete(
    '/:id',
    autenticarToken,
    autorizarRoles('SUPER_ADMIN', 'ADMINISTRADOR'),
    eliminarEvento
);

module.exports = router;
