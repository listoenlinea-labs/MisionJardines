const { Op } = require('sequelize');

function periodoActual(now = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value]));
    const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1 - (Number(parts.day) < 11 ? 1 : 0), 11));
    return date.toISOString().slice(0, 7);
}

function rangoPeriodo(value) {
    if (typeof value !== 'string' || !/^(20\d{2})-(0[1-9]|1[0-2])$/.test(value)) {
        throw Object.assign(new Error('Selecciona un periodo válido (AAAA-MM).'), { status: 400 });
    }
    const [year, month] = value.split('-').map(Number);
    return { periodo: value, desde: value + '-11', hastaExclusiva: new Date(Date.UTC(year, month, 11)).toISOString().slice(0, 10) };
}

function crearHistorialController({ PagoReportado, PagoAccesoC3, PagoAccesoTagC3, ZkTarjeta }) {
    return async function listarHistorial(req, res) {
        if (!['SUPER_ADMIN', 'ADMINISTRADOR'].includes(req.usuario?.rol)) {
            return res.status(403).json({ ok: false, message: 'Solo Administración puede consultar este historial.' });
        }
        try {
            const periodo = rangoPeriodo(req.query.periodo || periodoActual());
            const pagina = Number(req.query.pagina || 1), limite = req.query.vista==='movil'?3:50;
            if (!Number.isSafeInteger(pagina) || pagina < 1 || pagina > 100000) {
                return res.status(400).json({ ok: false, message: 'Página no válida.' });
            }
            const { count, rows } = await PagoReportado.findAndCountAll({
                where: { fechaOperacion: { [Op.gte]: periodo.desde, [Op.lt]: periodo.hastaExclusiva } },
                attributes: ['id', 'casaId', 'folioReporte', 'folioOperacion', 'fechaOperacion', 'horaOperacion',
                    'aplicacionCuotas', 'creadoEn', 'monto', 'recargo', 'nombreReportante', 'calleSnapshot', 'numeroCasaSnapshot', 'tipoPago', 'estatus'],
                order: [['fechaOperacion', 'DESC'], ['horaOperacion', 'DESC'], ['id', 'DESC']],
                limit: limite, offset: (pagina - 1) * limite, raw: true
            });
            const ids = rows.map(p => p.id), casas = [...new Set(rows.flatMap(p => [p.casaId,...(require('../services/pagos-reparto-datos').resumen(p.aplicacionCuotas).map(d=>d.casaId))]))];
            const [movimientos, tags] = rows.length ? await Promise.all([
                PagoAccesoC3.findAll({ where: { origen: { [Op.in]: ['PAGO','PAGO_CUOTAS'] }, origenId: { [Op.in]: ids } },
                    attributes: ['id', 'casaId', 'origenId', 'meses', 'estado'], raw: true }),
                ZkTarjeta.findAll({ where: { casaId: { [Op.in]: casas } },
                    attributes: ['casaId', 'numeroTarjeta', 'fechaFin', 'ultimaLectura', 'enControlador'], order: [['id', 'ASC']], raw: true })
            ]) : [[], []];
            const vinculos=rows.filter(p=>p.estatus==='VALIDADO'&&p.aplicacionCuotas?.vinculoManual?.eventoId);
            const idsVinculados=[...new Set(vinculos.map(p=>p.aplicacionCuotas.vinculoManual.eventoId))];
            const manuales=idsVinculados.length?await PagoAccesoC3.findAll({where:{id:{[Op.in]:idsVinculados},origen:'CUOTA'},
                attributes:['id','casaId','referencia','meses','estado'],raw:true}):[];
            const eventos=[...movimientos,...manuales];
            const entregas = eventos.length ? await PagoAccesoTagC3.findAll({
                where: { pagoAccesoId: { [Op.in]: eventos.map(m => m.id) } },
                attributes: ['pagoAccesoId', 'numeroTarjeta', 'fechaAntes', 'fechaDespues', 'estado'],
                order: [['id', 'ASC']], raw: true
            }) : [];
            const data = rows.map(p => {
                const v=p.estatus==='VALIDADO'?p.aplicacionCuotas?.vinculoManual:null;
                const relacionados=[...movimientos.filter(m => String(m.origenId) === String(p.id)),
                    ...manuales.filter(m=>v&&String(m.id)===String(v.eventoId)&&String(m.casaId)===String(p.casaId)&&m.referencia===v.referencia)];
                const diario = relacionados.map(m => {
                    const intentos = entregas.filter(t => String(t.pagoAccesoId) === String(m.id));
                    return { casaId:m.casaId, meses: Number(m.meses), estado: m.estado, tagsTotal: intentos.length,
                        tags: intentos.map(t => ({ numeroTarjeta: t.numeroTarjeta, fechaAntes: t.fechaAntes,
                            fechaDespues: t.fechaDespues, estado: t.estado })),
                        tagsAplicados: intentos.filter(t => t.estado === 'COMPLETADO').length };
                });
                const {aplicacionCuotas,...publico}=p;
                return { ...publico, conciliadoManual:Boolean(v), reparto:require('../services/pagos-reparto-datos').resumen(p.aplicacionCuotas), movimientos: diario, tags: tags.filter(t => [p.casaId,...require('../services/pagos-reparto-datos').resumen(p.aplicacionCuotas).map(d=>d.casaId)].some(id=>String(t.casaId)===String(id))) };
            });
            return res.json({ ok: true, ...periodo, pagina, limite, total: count, data });
        } catch (error) {
            return res.status(error.status || 500).json({ ok: false,
                message: error.status ? error.message : 'No se pudo consultar el historial de pagos.' });
        }
    };
}

module.exports = { crearHistorialController, rangoPeriodo, periodoActual };
