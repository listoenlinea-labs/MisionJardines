const path = require('path');

const nodeEnv =
    process.env.NODE_ENV || 'development';

require('dotenv').config({
    path: path.resolve(
        __dirname,
        `../.env.${nodeEnv}`
    )
});

const app = require('./app');
const sequelize = require('./config/database');
const { asegurarEsquemaPagos } = require('./services/pagos-schema.service');

const PORT =
    process.env.PORT || 3000;

async function iniciarServidor() {
    try {
        await sequelize.authenticate();
        // Descubrir cuotas declaradas de la cuenta, si Hostinger las expone.
        // Se ejecuta una sola vez al iniciar, nunca por actualización del medidor.
        try {
            const [grants] = await sequelize.query('SHOW GRANTS');
            require('./services/db-capacity.service').discoverLimits(grants);
        } catch (error) {
            console.warn('No fue posible leer cuotas MySQL; medidor sin cifra oficial:', error.message);
        }

        console.log(
            'Conexión con MySQL correcta'
        );

        await require('./services/auto-users-schema.service').asegurarAutoUsers();
        await asegurarEsquemaPagos();
        await require('./services/reversion-pagos.service').asegurarTablas();
        await require('./services/drive-respaldos.service').init();
        await require('./services/cuentas-schema.service').asegurarCuentas();
        await require('./models/RecuperacionContrasena').sync();
        await require('./services/casa-club-schema.service').asegurarCasaClub();
        try {
            await require('./services/calendario-iconos-schema.service').asegurarIconosCalendario(sequelize.getQueryInterface(), require('sequelize').DataTypes);
        } catch (error) {
            // Calendar still reads/writes legacy columns; custom icons remain disabled.
            console.warn('Iconos del calendario pendientes de migración:', error.message);
        }
        await require('./models/AvisoOficial').sync();
        await require('./services/push-comunidad.service').init();
        // Fotografías de identificación cifradas y aisladas del padrón de visitas.
        await require('./models/VisitaIdentificacionFoto').sync();
        await require('./services/finanzas-schema.service').asegurarFinanzas();
        await require('./models/ComprobanteEgreso').sync();
        await require('./services/proyectos-extraordinarios-schema.service').asegurarProyectosExtraordinarios();
        await require('./services/viviendas-schema.service').asegurarViviendas();
        await require('./services/zkteco-schema.service').asegurarEsquemaZkteco();
        try { await require('./services/infraestructura-store.service').ensure(); }
        catch (_) { console.error('Infraestructura MySQL no disponible; se reintentará al consultar. El modo dinámico permanece cerrado sin verificación.'); }
        try {
            await require('./services/roles-migration.service').aplicarMigracionRoles();
        } catch (error) {
            // An optional account promotion must not take authentication offline.
            // No privilege is granted if the migration fails; retry on next start.
            console.error('Migración de administrador pendiente; la API continuará disponible:', error.message);
        }

        app.listen(PORT, () => {
            console.log(
                `Servidor corriendo en http://localhost:${PORT}`
            );
            require('./services/zkteco-vigencias.service').start();
            require('./services/zkteco-autosync.service').startZktecoAutoSync();
            require('./services/zkteco-adeudos.service').start();
            require('./services/banco-correo-worker.service').iniciar();
            require('./services/pagos-vinculo-manual.service').iniciarRecuperacion();
            require('./services/casa-club-google-sync.service').start();
            require('./services/casa-club-recordatorio-pago.service').start();
            require('./services/casa-club-correo-estado.service').start();
            require('./services/push-comunidad.service').start();
        });
    } catch (error) {
        console.error(
            'Error al iniciar el servidor:',
            error
        );

        process.exit(1);
    }
}

iniciarServidor();
