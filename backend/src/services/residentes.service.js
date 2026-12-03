const {esViviendaVisible}=require('./viviendas-visibles.service');
const { Op } = require('sequelize');
const db = require('../config/database');
const { Casa, Condomino, CondominoVivienda } = require('../models');
const { admin, fallo } = require('./viviendas.service');

function identificador(value) {
    const n = Number(value);
    if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(n)) throw fallo(400, 'Identificador inválido');
    return n;
}
function texto(value, max, nombre, obligatorio = false) {
    if (value != null && typeof value !== 'string') throw fallo(400, `${nombre} inválido`);
    const result = String(value ?? '').trim();
    if (result.length > max || (obligatorio && !result)) throw fallo(400, `Revisa ${nombre} (máximo ${max} caracteres)`);
    return result || null;
}
function validar(body) {
    const modo = body.modo;
    if (!['ALTA', 'EDITAR', 'VINCULAR'].includes(modo)) throw fallo(400, 'Operación inválida');
    const nombreCompleto = texto(body.nombreCompleto, 150, 'el nombre', true);
    const telefono = texto(body.telefono, 25, 'el teléfono');
    const correo = texto(body.correo, 150, 'el correo')?.toLowerCase() || null;
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw fallo(400, 'Correo inválido');
    if (typeof body.enRenta !== 'boolean' || typeof body.actualizarContacto !== 'boolean') throw fallo(400, 'Indica el estado de renta y contacto principal');
    const tieneInquilino = Object.hasOwn(body,'inquilinoNombre') || Object.hasOwn(body,'inquilinoTelefono');
    const inquilinoNombre = tieneInquilino ? texto(body.inquilinoNombre,150,'el nombre del inquilino') : undefined;
    const inquilinoTelefono = tieneInquilino ? texto(body.inquilinoTelefono,25,'el teléfono del inquilino') : undefined;
    const tieneCorreoInquilino = Object.hasOwn(body,'inquilinoCorreo');
    const inquilinoCorreo = tieneCorreoInquilino ? texto(body.inquilinoCorreo,150,'el correo del inquilino') : undefined;
    if(inquilinoCorreo&&!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(inquilinoCorreo))throw fallo(400,'Correo del inquilino inválido');
    const observaciones = texto(body.observaciones, 3000, 'las observaciones');
    const residenteId = modo === 'ALTA' ? null : identificador(body.residenteId);
    if (body.desvincularUsuarioIds != null && (!Array.isArray(body.desvincularUsuarioIds) || body.desvincularUsuarioIds.length)) {
        throw fallo(400, 'Gestiona las cuentas vinculadas desde Mis viviendas');
    }
    return { modo, nombreCompleto, telefono, correo, enRenta: body.enRenta, observaciones,
        actualizarContacto: body.actualizarContacto, residenteId, tieneInquilino, inquilinoNombre, inquilinoTelefono, tieneCorreoInquilino, inquilinoCorreo };
}
async function detalle(actor, casaId) {
    if (!admin(actor.rol)) throw fallo(403, 'Solo Administración puede gestionar residentes');
    casaId = identificador(casaId);
    const casa = await Casa.findByPk(casaId, { attributes: ['id', 'calle', 'calleCorrecta', 'numero', 'nombre', 'telefono', 'correo', 'enRenta', 'observaciones', 'inquilinoNombre', 'inquilinoTelefono', 'inquilinoCorreo'] });
    if (!casa || !esViviendaVisible(casa)) throw fallo(404, 'Vivienda no encontrada');
    const residentes = await Condomino.findAll({ where: { activo: true }, include: [{ model: Casa, as: 'viviendas', attributes: [], where: { id: casaId }, through: { attributes: [], where: { activo: true } }, required: true }], order: [['id', 'ASC']] });
    return { casa, residentes };
}
async function guardar(actor, casaId, body) {
    if (!admin(actor.rol)) throw fallo(403, 'Solo Administración puede gestionar residentes');
    casaId = identificador(casaId);
    const data = validar(body);
    return db.transaction({ isolationLevel: 'READ COMMITTED' }, async transaction => {
        const options = { transaction, lock: transaction.LOCK.UPDATE };
        const casa = await Casa.findByPk(casaId, options);
        if (!casa) throw fallo(404, 'Vivienda no encontrada');
        let anterior = null;
        if (data.residenteId) {
            anterior = await Condomino.findOne({ where: { id: data.residenteId, activo: true }, ...options });
            const link = await CondominoVivienda.findOne({ where: { condominoId: data.residenteId, viviendaId: casaId, activo: true }, ...options });
            if (!anterior || (data.modo === 'EDITAR' && !link)) throw fallo(409, 'El residente ya no está activo en esta vivienda. Actualiza el padrón.');
            if (data.modo === 'VINCULAR' && link) throw fallo(409, 'El condómino ya está vinculado a esta vivienda.');
        }
        const duplicate = await Condomino.findOne({ where: { activo: true,
            nombreCompleto: anterior && data.modo === 'VINCULAR' ? anterior.nombreCompleto : data.nombreCompleto, ...(data.residenteId ? { id: { [Op.ne]: data.residenteId } } : {}) },
            include: [{ model: Casa, as: 'viviendas', attributes: [], where: { id: casaId }, through: { attributes: [], where: { activo: true } }, required: true }], ...options });
        if (duplicate) throw fallo(409, 'Ya existe un residente activo con ese nombre en la vivienda');
        const now = new Date();
        const values = { nombreCompleto: data.nombreCompleto, telefono: data.telefono, correo: data.correo, actualizadoEn: now };
        let residente;
        if (data.modo === 'VINCULAR') {
            residente = anterior;
        } else if (data.modo === 'EDITAR') {
            residente = await anterior.update(values, { transaction });
        } else {
            residente = await Condomino.create({ ...values, activo: true, fechaRegistro: now, creadoEn: now }, { transaction });
        }
        const [vinculo] = await CondominoVivienda.findOrCreate({ where: { condominoId: residente.id, viviendaId: casaId }, defaults: { activo: true }, transaction });
        await vinculo.update({ activo: true, actualizadoEn: now }, { transaction });
        await casa.update({ enRenta: data.enRenta, observaciones: data.observaciones,
            ...(!data.enRenta ? {inquilinoNombre:null,inquilinoTelefono:null,inquilinoCorreo:null,destinatarioRecibo:null} : data.tieneInquilino ? {inquilinoNombre:data.inquilinoNombre,inquilinoTelefono:data.inquilinoTelefono} : {}),
            ...(data.enRenta&&!casa.enRenta?{destinatarioRecibo:null}:{}),
            ...(data.enRenta&&data.tieneCorreoInquilino?{inquilinoCorreo:data.inquilinoCorreo}:{}),
            ...(data.actualizarContacto ? { nombre: residente.nombreCompleto, telefono: residente.telefono, correo: residente.correo } : {}) }, { transaction });
        // La vivienda conserva su ID, cuotas, pagos, vigencia y TAGs.
        return { residente, casaId };
    });
}

