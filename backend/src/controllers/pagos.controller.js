const sequelize = require('../config/database');
const {
    PagoReportado,
    Casa,
    Usuario,
    CuotaExtraordinaria
} = require('../models');
const {CargoExtraordinario,PagoManualConcepto}=require('../models');
const ReservaCasaClub=require('../models/ReservaCasaClub');
const {estadoCargos}=require('../services/cargos-extraordinarios.service');
const {consultarSaldoCargo}=require('../services/saldo-aportaciones-extraordinarias.service');
const {consultarAdeudos}=require('../services/adeudos-comunidad.service');
const {fechaMexico}=require('../services/vigencia-calculo');
const {validarOperacion}=require('../services/mensualidades-mantenimiento');
const {resolverFechaCapturada}=require('../services/fecha-operativa-spei.service');
const { generarSiguienteFolio } = require('../services/folios.service');
const { generarReciboPagoReportado } = require('../services/pago-reportado-pdf.service');
const recibosConfirmados=require('../services/recibos-residente-confirmados.service');
const recibosConfirmacion=require('../services/recibos-confirmacion.service');
const bitacora=require('../services/pagos-bitacora-validacion.service');

const vigenciaService = require('../services/vigencia-mantenimiento.service');
const { centavos } = require('../services/vigencia-calculo');
const cuotasMantenimiento = require('../services/cuotas-mantenimiento.service');
const { comprobarDestino } = require('../services/comprobante-lector.service');
const idsBanco = require('../services/identificadores-bancarios.service');
const admision=require('../services/pagos-admision-comprobante.service');
const { verificarPosibilidad } = require('../services/verificar-comprobante-identificadores.service');
const repartoService=require('../services/pagos-reparto.service');
const BASE_MANTENIMIENTO = 300;
const {tarifaParaCasa}=require('../services/tarifa-mantenimiento.service');
const cuentaOficial=require('../services/pagos-cuenta-oficial.service');
const RECARGO_TARDIO = 50;
const DIA_LIMITE = 10;
function nombreCompleto(usuario) {
    return [usuario?.nombre, usuario?.apellidoPaterno, usuario?.apellidoMaterno]
        .filter(Boolean)
        .join(' ')
        .trim();
}

function limpiarTexto(value, max = 300) {
    return String(value || '').trim().slice(0, max);
}

function datoTransferencia(value, fallback) {
    const text = String(value ?? '').trim();
    return text && !/^[—–-]+$/.test(text) ? text : fallback;
}

function basePublicaBackend(req) {
    const configured = String(process.env.APP_BASE_URL || '').trim().replace(/\/$/, '');
    if (configured) {
        return configured;
    }

    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
        .split(',')[0]
        .trim();

    const protocol = forwardedProto || req.protocol || 'https';
    const host = req.get('host');

    return protocol + '://' + host;
}

function construirUrlRecibo(req, pagoId) {
    return basePublicaBackend(req) + '/api/pagos/' + pagoId + '/recibo';
}

function conceptoMantenimiento() {
    return 'Pago de mantenimiento (abono o mensualidades)';
}

function pagoSeguro(req, pago) {
    const data = pago.toJSON ? pago.toJSON() : { ...pago };
    delete data.comprobanteData;
    delete data.textoOcr;
    delete data.reciboPdfData;
    delete data.correoBancarioHash;
    delete data.bitacoraValidacion;
    delete data.operacionBancariaHash;
    if(data.verificacionBancaria?.confirmacionAdministrativa){
        const {confirmacionAdministrativa,...rest}=data.verificacionBancaria;
        data.verificacionBancaria=rest;
    }
    if(data.identificadoresVerificados?.horaNoInformada||data.verificacionBancaria?.horaNoInformada)data.horaOperacion=null;
    delete data.identificadoresVerificados;
    data.reparto = repartoService.resumen(data.aplicacionCuotas);
    if(data.aplicacionCuotas?.vinculoManual){
        const {vinculoManual,...plan}=data.aplicacionCuotas;
        data.aplicacionCuotas=plan;
    }
    data.tieneComprobante = true;
    data.tieneReciboPdf = Boolean(pago.reciboPdfData || data.reciboPdfNombre);
    data.reciboPdfUrl = data.id ? construirUrlRecibo(req, data.id) : null;
    return data;
}

async function obtenerConfiguracion(req, res) {
    const casa=req.usuario?.casaId?await Casa.findByPk(req.usuario.casaId):null;
    res.setHeader('Cache-Control','private, no-store');
    return res.json({
        ok: true,
        data: {
            ...cuentaOficial.obtener(),
            mantenimiento: {
                montoBase: casa?tarifaParaCasa(casa):BASE_MANTENIMIENTO,
                diaLimite: DIA_LIMITE,
                recargoTardio: casa&&require('../services/recargos-exenciones.service').activo(casa.exencionesRecargo)?0:RECARGO_TARDIO
            },
            moneda: 'MXN',
            legal: {
                titulo: 'Fundamento y aviso de cuotas',
                texto: 'Pendiente de incorporar el artículo legal indicado por la administración.'
            }
        }
    });
}

