const express = require('express');
const {
    obtenerConfiguracion,
    listarMisPagos,
    listarCuotasExtraordinarias,
    crearCuotaExtraordinaria,
    desactivarCuotaExtraordinaria,
    obtenerAdeudos,
    reportarPago,
    reintentarValidacion,
    actualizarVerificacion,
    descargarRecibo, obtenerComprobantePropio, cotizacionMantenimiento, obtenerVigencia, inicializarVigencia, listarPendientes, obtenerComprobante
} = require('../controllers/pagos.controller');
const { autenticarToken } = require('../middlewares/auth.middleware');
const { autorizarRoles } = require('../middlewares/roles.middleware');

const router = express.Router();
router.use(autenticarToken);

const lecturaPagos = autorizarRoles(
    'SUPER_ADMIN',
    'ADMINISTRADOR',
    'MESA_DIRECTIVA',
    'CONDOMINO'
);
const soloAdministracion = autorizarRoles('SUPER_ADMIN', 'ADMINISTRADOR');
const { crearHistorialController } = require('../controllers/pagos-historial.controller');
const { PagoReportado, ZkTarjeta } = require('../models');
const listarHistorial = crearHistorialController({ PagoReportado, ZkTarjeta,
    PagoAccesoC3: require('../models/PagoAccesoC3'),
    PagoAccesoTagC3: require('../models/PagoAccesoTagC3') });

router.get('/historial', soloAdministracion, listarHistorial);
const historialVivienda=require('../controllers/pagos-historial-vivienda.controller');
router.get('/historial-viviendas',soloAdministracion,historialVivienda.catalogo);
router.get('/historial-viviendas/:casaId',soloAdministracion,historialVivienda.historial);
router.get('/historial-viviendas/:casaId/:id/comprobante',soloAdministracion,historialVivienda.comprobante);
router.get('/historial-viviendas/:casaId/:id/recibo',soloAdministracion,historialVivienda.recibo);
const reparto=require('../services/pagos-reparto.service');
router.get('/reparto',lecturaPagos,reparto.obtenerCatalogo);
router.post('/reparto/cotizacion',lecturaPagos,reparto.cotizacion);
router.get('/cotizacion', lecturaPagos, cotizacionMantenimiento);
router.get('/vigencia', lecturaPagos, obtenerVigencia);
router.put('/vigencia/:casaId', soloAdministracion, inicializarVigencia);
router.get('/pendientes', soloAdministracion, listarPendientes);
const revisionAdmin=require('../controllers/pagos-revision-admin.controller');
router.get('/revision-admin',soloAdministracion,revisionAdmin.listar);
router.get('/revision-admin/estadisticas',soloAdministracion,revisionAdmin.estadisticas);
router.get('/revision-admin/:id',soloAdministracion,revisionAdmin.detalle);
router.post('/revision-admin/:id/reintentar',soloAdministracion,revisionAdmin.reintentar);
router.post('/revision-admin/:id/confirmar-directo',soloAdministracion,revisionAdmin.confirmarDirecto);
router.get('/revision-admin/:id/vinculo-manual',soloAdministracion,revisionAdmin.candidatosManual);
router.post('/revision-admin/:id/vinculo-manual',soloAdministracion,revisionAdmin.vincularManual);
router.get('/:id/comprobante', soloAdministracion, obtenerComprobante);
router.get('/config', lecturaPagos, obtenerConfiguracion);
router.get('/mios', lecturaPagos, listarMisPagos);
router.get('/adeudos', lecturaPagos, obtenerAdeudos);
router.get('/:id/recibo', lecturaPagos, descargarRecibo);
router.get('/:id/comprobante-mio', lecturaPagos, obtenerComprobantePropio);
router.post('/:id/reintentar-validacion', lecturaPagos, reintentarValidacion);
router.post('/:id/actualizar-verificacion', lecturaPagos, actualizarVerificacion);
router.get('/extraordinarias', lecturaPagos, listarCuotasExtraordinarias);
router.post('/extraordinarias', soloAdministracion, crearCuotaExtraordinaria);
router.patch('/extraordinarias/:id/archivar', soloAdministracion, desactivarCuotaExtraordinaria);
router.post('/', lecturaPagos, reportarPago);

module.exports = router;