/**
 * Alta rápida desde Análisis de cuotas.
 * Solo cambia el nombre principal de la vivienda y registra su vínculo de
 * condómino; teléfonos, correo, renta, cuotas, TAGs y cuentas quedan intactos.
 */
async function registrarRapido(actor, casaId, body) {
    if (!admin(actor.rol)) throw fallo(403, 'Solo Administración puede registrar residentes');
    casaId = identificador(casaId);
    const nombreCompleto = texto(body.nombreCompleto, 150, 'el nombre del residente', true)
        .replace(/\s+/g, ' ').trim();
    if (nombreCompleto.length < 2 || /[\x00-\x1f\x7f]/.test(nombreCompleto))
        throw fallo(400, 'Escribe un nombre válido de al menos dos caracteres');
    return db.transaction({ isolationLevel: 'READ COMMITTED' }, async transaction => {
        // Bloquea la vivienda para evitar dobles altas simultáneas.
        const options = { transaction, lock: transaction.LOCK.UPDATE };
        const casa = await Casa.findByPk(casaId, options);
        if (!casa || !esViviendaVisible(casa)) throw fallo(404, 'Vivienda no encontrada');
        if (String(casa.nombre || '').trim())
            throw fallo(409, 'Esta vivienda ya tiene un residente registrado. Actualiza la tabla y usa Residentes para editarlo.');

        const links = await CondominoVivienda.findAll({
            where: { viviendaId: casaId, activo: true }, ...options
        });
        if (links.length) {
            // Un residente puede existir vinculado aun si nombre en direcciones
            // quedó vacío: no crear una ficha duplicada.
            const residentes = await Condomino.findAll({
                where: { id: { [Op.in]: links.map(l => l.condominoId) }, activo: true },
                ...options
            });
            if (residentes.length) {
                const existente = residentes.find(r =>
                    String(r.nombreCompleto || '').trim().toLocaleLowerCase('es-MX') ===
                    nombreCompleto.toLocaleLowerCase('es-MX'));
                if (!existente) throw fallo(409,
                    'Esta vivienda ya tiene un condómino vinculado. Revisa el nombre en el módulo Residentes antes de registrar otro.');
                await casa.update({ nombre: existente.nombreCompleto }, { transaction });
                return { casaId, nombre: existente.nombreCompleto, residenteId: existente.id, vinculoExistente: true };
            }
            // Un vínculo activo a un registro desactivado requiere revisión.
            throw fallo(409, 'La vivienda tiene un vínculo anterior que requiere revisión desde Residentes.');
        }
        const now = new Date();
        const residente = await Condomino.create({
            nombreCompleto, activo: true, fechaRegistro: now, creadoEn: now, actualizadoEn: now
        }, { transaction });
        await CondominoVivienda.create({
            condominoId: residente.id, viviendaId: casaId,
            activo: true, creadoEn: now, actualizadoEn: now
        }, { transaction });
        await casa.update({ nombre: nombreCompleto }, { transaction });
        return { casaId, nombre: nombreCompleto, residenteId: residente.id, vinculoExistente: false };
    });
}

module.exports = { detalle, guardar, validar, registrarRapido };