async function listarMisPagos(req, res) {
    try {
        if (!req.usuario.casaId) {
            return res.status(400).json({
                ok: false,
                message: 'Tu usuario no tiene una vivienda asignada'
            });
        }

        const folio = typeof req.query.folio === 'string'
            ? req.query.folio.trim().slice(0, 60)
            : '';

        const pagos = await PagoReportado.findAll({
            where: {
                ...repartoService.condicionLectura(req.usuario.casaId,req.usuario.usuarioId),
                ...(folio && { reciboFolio: folio })
            },
            include: [
                { model: Casa, as: 'casa', required: false, attributes: ['id', 'calle', 'calleCorrecta', 'numero'] },
                {
                    model: CuotaExtraordinaria,
                    as: 'cuotaExtraordinaria',
                    required: false,
                    attributes: ['id', 'concepto', 'monto']
                }
            ],
            attributes: {
                exclude: ['comprobanteData', 'textoOcr', 'reciboPdfData', 'identificadoresVerificados']
            },
            order: [['creadoEn', 'DESC']],
            limit: 100, attributes: { exclude: ['comprobanteData', 'textoOcr', 'reciboPdfData', 'identificadoresVerificados'] }
        });

        const contables=await recibosConfirmados.listar(req.usuario.casaId);
        const data=[...pagos.map(pago=>pagoSeguro(req,pago)),...contables.filter(p=>!folio||p.reciboFolio===folio)]
          .sort((a,b)=>String(b.fechaOperacion||'').localeCompare(String(a.fechaOperacion||''))||Number(b.id)-Number(a.id));
        res.setHeader('Cache-Control','private, no-store');
        return res.json({ok:true,total:data.length,data});
    } catch (error) {
        console.error('Error al listar pagos reportados:', error);
        return res.status(500).json({
            ok: false,
            message: 'No fue posible consultar tus recibos',
            error: process.env.NODE_ENV === 'development'
                ? error.message
                : undefined
        });
    }
}

async function listarCuotasExtraordinarias(req, res) {
    try {
        if(!req.usuario.casaId)return res.status(400).json({ok:false,message:'Selecciona una vivienda'});
        const data=await estadoCargos(req.usuario.casaId);
        // Consultar el catálogo completo sin generar cargos ni alterar saldos.
        // Las viviendas de prueba fuera del padrón oficial pueden visualizar
        // proyectos, pero no recibir cuotas ni reportar pagos sin cargo real.
        const activos=await CuotaExtraordinaria.findAll({
            where:{activo:true},attributes:['id','concepto','fechaInicio'],order:[['id','ASC']]
        });
        const presentes=new Set(data.map(c=>String(c.cuotaExtraordinariaId)));
        const sinCargo=activos.filter(p=>!presentes.has(String(p.id))).map(p=>({
            id:null,cuotaExtraordinariaId:p.id,concepto:p.concepto,
            periodo:p.fechaInicio||'',monto:0,montoOriginal:0,montoPagado:0,
            pendienteValidacion:0,montoDisponible:0,estado:'SIN_CARGO',
            esAportacionVoluntaria:true
        }));
        res.setHeader('Cache-Control','private, no-store');
        return res.json({ok:true,data:[...data,...sinCargo]});
    } catch (error) {
        console.error('Error al listar cuotas extraordinarias:', error);
        return res.status(500).json({
            ok: false,
            message: 'No fue posible consultar las cuotas extraordinarias'
        });
    }
}

async function crearCuotaExtraordinaria(req, res) {
    return res.status(409).json({ok:false,message:'Las cuotas se generan al registrar un egreso de categoría Cuota extraordinaria en Análisis de cuotas. Así se conserva el proyecto y sus 231 cargos.'});
}

async function obtenerAdeudos(req,res){
 try{
  if(!req.usuario.casaId)return res.json({ok:true,data:{cantidad:0,total:0,tipos:{MANTENIMIENTO:[],EXTRAORDINARIO:[],CASA_CLUB:[]},totales:{}}});
  const data=await consultarAdeudos(req.usuario.casaId);
  res.setHeader('Cache-Control','private, no-store');
  return res.json({ok:true,data});
 }catch(e){console.error('[adeudos]',e);return res.status(503).json({ok:false,message:'No fue posible consultar los adeudos. Reintenta antes de reservar.'});}
}

async function desactivarCuotaExtraordinaria(req, res) {
    try {
        const cuota = await CuotaExtraordinaria.findByPk(req.params.id);

        if (!cuota) {
            return res.status(404).json({
                ok: false,
                message: 'Cuota extraordinaria no encontrada'
            });
        }

        await cuota.update({
            activo: false,
            actualizadoEn: new Date()
        });

        return res.json({
            ok: true,
            message: 'Cuota extraordinaria archivada'
        });
    } catch (error) {
        console.error('Error al archivar cuota extraordinaria:', error);
        return res.status(500).json({
            ok: false,
            message: 'No fue posible archivar la cuota extraordinaria'
        });
    }
}

