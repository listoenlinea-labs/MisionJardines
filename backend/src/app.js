const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const sequelize = require('./config/database');
const casasRoutes = require('./routes/casas.routes');
const authRoutes = require('./routes/auth.routes');
const path = require('path');
const cuotasRoutes = require('./routes/cuotas.routes');
const callesRoutes = require('./routes/calles.routes');
const eventosRoutes = require('./routes/eventos.routes');
const accesosRoutes = require('./routes/accesos.routes');
const visitasRoutes = require('./routes/visitas.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const whatsappComprobantes = require('./routes/whatsapp-comprobantes.routes');
const pagosRoutes = require('./routes/pagos.routes');
const busquedaRoutes = require('./routes/busqueda.routes');
const conexionRoutes = require('./routes/conexion.routes');
const entornoRoutes = require('./routes/entorno.routes');
const zktecoRoutes = require('./routes/zkteco.routes');
require('./models');

const app = express();
// Confianza por un salto, sin CIDR IPv6. El proxy frontal debe normalizar
// X-Forwarded-For y el backend no debe aceptar conexiones públicas directas.
app.set('trust proxy', 1);

app.disable('x-powered-by');

// Fallback de emergencia para servir una versión operativa del frontend
// directamente desde la app de Hostinger, sin depender de GitHub Pages.
// Hostinger despliega la carpeta backend como raíz de la app, por lo que
// los archivos deben vivir dentro de backend/public.
const publicDir = path.resolve(__dirname, '..', 'public');
app.use(express.static(publicDir, {
    fallthrough: true,
    index: 'login.html'
}));

app.use(helmet());

// Meta firma los bytes originales, antes de convertir el cuerpo a JSON.
app.use('/api/webhooks/whatsapp-comprobantes', whatsappComprobantes.webhook);
// El bot permanece deshabilitado hasta configurar Meta y ejecutar su SQL.
if(process.env.WHATSAPP_BOT_ENABLED==='true')require('./services/whatsapp-bot-worker.service').start();

// El frontend envía JSON/formularios sin Content-Encoding. Rechazar cuerpos
// HTTP comprimidos antes de abrir un descompresor (GHSA-27r3-jxmh-p828).
app.use(express.json({
    limit: '2mb',
    inflate: false
}));

app.use(express.urlencoded({
    extended: true,
    inflate: false
}));

app.use(
    '/recibos',
    express.static(
        path.resolve(
            process.cwd(),
            'storage',
            'recibos'
        )
    )
);

const allowedOrigins = [
    process.env.FRONTEND_URL,
    'https://listoenlinea-labs.github.io',
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    'http://127.0.0.1:8080',
    'http://localhost:8080',
    'http://127.0.0.1:5050',
    'http://localhost:5050',
    'http://127.0.0.1:5500',
    'http://localhost:5500'
]
    .filter(Boolean)
    .map(origin => String(origin).trim().replace(/\/$/, ''));

function corsOriginAllowed(origin) {
    if (!origin) return true;

    const normalized = String(origin).trim().replace(/\/$/, '');

    if (allowedOrigins.includes(normalized)) {
        return true;
    }

    // El frontend oficial vive en GitHub Pages. El Origin del navegador no
    // incluye la ruta /MisionJardines, solamente el host.
    return /^https:\/\/listoenlinea-labs\.github\.io$/i.test(normalized);
}

const corsOptions = {
    origin(origin, callback) {
        if (corsOriginAllowed(origin)) {
            return callback(null, true);
        }

        console.error('Origen bloqueado por CORS:', origin);
        return callback(new Error('Origen no permitido por CORS'));
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'Origin', 'X-Casa-Id'],
    exposedHeaders: ['X-Recibos-Count', 'Content-Disposition'],
    optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
// Notificar mutaciones sin abrir conexiones nuevas a MySQL.
app.use(require('./services/finanzas-live-signal.service').observe);
app.use(require('./services/api-slow-monitor.service'));

// Responder explícitamente los preflight antes del rate-limit y de las rutas.
// Esto evita que un POST JSON con Authorization sea rechazado antes de llegar
// a /api/pagos.
app.options(/.*/, cors(corsOptions));

app.use(
    '/api',
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 500,
        // HLS descarga pequeñas partes constantemente; tiene su limitador
        // específico y tickets firmados. No consumir el límite de login/pagos.
        skip: req => req.path.startsWith('/camaras/stream/'),
        standardHeaders: true,
        legacyHeaders: false
    })
);

app.get('/api/health', (req, res) => {
    res.json({
        ok: true,
        application: 'Misión Jardines API',
        environment: process.env.NODE_ENV
    });
});

