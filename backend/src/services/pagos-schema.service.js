const { DataTypes, QueryTypes } = require('sequelize');
const sequelize = require('../config/database');
const { Cuota, CuotaExtraordinaria, CargoExtraordinario, PagoManualConcepto, PagoReportado, FolioConsecutivo } = require('../models');

async function hasConstraint(tableName, constraintName) {
    const rows = await sequelize.query(
        `SELECT CONSTRAINT_NAME
           FROM information_schema.TABLE_CONSTRAINTS
          WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = :tableName
            AND CONSTRAINT_NAME = :constraintName`,
        {
            replacements: { tableName, constraintName },
            type: QueryTypes.SELECT
        }
    );
    return rows.length > 0;
}

async function ensureColumn(queryInterface, table, current, name, definition) {
    if (!current[name]) {
        await queryInterface.addColumn(table, name, definition);
        console.log(`[Pagos] Columna agregada: ${table}.${name}`);
    }
}

async function ensureIndex(queryInterface, table, indexName, fields, unique = false) {
    const indexes = await queryInterface.showIndex(table);
    if (!indexes.some(index => index.name === indexName)) {
        await queryInterface.addIndex(table, fields, { name: indexName, unique });
        console.log(`[Pagos] Índice agregado: ${indexName}`);
    }
}