async function reportarPago(req, res) {
    let transaction;

    try {
        // La ruta pública de Casa Club incorpora previamente una reservación
        // autenticada por su token SHA-256; no existe un usuario ficticio.
        const publicoCasaClub=Boolean(req.reservaPublica);
        let casaId = Number(req.usuario.casaId);
        const usuarioId = publicoCasaClub?null:Number(req.usuario.usuarioId);

        if (!casaId || (!publicoCasaClub && !usuarioId)) {
            return res.status(400).json({
                ok: false,
                message: 'Tu sesión no tiene una vivienda asociada'
            });
        }

        const tipoPago = publicoCasaClub?'CASA_CLUB':String(req.body.tipoPago || 'MANTENIMIENTO').toUpperCase();

        if (!['MANTENIMIENTO', 'EXTRAORDINARIO', 'CASA_CLUB'].includes(tipoPago)) {
            return res.status(400).json({
                ok: false,
                message: 'Tipo de pago no válido'
            });
        }

        const conReparto = req.body.reparto !== undefined;
        if(conReparto && tipoPago !== 'MANTENIMIENTO')throw Object.assign(new Error('El reparto solo está disponible para mantenimiento.'),{status:400});
        let folioOperacion = limpiarTexto(req.body.folioOperacion, 180);
        const fechaOperacion = limpiarTexto(req.body.fechaOperacion, 10);
        const horaDeclarada = limpiarTexto(req.body.horaOperacion, 8);
        const horaOperacion = horaDeclarada || '00:00:00'; // TIME NOT NULL; marcado como no informado.
        const monto = centavos(req.body.monto) / 100;
        const comprobanteData = String(req.body.comprobanteData || '');
        // El texto OCR enviado por el navegador no constituye una verificación bancaria.
        // El servidor debe leer la imagen de nuevo antes de guardar el comprobante.
        let textoOcr = '';
        const comprobanteNombre = limpiarTexto(req.body.comprobanteNombre, 255);
        const comprobanteMime = limpiarTexto(req.body.comprobanteMime, 100);

        if (!fechaOperacion || (publicoCasaClub && (!folioOperacion || !horaDeclarada))) {
            return res.status(400).json({
                ok: false,
                message: 'Indica la fecha del depósito; el flujo público requiere también folio y hora.'
            });
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaOperacion)) {
            return res.status(400).json({
                ok: false,
                message: 'La fecha de operación no es válida'
            });
        }

        // La fecha del comprobante puede ser el siguiente día operativo bancario
        // (inclusive feriados). No proyectar recargos hacia días aún no transcurridos.
        let fechaCalculoMantenimiento = fechaOperacion;
        if (tipoPago === 'MANTENIMIENTO') {
            const hoy = fechaMexico();
            fechaCalculoMantenimiento = fechaOperacion > hoy ? hoy : fechaOperacion;
            validarOperacion(fechaCalculoMantenimiento, hoy);
        }

        if (!admision.horaValida(horaOperacion)) {
            return res.status(400).json({
                ok: false,
                message: 'La hora de operación no es válida'
            });
        }

        if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(comprobanteData)) {
            return res.status(400).json({
                ok: false,
                message: 'Adjunta una imagen o PDF válido; los PDF se procesan como imagen de su primera página'
            });
        }

        if (comprobanteData.length > 1500000) {
            return res.status(413).json({
                ok: false,
                message: 'El comprobante procesado es demasiado grande'
            });
        }

        // El flujo público de Casa Club conserva su validación original.
        let comprobado,identificadoresVerificados;
        if(publicoCasaClub){
          comprobado=await comprobarDestino({comprobanteData,folioOperacion,fechaOperacion,horaOperacion,monto,exigirCampos:true});
          identificadoresVerificados=idsBanco.almacenarVerificados(comprobado.extraido,folioOperacion,comprobado.texto);
        }else{
          comprobado=await admision.prepararReporte({comprobanteData,folioOperacion,fechaOperacion,horaOperacion:horaDeclarada,monto});
          folioOperacion=comprobado.folioOperacion;
          identificadoresVerificados=comprobado.meta;
        }
        textoOcr=comprobado.texto;

        const existente = await PagoReportado.findOne({
            where: { folioOperacion }
        });

        if (existente) {
            return res.status(409).json({
                ok: false,
                message: 'Ese folio de operación ya fue reportado'
            });
        }

        let [casa, usuario] = await Promise.all([
            Casa.findByPk(casaId, {
                attributes: ['id', 'calle', 'numero']
            }),
            publicoCasaClub?Promise.resolve(null):Usuario.findByPk(usuarioId, {
                attributes: ['id', 'nombre', 'apellidoPaterno', 'apellidoMaterno']
            })
        ]);

        if (!casa) {
            return res.status(404).json({
                ok: false,
                message: 'No fue posible localizar tu vivienda'
            });
        }

        // Antes de crear otro acuse pendiente, exigir evidencia que el correo
        // bancario pueda contrastar: clave o referencia; el folio solo si el
        // aviso autenticado realmente publica ESE mismo folio.
        await verificarPosibilidad({textoOcr,casa,fechaOperacion,horaOperacion,monto});

        let cuotaExtraordinaria = null;
        let cargoExtraordinario = null;
        let reservaCasaClub = null;
        let cortesRecargo = null;
        let aplicacionCuotas = null;
        let requerido;
        let recargo = 0;
        let concepto;

        if (tipoPago === 'EXTRAORDINARIO') {
            const extraId = Number(req.body.cargoExtraordinarioId);

            if (!Number.isInteger(extraId) || extraId <= 0) {
                return res.status(400).json({
                    ok: false,
                    message: 'Selecciona el proyecto al que deseas hacer tu aportación'
                });
            }

            cargoExtraordinario=await CargoExtraordinario.findOne({where:{id:extraId,casaId},include:[{model:CuotaExtraordinaria,as:'cuota',required:true,where:{activo:true}}]});
            cuotaExtraordinaria=cargoExtraordinario?.cuota;

            if (!cuotaExtraordinaria) {
                return res.status(404).json({
                    ok: false,
                    message: 'La cuota extraordinaria ya no está disponible'
                });
            }

            requerido = Number(cargoExtraordinario.monto);
            concepto = 'Aportación libre al proyecto: ' + cuotaExtraordinaria.concepto;
        } else if(tipoPago==='CASA_CLUB'){
            const reservaId=publicoCasaClub?Number(req.reservaPublica.id):Number(req.body.reservaCasaClubId);
            reservaCasaClub=await ReservaCasaClub.findOne({where:{id:reservaId,casaId,estatus:{[require('sequelize').Op.in]:['PENDIENTE','APROBADA']},pagado:false}});
            if(!reservaCasaClub)return res.status(404).json({ok:false,message:'No existe una solicitud activa de Casa Club para esta vivienda'});
            if(!reservaCasaClub.fechaBloqueada||reservaCasaClub.fechaBloqueada!==reservaCasaClub.fecha||!reservaCasaClub.fechaLimitePago||fechaMexico()>reservaCasaClub.fechaLimitePago||fechaOperacion>reservaCasaClub.fechaLimitePago)
                return res.status(409).json({ok:false,message:'Venció el plazo para subir el comprobante de casa club'});
            requerido=Number(reservaCasaClub.cuotaRecuperacion)+Number(reservaCasaClub.depositoGarantia)+Number(reservaCasaClub.limpieza);
            concepto='Casa club · '+reservaCasaClub.fecha+' (renta $'+reservaCasaClub.cuotaRecuperacion+', depósito $'+reservaCasaClub.depositoGarantia+', limpieza $'+reservaCasaClub.limpieza+')';
        } else {
            // Validar en el backend, no confiar en importes del navegador ni OCR.
            // El recibo solo registra una solicitud: hasta validar contra el banco
            // no se activan TAGs físicos.
            transaction = await sequelize.transaction({ isolationLevel: 'READ COMMITTED' });
            if(conReparto){
                const plan=await repartoService.cotizar(usuarioId,req.body.reparto,monto,fechaCalculoMantenimiento,transaction);
                aplicacionCuotas=plan;
                casaId=plan.distribuciones[0].casaId;
                casa=await Casa.findByPk(casaId,{transaction});
                requerido=monto;
                recargo=plan.distribuciones.reduce((sum,d)=>sum+centavos(d.plan.recargo),0)/100;
                concepto='Mantenimiento distribuido entre '+plan.distribuciones.length+' vivienda(s). Ver desglose del depósito.';
            }else{
            const rule = await cuotasMantenimiento.cotizar(casaId, fechaCalculoMantenimiento, req.body.monto, transaction);
            aplicacionCuotas = rule;
            cortesRecargo = rule.cortesRecargo;
            requerido = rule.total;
            recargo = rule.recargo;
            concepto = (rule.abonoParcial ? 'Abono parcial de mantenimiento: sin avance de vigencia. Faltan $' + rule.faltante.toFixed(2) + ' para completar una mensualidad. ' : 'Mantenimiento: ' + rule.meses + ' mensualidad(es) ') +
                '(mensualidades consecutivas desde el último corte cubierto). ' +
                (rule.recargo > 0 ? 'Recargos por ' + cortesRecargo.length + ' corte(s) vencido(s): $' + rule.recargo + '.' : 'Sin recargos pendientes.');
            }
        }

        if (!Number.isFinite(monto) || monto <= 0 || (tipoPago === 'CASA_CLUB' && Math.abs(monto - requerido) > 0.009)) {
            return res.status(400).json({
                ok: false,
                message: tipoPago === 'CASA_CLUB' ? 'Casa Club requiere exactamente $' + requerido.toFixed(2) + ' MXN' : 'El importe debe ser mayor que cero'
            });
        }

        if (!transaction) transaction = await sequelize.transaction();
        if(cargoExtraordinario||reservaCasaClub){
          if(cargoExtraordinario){
            // Bloqueo de la meta evita que dos aportaciones simultáneas rebasen el límite.
            const locked=await CargoExtraordinario.findOne({where:{id:cargoExtraordinario.id,casaId},
              transaction,lock:transaction.LOCK.UPDATE,
              include:[{model:CuotaExtraordinaria,as:'cuota',required:true,where:{activo:true}}]});
            if(!locked)throw Object.assign(new Error('El proyecto ya no está disponible'),{status:409});
            const saldo=await consultarSaldoCargo(locked,{transaction});
            if(saldo.restante<=0)throw Object.assign(new Error('Ya se alcanzó la meta de esta vivienda'),{status:409});
            if(centavos(monto)>centavos(saldo.disponible))throw Object.assign(
              new Error('Puedes aportar hasta $'+saldo.disponible.toFixed(2)+
              '. Ya aportado: $'+saldo.abonado.toFixed(2)+
              '. En revisión: $'+saldo.pendienteValidacion.toFixed(2)+'.'),{status:409});
            requerido=saldo.restante;
          }
          if(reservaCasaClub){
            const locked=await ReservaCasaClub.findByPk(reservaCasaClub.id,{transaction,lock:transaction.LOCK.UPDATE});
            if(!locked||!['PENDIENTE','APROBADA'].includes(locked.estatus)||locked.pagado||locked.fechaBloqueada!==locked.fecha||!locked.fechaLimitePago||fechaMexico()>locked.fechaLimitePago||fechaOperacion>locked.fechaLimitePago){const e=new Error('La reservación ya no está vigente para pagar');e.status=409;throw e;}
          }
          // El comprobante pendiente ya bloquea ese cargo; no duplicar folios.
          const where=cargoExtraordinario?{cargoExtraordinarioId:cargoExtraordinario.id}:{reservaCasaClubId:reservaCasaClub.id};
          const existenteConcepto=await PagoReportado.findOne({where:{...where,estatus:{[require('sequelize').Op.in]:['PENDIENTE_VALIDACION','VALIDADO']}},transaction});
          const manual=await PagoManualConcepto.findOne({where:cargoExtraordinario?{cargoExtraordinarioId:cargoExtraordinario.id}:{reservaCasaClubId:reservaCasaClub.id},transaction});
          if(reservaCasaClub&&(existenteConcepto||manual)){const e=new Error('Esta reserva ya tiene un pago o comprobante pendiente');e.status=409;throw e;}
        }

        const year = new Date().getFullYear();
        const folio = await generarSiguienteFolio(year, transaction);
        // Identificador oficial del recibo según el concepto. No modificar
        // el folio de acuse interno ni el identificador de la transferencia.
        const folioRecibo=require('../services/folio-recibo-mj.service').componer({
            fechaOperacion,calle:casa.calleCorrecta||casa.calle,
            numero:casa.numero,tipoPago
        });
        const now = new Date();

        const pago = await PagoReportado.create({
            casaId,
            usuarioId,
            tipoPago,
            cuotaExtraordinariaId: cuotaExtraordinaria?.id || null,
            cargoExtraordinarioId:cargoExtraordinario?.id||null,
            reservaCasaClubId:reservaCasaClub?.id||null,
            folioReporte: folio,
            folioOperacion,
            fechaOperacion,
            horaOperacion: horaOperacion.length === 5
                ? horaOperacion + ':00'
                : horaOperacion,
            concepto,
            monto,
            montoRequerido: requerido,
            recargo: Math.min(recargo, monto),
            cortesRecargo,
            aplicacionCuotas,
            calleSnapshot: casa.calle,
            numeroCasaSnapshot: casa.numero,
            nombreReportante: publicoCasaClub?String(req.reservaPublica.solicitante).slice(0,250):nombreCompleto(usuario) || 'Residente',
            comprobanteData,
            comprobanteNombre: comprobanteNombre || null,
            comprobanteMime: comprobanteMime || 'image/jpeg',
            textoOcr: textoOcr || null,
            identificadoresVerificados,
            estatus: 'PENDIENTE_VALIDACION',
            bitacoraValidacion:admision.revisionManual(identificadoresVerificados)?bitacora.agregar(null,identificadoresVerificados.motivo==='OCR_NO_DISPONIBLE'?'OCR_NO_DISPONIBLE':'OCR_NO_CONCLUYENTE','OCR_INICIAL'):null,
            verificacionBancaria: {version:1,horaNoInformada:!horaDeclarada,etapa:admision.revisionManual(identificadoresVerificados)?'DATOS_INCOMPLETOS':'RECIBIDO',detalle:admision.revisionManual(identificadoresVerificados)?'Comprobante recibido. La lectura no es concluyente; el depósito continúa en revisión sin acreditación.':'Comprobante recibido. Se programó su conciliación con Titan.',fechaRevision:null,avisosConsultados:0,avisosAutenticados:0,coincidencias:0},
            reciboFolio: folioRecibo,
            fechaEmisionRecibo: now
        }, { transaction });


        await transaction.commit();
        transaction = null;
        // No bloquear la respuesta: primero aparece en MIS RECIBOS como EN REVISIÓN.
        // La conciliación procesa únicamente depósitos cuya evidencia sea inequívoca.
        if (process.env.PAGOS_BANK_AUTO_VALIDATE==='true') {
            try { require('../services/banco-correo-worker.service').programarRevision(); }
            catch (error) { console.error('[Bancos] No fue posible programar revisión:',error.message); }
        }

        const pagoCompleto = await PagoReportado.findByPk(pago.id, {
            include: [{
                model: CuotaExtraordinaria,
                as: 'cuotaExtraordinaria',
                required: false,
                attributes: ['id', 'concepto', 'monto']
            }]
        });

        try {
            const pdf = await generarReciboPagoReportado(pagoCompleto);
            const reciboPdfUrl = construirUrlRecibo(req, pagoCompleto.id);

            await PagoReportado.update({
                reciboPdfUrl,
                reciboPdfData: pdf.buffer,
                reciboPdfNombre: pdf.fileName,
                reciboPdfMime: pdf.mimeType,
                actualizadoEn: new Date()
            },{where:{id:pagoCompleto.id,estatus:pagoCompleto.estatus}});
            await pagoCompleto.reload();
        } catch (pdfError) {
            console.error('Pago guardado; error al generar recibo:', pdfError);
        }

        return res.status(201).json({
            ok: true,
            message: 'Pago reportado y en revisión bancaria automática',
            data: pagoSeguro(req, pagoCompleto),
            vigencia: null
        });
    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({
                ok: false,
                message: 'Este comprobante ya fue registrado'
            });
        }

        console.error('Error al reportar pago:', error);
        return res.status(error.status || 500).json({
            ok: false,
            message: error.status ? error.message : 'No fue posible registrar el comprobante de pago',
            code: error.status ? error.code : undefined,
            camposFaltantes: error.status ? error.camposFaltantes : undefined,
            camposCorreo: error.status ? error.camposCorreo : undefined,
            error: process.env.NODE_ENV === 'development'
                ? error.message
                : undefined
        });
    }
}

