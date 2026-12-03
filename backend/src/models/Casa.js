const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Casa = sequelize.define(
    'Casa',
    {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true
        },

        calle: {
            type: DataTypes.STRING(100),
            allowNull: false
        },

        calleCorrecta: {
            type: DataTypes.STRING(100),
            allowNull: true,
            field: 'calle_correcta'
        },

        numero: {
            type: DataTypes.STRING(20),
            allowNull: false
        },

        cuotaPorCobrar: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 300,
            field: 'cuota_por_cobrar'
        },

        exencionesRecargo: { type: DataTypes.JSON, allowNull: true, field: 'exenciones_recargo' },

        nombre: {
            type: DataTypes.STRING(150),
            allowNull: true
        },

        controles: {
            type: DataTypes.STRING(255),
            allowNull: true
        },

        pago: {
            type: DataTypes.ENUM(
                'ANUAL',
                'MENSUAL',
                'CONVENIO',
                'OTRO'
            ),
            allowNull: true
        },

        enRenta: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
            field: 'en_renta'
        },

        inquilinoNombre: { type: DataTypes.STRING(150), allowNull: true, field: 'inquilino_nombre' },
        destinatarioRecibo: { type: DataTypes.STRING(12), allowNull: true, field: 'destinatario_recibo' },
        inquilinoCorreo: { type: DataTypes.STRING(150), allowNull: true, field: 'inquilino_correo' },
        inquilinoTelefono: { type: DataTypes.STRING(25), allowNull: true, field: 'inquilino_telefono' },

        telefono: {
            type: DataTypes.STRING(25),
            allowNull: true
        },

        correo: {
            type: DataTypes.STRING(150),
            allowNull: true
        },

        observaciones: {
            type: DataTypes.TEXT,
            allowNull: true
        },

        createdAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'created_at'
        },

        updatedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'updated_at'
        }
    },
    {
        // IMPORTANTE:
        // En MySQL se llama "direcciones", aunque en el backend
        // conceptualmente lo manejemos como Casa.
        tableName: 'direcciones',

        timestamps: false
    }
);

module.exports = Casa;