async function asegurarEsquemaPagos() {
    const queryInterface = sequelize.getQueryInterface();

    // Crear primero las tablas base del módulo si todavía no existen.
    // sync() sin alter NO borra datos ni modifica tablas existentes; solamente crea
    // las que falten. El orden importa porque pagos_reportados puede referenciar
    // cuotas_extraordinarias.
    const casasCols=await queryInterface.describeTable('direcciones');
    await ensureColumn(queryInterface,'direcciones',casasCols,'exenciones_recargo',{type:DataTypes.JSON,allowNull:true});
    await FolioConsecutivo.sync();
    await CuotaExtraordinaria.sync();
    await PagoReportado.sync();
    const extraColumns = await queryInterface.describeTable('cuotas_extraordinarias');
    await ensureColumn(queryInterface, 'cuotas_extraordinarias', extraColumns, 'egreso_id', {type:DataTypes.BIGINT.UNSIGNED,allowNull:true,unique:true});
    await ensureColumn(queryInterface, 'cuotas_extraordinarias', extraColumns, 'monto_total', {type:DataTypes.DECIMAL(12,2),allowNull:true});
    await ensureColumn(queryInterface, 'cuotas_extraordinarias', extraColumns, 'meses', {type:DataTypes.INTEGER.UNSIGNED,allowNull:false,defaultValue:1});
    await ensureColumn(queryInterface, 'cuotas_extraordinarias', extraColumns, 'fecha_inicio', {type:DataTypes.DATEONLY,allowNull:true});
    await ensureColumn(queryInterface, 'cuotas_extraordinarias', extraColumns, 'viviendas', {type:DataTypes.INTEGER.UNSIGNED,allowNull:false,defaultValue:231});
    await CargoExtraordinario.sync();
    await PagoManualConcepto.sync();

    const table = 'pagos_reportados';
    const current = await queryInterface.describeTable(table);
    // El visitante puede reportar el pago de SU reserva mediante enlace
    // secreto sin cuenta de usuario: usuario_id NULL y casa_id obligatorio.
    // No se modifican otros campos financieros ni restricciones bancarias.
    if (current.usuario_id?.allowNull === false) {
        await queryInterface.changeColumn(table, 'usuario_id', {
            type: DataTypes.BIGINT.UNSIGNED, allowNull: true
        });
    }
    await ensureColumn(queryInterface, table, current, 'aplicacion_cuotas', {type:DataTypes.JSON,allowNull:true});
    await ensureColumn(queryInterface, table, current, 'cortes_recargo', { type: DataTypes.JSON, allowNull: true });
    await ensureColumn(queryInterface, table, current, 'verificacion_bancaria', { type: DataTypes.JSON, allowNull: true });
    await ensureColumn(queryInterface, table, current, 'bitacora_validacion', {type:DataTypes.JSON,allowNull:true});
    await ensureColumn(queryInterface, table, current, 'identificadores_verificados', { type: DataTypes.JSON, allowNull: true });
    await require('../models/RecargoMantenimiento').sync();

    await ensureColumn(queryInterface, table, current, 'tipo_pago', {
        type: DataTypes.ENUM('MANTENIMIENTO', 'EXTRAORDINARIO'),
        allowNull: false,
        defaultValue: 'MANTENIMIENTO'
    });

    await ensureColumn(queryInterface, table, current, 'cuota_extraordinaria_id', {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true
    });
    await ensureColumn(queryInterface, table, current, 'cargo_extraordinario_id', {type:DataTypes.BIGINT.UNSIGNED,allowNull:true});
    await ensureColumn(queryInterface, table, current, 'reserva_casa_club_id', {type:DataTypes.BIGINT.UNSIGNED,allowNull:true});

    await ensureColumn(queryInterface, table, current, 'monto_requerido', {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 300
    });

    await ensureColumn(queryInterface, table, current, 'recargo', {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0
    });

    await ensureColumn(queryInterface, table, current, 'comprobante_nombre', {
        type: DataTypes.STRING(255),
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'comprobante_mime', {
        type: DataTypes.STRING(100),
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'recibo_folio', {
        type: DataTypes.STRING(50),
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'recibo_pdf_url', {
        type: DataTypes.STRING(500),
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'recibo_pdf_data', {
        type: DataTypes.BLOB('long'),
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'recibo_pdf_nombre', {
        type: DataTypes.STRING(255),
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'recibo_pdf_mime', {
        type: DataTypes.STRING(100),
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'fecha_emision_recibo', {
        type: DataTypes.DATE,
        allowNull: true
    });

    await ensureColumn(queryInterface, table, current, 'correo_bancario_hash', {
        type: DataTypes.STRING(64), allowNull: true
    });
    await ensureIndex(queryInterface, table, 'uq_pago_correo_bancario_hash',
        ['correo_bancario_hash'], true);
    await ensureColumn(queryInterface,table,current,'operacion_bancaria_hash',{type:DataTypes.STRING(64),allowNull:true});
    await ensureIndex(queryInterface,table,'uq_pago_operacion_bancaria_hash',['operacion_bancaria_hash'],true);

    await ensureIndex(
        queryInterface,
        table,
        'uq_pago_recibo_folio',
        ['recibo_folio'],
        true
    );

    await ensureIndex(
        queryInterface,
        table,
        'idx_pago_tipo_extra',
        ['tipo_pago', 'cuota_extraordinaria_id']
    );

    // La versión inicial exigía monto >= 300. Para cuotas extraordinarias el monto
    // puede ser distinto, así que retiramos únicamente ese CHECK heredado si existe.
    if (await hasConstraint(table, 'chk_pago_monto')) {
        await queryInterface.removeConstraint(table, 'chk_pago_monto');
        console.log('[Pagos] Restricción heredada chk_pago_monto eliminada');
    }

    console.log('[Pagos] Tabla folios_consecutivos verificada');
    await require('../models/VigenciaMantenimiento').sync();
    await require('../models/PagoAccesoC3').sync();
    await require('../models/PagoAccesoTagC3').sync();
    const vigenciaColumns = await queryInterface.describeTable('vigencias_mantenimiento');
    for (const [name, definition] of Object.entries({
        sincronizacion: { type: DataTypes.STRING(24), allowNull: false, defaultValue: 'PENDIENTE' },
        sincronizado_en: { type: DataTypes.DATE, allowNull: true },
        proximo_intento: { type: DataTypes.DATE, allowNull: true },
        intentos: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        error_sincronizacion: { type: DataTypes.STRING(1000), allowNull: true }
    })) await ensureColumn(queryInterface, 'vigencias_mantenimiento', vigenciaColumns, name, definition);
    await Cuota.sync();
    const cuotaColumns=await queryInterface.describeTable('cuotas');
    await ensureColumn(queryInterface,'cuotas',cuotaColumns,'recargo_pagado',{type:DataTypes.DECIMAL(12,2),allowNull:true});
    const accesoColumns=await queryInterface.describeTable('pagos_acceso_c3');
    await ensureColumn(queryInterface,'pagos_acceso_c3',accesoColumns,'fecha_objetivo',{type:DataTypes.DATEONLY,allowNull:true});
    await ensureColumn(queryInterface, 'cuotas', cuotaColumns, 'recargo', { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 });
    console.log('[Pagos] Esquema de pagos verificado');
}

module.exports = { asegurarEsquemaPagos };