async function descargarRecibo(req, res) {
    try {
        const id=Number(req.params.id);
        if(Number.isSafeInteger(id)&&id<0){
            // No aceptar casaId del cliente: solo la vivienda activa autorizada.
            const manual=(await recibosConfirmados.listar(req.usuario.casaId)).find(p=>p.id===id);
            if(!manual)return res.status(404).json({ok:false,message:'Recibo no encontrado'});
            const pdf=await generarReciboPagoReportado(manual);
            res.setHeader('Content-Type',pdf.mimeType);
            res.setHeader('Content-Disposition','inline; filename="'+pdf.fileName.replace(/"/g,'')+'"');
            res.setHeader('Cache-Control','private, no-store');
            return res.send(pdf.buffer);
        }
        const pago = await PagoReportado.findOne({
            where: {
                id: Number(req.params.id),
                ...(['SUPER_ADMIN','ADMINISTRADOR'].includes(req.usuario.rol)
                    ? {} : repartoService.condicionLectura(req.usuario.casaId,req.usuario.usuarioId))
            },
            include: [{
                model: CuotaExtraordinaria,
                as: 'cuotaExtraordinaria',
                required: false,
                attributes: ['id', 'concepto', 'monto']
            }]
        });

        if (!pago) {
            return res.status(404).json({
                ok: false,
                message: 'Recibo no encontrado'
            });
        }

        // Compatibilidad con recibos creados antes de guardar PDFs en MySQL:
        // se regeneran una sola vez y quedan persistidos en la base de datos.
        if (!pago.reciboPdfData || (pago.estatus === 'VALIDADO' && (!pago.reciboFolio || String(pago.reciboPdfNombre||'').startsWith('Acuse_Revision_')))) {
            if(pago.estatus==='VALIDADO'&&!pago.reciboFolio)await pago.update(recibosConfirmacion.camposConfirmacion(pago));
            const pdf = await generarReciboPagoReportado(pago);
            const [guardado]=await PagoReportado.update({
                reciboPdfData: pdf.buffer,
                reciboPdfNombre: pdf.fileName,
                reciboPdfMime: pdf.mimeType,
                reciboPdfUrl: construirUrlRecibo(req, pago.id),
                actualizadoEn: new Date()
            },{where:{id:pago.id,estatus:pago.estatus}});
            // El acuse pendiente no puede sobrescribir un recibo confirmado.
            if(!guardado)return res.status(409).json({ok:false,message:'El estado del pago cambió. Abre nuevamente el recibo actualizado.'});
            await pago.reload();
        }

        const fileName = pago.reciboPdfNombre ||
            ('Recibo_' + (pago.reciboFolio || pago.id) + '.pdf');

        res.setHeader('Content-Type', pago.reciboPdfMime || 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            'inline; filename="' + fileName.replace(/"/g, '') + '"'
        );
        res.setHeader('Cache-Control', 'private, no-store');

        return res.send(pago.reciboPdfData);
    } catch (error) {
        console.error('Error al descargar recibo PDF:', error);
        return res.status(500).json({
            ok: false,
            message: 'No fue posible abrir el recibo'
        });
    }
}

async function obtenerComprobantePropio(req,res){
 try{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1||!req.usuario.casaId)return res.status(404).json({ok:false,message:'Comprobante no encontrado'});
  const row=await PagoReportado.findOne({where:{id,...repartoService.condicionLectura(req.usuario.casaId,req.usuario.usuarioId)},attributes:['id','comprobanteData','comprobanteNombre','comprobanteMime']});
  if(!row)return res.status(404).json({ok:false,message:'Comprobante no encontrado'});
  res.setHeader('Cache-Control','private, no-store');
  return res.json({ok:true,data:{comprobanteData:row.comprobanteData,comprobanteNombre:row.comprobanteNombre,comprobanteMime:row.comprobanteMime}});
 }catch(e){console.error('Comprobante propio:',e);return res.status(503).json({ok:false,message:'No fue posible consultar el comprobante'});}
}
// El reintento reutiliza la evidencia guardada y SOLO retorna a revisión.
// La aprobación sigue siendo exclusiva del worker bancario.
async function reintentarValidacion(req,res){
  try{
    const id=Number(req.params.id);
    if(!Number.isSafeInteger(id)||id<1||String(id)!==String(req.params.id||'')||!req.usuario.casaId)
      return res.status(404).json({ok:false,message:'Comprobante no encontrado.'});
    const data=await require('../services/pagos-reintento-validacion.service').solicitarReintento({
      pagoId:id,casaId:Number(req.usuario.casaId),usuarioId:Number(req.usuario.usuarioId)
    });
    res.setHeader('Cache-Control','private, no-store');
    return res.json({ok:true,data,message:'Se volvió a solicitar la comprobación del mismo recibo. Sigue en revisión bancaria.'});
  }catch(error){
    if(!error.status)console.error('[Pagos][Reintento]',error);
    return res.status(error.status||503).json({ok:false,message:error.status?error.message:'No fue posible reintentar la validación.'});
  }
}
// Refrescar no es solo un GET: reprograma una conciliación real con Titan
// si el recibo de esa vivienda sigue pendiente, sin generar un pago nuevo.
async function actualizarVerificacion(req,res){
 try{
  const id=Number(req.params.id);
  if(!Number.isSafeInteger(id)||id<1||String(id)!==String(req.params.id||'')||!req.usuario.casaId)
   return res.status(404).json({ok:false,message:'Comprobante no encontrado.'});
  const data=await require('../services/pagos-reintento-validacion.service').solicitarActualizacionPendiente({
   pagoId:id,casaId:Number(req.usuario.casaId),usuarioId:Number(req.usuario.usuarioId)
  });
  res.setHeader('Cache-Control','private, no-store');
  return res.json({ok:true,data,message:data.mensaje||
   (data.programada?'Nueva comprobación con Titan solicitada. El recibo sigue en revisión hasta la confirmación bancaria.':
    'El pago ya está validado; no es necesario volver a comprobarlo.')});
 }catch(error){
  if(!error.status)console.error('[Pagos][Actualizar verificación]',error);
  return res.status(error.status||503).json({ok:false,
   message:error.status?error.message:'No fue posible solicitar una nueva consulta bancaria.'});
 }
}

module.exports = { actualizarVerificacion, reintentarValidacion, confirmarPagoDesdeBanco, confirmarPagoDirectoAdministracion,
    obtenerConfiguracion,
    listarMisPagos,
    listarCuotasExtraordinarias,
    crearCuotaExtraordinaria,
    obtenerAdeudos,
    desactivarCuotaExtraordinaria,
    reportarPago,
    descargarRecibo, obtenerComprobantePropio, cotizacionMantenimiento, obtenerVigencia, inicializarVigencia, listarPendientes, obtenerComprobante
};

async function obtenerVigencia(req, res) {
    try {
        if (!req.usuario.casaId) return res.status(400).json({ ok: false, message: 'Selecciona una vivienda' });
        return res.json({ ok: true, data: await sequelize.transaction({ isolationLevel: 'READ COMMITTED' }, async transaction => {
            const {cuotas,tarifa,exencionesRecargo}=await cuotasMantenimiento.cargar(req.usuario.casaId,transaction);
            return require('../services/cuotas-mantenimiento-calculo').contextoCuotas(cuotas,fechaMexico(),tarifa,exencionesRecargo);
        }) });
    } catch (error) { return res.status(503).json({ ok: false, message: 'No fue posible consultar la vigencia' }); }
}
async function inicializarVigencia(req, res) {
    try {
        const casaId = Number(req.params.casaId);
        if (!Number.isSafeInteger(casaId) || casaId <= 0) throw Object.assign(new Error('Vivienda inválida'), { status: 400 });
        const row = await sequelize.transaction({ isolationLevel: 'READ COMMITTED' }, transaction =>
            vigenciaService.inicializar(casaId, req.body.fechaFinal, BASE_MANTENIMIENTO, req.usuario.usuarioId, transaction));
        return res.json({ ok: true, data: vigenciaService.resumen(row) });
    } catch (error) { return res.status(error.status || 503).json({ ok: false, message: error.status ? error.message : 'No fue posible configurar la vigencia' }); }
}
async function listarPendientes(req, res) {
    try {
        const rows = await PagoReportado.findAll({ where: { estatus: 'PENDIENTE_VALIDACION' }, include: [{ model: Casa, as: 'casa', required: false, attributes: ['id', 'calle', 'calleCorrecta', 'numero'] }], order: [['creadoEn', 'ASC']], limit: 100, attributes: { exclude: ['comprobanteData', 'textoOcr', 'reciboPdfData', 'identificadoresVerificados'] } });
        return res.json({ ok: true, data: rows.map(row => pagoSeguro(req, row)) });
    } catch (error) { return res.status(503).json({ ok: false, message: 'No fue posible consultar los comprobantes pendientes' }); }
}
// Única vía para validar un comprobante reportado: conciliación contra el buzón.
async function confirmarPagoDesdeBanco(pagoId, correoHash, claveRastreo, avisoRastreo=null) {
    if (!Number.isSafeInteger(Number(pagoId)) || Number(pagoId) <= 0
        || typeof correoHash !== 'string' || !/^[a-f0-9]{64}$/.test(correoHash))
        throw Object.assign(new Error('Confirmación bancaria inválida'), { status: 400 });
    return sequelize.transaction({ isolationLevel: 'READ COMMITTED' }, async transaction => {
            const pago = await PagoReportado.findByPk(pagoId, { transaction, lock: transaction.LOCK.UPDATE });
            if (!pago) throw Object.assign(new Error('Pago no encontrado'), { status: 404 });
            const rastreoCompleto=require('../services/banco-rastreo-completo.service');
            const porRastreo=Boolean(avisoRastreo&&rastreoCompleto.evaluar(pago,avisoRastreo).ok&&
                require('../services/banco-correo.service').huellaMensaje(avisoRastreo.id)===correoHash&&
                rastreoCompleto.clave(avisoRastreo.tracking)===rastreoCompleto.clave(claveRastreo));
            if(avisoRastreo&&!porRastreo)throw Object.assign(new Error('El cotejo completo dejó de ser compatible.'),{status:409});
            if (admision.revisionManual(pago.identificadoresVerificados)&&!porRastreo)throw Object.assign(new Error('La lectura del comprobante aún requiere revisión.'),{status:409});
            if(porRastreo){
                const {Op}=require('sequelize'),directo=require('../services/pagos-confirmacion-directa.service');
                const clave=rastreoCompleto.clave(claveRastreo);
                const previos=await PagoReportado.findAll({where:{id:{[Op.ne]:pago.id},estatus:{[Op.in]:['VALIDADO','PENDIENTE_VALIDACION']},
                  [Op.or]:[{folioOperacion:{[Op.in]:rastreoCompleto.variantes(clave)}},{operacionBancariaHash:directo.huella(clave)},{estatus:'VALIDADO',monto:pago.monto}]},
                  attributes:['id','folioOperacion','operacionBancariaHash','identificadoresVerificados','textoOcr'] ,transaction});
                if(previos.some(q=>q.operacionBancariaHash===directo.huella(clave)||
                 [q.folioOperacion,idsBanco.identificadoresPago(q).claveRastreo,idsBanco.identificadoresPago(q).folio].some(v=>rastreoCompleto.clave(v)===clave||directo.claveNormal(v)===directo.claveNormal(clave))))
                    throw Object.assign(new Error('Otro reporte usa el mismo rastreo; se requiere conciliación.'),{status:409});
                // No reescribir folio, fecha ni evidencia OCR. La huella de
                // operación canónica y el plan de cuotas se validan en la
                // misma transacción de siempre.
            }
            if (pago.estatus !== 'PENDIENTE_VALIDACION')
                throw Object.assign(new Error('El pago ya no está pendiente de validación bancaria'), { status: 409 });
            // El recargo calculado al reportar el pago queda protegido.
            const recargo = pago.recargo;
            if (centavos(recargo) > centavos(pago.monto)) throw Object.assign(new Error('El recargo no puede superar el pago'), { status: 400 });
            if (pago.tipoPago !== 'MANTENIMIENTO' && centavos(recargo) !== 0) throw Object.assign(new Error('Este concepto no lleva recargo de mantenimiento'), { status: 400 });
            const operacionBancariaHash=require('../services/pagos-confirmacion-directa.service').huella(porRastreo?rastreoCompleto.clave(claveRastreo):claveRastreo);
            await pago.update({ ...recibosConfirmacion.camposConfirmacion(pago),estatus: 'VALIDADO', recargo, correoBancarioHash: correoHash, operacionBancariaHash, validadoPorUsuarioId: null,
                fechaValidacion: new Date(), actualizadoEn: new Date(),
                verificacionBancaria: {...(pago.verificacionBancaria||{}),version:1,etapa:'VALIDADO',
                  fechaRevision:new Date().toISOString(),
                  detalle:'Pago confirmado mediante notificación bancaria autorizada, relacionada de forma única con el comprobante, con importe, fecha y cuenta destino compatibles.'},
                observacionesRevision: 'Validado automáticamente por coincidencia de notificación bancaria de remitente autorizado.' }, { transaction });
            const vigencia = pago.tipoPago === 'MANTENIMIENTO'
                ? (repartoService.esReparto(pago.aplicacionCuotas) ? await repartoService.confirmar(pago,transaction) : await cuotasMantenimiento.confirmar(pago, transaction)) : null;
            if(pago.tipoPago==='CASA_CLUB'){
                // MISMA confirmación atómica de Titan que Mantenimiento: la captura
                // solamente deja el reporte PENDIENTE; el aviso bancario completo
                // permite aprobar la fecha automáticamente sin intervención humana.
                const confirmada=await require('../services/casa-club-pago-automatico.service')
                    .aplicarConfirmacion({pago,transaction});
                transaction.afterCommit(()=>{
                    setImmediate(()=>{
                        void require('../services/casa-club-avisos.service')
                            .notificarConfirmacionBancaria(confirmada)
                            .catch(error=>console.warn('[Casa Club] Reserva conciliada; aviso SMTP pendiente:',error?.message));
                    });
                });
            }
            recibosConfirmacion.programar(pago.id,transaction);
            return { pago: pago, vigencia };
        });
}

// Vía administrativa EXPLÍCITA para un abono comprobado directamente
// en el banco. No inventa un correo, no altera el reporte original.
async function confirmarPagoDirectoAdministracion(pagoId,entrada,usuarioId){
 const directo=require('../services/pagos-confirmacion-directa.service');
 const {Op}=require('sequelize');
 return sequelize.transaction({isolationLevel:'READ COMMITTED'},async transaction=>{
  const pago=await PagoReportado.findByPk(pagoId,{transaction,lock:transaction.LOCK.UPDATE});
  if(!pago)throw Object.assign(new Error('Pago no encontrado'),{status:404});
  const evidencia=directo.validar(pago,entrada,usuarioId);
  // Revisar acreditaciones históricas previas al nuevo índice. El índice
  // único protege también contra confirmaciones simultáneas por el worker.
  const previos=await PagoReportado.findAll({where:{id:{[Op.ne]:pago.id},estatus:'VALIDADO',
   [Op.or]:[{operacionBancariaHash:evidencia.hash},{monto:pago.monto}]},
   attributes:['id','casaId','fechaOperacion','monto','folioOperacion','identificadoresVerificados','textoOcr','operacionBancariaHash'],transaction});
  const usado=previos.some(p=>p.operacionBancariaHash===evidencia.hash||
   [p.folioOperacion,idsBanco.identificadoresPago(p).claveRastreo,idsBanco.identificadoresPago(p).folio].some(v=>directo.claveNormal(v)===evidencia.clave)||
   (String(p.casaId)===String(pago.casaId)&&String(p.fechaOperacion)===String(pago.fechaOperacion)));
  if(usado)throw Object.assign(new Error('Existe una acreditación previa potencialmente relacionada. Revisa el historial antes de aplicar otra vez.'),{status:409});
  if(centavos(pago.recargo)>centavos(pago.monto))throw Object.assign(new Error('El recargo no puede superar el pago.'),{status:409});
  const now=new Date();
  await pago.update({...recibosConfirmacion.camposConfirmacion(pago,now),estatus:'VALIDADO',operacionBancariaHash:evidencia.hash,validadoPorUsuarioId:usuarioId,
   fechaValidacion:now,actualizadoEn:now,verificacionBancaria:{...(pago.verificacionBancaria||{}),etapa:'VALIDADO',
   metodoVinculo:'CONFIRMACION_ADMINISTRATIVA_DIRECTA',fechaRevision:now.toISOString(),
   detalle:'Depósito confirmado directamente en el banco por Administración; el comprobante original se conserva.',
   confirmacionAdministrativa:{usuarioId,fecha:now.toISOString(),motivo:evidencia.motivo}},
   observacionesRevision:'Confirmación administrativa directa en banco, no por Titan.'},{transaction});
  const vigencia=repartoService.esReparto(pago.aplicacionCuotas)?await repartoService.confirmar(pago,transaction):await cuotasMantenimiento.confirmar(pago,transaction);
  recibosConfirmacion.programar(pago.id,transaction);
  return {id:pago.id,estatus:pago.estatus,reciboFolio:pago.reciboFolio,vigencia};
 });
}

async function obtenerComprobante(req, res) {
    try {
        const row = await PagoReportado.findByPk(req.params.id, { attributes: ['id', 'comprobanteData'] });
        if (!row) return res.status(404).json({ ok: false, message: 'Comprobante no encontrado' });
        res.setHeader('Cache-Control', 'no-store');
        return res.json({ ok: true, data: { comprobanteData: row.comprobanteData } });
    } catch (error) { return res.status(503).json({ ok: false, message: 'No fue posible consultar el comprobante' }); }
}

async function cotizacionMantenimiento(req,res) {
    try {
        if (!req.usuario.casaId) return res.status(400).json({ ok:false, message:'Selecciona una vivienda' });
        const hoy = fechaMexico();
        const resuelta = resolverFechaCapturada(req.query.fechaOperacion, req.query.horaOperacion);
        if (!resuelta.ok) return res.status(400).json({ok:false,message:resuelta.mensaje});
        const fechaReportada = resuelta.fechaOperacion;
        // Cobrar solo cortes efectivamente vencidos a la fecha de hoy.
        const fechaCalculo = validarOperacion(fechaReportada > hoy ? hoy : fechaReportada, hoy);
        const data = await sequelize.transaction({ isolationLevel:'READ COMMITTED' }, transaction =>
            cuotasMantenimiento.cotizar(req.usuario.casaId, fechaCalculo, req.query.monto || null, transaction));
        data.fechaHoy = hoy;
        data.fechaOperacionReal = fechaReportada;
        data.fechaComprobante = resuelta.fechaComprobante;
        data.fechaCalculoRecargos = fechaCalculo;
        data.fechaPosterior = fechaReportada > hoy;
        data.ajusteSpei = resuelta.ajusteSpei;
        res.setHeader('Cache-Control','private, no-store');
        return res.json({ ok:true, data });
    } catch (e) { return res.status(e.status || 503).json({ ok:false, message:e.status ? e.message : 'No fue posible consultar las cuotas de la vivienda. Intenta nuevamente.' }); }
}