// Estado preventivo de MySQL: autorizar mediante JWT firmado, sin consultar
// la base que podría haber alcanzado su límite. Solo administración.
app.get('/api/monitor/mysql', (req, res) => {
    const authorization = String(req.headers.authorization || '');
    if (!authorization.startsWith('Bearer ')) return res.status(401).json({ ok: false, message: 'Token requerido' });
    try {
        const claims = require('jsonwebtoken').verify(authorization.slice(7), process.env.JWT_SECRET);
        if (!Number.isSafeInteger(Number(claims.usuarioId)) || Number(claims.usuarioId) < 1)
            return res.status(403).json({ ok: false, message: 'Token inválido' });
        if (!['SUPER_ADMIN', 'ADMINISTRADOR'].includes(claims.rol))
            return res.status(403).json({ ok: false, message: 'Solo administración' });
        res.set('Cache-Control', 'private, no-store');
        return res.json(require('./services/db-capacity.service').read(sequelize));
    } catch (_) {
        return res.status(401).json({ ok: false, message: 'Sesión inválida o expirada' });
    }
});

app.get('/api/health/database', async (req, res) => {
    try {
        await sequelize.authenticate();

        res.json({
            ok: true,
            database: process.env.DB_NAME,
            message: 'Conexión correcta'
        });
    } catch (error) {
        res.status(500).json({
            ok: false,
            message: 'No fue posible conectar con MySQL',
            error: error.message
        });
    }
});

app.use('/api/viviendas', require('./routes/viviendas.routes'));
app.use('/api/casas', casasRoutes);
app.use('/api/auth', authRoutes);
// Vinculación temporal por HTTPS; jamás se solicitan contraseñas en el chat.
app.use('/api/auth/whatsapp-bot', require('./routes/whatsapp-bot-vinculos.routes'));

app.use('/api/auto-users', require('./routes/auto-users.routes'));
app.use('/api/cuotas', cuotasRoutes);
app.use('/api/calles', callesRoutes);
app.use('/api/eventos', eventosRoutes);
app.use('/api/accesos', accesosRoutes);
app.use('/api/visitas', visitasRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/pagos/whatsapp-comprobantes', whatsappComprobantes.administracion);
app.use('/api/pagos', pagosRoutes);
app.use('/api/avisos',require('./routes/avisos.routes'));
app.use('/api/push',require('./routes/push.routes'));
app.use('/api/casa-club', require('./routes/casa-club.routes'));
app.get('/api/recibo-vista/:permiso', require('./controllers/recibos-mantenimiento-analisis.controller').vistaPdfTemporal);
app.get('/api/finanzas/drive/callback', require('./controllers/drive-respaldos.controller').callback);
// Ruta de revisión sin consultas MySQL: jwt.verify valida firma y vencimiento.
// El contador no devuelve datos personales. Las lecturas financieras completas
// continúan pasando por autenticarToken/autorizarRoles y la base de datos.
app.get('/api/finanzas/revision',(req,res)=>{
 const header=String(req.headers.authorization||'');
 if(!header.startsWith('Bearer '))return res.status(401).json({ok:false,message:'Token requerido'});
 try{
  const payload=require('jsonwebtoken').verify(header.slice(7),process.env.JWT_SECRET);
  if(!Number.isSafeInteger(Number(payload.usuarioId))||Number(payload.usuarioId)<1)
   return res.status(403).json({ok:false,message:'Token inválido'});
  res.setHeader('Cache-Control','private, no-store');
  return res.json({ok:true,data:require('./services/finanzas-live-signal.service').read()});
 }catch(_){return res.status(401).json({ok:false,message:'Sesión inválida o expirada'});}
});
app.use('/api/finanzas', require('./routes/finanzas.routes'));
app.use('/api/seguridad-cuotas',require('./routes/seguridad-cuotas.routes'));
// Google Sheets remains disabled until the private source and database staging
// have been configured; no external or schema dependency during ZKTeco startup.
if (process.env.GOOGLE_SHEETS_ENABLED === 'true') {
    app.use('/api/google-sheets', require('./routes/google-sheets.routes'));
} else {
    app.use('/api/google-sheets', (_req, res) => res.status(503).json({
        ok: false,
        message: 'Google Sheets pendiente de configurar por Administración'
    }));
}
app.use('/api/busqueda', busquedaRoutes);
app.use('/api/telefonia', require('./routes/telefonia.routes'));
app.use('/api/conmutador/historial', require('./routes/conmutador-historial.routes'));
app.use('/api/conmutador/caseta', require('./routes/conmutador-caseta.routes'));
app.use('/api/conexion', conexionRoutes);
app.use('/api/entorno', entornoRoutes);
app.use('/api/zkteco', zktecoRoutes);
app.use('/api/infraestructura', require('./routes/infraestructura.routes'));
// Inventario de controles PO1000 independiente: no modifica controladora C3, TAGs ni pagos.
app.use('/api/controles-remotos', require('./routes/controles-remotos.routes'));
app.use('/api/camaras', require('./routes/camaras.routes'));


app.use((req, res) => {
    res.status(404).json({
        ok: false,
        message: 'Ruta no encontrada'
    });
});

module.exports = app;
