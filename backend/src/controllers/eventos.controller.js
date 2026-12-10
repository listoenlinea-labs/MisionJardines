const { Op } = require('sequelize');
const { Evento } = require('../models');
const { iconosDisponibles } = require('../services/calendario-iconos-schema.service');
const ICONOS = Object.freeze(['calendar','truck','users','shield','wrench','alert','home','star','water','light','tree','bell']);
const ICONO_TIPO = Object.freeze({basura:'truck',mantenimiento:'wrench',asamblea:'users',seguridad:'shield',evento:'calendar'});
function iconoEvento(type,value){return type==='basura'?'truck':ICONOS.includes(value)?value:(ICONO_TIPO[type]||'calendar');}
function camposPersistibles(fields){
 if(iconosDisponibles())return fields;
 const {icono,...rest}=fields;
 return rest;
}
function iconoPersonalizado(body,fields){
 return body?.icon != null && body.icon !== '' && fields.icono !== iconoEvento(body.type,null);
}

const TIPOS_FRONTEND_A_DB = {
    mantenimiento: 'MANTENIMIENTO',
    asamblea: 'ASAMBLEA',
    basura: 'RECOLECCION',
    seguridad: 'SEGURIDAD',
    evento: 'SOCIAL'
};

const TIPOS_DB_A_FRONTEND = Object.fromEntries(
    Object.entries(TIPOS_FRONTEND_A_DB)
        .map(([frontend, database]) => [database, frontend])
);

function separarFechaHora(fecha) {
    const valor = new Date(fecha);
    const year = valor.getFullYear();
    const month = String(valor.getMonth() + 1).padStart(2, '0');
    const day = String(valor.getDate()).padStart(2, '0');
    const hours = String(valor.getHours()).padStart(2, '0');
    const minutes = String(valor.getMinutes()).padStart(2, '0');

    return {
        date: `${year}-${month}-${day}`,
        time: `${hours}:${minutes}`
    };
}

function fechaValida(date) {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
    const d = new Date(date + 'T12:00:00Z');
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === date;
}
function diaRecoleccion(date) {
    return fechaValida(date) && [1,3,5].includes(new Date(date+'T12:00:00Z').getUTCDay());
}
function validarEvento(body) {
    const { title, date, time = '', type, location, description = '', icon = null } = body || {};
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 200 ||
        typeof location !== 'string' || !location.trim() || location.trim().length > 250 ||
        typeof description !== 'string' || description.length > 5000 || !fechaValida(date) ||
        typeof time !== 'string' || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) ||
        !Object.hasOwn(TIPOS_FRONTEND_A_DB,type) || (icon !== null && icon !== '' && !ICONOS.includes(icon))) return null;
    if (type === 'basura' && !diaRecoleccion(date)) return null;
    const { inicio, fin, todoElDia } = construirRango(date,time);
    return { titulo:title.trim(), descripcion:description.trim()||null, tipoEvento:TIPOS_FRONTEND_A_DB[type], icono:icon == null || icon === '' ? null : iconoEvento(type,icon), ubicacion:location.trim(), fechaInicio:inicio, fechaFin:fin, todoElDia };
}

function construirRango(date, time) {
    const todoElDia = !time;
    const inicio = new Date(`${date}T${time || '00:00'}:00`);
    const fin = new Date(inicio);

    if (todoElDia) {
        fin.setHours(23, 59, 59, 0);
    } else {
        fin.setHours(fin.getHours() + 1);
    }

    return { inicio, fin, todoElDia };
}

function serializarEvento(evento) {
    const { date, time } = separarFechaHora(evento.fechaInicio);

    return {
        id: String(evento.id),
        title: evento.titulo,
        date,
        time: evento.todoElDia ? '' : time,
        type: TIPOS_DB_A_FRONTEND[evento.tipoEvento] || 'evento',
        icon: iconoEvento(TIPOS_DB_A_FRONTEND[evento.tipoEvento] || 'evento',evento.icono),
        location: evento.ubicacion || 'Sin ubicación',
        description: evento.descripcion || '',
        status: evento.estatus,
        community: evento.visibilidad === 'TODOS'
    };
}

