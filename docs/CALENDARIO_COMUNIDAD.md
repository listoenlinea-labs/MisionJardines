# Calendario comunitario — 8/dic/2026

Calendario bajo Comunidad para administrador, superadministrador y condómino; Mesa Directiva y Mantenimiento conservan consulta donde ya tenían acceso, sin escritura. Seguridad conserva sus Eventos de Casa Club sin cambios. El frontend espera MJAccessReady, y el servidor verifica rol actual y vivienda activa según las reglas existentes. Condómino solo GET/HEAD de /eventos y solo visibilidad TODOS. POST/PUT/DELETE requieren ADMINISTRADOR o SUPER_ADMIN. No se modifica la política de otras rutas.

## Horario y administración
Recolección habitual lunes, miércoles y viernes a las 08:00 (se conserva la hora vigente). Sin sábados. Los eventos guardados de recolección fuera de estos días se excluyen de la consulta sin borrarlos. Se conservan otras actividades legítimas ya registradas; no se crean demos. La recurrencia se genera al consultar el mes, no escribe filas automáticas. Administración puede abrir una fecha, crear un evento, editarlo o eliminarlo con confirmación. Editar una ocurrencia habitual crea un evento público de recolección para esa fecha; su presencia sustituye la ocurrencia virtual, sin cambiar semanas futuras. Al eliminar el ajuste vuelve el horario habitual. No se cambia/elimina la regla semanal desde el modal. Se conserva visibilidad de eventos existentes al editar.

## Diseño y rendimiento
Inspirado en Casa Club: calendario lunes a domingo, verde suave para recolección, ámbar para otras actividades, hoy con contorno, iconos SVG, modal adaptable, sin formulario lateral. Residentes consultan detalles sin acciones de escritura. Un GET del mes visible, sin sondeo, con cancelación de consulta anterior y respuestas tardías ignoradas; recarga al volver al iframe cacheado. JS/CSS exclusivos de la sección. Sin migración, dependencias, datos de producción, cambios C3 ni cambios de Casa Club.

## Validación
`node --test backend/test/calendario-comunidad.test.js backend/test/permissions.test.js` (simulaciones sin MySQL). `node --test backend/test/auth-permissions.test.js` con dependencias instaladas. Comprobar navegador de escritorio/iPhone y ambas sesiones después de desplegar frontend/backend juntos. Comprobaciones aisladas de calendario y reglas aprobadas, CI y validación real pendientes. Los fallos heredados de finanzas constan en ESTADO_PROYECTO.md.

## Corrección visual posterior al PR #525
La hoja global aplica `header { position: fixed !important; ... }` a todos los encabezados; el título y el encabezado del diálogo heredaban dimensiones de la barra lateral. Se sustituyen por section/div con clases propias, se acota tipografía, tamaño y grid de una columna, se compactan celdas y se adapta el modal a móvil. Caché de hoja y shell renovada. No se modifica el motor de eventos, permisos, datos, Casa Club ni lógica backend.

## Paridad visual con Casa Club
Se reutilizan las clases `club-card`, `calendar-nav`, `weekdays`, `calendar-days` y `calendar-blank` y las reglas compactas de product-ui.css. Medidas base reales de casa-club.css (64/53/44 px, separación 5/3 px, flechas 36×32 px, dígitos centrados 14 px y contorno de hoy #88c5e9). En el shell se usan alturas mínimas 44/39 px según el viewport, como Casa Club. Iconos fuera del flujo del número, detalles en modal y «Hoy» al pie para dejar el mes en una línea. Ancho de cada fecha depende del espacio disponible: Comunidad sigue a una columna completa. No cambia Casa Club, permisos, recurrencia, consultas ni backend. Validación visual pendiente.