async function obtenerEventos(req, res) {
    try {
        const where = { activo: true };

        if (req.query.desde || req.query.hasta) {
            if (!fechaValida(req.query.desde) || !fechaValida(req.query.hasta) || req.query.desde > req.query.hasta) return res.status(400).json({ok:false,message:'Rango de fechas inválido'});
            where.fechaInicio = {
                [Op.between]: [
                    new Date(`${req.query.desde}T00:00:00`),
                    new Date(`${req.query.hasta}T23:59:59`)
                ]
            };
        }

        const rolesAdministrativos = [
            'SUPER_ADMIN',
            'ADMINISTRADOR',
            'MESA_DIRECTIVA'
        ];

        if (req.usuario.rol === 'SEGURIDAD') {
            where[Op.or] = [
                { visibilidad: 'TODOS' },
                { visibilidad: 'SEGURIDAD' }
            ];
        } else if (req.usuario.rol === 'CONDOMINO') {
            where.visibilidad = 'TODOS';
        } else if (!rolesAdministrativos.includes(req.usuario.rol)) {
            where[Op.or] = [
                { visibilidad: 'TODOS' },
                {
                    visibilidad: 'SOLO_CASA',
                    casaId: req.usuario.casaId
                }
            ];
        }

        const eventos = await Evento.findAll({
            where,
            ...(!iconosDisponibles()?{attributes:{exclude:['icono']}}:{}),
            order: [['fechaInicio', 'ASC']]
        });

        const data = eventos.map(serializarEvento).filter(e => e.type !== 'basura' || diaRecoleccion(e.date));
        res.set('Cache-Control','private, no-store');
        return res.json({ok:true,total:data.length,data,iconsAvailable:iconosDisponibles(),canManage:['SUPER_ADMIN','ADMINISTRADOR'].includes(req.usuario.rol)});
    } catch (error) {
        return res.status(500).json({
            ok: false,
            message: 'No fue posible consultar los eventos'
        });
    }
}

async function crearEvento(req, res) {
    const fields = validarEvento(req.body);
    if (!fields) return res.status(400).json({ok:false,message:'Revisa título, fecha, hora y ubicación. La recolección se programa solo lunes, miércoles y viernes.'});
    try {
        if(!iconosDisponibles() && iconoPersonalizado(req.body,fields)) return res.status(503).json({ok:false,message:'Los iconos personalizados requieren la actualización de MySQL.'});
        const values={...camposPersistibles(fields),casaId:null,creadoPorUsuarioId:req.usuario.usuarioId,visibilidad:'TODOS',estatus:'PROGRAMADO',activo:true};
        const evento = await Evento.create(values, iconosDisponibles()?{}:{fields:Object.keys(values)});
        await require('../services/push-comunidad.service').publicar('evento',evento.id,fields.titulo,req.body.date+(req.body.time?' '+req.body.time:''));
        return res.status(201).json({ ok: true, data: serializarEvento(evento) });
    } catch (error) {
        console.error('Error al crear evento:', error);
        return res.status(500).json({
            ok: false,
            message: 'No fue posible crear el evento',
            error:
                process.env.NODE_ENV === 'development'
                    ? error.message
                    : undefined
        });
    }
}

async function actualizarEvento(req,res) {
    const fields = validarEvento(req.body);
    if (!fields || !/^[1-9]\d{0,19}$/.test(req.params.id)) return res.status(400).json({ok:false,message:'Revisa los datos y días de recolección.'});
    try {
        if(!iconosDisponibles() && iconoPersonalizado(req.body,fields)) return res.status(503).json({ok:false,message:'Los iconos personalizados requieren la actualización de MySQL.'});
        const changes=camposPersistibles(fields);
        if(!Object.hasOwn(req.body,'icon'))delete changes.icono; // older clients preserve an existing choice
        const [updated] = await Evento.update({...changes,actualizadoEn:new Date()}, {where:{id:req.params.id,activo:true}});
        if (!updated) return res.status(404).json({ok:false,message:'Evento no encontrado'});
        return res.json({ok:true});
    } catch (error) {
        return res.status(500).json({ok:false,message:'No fue posible actualizar el evento'});
    }
}
async function eliminarEvento(req, res) {
    if (!/^[1-9]\d{0,19}$/.test(req.params.id)) return res.status(400).json({ok:false,message:'Evento inválido'});
    try {
        const [actualizados] = await Evento.update(
            { activo: false },
            { where: { id: req.params.id, activo: true } }
        );

        if (!actualizados) {
            return res.status(404).json({ ok: false, message: 'Evento no encontrado' });
        }

        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({
            ok: false,
            message: 'No fue posible eliminar el evento'
        });
    }
}

module.exports = { obtenerEventos, crearEvento, actualizarEvento, eliminarEvento, fechaValida, diaRecoleccion, validarEvento, iconoEvento, ICONOS };
