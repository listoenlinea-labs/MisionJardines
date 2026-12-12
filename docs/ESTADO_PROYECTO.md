# Estado actualizado de Misión Jardines

**Última revisión:** 11/dic/2026, 23:28, America/Mexico_City.
**SHA de main consultado:** `3e928e1ab79fc4d552cda21ca934d3289bd2f79c`.
**Fuentes de esta revisión:** relectura de AGENTS.md, índice y estado vigentes;
comparación de main desde `16d5da09ed81cd0b5675358ac63004f0a4ff85ce`;
14 commits, PR #553, PR abiertos, workflows, jobs y logs de GitHub Actions. Se
excluyó `ba9fb45cc6107fcfcfe792d82229d88a8be6a74f`, dedicado exclusivamente a
la bitácora anterior. Los 13 commits restantes corresponden a los 12 commits y
el merge del PR #553. #553 está fusionado; #501, #539 y #541 permanecen abiertos
y fuera de main. #540 ya cubre el cambio de #539 y #543 declara sustituir a
#541. No se identificaron revertidos nuevos.
El head y el merge de #553 tienen los workflows fallidos #1853 y #1854. Ambos
repiten el fallo de calendario/permisos 19/21: dos altas esperaban HTTP 201 y
recibieron 500. Push pasó 6/6, pero las pruebas nuevas de reservación guiada no
forman parte de esos pasos y, junto con la prórroga y la mayoría de la suite
posterior, no se ejecutaron.
No hay confirmaciones nuevas accesibles del usuario sobre despliegue, reservas,
Google, SMTP, banco, Hostinger, MySQL, comprobantes, TAGs o equipos físicos. No
se consultaron producción, buzones, banco, MySQL, Google o C3 directamente y
esta revisión no ejecutó SQL, reservas, pagos, correos, escrituras C3 ni pruebas
físicas. No se publican credenciales, teléfonos, correos personales, datos
bancarios, comprobantes ni contenido privado del padrón.

Leer junto con [AGENTS.md](../AGENTS.md),
[índice de documentos](INDICE_DOCUMENTOS.md) y
[reglas de pagos/C3](PAGOS_ACCESO_C3.md). Este archivo conserva estado y evidencia;
no redefine las reglas de negocio ni sustituye las fuentes originales.

## Implementado en main el 11/dic/2026

- **Reservación guiada de Casa Club desde Asistente Listo (#553):** el asistente
  detecta la intención, exige fecha exacta cuando la petición es relativa o
  ambigua y consulta disponibilidad autenticada; no presenta una fecha como libre
  si Google no quedó verificado. Después solicita datos, muestra el reglamento
  oficial y habilita la aceptación solo al llegar al final, antes de un único POST
  a `/api/casa-club/reservas/asistente`.
- **Flujo y estado:** la ruta reutiliza tarifa, vencimiento, elegibilidad de
  mantenimiento, tarjetas rojas y unicidad existentes. El asistente siempre crea
  una solicitud `PENDIENTE`, devuelve folio, importe y plazo reales y orienta al
  correo, al enlace privado de comprobante o al pago en efectivo con
  Administración. No aparta antes de aceptar ni reintenta automáticamente una
  escritura incierta; indica revisar calendario y correo antes de intentar otra
  vez.
- **Vivienda y permisos:** ADMINISTRADOR/SUPER_ADMIN pueden seleccionar calle y
  número exactos del padrón en el asistente y en Casa Club. El condómino queda
  limitado a una vivienda activa vinculada. La reserva directa administrativa
  conserva su comportamiento previo de `APROBADA` sin acreditar pago; la ruta
  guiada administrativa sigue siendo `PENDIENTE`. No se cambian pagos, TAGs,
  tarifas ni reglas de vencimiento.
- **Pruebas y CI:** #553 incorpora siete casos `node:test` nuevos y documenta
  los comandos `node --test tests/assistant-casa-club.test.cjs` y, desde
  backend, `node --test test/casa-club.test.js test/casa-club-publico.test.js`.
  El PR declara 11 comprobaciones frontend y ocho escenarios de controlador con
  dependencias simuladas, pero los workflows #1853/#1854 no ejecutaron esos
  comandos: fallaron antes en calendario 19/21. Push sí pasó 6/6. Por tanto no
  existe un resultado CI observable para la reservación guiada ni una suite
  completa verde.
- **Sin evidencia operativa nueva:** el merge no prueba despliegue coordinado de
  frontend/backend, MySQL, Google Sheets, SMTP, correo, enlace, comprobante,
  Safari/iPhone, escritorio o una reservación real.
- **Fuera de main:** #501, #539 y #541 continúan abiertos. Aunque #539 se solapa
  con #540 y #541 fue sustituido por #543, sus ramas no se consideran
  implementadas ni cerradas. No se identificaron PR revertidos nuevos.

## Implementado en main el 10/dic/2026

- **Prórroga única de diciembre de 2026 (#552):** la fuente central de fecha
  efectiva deja el 11 de diciembre inclusive como vencimiento de ese periodo en
  America/Mexico_City; recargo de $50 y morosidad comienzan el 12. Enero de 2027
  y los demás periodos conservan el día 10, las claves contables siguen nominales
  al día 10, no se perdona deuda previa y Administración conserva la habilitación
  manual. La regla se usa en cálculo financiero, cotización bancaria, registro
  manual, abono con adeudo, Seguridad y monitor de TAGs.
- **Vigencia física de TAGs en diciembre (#552):** el código escribe al 11 de
  diciembre para vigencias nuevas que nominalmente corresponden al día 10 y añade
  un script de operación única, primero en simulación y con aplicación explícita,
  limitado a TAGs elegibles y a las fechas 10–11. El merge no ejecutó el script,
  no actualizó C3 ni demuestra que un TAG existente abra el 11; deben revisarse
  omisiones y conflictos antes de cualquier operación física autorizada.
- **Notificaciones push de Comunidad (#552):** Web Push se integra para nuevos
  Avisos y nuevos eventos del Calendario, no para edición o borrado. Incluye
  permiso explícito, opción de desactivar, cola persistente por dispositivo,
  reintentos limitados, retiro de suscripciones expiradas, control de sesión y
  service worker sin caché/intercepción que abre la sección correspondiente. Su
  operación requiere `MJ_PUSH_ENABLED=true`, un par VAPID estable,
  `MJ_PUSH_SUBJECT` y permiso para crear dos tablas aditivas al arrancar. La
  publicación no depende del envío push.
- **Checks y límites:** en [Verificar finanzas #1850](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/48665613901)
  las comprobaciones push pasaron 6/6. El grupo calendario/permisos quedó 19/21:
  dos casos de creación devolvieron 500 en vez de 201, incluido el fallback de
  esquema legado. El grupo de prórroga y los pasos posteriores fueron omitidos;
  por tanto no hay prueba automatizada observable de la regla final en ese run y
  la suite completa no está verde. El merge `16d5da0` no tiene run propio.
- **Sin evidencia operativa nueva:** no se enviaron push reales, no se configuró
  Hostinger/VAPID, no se crearon tablas en producción, no se ejecutó MySQL/C3 y
  no se hicieron pruebas de iPhone, Android o TAG físico. Un commit o merge no
  prueba despliegue ni funcionamiento.
- **Fuera de main:** #501, #539 y #541 continúan abiertos. Aunque #539 se solapa
  con #540 y #541 fue sustituido por #543, sus ramas no se consideran
  implementadas ni cerradas. No se identificaron PR revertidos nuevos.

## Implementado en main el 9/dic/2026

- **Revisión y conciliación de comprobantes (#534/#535/#537/#538/#549):** Análisis
  incorpora estado «En revisión», diagnóstico persistido, reintento del registro
  original y rutas administrativas. Se amplían formatos de destino bancario y el
  cotejo independiente cuando el aviso omite esa etiqueta, sin aceptar
  contradicciones o coincidencias aisladas. La confirmación administrativa directa
  exige declarar verificación en la cuenta oficial, importe, fecha, clave completa y
  motivo, usa la transacción habitual y huella única. #549 añade reintento Titan por
  CPO completo para el caso estricto descrito en el PR. Código en main no demuestra
  que un depósito, correo Titan o reporte concreto haya sido validado en producción.
- **Indicadores, Excel, recibos y bitácora (#536/#540/#542):** tarjetas, dona,
  desglose y cuatro Excel usan el criterio de cuota completa `PAGADO`, excluyen
  viviendas de prueba y separan abonos. Se oculta solo la nota auxiliar de
  mantenimiento. Al confirmar por Titan o Administración se conserva/genera folio,
  se regenera el recibo definitivo después del commit y se proyectan pagos
  administrativos persistentes en «Mis recibos» sin crear depósitos ficticios.
  También se registra una bitácora por comprobante; faltan MySQL, archivos, Excel y
  perfiles reales.
- **Vinculación con pagos existentes (#544/#545):** Administración puede vincular
  manualmente un reporte pendiente a un movimiento ya aplicado tras validar
  vivienda, importe, recargo, mensualidades, evento, depósito, fecha, clave y motivo,
  sin registrar cuotas, ingresos o TAGs nuevos. La iteración final vincula
  automáticamente solo una coincidencia única de depósito/transferencia
  administrativa posterior al comprobante; efectivo, ambiguos y planes parciales
  permanecen en revisión. No equivale a conciliación Titan ni acredita el reporte
  #40 mencionado por los PR.
- **Historial, Auto-users y UI (#543/#546–#548):** los botones Administrar/Generar
  recibo comparten fila en móvil; Pagos añade historial real por periodo y por
  vivienda, recibos/contabilidad, comprobante bajo demanda y alertas de posibles
  duplicados. Auto-users incorpora directorio administrativo, filtros/orden local y
  una consulta agrupada. Las iteraciones centran el modal, aíslan el encabezado y
  agregan LOV compactas accesibles. No se verificaron tiempos, datos, privacidad o
  visualización reales.
- **Abono con adeudo (#550/#551, comportamiento final):** #550 añadió advertencia
  centrada; #551 deja visible la opción solo con saldo realmente vencido al corte
  del día 10, desde las 00:00 del 11 en America/Mexico_City, excluye comprobantes en
  revisión, evita duplicados y comparte la fuente de morosidad con Seguridad sin
  cambiar indicadores de Análisis. Si solo venció el mes actual, dirige al pago
  ordinario. No añade SQL ni demuestra cobro, recibo o vigencia/TAG real.
- **Checks:** en #1835 pasaron los grupos focalizados de destino bancario 8/8,
  confirmación directa 3/3, cumplimiento 10/10, recibos/bitácora 7/7, botones 2/2,
  vínculo manual 4/4, conciliación automática 10/10, cierre 3/3, revisión
  administrativa 9/9, historial 21/21, Auto-users 7/7 y diálogos/advertencia 19/19.
  El workflow completo conservó once fallos. En #1837 el grupo ampliado quedó 21/24
  por `MODULE_NOT_FOUND: sequelize` antes de instalar dependencias; el resto no se
  ejecutó, por lo que el estado final no tiene suite completa verde.
- **Fuera de main:** #501, #539 y #541 siguen abiertos. #539 se solapa con #540 y
  #541 fue sustituido por #543, pero sus ramas abiertas no se consideran
  implementadas ni cerradas. No se identificaron PR revertidos nuevos.

## Implementado en main el 8/dic/2026

- **Asistente de navegación (#524, merge `caae56e`):** el buscador global abre por
  defecto un asistente local de intenciones, con aclaraciones, contexto en memoria y
  enlaces limitados a secciones autorizadas; conserva una pestaña para búsqueda de
  registros. Para propietario/inquilino/contacto exige coincidencia exacta y única
  de calle/número, abre el editor existente y no expone el nombre en URL ni guarda
  automáticamente. No usa IA externa, dependencias, migraciones o nuevas consultas
  de datos. El PR declara diez comprobaciones V8 aisladas; el test Node y la revisión
  en navegador quedaron pendientes y el head no tiene workflow.
- **Calendario comunitario (#525–#529, merges `8d55415`–`5757954`):** Comunidad
  incorpora calendario autenticado de lunes a domingo, recolección recurrente
  lunes/miércoles/viernes a las 08:00 sin sábados, modal por fecha, consulta mensual,
  lectura para condóminos vinculados y mutaciones solo para Administración. Las
  iteraciones corrigen la regresión de encabezado, igualan geometría con Casa Club,
  aprovechan ancho móvil, agregan catálogo cerrado de 12 iconos con columna nullable
  y retiran recolección solo del listado «Actividades programadas». La migración de
  icono es aditiva con fallback al esquema legado; merge no demuestra ALTER, datos,
  permisos ni visualización reales.
- **Cierre de modales y destinatario (#530–#533, merges `a6e69f2`–`aff44a7`):**
  las X existentes reciben estilo compartido cuadrado y centrado sin cambiar
  listeners o lógica. En los dos modales de pagos/recibos se ajustan etiqueta de
  destinatario, título y X para escritorio y móvil; solo cambia HTML/CSS y versiones
  de caché, no JavaScript, backend, datos, pagos ni recibos.
- **Checks:** #1775 validó calendario/permisos 12/12; tras #528/#529 el mismo paso
  llegó a 21/21 en #1785. El test `modal-close-square.test.js` pasó 3/3 en #1785,
  pero #1789 y #1792 pasan 2/3 y fallan en «hoja compartida…» para
  `analisis-cuotas`, por lo que omiten los pasos posteriores. #1775–#1787 ya
  terminaban en failure por los mismos diez grupos heredados; la suite completa no
  está verde.
- **Fuera de main:** #501 sigue abierto, sin workflow/estado y sin fusionar. No se
  identificaron PR revertidos nuevos.

## Implementado en main el 7/dic/2026

El PR [#521](https://github.com/listoenlinea-labs/MisionJardines/pull/521) añade un
recordatorio de Casa Club para apartados `PENDIENTE`, bloqueados, sin pago confirmado
y con plazo efectivo. El worker revisa cada cinco minutos, pero solo envía entre 20:00
y 23:59 de America/Mexico_City; relee bajo bloqueo antes de enviar, registra la aceptación
SMTP mediante migración aditiva y reintenta fallos dentro de la ventana. No cambia la
caducidad ni el calendario. Como SMTP y el commit no son transaccionales, un fallo ambiguo
puede duplicar el correo.

El PR [#522](https://github.com/listoenlinea-labs/MisionJardines/pull/522) agrega correos
HTML persistidos para reservación pendiente, confirmada y liberada/alerta. La confirmación
solo se encola después de acreditar pago bancario o manual; la alerta usa el motivo real
de vencimiento, cancelación o rechazo y no presenta una reserva vigente como liberada.
Un worker por minuto ejecuta el vencimiento existente y entrega avisos pendientes con
bloqueo/deduplicación normal. El PR
[#523](https://github.com/listoenlinea-labs/MisionJardines/pull/523) deja como estado final
los asuntos sin el prefijo literal `Fwd:` para PENDIENTE, CONFIRMADA, ALERTA y recordatorio.
No cambia destinatarios, pagos, enlaces, vencimientos o estados.

En [Verificar finanzas #1771](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/47904055195),
`node --test backend/test/casa-club-correo-estado.test.js` pasó **4/4** y
`node --test backend/test/casa-club-recordatorio-pago.test.js` pasó **5/5**. Cubren
asuntos finales, HTML/estados, bloqueo, reintento/deduplicación, ventana México,
elegibilidad y pago concurrente. Sin embargo, el job completo falló: 26 de 36 grupos
pasaron y 10 fallaron; #1768 también falló. Las comparaciones diagnósticas ejecutadas
contra main muestran 89/91 y 49/74, de modo que hay fallos heredados, pero no existe un
run completo verde ni evidencia de migración, Hostinger, MySQL o SMTP real.

El PR [#501](https://github.com/listoenlinea-labs/MisionJardines/pull/501) sigue
**abierto y no implementado en main**. Su margen/área segura del encabezado móvil de
Seguridad continúa pendiente de validación visual y no tiene workflows o estados.

## Implementado en main el 6/dic/2026

El PR [#518](https://github.com/listoenlinea-labs/MisionJardines/pull/518) reemplaza
las alertas, confirmaciones y solicitudes de datos nativas del frontend propio por un
componente compartido con estados visuales por tipo de acción. Conserva mensajes,
valores iniciales, validaciones, palabra ANULAR y doble confirmación de revocación;
Cancelar, X, Escape o abandonar la sección no autorizan cambios. Admite modales
anidados, navegación por iframe y fallback sin `showModal`, sin interceptar permisos,
instalación PWA, impresión u otros diálogos del navegador. No añade dependencias ni
modifica MySQL, permisos o reglas de negocio del backend.

El PR [#519](https://github.com/listoenlinea-labs/MisionJardines/pull/519) protege
operaciones asíncronas: congela solicitudes y revalida vivienda/rol/identidad al
verificar cuentas; captura IDs/payloads antes de esperar confirmaciones financieras,
cancela si cambia el contexto y pausa sincronización mientras se decide; además conserva
avisos en cola FIFO sin permitir confirmaciones competidoras. También integra el alcance
del PR [#520](https://github.com/listoenlinea-labs/MisionJardines/pull/520), cerrado sin
fusionar como duplicado: permite recibir comprobantes con banco, beneficiario, referencia
u hora incompletos y completar importe/fecha, pero separa recepción de acreditación.
OCR inconcluso o discrepancias quedan `PENDIENTE_VALIDACION`; se mantienen folios/hash,
remitente, cuenta oficial, anti-duplicación y el bloqueo de evidencia ya usada. No requiere
migración ni acredita ningún depósito real.

La evidencia automatizada es mixta. En el workflow
[Verificar finanzas #1764](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/47742887689),
el comando `node --test backend/test/action-dialogs.test.js backend/test/action-dialogs-concurrency.test.js`
pasó **13/13**, y los pasos de sintaxis, admisión flexible y extracción OCR también
concluyeron correctamente. Sin embargo, el job completo falló: 24 de 34 grupos de
verificación pasaron y 10 fallaron; la ejecución anterior #1763 también falló. El PR
documenta 27 fallos únicos heredados reproducidos en main, pero no existe un run completo
verde ni evidencia de Hostinger, MySQL, Titan, OCR real, navegador o comprobante real.

El PR [#501](https://github.com/listoenlinea-labs/MisionJardines/pull/501) sigue
**abierto y no implementado en main**. Su margen/área segura del encabezado móvil de
Seguridad continúa pendiente de validación visual y no tiene workflows o estados.

## Implementado en main el 4/dic/2026

Los PR [#514](https://github.com/listoenlinea-labs/MisionJardines/pull/514),
[#515](https://github.com/listoenlinea-labs/MisionJardines/pull/515) y
[#516](https://github.com/listoenlinea-labs/MisionJardines/pull/516) rediseñan
visualmente el login sin cambiar autenticación, backend, base de datos o permisos. #514
añade identidad residencial, saludo animado, ilustración SVG/CSS local, mejores tamaños
táctiles, autocompletado y compatibilidad con `prefers-reduced-motion`, conservando
scripts, IDs, enlaces, recuperación, registro y PWA. #515 aumenta la presencia del logo
y #516 lo sustituye exclusivamente en el login por un emblema SVG local con fondo verde,
sin cambiar el icono PWA ni otros módulos. Falta comprobar encuadre, animación, scroll,
autocompletado, roles y rendimiento en Safari/Chrome móvil y escritorio.

El PR [#517](https://github.com/listoenlinea-labs/MisionJardines/pull/517) permite
seleccionar una columna mensual completa de la gráfica financiera de Inicio, incluso si
las tres series están en cero. Sin recargar ni consultar de nuevo la API, sincroniza la
franja naranja, etiqueta, resumen, cuotas recaudadas, comparación y selector móvil; para
el periodo actual conserva total/variación del backend y para históricos usa las cuotas
de la serie y el mes anterior disponible sin inventar comparativos. Conserva selección
al filtrar o redimensionar, acceso por teclado/táctil, Agenda giratoria y colores
existentes. Es frontend y pruebas: no modifica backend, MySQL, pagos, cuotas, saldos,
ZKTeco o Conmutador.

Los cuatro merges devuelven cero workflows y cero estados. En
`tests/ui-inicio-finanzas-interactivo.test.cjs` existen cinco bloques `node:test`
en main; #517 declara diez comprobaciones de regresión aisladas sobre móvil/escritorio,
franja única, filtros, resumen/selector, extremos, negativos y controles previos.
#514–#516 declaran verificaciones estáticas de IDs, enlaces, scripts, transparencia y
referencia del asset. No se ejecutó ni publicó una suite completa y no hay evidencia de
despliegue o navegador/dispositivo real.

El PR [#501](https://github.com/listoenlinea-labs/MisionJardines/pull/501) sigue
**abierto y no implementado en main**. Su margen/área segura del encabezado móvil de
Seguridad conserva cero workflows y cero estados y continúa pendiente de validación
visual.

## Implementado en main el 3/dic/2026

Los PR [#510](https://github.com/listoenlinea-labs/MisionJardines/pull/510) y
[#511](https://github.com/listoenlinea-labs/MisionJardines/pull/511) ajustan la interfaz
de Residentes sin modificar backend, datos o pagos. Exportar/Importar Excel quedan juntos,
los filtros usan seis columnas en escritorio, la tabla conserva scroll horizontal interno
y celdas sin salto, la selección única usa fondo naranja y teclado, y teléfonos pueden
mostrarse y buscarse con o sin espacios sin alterar base de datos o Excel. Los LOV simples
reservan espacio para su flecha en las 31 páginas. #511 deja de mostrar el ID de vivienda,
pero lo conserva internamente para selección/edición y en Excel. Falta validar visualmente
escritorio/iPhone y ejecutar la suite completa.

El PR [#512](https://github.com/listoenlinea-labs/MisionJardines/pull/512) sustituye
temporalmente Cámaras por Eventos de Casa Club en la navegación de Administración y
Seguridad; conserva código/API de cámaras para una integración futura. Eventos es un
calendario de solo consulta: permite revisar hasta 365 días, seleccionar fechas reservadas
o en revisión y consultar únicamente calle y número mediante rutas GET autenticadas para
Administración/Seguridad. No expone identificadores, nombres, teléfonos, correos, pagos o
motivos y no crea, modifica ni cancela reservas.

El PR [#513](https://github.com/listoenlinea-labs/MisionJardines/pull/513) hace que
Eventos consuma la misma disponibilidad pública que Casa Club sin enviar credenciales,
refresque al entrar, reactivar la sección, volver a la pestaña o cambiar de mes, y descarte
respuestas antiguas. Si la disponibilidad externa no puede verificarse, conserva ocupadas
las fechas conocidas y no las presenta como libres. El detalle del domicilio permanece
en la ruta autenticada. Ninguno de los merges acredita despliegue, MySQL/Google, datos,
permisos o navegador real.

Los cuatro merges devuelven cero workflows y cero estados. En seis archivos de prueba
afectados existen 32 bloques `node:test` en main (6 + 4 + 3 + 2 + 5 + 12). Los PR
declaran comprobaciones aisladas de sintaxis, formato/búsqueda de teléfonos, renderizado
sin ID visible, fechas/proyección de domicilio y tres simulaciones de interfaz de #513.
No se ejecutó ni publicó una suite Node completa ni una integración con MySQL/Google,
Hostinger o dispositivos reales.

El PR [#501](https://github.com/listoenlinea-labs/MisionJardines/pull/501) sigue
**abierto y no implementado en main**. Su margen/área segura del encabezado móvil de
Seguridad conserva cero workflows y cero estados y continúa pendiente de validación
visual.

## Implementado en main el 2/dic/2026

El PR [#505](https://github.com/listoenlinea-labs/MisionJardines/pull/505) incorpora una
sección Cámaras para Administración y Seguridad reutilizando el proxy HLS existente;
el diagnóstico queda solo para Administración y la configuración real de MediaMTX,
gateway HTTPS, canales y secretos sigue pendiente. También amplía el padrón por vivienda
con propietario, renta e inquilino, edición administrativa y exportación/importación
Excel con ID, versión, vista previa, validaciones, detección de conflicto y transacción
atómica. No crea ni elimina viviendas o cuentas. El Conmutador admite hasta cuatro
números por casa y oculta teléfonos/nombres a Seguridad. La presencia en main no prueba
Excel, cámaras, HLS, migración, datos reales o llamadas.

El PR [#506](https://github.com/listoenlinea-labs/MisionJardines/pull/506) añade correo de
inquilino en columna nullable separada del propietario, lo integra en padrón, búsqueda,
filtro y Excel, y lo limpia al terminar la renta. Ajusta el guardado táctil e incorpora
estilos compartidos a 31 páginas para contraste/selección en iOS. Los contactos aceptan
comas o saltos de línea, normalizan espacios/prefijos y rechazan duplicados, inválidos o
un quinto número. Requiere migración aditiva y plantilla Excel nueva; no se probó MySQL,
Excel o iPhone real.

El PR [#507](https://github.com/listoenlinea-labs/MisionJardines/pull/507) agrega por
vivienda la preferencia del destinatario de recibos: propietario por defecto si no está
rentada e inquilino por defecto si lo está, con selección administrativa de propietario.
Los recibos de mantenimiento y extraordinarias resuelven nombre, teléfono y correo de
la persona elegida sin mezclar contactos; el PDF conserva al pagador histórico y añade
el destinatario actual. Casa Club muestra indicador en registro, pero no obtiene un
visor contable nuevo. Cámaras presenta 11 tarjetas de referencia sin simular video.

Los PR [#508](https://github.com/listoenlinea-labs/MisionJardines/pull/508) y
[#509](https://github.com/listoenlinea-labs/MisionJardines/pull/509) simplifican Contactos
de Administración: muestran el número principal y `(N+)` para adicionales, conservando
edición/búsqueda/orden y permisos. El filtro Duplicados detecta un mismo número normalizado
en dos o más domicilios a través de los cuatro contactos, excluye vacíos/inválidos y
recalcula antes de filtros/paginación y después de guardar. Ambos son cambios de frontend
sin backend ni base de datos.

Los cinco merges devuelven cero workflows y cero estados. En los diez archivos de prueba
afectados existen 56 bloques `node:test` en main (2 + 4 + 6 + 1 + 5 + 4 + 9 + 6 + 8
+ 11). Los PR declaran sintaxis y validaciones aisladas: parsing de cuatro números,
cuatro casos del resolver de destinatario, 11 comprobaciones de resumen y cinco del
filtro de duplicados. No se ejecutó ni publicó una suite completa. No hay evidencia de
migración MySQL, Excel real, roles/datos reales, envío de correo/PDF, HLS/cámaras,
navegador/iPhone o llamadas con 0–4 contactos.

El PR [#501](https://github.com/listoenlinea-labs/MisionJardines/pull/501) sigue
**abierto y no implementado en main**. Su margen/área segura del encabezado móvil de
Seguridad conserva cero workflows y cero estados y continúa pendiente de validación
visual.

## Implementado en main el 29/nov/2026

El PR [#504](https://github.com/listoenlinea-labs/MisionJardines/pull/504) agrega una
pantalla de arranque visible y recuperación independiente del shell para evitar que la
PWA quede en blanco. Inicia el timeout del iframe antes de asignar su URL, cancela cargas
obsoletas, intenta recuperar al volver de suspensión y permite un único reintento
automático solo durante el arranque de rutas cacheables sin parámetros. También conserva
navegación directa/login como alternativas, versiona recursos, añade respaldo
`100vh` y refresca el HTML al reintentar.

El cambio es de frontend y no modifica backend, permisos, pagos, Casa Club, ZKTeco ni
telefonía. El propio PR indica que el incidente no fue reproducido en hardware físico y
que siguen pendientes iPhone/PWA, Safari y Chrome reales. Su instrucción «No fusionar
sin revisar» quedó desactualizada porque GitHub confirma que el PR fue fusionado.

El merge devuelve cero workflows y cero estados. En main existe
`tests/app-boot-recovery.test.cjs` con tres bloques `node:test` para watchdog,
temporizador y guardas de navegación, pero el PR declara pendiente ejecutarlos en Node.
No hay comando/log de ejecución recuperable ni evidencia de despliegue o funcionamiento
en dispositivo real.

El PR [#501](https://github.com/listoenlinea-labs/MisionJardines/pull/501) sigue
**abierto y no implementado en main**. Su ajuste de margen/área segura del encabezado
móvil de Seguridad conserva cero workflows y cero estados y continúa pendiente de
validación visual.

## Implementado en main el 28/nov/2026

El PR [#500](https://github.com/listoenlinea-labs/MisionJardines/pull/500)
reemplaza en Seguridad los filtros escritos y la tabla de consulta de mantenimiento por
un selector táctil de calles y viviendas. Agrupa Exterior mostrando sus calles reales,
carga el padrón visible en una petición y conserva el cálculo de mantenimiento basado en
MySQL. El modal muestra calle, vivienda y estado de mantenimiento; para el rol SEGURIDAD
el backend omite fechas, meses pagados y datos personales, mientras Administración
conserva el detalle autorizado. La gestión de tarjetas rojas sigue separada. No cambia
telefonía, TAGs, puertas ni el controlador C3.

Los PR [#502](https://github.com/listoenlinea-labs/MisionJardines/pull/502) y
[#503](https://github.com/listoenlinea-labs/MisionJardines/pull/503) corrigen solo CSS:
centran en el viewport los modales de detalle de vivienda y tarjetas rojas, mantienen
separación lateral, altura limitada y desplazamiento interno. No modifican datos,
permisos, cuotas, cierre de modales ni acciones de tarjetas rojas.

El PR [#501](https://github.com/listoenlinea-labs/MisionJardines/pull/501) permanece
**abierto y no implementado en main**. Propone margen lateral/área segura de iOS para el
título e indicador móvil de Seguridad. Su head devuelve cero workflows y cero estados;
la sintaxis inline declarada no equivale a validación visual ni autoriza a documentarlo
como integrado.

Los tres merges devuelven cero workflows y cero estados. En los cuatro archivos de
prueba afectados hay 19 bloques `node:test` en main (7 + 2 + 6 + 4); el archivo nuevo
del selector contiene dos bloques y tres suites existentes ajustan referencias. #500
declara pendiente ejecutar las pruebas automatizadas; #502/#503 solo declaran sintaxis
inline comprobada. No hay log de una ejecución conjunta ni prueba de backend/frontend
desplegados, MySQL real, roles reales, iPhone, Android o navegador.

## Implementado en main el 25/nov/2026

Los PR [#487](https://github.com/listoenlinea-labs/MisionJardines/pull/487)–[#489](https://github.com/listoenlinea-labs/MisionJardines/pull/489)
incorporan recuperación y dirección dinámica para la infraestructura de caseta. La
página administrativa y sus rutas quedan limitadas a ADMINISTRADOR/SUPER_ADMIN; separa
Conmutador y ZKTeco, muestra únicamente estados disponibles y ofrece diagnósticos o
reintentos acotados. El resultado final de #489, cuando
`INFRA_DYNAMIC_ZKTECO=true`, usa exclusivamente la IP pública reportada por el agente
y validada mediante protocolo/serie C3, sin probar ni usar automáticamente el host
manual. Sin reporte reciente, puerto y serie válidos, falla cerrado. En modo manual
explícito se conserva `ZKTECO_DIRECT_HOST`. Esto sustituye el failover inicialmente
descrito por #487; el cuerpo de ese PR también quedó desactualizado al decir no
fusionado.

Los PR [#490](https://github.com/listoenlinea-labs/MisionJardines/pull/490)–[#493](https://github.com/listoenlinea-labs/MisionJardines/pull/493)
añaden bitácora paginada/móvil, diagnóstico seguro de rechazos HTTP 422 y transporte
IPv4 explícito del agente Windows. #491 diagnostica la discrepancia IPv4/IPv6 sin
relajar validaciones; #492 fuerza `curl.exe -4`, pero introdujo una duplicación que
rompía la sintaxis. #493 reconstruye el agente desde la versión intacta y agrega un
validador con el parser nativo de PowerShell. La corrección existe en main, pero no se
ejecutó PowerShell ni se reemplazó el archivo de caseta desde esta revisión.

El PR [#494](https://github.com/listoenlinea-labs/MisionJardines/pull/494) mueve estado,
órdenes y hasta 500 eventos recientes a dos tablas InnoDB compartidas, con transacciones
cortas, concesión durable, rechazo de resultados tardíos y modo dinámico fail-closed.
No recupera la historia que solo existía en memoria. La presencia del código no prueba
que las tablas se hayan creado ni que Hostinger/MySQL o C3 estén funcionando.

Los PR [#495](https://github.com/listoenlinea-labs/MisionJardines/pull/495)–[#497](https://github.com/listoenlinea-labs/MisionJardines/pull/497)
iteran actualización y monitoreo. #495 agrega estados visuales sin equiparar una respuesta
HTTP con equipos físicos. #496 propuso muestreo casi en vivo; el comportamiento final de
#497 elimina el polling de red continuo de la página y deja revisión/recuperación al
encender Windows y cada dos horas, más acciones manuales bajo demanda mediante canal
HTTPS saliente. Puede tardar hasta dos horas en detectar automáticamente una avería o
cambio de IP. No altera frecuencias de pagos, llamadas o autolectura C3.

Los PR [#498](https://github.com/listoenlinea-labs/MisionJardines/pull/498)–[#499](https://github.com/listoenlinea-labs/MisionJardines/pull/499)
corrigen la cabecera adaptable y el instalador de Windows. #499 elimina del XML el bloque
opcional de reinicio que provocaba el error 0x80041319/`Count`, conserva el principal
S4U, repetición PT2H, respaldos y restauración del XML anterior si falla. Es una
corrección estática del instalador; falta ejecutarla como administrador en la caseta y
comprobar la tarea real.

Los trece merges devuelven cero workflows y cero estados. En main existen 16 bloques
`node:test` en cuatro archivos nuevos de Infraestructura (3 bitácora, 3 panel, 2
actualización y 8 estado). Los PR describen compilación V8, simulaciones de almacenamiento,
red/reloj/UI y nueve comprobaciones estáticas para #498, pero no publican una ejecución
conjunta reproducible. #493 no pudo usar el parser PowerShell y #499 solo tuvo revisión
estática. No hay CI ni prueba de navegador, Hostinger/MySQL, Windows Task Scheduler,
Ubuntu/SSH, C3, Grandstream, Asterisk, reinicio, apagón o llamada real.

## Implementado en main el 24/nov/2026

El PR [#477](https://github.com/listoenlinea-labs/MisionJardines/pull/477) agrega
diagnóstico pasivo y opcional del Conmutador sin cambiar la marcación por defecto.
El historial abre un modal de eventos comprobados; sin telemetría informa que no hay
datos verificables en vez de inventar estados. Una tabla separada y endpoints protegidos
guardan eventos Asterisk por UUID sin teléfonos, nombres o audio. Un observador Python
AMI de solo lectura puede correlacionar el tramo al destino 6002, ignorando el timbrado
inicial de caseta 6001; se habilita únicamente con configuración explícita y servicio
independiente. Desactivarlo no detiene el Conmutador. «Contestada» representa respuesta
SIP observada y, según el gateway, puede no probar respuesta humana en la línea PSTN;
la duración es del tramo conectado. La Etapa B no se probó en la VM ni con llamadas reales,
aunque el PR terminó fusionado pese al texto que pedía mantenerlo en borrador.

Los PR [#478](https://github.com/listoenlinea-labs/MisionJardines/pull/478),
[#482](https://github.com/listoenlinea-labs/MisionJardines/pull/482),
[#484](https://github.com/listoenlinea-labs/MisionJardines/pull/484),
[#485](https://github.com/listoenlinea-labs/MisionJardines/pull/485) y
[#486](https://github.com/listoenlinea-labs/MisionJardines/pull/486) reestructuran
Visitas por rol. Condómino registra desde Comunidad usando siempre la vivienda de sesión,
consulta solo sus visitas y puede cancelar únicamente una propia aún PROGRAMADA,
conservándola como CANCELADA para auditoría. Seguridad recibe el mínimo operativo,
contador de pendientes y transiciones atómicas de entrada/salida; también dispone de
registro exprés tras seleccionar vivienda. Administración puede usar el mismo flujo
inmediato, y solo ADMINISTRADOR/SUPER_ADMIN consulta puntualmente nombre/teléfono de
la vivienda. La foto opcional de identificación se normaliza sin EXIF, cifra con
AES-256-GCM en tabla separada y solo administración puede recuperarla mediante respuesta
privada sin caché. La clave estable es indispensable: perderla impide descifrar fotos.
La burbuja usa eventos/polling del portal, no notificación push con la web cerrada.

Los PR [#479](https://github.com/listoenlinea-labs/MisionJardines/pull/479)–[#481](https://github.com/listoenlinea-labs/MisionJardines/pull/481)
y [#483](https://github.com/listoenlinea-labs/MisionJardines/pull/483) refinan Avisos.
Queda un único editor de descripción enriquecida con HTML filtrado, límite de 4000
caracteres, formato y eliminación protegida; la vigencia admite 1/3/5/7/14 días y
el listado excluye vencidos. Condóminos leen tarjetas compactas y modal completo; se
corrigen el formulario móvil, vista previa de imagen y estados visuales del botón.
#480 y #481 fueron fusionados aunque sus cuerpos aún dicen abierto/no fusionado. Nada
de esto prueba persistencia, sanitización o apariencia en el backend/navegador desplegado.

Los diez merges devuelven cero workflows y cero estados. En main se identificaron 58
bloques en siete archivos focalizados: 5 Node y 7 Python para diagnóstico Asterisk;
19 de Visitas; 8 de permisos; 3 de UI Seguridad; 12 de Avisos; y 4 de cámara/cifrado.
Los PR declaran ejecuciones aisladas/simuladas —incluidos 10/10, 11/11, 7/7, 10/10+2/2,
14/14 y 19/19+9/9—, pero son resultados solapados de iteraciones y no una suite única.
No hay salida CI ni prueba contra Hostinger/MySQL, dispositivos, cámara, cifrado
persistente, iPhone, Asterisk/AMI, gateway o llamada real.

## Implementado en main el 23/nov/2026

El PR [#470](https://github.com/listoenlinea-labs/MisionJardines/pull/470) reemplaza los
anuncios locales por Avisos oficiales compartidos en MySQL: solo SUPER_ADMIN o
ADMINISTRADOR publican/eliminan y los condóminos leen sin comentarios ni réplica.
También permite varios comprobantes privados por egreso de Mantenimiento,
Extraordinarias y Casa Club, conservando adjuntos antiguos y permitiendo agregar más
después; limita cada alta a 12 archivos nuevos de hasta 1 MB en PDF/JPG/PNG y requiere
roles administrativos de Finanzas. Incluye tabla/SQL y arranque por Sequelize. No
acredita ingresos bancarios. Los abonos con varios depósitos, saldos a favor,
transferencias entre ámbitos, diario contable y reversos siguen explícitamente NO
implementados y requieren conciliación.

Los PR [#471](https://github.com/listoenlinea-labs/MisionJardines/pull/471)–[#472](https://github.com/listoenlinea-labs/MisionJardines/pull/472)
optimizan navegación y carga sin cambiar contabilidad, permisos de servidor, OCR,
ZKTeco o telefonía. Comparten temporalmente un perfil solo con igual token/vivienda,
cargan OCR/PDF bajo demanda, paralelizan lecturas, evitan que Google bloquee contadores,
centralizan indicadores y conservan en una caché LRU corta únicamente secciones
seleccionadas; Pagos, ZKTeco, Conmutador, Visitas y formularios sensibles no quedan en
segundo plano. El historial del Conmutador pasa a mostrar todas las órdenes de una fecha
sin paginación. No existe benchmark real ni recorrido integral en Hostinger, móvil o
escritorio; «instantáneo» describe el regreso a una sección cacheada, no la primera carga.

Los PR [#473](https://github.com/listoenlinea-labs/MisionJardines/pull/473),
[#475](https://github.com/listoenlinea-labs/MisionJardines/pull/475) y
[#476](https://github.com/listoenlinea-labs/MisionJardines/pull/476) refinan el
Conmutador. #473 abre en la fecha más reciente con actividad y las flechas saltan entre
días con registros, sin recorrer días vacíos. #475 extiende la espera del iPhone 7,
recupera el estado de la misma solicitud sin repetir POST ambiguos, muestra un modal de
progreso y agrega seguimiento separado: el historial visible solo incluye órdenes
ENVIADA/FINALIZADA con confirmación del agente; pendientes, errores, vencidas y antiguas
sin resultado quedan en auditoría, no como llamadas enviadas. ENVIADA prueba entrega a
Asterisk, no que el residente contestó. #476 centra visualmente esa columna en escritorio
y móvil sin tocar JavaScript o backend. Las tablas/SQL y versiones requieren despliegue;
no hubo llamada física, prueba de Safari ni Asterisk/HT813 real.

El PR [#474](https://github.com/listoenlinea-labs/MisionJardines/pull/474) oculta en
Análisis de cuotas los mensajes de consulta de respaldo y conexión Google Sheets, y
retira la comprobación automática que solo alimentaba esa franja. Conserva internamente
el trabajo, sondeo, errores, enlace Drive y lectura histórica; abrir el modal continúa
consultando Drive. Es un ajuste de interfaz sin cambios a API, MySQL, pagos o importes.

Los siete merges devuelven cero workflows y cero estados. En main se identificaron 33
bloques en los ocho archivos focalizados: 2 de comprobantes múltiples, 5 de rendimiento,
4 de pestañas/modal, 4 de caché segura, 1 de ausencia de paginación, 7 de fechas
registradas, 9 de confirmación iPhone y 1 integración de caseta. #471 declara cinco
comprobaciones OK; #472–#475 describen simulaciones y sintaxis; #470 no ejecutó suite
completa y #476 solo revisó CSS. No hay salida CI ni prueba de MySQL/Hostinger,
navegador, Google, iPhone, Asterisk, banco, pago, reserva o llamada real.

## Implementado en main el 20/nov/2026

Los PR [#465](https://github.com/listoenlinea-labs/MisionJardines/pull/465)–[#466](https://github.com/listoenlinea-labs/MisionJardines/pull/466)
ajustan Casa Club. #465 presenta reservas APROBADAS como «Pagado» y motivos vacíos o
históricos como «Sin descripción» únicamente en la interfaz; no cambia ni concilia pagos.
#466 sustituye los indicadores administrativos por aprobadas, rechazadas, pendientes y
personas distintas al propietario, añade numeración/paginación y cotejo normalizado de
nombres, y deja como regla de elegibilidad que solo una deuda positiva de mantenimiento
bloquea una reserva: extraordinarias pendientes por sí solas no la bloquean. Conserva
otras restricciones, incluidas tarjetas rojas. El merge no acredita cifras, nombres,
pagos ni reservas reales.

Los PR [#467](https://github.com/listoenlinea-labs/MisionJardines/pull/467)–[#468](https://github.com/listoenlinea-labs/MisionJardines/pull/468)
incorporan al Conmutador una agenda privada exclusiva del rol exacto ADMINISTRADOR, con
consulta y edición protegidas también en backend. #467 permite sobrescribir contactos A/B
sin modificar el padrón original y da prioridad al número administrado para marcar sin
revelarlo a Seguridad. #468 deja un contacto principal visible, agrega propietario
editable en almacenamiento independiente, búsqueda global por calle/casa/propietario/
celular, filtro con/sin número y edición transaccional; el contacto B heredado se conserva
oculto. Las tablas se crean al usar la función, por lo que faltan permisos y esquema reales.

El PR [#469](https://github.com/listoenlinea-labs/MisionJardines/pull/469) sincroniza el
contacto principal por vivienda entre Envío de recibos y Conmutador: una escritura
actualiza `direcciones.telefono` y Contacto A en transacción, conserva B, y las lecturas
pueden usar el otro módulo como respaldo sin escribir. La correspondencia es estricta por
calle/número, distingue las tres secciones de Jardines y rechaza domicilios inexistentes,
ambiguos o no válidos. Mantiene Contactos exclusivo de ADMINISTRADOR y los permisos
financieros existentes; no cambia correo, propietario, recibos, pagos, TAGs o marcación.

Los cinco merges devuelven cero workflows y cero estados. #465 declara que no ejecutó
batería extensa y #466 solo revisión estática. En main hay seis bloques de elegibilidad
Casa Club; un bloque integrado de Conmutador ampliado para permisos, edición y uso del
contacto; y doce bloques dedicados a sincronización/correspondencia (9 + 3). #467–#469
declaran sintaxis revisada, pero #469 deja la suite pendiente. No hay salida CI ni prueba
contra MySQL/Hostinger, navegador, datos privados o llamada real.

## Implementado en main el 19/nov/2026

El PR [#463](https://github.com/listoenlinea-labs/MisionJardines/pull/463) conecta el
conmutador del portal con una VM de Asterisk: Seguridad selecciona vivienda y contacto
A/B, Hostinger resuelve el destino y un agente autenticado por HTTPS entrega un archivo
completo al spool local. El dialplan hace timbrar primero el teléfono fijo de caseta y,
solo al contestar, intenta la salida por el gateway. En modo caseta, la cuenta de Seguridad
no recibe el número telefónico; el historial conserva el intento sin el destino. El modo
queda apagado por defecto y requiere migración MySQL, secreto privado, backend/frontend,
agente, dialplan y activación coordinada.

El PR [#464](https://github.com/listoenlinea-labs/MisionJardines/pull/464) permite liberar
la solicitud cuando Asterisk termina, volver a marcar sin recargar, acotar esperas de red
y evitar que un cierre tardío afecte una solicitud nueva. Requiere actualizar backend,
frontend y agente de la VM; no agrega migración ni cambia el dialplan. La presencia en
main no acredita que esas versiones estén desplegadas ni que el reintento funcione en el
iPhone o en la instalación real.

Los heads de ambos PR devuelven cero workflows y cero estados. En main existe un bloque
de prueba de API simulada que cubre permisos, ocultamiento del número, solicitud,
reclamación, finalización y reintento; #463 declara esa prueba aprobada y #464 declara
la regresión aprobada, sin salida CI recuperable. #463 también informa dos fallos
preexistentes reproducidos en main, sin atribuirlos a este cambio. Ninguno de estos
resultados prueba MySQL/Hostinger desplegados, Asterisk/HT813 sostenidos, marcado al
residente, audio en ambos sentidos o reintento físico.

## Implementado en main el 18/nov/2026

El PR [#462](https://github.com/listoenlinea-labs/MisionJardines/pull/462) permite que
el bot WhatsApp use el teléfono registrado como pista para evitar pedir calle y casa
cuando existe exactamente un usuario CONDOMINO activo y una sola asociación activa.
El número no autentica: para Casa Club, adeudos, pagos o visitas sigue siendo obligatorio
un vínculo HTTPS vigente, con usuario, rol, vivienda, versión de sesión y caducidad
verificados por backend. Teléfonos duplicados, cuentas suspendidas, múltiples viviendas
o ausencia de relación nunca seleccionan una casa arbitrariamente.

Con vínculo vigente, Casa Club pasa a reglamento después de la fecha; adeudos genera un
PDF privado con desglose de mantenimiento, extraordinarias y Casa Club; pagos conserva
OCR/Titan y visitas usa el controlador existente. Si el número no está registrado, el bot
puede pedir domicilio, pero conocerlo tampoco concede acceso y después exige login HTTPS
y relación activa. La página de vinculación selecciona automáticamente una única vivienda
autorizada y conserva selección explícita cuando hay varias. El cambio no agrega SQL ni
variables y no elimina los requisitos de Meta para el calendario Flow.

GitHub devuelve cero runs y cero estados para el head. En main hay seis pruebas de
clasificación/normalización: coincidencia única, duplicados, ausencia o varias viviendas,
cuentas suspendidas/roles, vínculos inactivos y variantes mexicanas. El PR declara sintaxis
revisada y estos casos verificados, pero no ejecución de integración contra MySQL,
Hostinger, Meta o Titan. Ningún resultado acredita mensajes, identidad, PDF, reserva,
pago, visita, banco o C3 reales.

## Implementado en main el 17/nov/2026

Los PR [#455](https://github.com/listoenlinea-labs/MisionJardines/pull/455)–[#456](https://github.com/listoenlinea-labs/MisionJardines/pull/456)
ajustan extraordinarias y el plan de fondos. El padrón efectivo de un proyecto excluye
las filas No aplica sin retirar las 231 del padrón general; Excel conserva exentas y
cargos faltantes como Sin cargo/revisar en vez de inventar importes. El plan puede filtrar
por ámbito y agrupar un egreso A dentro de B solo en mismo mes/ámbito/proyecto, con
validación del servidor, sin ciclos ni doble suma; el movimiento y comprobante originales
permanecen. #456 agrega Deshacer/Ctrl+Z para cambios aún no guardados y mini tarjetas de
subegresos. La agrupación requiere la columna JSON nueva o su preparación automática; no
fusiona contabilidad ni mueve dinero.

Los PR [#457](https://github.com/listoenlinea-labs/MisionJardines/pull/457)–[#460](https://github.com/listoenlinea-labs/MisionJardines/pull/460)
incorporan un piloto WhatsApp Cloud API apagado por defecto. El bot ofrece menú, reserva
Casa Club, fotos OCR/Titan y, tras vinculación HTTPS temporal y privada, consulta de
adeudos con PDF, reporte de pagos por concepto y registro de visitas. Las credenciales no
se piden en el chat; Titan sigue siendo quien valida depósitos. #458 añade modo preventivo
de costo con reserva transaccional de hasta 900 respuestas en 31 días y corte suave en
875, pero el código no puede garantizar factura Meta de $0. #459 normaliza únicamente el
destinatario mexicano al enviar y mejora logs sin exponer números/tokens. #460 agrega
menús táctiles, fechas flexibles, sesión vinculada, worker de recibos y las tablas
correspondientes. Todo requiere SQL, variables, Meta, Hostinger y pruebas controladas.

El PR [#461](https://github.com/listoenlinea-labs/MisionJardines/pull/461) agrega un
WhatsApp Flow JSON 7.3 con calendario Casa Club. Al enviar consulta disponibilidad pública,
transmite solo límites y fechas no disponibles, protege la respuesta con token de un solo
uso almacenado como hash y vuelve a consultar MySQL/Google antes de continuar. Seleccionar
una fecha no reserva ni aparta. Si falta configuración o falla el Flow, conserva captura
manual. El repositorio no publica el Flow en Meta ni obtiene su ID: aún debe validarse en
Flow Builder, publicarse, configurarse en Hostinger y probarse con la cuenta correcta.

GitHub devuelve cero runs y cero estados para los siete heads. #455 declara sintaxis de
cinco módulos y generación de Excel de ejemplo; #456 solo revisión estática. #457 declara
sintaxis de cuatro archivos y seis casos rápidos. #458 simula los límites 899/900/901 y
ventana, sin Graph real. En main hay tres pruebas de normalización asociadas a #459,
dos bloques de fechas con dieciséis muestras para #460 y cuatro pruebas de calendario,
token y payload para #461. Ningún resultado acredita MySQL/Hostinger, Meta/WhatsApp real,
Titan/IMAP, Google, navegador, banco o C3 físico.

## Implementado en main el 16/nov/2026

Los PR [#437](https://github.com/listoenlinea-labs/MisionJardines/pull/437)–[#442](https://github.com/listoenlinea-labs/MisionJardines/pull/442)
iteran la contabilidad visible de Casa Club. #437 separa recuperación, limpieza y garantía,
y permite que una aprobación se vea como pagada solo en la consulta administrativa sin
crear depósito ni ingreso bancario. #438 concilia conservadoramente el histórico Google
por calle y vivienda, con modal de movimientos; el PR declara 29 registros pagados por
$25,550 y uno cancelado, pero no inserta movimientos en MySQL. #439 propuso restar la
limpieza prevista; #441–#442 lo sustituyen como comportamiento final: limpieza permanece
visible e informativa, pero se excluye tanto de la diferencia central como del total de
egresos; únicamente otros gastos registrados reducen esos totales. #440 recuperó una
rama extensa y fue fusionado pese a que su cuerpo advertía validación incompleta. Nada de
esto prueba el saldo bancario, el Sheet actual o el despliegue.

Los PR [#443](https://github.com/listoenlinea-labs/MisionJardines/pull/443)–[#448](https://github.com/listoenlinea-labs/MisionJardines/pull/448)
amplían egresos, extraordinarias, planificación y respaldos. Mantenimiento incorpora
borrado transaccional y auditado de egresos, bloqueado si hay planes vinculados, con
eliminación posterior del archivo. Las cuotas extraordinarias calculan meta desde 231
cargos, conservan exenciones en cero para auditoría y distinguen Meta alcanzada, Abonando,
Sin aportes y No aplica. El plan muestra todos los proyectos, permite excluir/restaurar
egresos sin borrar el original y valida asignaciones. Los respaldos Drive se ejecutan como
jobs en memoria, verifican PDF/Excel después de subir y solo reportan completado con
archivos verificados; un reinicio de Node interrumpe el job. #444–#448 son iteraciones
visuales de tablas, columnas, paginación y ancho del modal, sin cambiar cálculos.

Los PR [#449](https://github.com/listoenlinea-labs/MisionJardines/pull/449)–[#454](https://github.com/listoenlinea-labs/MisionJardines/pull/454)
mejoran la conciliación Titan sin aprobar por la mera existencia de mensajes. Se amplían
etiquetas bancarias, comparación segura de CPO, diagnóstico, confirmación visual y
reconsulta protegida desde Actualizar estado. Las iteraciones posteriores recuperan
identificadores del OCR, admiten un vínculo único por hora de operación bajo todas las
guardas y, finalmente, #454 recorta y relee automáticamente el renglón inmediatamente
debajo de Comprobante. Solo agrega el número íntegro cuando coincide con un único aviso
compatible; conserva cuenta, importe, fecha, remitente autorizado, unicidad y no
reutilización. El usuario aportó la captura que motivó el ajuste y autorizó el merge;
#454 declara haber recuperado localmente el número esperado, pero no se concilió ni
acreditó ningún pago de producción.

GitHub devuelve cero runs y cero estados para los dieciocho heads. En main existen 13
casos focalizados asociados a #437, 5 a #438, 3 a #439, 6 en la regresión rescatada de
#440, 5 en el resultado final #441–#442 y 8 para #443; varios PR declaran expresamente que
Node no se ejecutó o que faltaba QA. #444–#448 solo registran revisión estática. #449–#453
declaran sintaxis y comparaciones puntuales sin suite integral; #454 declara 27 pruebas
dirigidas aprobadas y recuperación local de la captura. Ningún resultado acredita
Hostinger, MySQL, Google Sheets/Drive, Titan/IMAP real, navegador, banco o C3 físico.

## Implementado en main el 15/nov/2026

El PR [#433](https://github.com/listoenlinea-labs/MisionJardines/pull/433) permite a
Administración consultar desde cualquier fecha del calendario las reservaciones locales,
vivienda, estado, pago, observaciones y tarjetas rojas mediante un endpoint privado sin
caché. El endpoint público no recibe esos datos y las fechas futuras disponibles conservan
el flujo de nueva reservación. Los días que solo existen en el histórico Google no
adquieren una reserva MySQL; remiten al historial administrativo. No cambia sincronización,
pagos ni estados y no se ejecutó la suite completa.

Los PR [#434](https://github.com/listoenlinea-labs/MisionJardines/pull/434)–[#435](https://github.com/listoenlinea-labs/MisionJardines/pull/435)
corrigen disponibilidad por fecha local, liberan solicitudes futuras rechazadas/canceladas,
calculan el balance extraordinario con egresos reales en vez de la meta estimada y agregan
un plan mensual administrativo de fuentes y egresos. El backend valida importes y fuentes,
limita asignaciones acumuladas, usa versión y transacción; el plan no mueve dinero, no
acredita pagos y no representa saldo bancario. #435 hace el modal adaptable, conserva el
análisis aunque falle el plan y auto-inicializa sus tablas de forma idempotente; si el
usuario MySQL no puede crear tablas, aún requiere el SQL manual documentado. No se
modificó MySQL de producción ni se probó navegador real.

#434 también declara un cotejo de la hoja original 2026 con $25,550 MXN en 29 filas
`PAGADO` y una `CANCELADO` excluida. El valor queda separado de los ingresos MySQL,
pendiente de conciliación, y no es prueba de depósito ni caja. El PR identifica siete pares
históricos con folios de distinto prefijo para la misma vivienda/fecha, cuatro con nombre
diferente; evita duplicados nuevos, pero no borra ni normaliza el histórico.

El PR [#436](https://github.com/listoenlinea-labs/MisionJardines/pull/436) separa la
lectura automática y de solo lectura del histórico Casa Club del OAuth de respaldos Drive
y del interruptor de sincronización de reservas. El backend usa una cuenta de servicio,
consulta el documento específico, valida columnas F/L, excluye cancelados, aplica caché
de dos minutos y devuelve diagnósticos seguros sin impedir las finanzas MySQL. Requiere
credencial configurada, API habilitada y permiso de Lector; el PR no los concede y no se
verificó desde el backend de producción.

GitHub devuelve cero runs y cero estados para los cuatro heads. #433 declara revisión
focalizada sin suite completa. En main hay 8 casos de fuente para #434 (3 de calendario,
balance y folios, más 5 de recomendación), 4 para #435 y 5 para #436; los PR declaran
sintaxis y verificaciones focalizadas, pero no publican una ejecución CI ni salida completa.
Ningún resultado acredita Hostinger, MySQL, Google Sheets/Drive en producción, navegador
real, Titan o C3 físico.

## Implementado en main el 14/nov/2026

Los PR [#423](https://github.com/listoenlinea-labs/MisionJardines/pull/423)–[#427](https://github.com/listoenlinea-labs/MisionJardines/pull/427)
amplían Casa Club con historial Google de solo lectura, contadores consolidados,
paginación, meses anteriores, indicador de sincronización y consulta privada firmada de
reservaciones MySQL. Las métricas financieras siguen usando solo MySQL; las filas Google
no habilitan aprobar, cobrar, borrar o liberar. #424 añade una consulta SQL manual para
homologar importes históricos, pero no fue ejecutada y puede recalcular KPI de registros
pagados: debe cotejarse contra dinero realmente recibido y contra la migración previa
antes de aplicarla. #427 deja como comportamiento final que Administración vea en rojo
reservas pasadas aprobadas, pendientes o históricas Google; el público ve todo el pasado
en gris. Son estados visuales, no cambios de estatus.

Los PR [#428](https://github.com/listoenlinea-labs/MisionJardines/pull/428)–[#429](https://github.com/listoenlinea-labs/MisionJardines/pull/429)
agregan recorridos guiados por rol y una guía de Casa Club. El tour general navega solo
por módulos permitidos, no envía formularios ni opera pagos, ZKTeco o plumas. #429
corrige foco, scroll, iframe y menú lateral cerrado en móvil, con geometría simulada a
320×726. Falta desplegar y validar continuidad, accesibilidad y posicionamiento en
navegadores Android/iPhone reales.

Los PR [#430](https://github.com/listoenlinea-labs/MisionJardines/pull/430)–[#431](https://github.com/listoenlinea-labs/MisionJardines/pull/431)
distinguen presupuesto base, costo comprometido, gastos pagados y presupuesto restante
por pagar. Permiten marcar Pagado/Pendiente y adjuntar o reemplazar comprobantes
privados después de crear el concepto, con migración idempotente y auditoría. #431
corrige el balance central para mostrar aportaciones brutas y costo comprometido
completo, conservando el restante solo en la tarjeta de Egresos. No cambia aportaciones,
pagos de residentes, mantenimiento, Casa Club o C3.

El PR [#432](https://github.com/listoenlinea-labs/MisionJardines/pull/432) permite editar
o eliminar conceptos de egreso extraordinario desde su detalle, limitado a administración,
con validación, bloqueo, comparación del estado anterior, auditoría y recálculo. Bloquea
egresos con cuotas vinculadas; al eliminar, borra la fila en transacción y el archivo
privado después del commit. La eliminación es irreversible en la UI y no fue ejecutada
contra registros reales: requiere respaldo, staging y prueba de concurrencia antes de uso.

GitHub devuelve cero runs y cero estados para los diez heads. #423 reporta 5 pruebas
específicas; #424 declara sin pruebas extensas; #426–#427, 11 casos cada uno; #428 añade
pruebas estáticas sin total; #429 una prueba geométrica y regresiones; #430 declara 6/6;
#431, 10/10; y #432, 6/6. #425 solo confirma sintaxis. Ningún resultado acredita
Hostinger, MySQL, Google Sheets/Drive, archivos privados, navegador real, Titan o C3
físico.

## Implementado en main el 13/nov/2026

Los PR [#414](https://github.com/listoenlinea-labs/MisionJardines/pull/414)–[#417](https://github.com/listoenlinea-labs/MisionJardines/pull/417)
separan indicadores y egresos de Mantenimiento, Casa Club y cada proyecto extraordinario.
Los gastos reales de proyecto quedan vinculados por ID y pueden tener comprobante privado;
los históricos sin asociación permanecen pendientes de conciliación y no se atribuyen
automáticamente. La meta/presupuesto no se duplica como gasto pagado. La interfaz añade
paginación 10/3, paneles separados, totales al pie, elimina resúmenes duplicados y permite
consultar movimientos de proyectos desde Mantenimiento en modo solo lectura, sin
mezclarlos con su balance. Requiere migración controlada, backend/frontend coordinados,
almacenamiento persistente y conciliación de históricos; no se probó contra producción.

Los PR [#418](https://github.com/listoenlinea-labs/MisionJardines/pull/418)–[#419](https://github.com/listoenlinea-labs/MisionJardines/pull/419)
distinguen presupuesto base, gastos registrados, conceptos incluidos/adicionales y costo
total comprometido. Incorporan edición administrativa transaccional y auditada de
presupuesto, gastos y ajustes de mantenimiento, con bloqueo y comparación del valor
anterior; no cambian cuotas ni aportaciones por vivienda. También agregan un modal seguro
para consultar PDF/JPG/PNG o señalar que no existe archivo, y un desglose editable desde
Presupuesto/Costo total. Falta ejecutar migraciones, respaldar, probar concurrencia y
verificar archivos reales, permisos y cálculos en staging antes de cualquier edición.

El PR [#420](https://github.com/listoenlinea-labs/MisionJardines/pull/420) alinea el
calendario público/autenticado de Casa Club: verde disponible, rojo reservada, amarillo
En revisión y gris no disponible; las fechas pendientes o aprobadas permanecen
bloqueadas. Solo cambia leyendas, accesibilidad y caché; no modifica estatus, pagos,
Google Sheets, TAGs o ZKTeco.

El PR [#421](https://github.com/listoenlinea-labs/MisionJardines/pull/421) agrega
sincronización bidireccional y opt-in con la pestaña original de Google Sheets mediante
cuenta de servicio: importa solicitudes futuras inequívocas como pendientes y exporta
reservas locales sin duplicar folios. MySQL tiene prioridad absoluta y las fechas de
Google sin vivienda resuelta se bloquean temporalmente. El panel administrativo añade
filtros y paginación 10/3. La integración permanece deshabilitada hasta configurar y
validar credenciales privadas; no se probó lectura/escritura real. El formulario antiguo
de Apps Script aún no consulta disponibilidad de MySQL, por lo que existe riesgo de
doble reserva hasta modificarlo y validar ambos sentidos.

El PR [#422](https://github.com/listoenlinea-labs/MisionJardines/pull/422) corrige
el fallo observado cuando Google Sheets responde HTTP 404: conserva visibles las reservas
de MySQL, marca la disponibilidad externa como no verificada y bloquea nuevas fechas
libres hasta recuperar Google, sin vaciar el calendario ni cambiar datos. Los diagnósticos
distinguen documento inaccesible, rango inválido y permisos sin imprimir credenciales.
El 404 reportado sigue requiriendo revisar en Hostinger el identificador del archivo, la
identidad de la cuenta de servicio y su permiso sobre el Sheet privado; el código no
acredita que la configuración ya funcione.

GitHub devuelve cero runs y cero estados para los nueve heads. #415 declara 8 pruebas
simuladas; #416 reporta 4 y luego 5 verificaciones de fuente; #417, 10 comprobaciones;
#418, 5/5 sintéticas; #419, al menos 5 pruebas puntuales más cinco focalizadas en su
ampliación. #414 declara sintaxis y casos simulados sin total; #420 añade una prueba
puntual, #421 pruebas específicas sin resultado numérico publicado y #422 declara 3
pruebas focalizadas aprobadas. Ningún resultado
acredita Hostinger, MySQL, Google Sheets, almacenamiento privado, navegador real, Titan
o C3 físico.

## Implementado en main el 12/nov/2026

El PR [#397](https://github.com/listoenlinea-labs/MisionJardines/pull/397)
reordena la tabla administrativa de Casa Club y agrega una migración automática, única
y respaldada, que homologa el importe nominal de todas las reservas a recuperación
$1,000, garantía $700 y limpieza $300. Conserva estados, folios, comprobantes y pagos
registrados, pero cambia valores históricos almacenados; antes de desplegar debe
cotejarse el respaldo y distinguir tarifa nominal de dinero realmente recibido. No se
ejecutó la migración contra MySQL de producción.

Los PR [#398](https://github.com/listoenlinea-labs/MisionJardines/pull/398)–[#406](https://github.com/listoenlinea-labs/MisionJardines/pull/406)
iteran el flujo público de Casa Club: filtro mensual, aceptación de reglamento, cuenta
oficial compartida con Pagos, concepto derivado por backend, enlace privado ligado a
reserva/vivienda/fecha, OCR móvil y seguimiento Titan. La versión final de #406 deja el
calendario/formulario en la liga pública y reserva la carga del comprobante para el
enlace secreto enviado por correo, con vencimiento al día siguiente; una captura
pendiente no conserva la fecha vencida. #400 admite los destinos oficiales configurados
en mantenimiento, extraordinarias y Casa Club sin aceptar cuentas ajenas.

Los PR #403–#404 amplían el parser para capturas de Mercado Pago y permiten reportar
cuando el OCR de servidor obtiene importe, fecha y hora, aunque no lea beneficiario,
destino o referencia; el reporte queda `PENDIENTE_VALIDACION` y Titan todavía exige
evidencia bancaria independiente, cuenta oficial, monto/fecha, no reutilización y una
coincidencia segura. Esto entra en tensión con las reglas vigentes de AGENTS.md sobre
datos bancarios obligatorios y con la regla de aceptar cualquier abono positivo: varios
flujos de Casa Club siguen exigiendo el total exacto de la reserva. La discrepancia debe
resolverse explícitamente antes de usar estos cambios en producción; un merge no
sustituye la regla vigente ni acredita un depósito.

Los PR [#407](https://github.com/listoenlinea-labs/MisionJardines/pull/407)–[#409](https://github.com/listoenlinea-labs/MisionJardines/pull/409)
agregan tarjetas rojas de Casa Club por vivienda, historial no destructivo y sanción
configurable: la cuarta tarjeta activa suspende nuevas reservas y retirar hasta tres o
menos levanta la sanción. Seguridad puede asignar/retirar desde su tabla sin recibir
nombres, motivos libres ni autores; Administración conserva búsqueda, historial y
configuración. No afecta TAGs/ZKTeco ni mantenimiento. Requiere crear/verificar tres
tablas MySQL y validar privacidad, concurrencia y plazos en un entorno controlado.

Los PR [#408](https://github.com/listoenlinea-labs/MisionJardines/pull/408)–[#411](https://github.com/listoenlinea-labs/MisionJardines/pull/411)
mejoran errores de reserva, liberan la fecha al rechazar/cancelar sin borrar evidencia,
permiten una nueva solicitud después de cerrar la anterior y separan en móvil
`Guardar` de `Enviar solicitud`. El botón móvil queda siempre visible pero deshabilitado
hasta aceptar el reglamento; no aparece en enlaces privados ni altera escritorio. Falta
publicar y comprobar el flujo completo en Android/iPhone.

Los PR [#412](https://github.com/listoenlinea-labs/MisionJardines/pull/412)–[#413](https://github.com/listoenlinea-labs/MisionJardines/pull/413)
convierten Cuotas por vivienda de Seguridad en fichas móviles sin desplazamiento lateral,
con siete filas y acción de tarjetas rojas por vivienda; #413 elimina el acceso superior
duplicado. Conservan API, permisos, pagos y ZKTeco. Falta verificación visual real y
publicación de GitHub Pages.

GitHub devuelve cero runs y cero estados para los diecisiete heads. #402 declara 10
pruebas aisladas; #403, 9 comprobaciones nuevas y 16 anteriores del parser; #408 agrega
4 pruebas; #410 agrega 4 regresiones pero deja su ejecución pendiente. #407 declara
simulaciones transaccionales correctas y sintaxis de 15 archivos. Los demás PR reportan
sintaxis, estructura o pruebas añadidas sin CI observable; #411–#413 declaran revisión
rápida sin suite extensa. Ningún resultado acredita Hostinger, MySQL, Titan, SMTP,
navegador de producción o C3 físico.

## Implementado en main el 11/nov/2026

El PR [#382](https://github.com/listoenlinea-labs/MisionJardines/pull/382)
restringe el rol CONDOMINO a Pagos y Casa Club en frontend/backend, renueva caché de
permisos, compacta formularios y pestañas ZKTeco, excluye viviendas de prueba del
padrón de Inicio y agrega tarifas configurables para nuevas reservas de Casa Club con
total fijo de $2,000, cancelación auditada y desglose en avisos. Las reservas históricas
conservan sus importes. Requiere desplegar frontend/backend, crear o verificar
`casa_club_tarifas` y probar permisos, navegador, SMTP y WhatsApp; no se aplicó SQL ni
se confirmó una reserva o aviso real.

Los PR [#383](https://github.com/listoenlinea-labs/MisionJardines/pull/383)–[#384](https://github.com/listoenlinea-labs/MisionJardines/pull/384)
muestran únicamente la vivienda de laboratorio TEST-001 en Análisis y ZKTeco para
administradores, sin sumarla a las 231 viviendas, indicadores o proyectos. TEST-002,
Seguridad y las vistas generales siguen excluidos. La excepción es visual/administrativa
y no crea pagos, TAGs o accesos ni prueba escritura física.

Los PR [#385](https://github.com/listoenlinea-labs/MisionJardines/pull/385)–[#387](https://github.com/listoenlinea-labs/MisionJardines/pull/387)
evitan que un mensaje IMAP grande bloquee el resto del buzón, exigen exactamente una
coincidencia bancaria completa, reducen a 15 segundos el sondeo predeterminado y
reutilizan OCR/Titan para aprobar Casa Club en una transacción solo después de validar
el depósito. Casa Club y extraordinarias no avanzan TAGs. #386 cambia el código para
usar TCP directo por defecto, pero AGENTS.md aún declara AUTO como valor global
predeterminado: la discrepancia debe resolverse antes de atribuir comportamiento a
producción. No se autenticó Titan, SMTP, MySQL ni C3 en esta revisión.

Los PR [#388](https://github.com/listoenlinea-labs/MisionJardines/pull/388)–[#389](https://github.com/listoenlinea-labs/MisionJardines/pull/389)
permiten a Administración borrar de forma transaccional un prerregistro pendiente y
corrigen la visibilidad del botón cuando la API devuelve `0`. Se preservan padrón y
viviendas y se bloquean cuentas aceptadas, activas o con historial. El usuario informó
que, después de un despliegue, el botón aún no era visible y volvió a fallar la creación
de una cuenta controlada tras corregir su correo en el padrón; esto confirma un problema
pendiente, no el funcionamiento de #388–#389 ni el estado de la base.

Los PR [#390](https://github.com/listoenlinea-labs/MisionJardines/pull/390)–[#392](https://github.com/listoenlinea-labs/MisionJardines/pull/392)
agregan una plantilla segura para importar reservas históricas sin datos privados,
folios de recibo por concepto, recuperación de contraseña, eliminación de reservas sin
movimientos, UI/filtros de Casa Club y consulta de todos los proyectos extraordinarios,
incluidos saldados o sin cargo. El SQL de importación requiere una copia privada y no fue
ejecutado; una opción sin cargo es solo lectura y no genera obligación ni habilita pago.
#391–#392 declaran explícitamente que no ejecutaron pruebas.

Los PR [#393](https://github.com/listoenlinea-labs/MisionJardines/pull/393)–[#395](https://github.com/listoenlinea-labs/MisionJardines/pull/395)
crean una ruta excepcional de laboratorio para anular el movimiento seleccionado de
TEST-001 aunque existan TAGs o acciones C3 registradas. La operación conserva auditoría
y evidencias, rechaza reportes asociados para evitar reacreditación y no modifica
`ZkTarjeta`, no crea una reversa ni llama TCP/bridge. No aplica a viviendas reales y
una acción física ya ejecutada no se revierte. El código está en main, pero no hay
confirmación accesible de ejecución exitosa en MySQL ni lectura física posterior.

El PR [#396](https://github.com/listoenlinea-labs/MisionJardines/pull/396) agrupa cargos
extraordinarios por proyecto y sincroniza selector con tarjetas accesibles por ratón,
teclado o tacto. Los proyectos pagados muestran $0 pendiente y una vivienda sin cargo
solo puede consultarlos; no cambia cuotas, roles, cobros, MySQL o ZKTeco. Falta publicar
frontend y revisar el flujo real.

GitHub devuelve cero runs y cero estados para los quince heads. #382 reporta validación
aislada de tarifas/liberación; #388 y #389 declaran respectivamente 60 y 61 pruebas de
Auto-users aprobadas. #385–#387 y #390 agregan suites y pasos al workflow, pero no hay
run observable; #383–#384 y #393–#395 describen regresiones sin ejecución CI, y
#391–#392 no ejecutaron pruebas. Ningún resultado acredita despliegue, Titan, SMTP,
MySQL, navegador de producción o C3 físico.

## Implementado en main el 10/nov/2026

Los PR [#373](https://github.com/listoenlinea-labs/MisionJardines/pull/373)–[#375](https://github.com/listoenlinea-labs/MisionJardines/pull/375)
agregan un medidor preventivo de conexiones/consultas MySQL visible solo para
administración, conservan la sesión ante fallos temporales y sustituyen noticias sin
clave por RSS con respaldo opcional. #374–#375 corrigen contraste y la capa del shell
que ocultaba el medidor, estado y campana. El medidor estima únicamente la actividad
del proceso actual: no incluye otros procesos, phpMyAdmin ni actividad previa al
reinicio y no representa una cuota autoritativa de Hostinger. Falta desplegar
frontend/backend, configurar límites conocidos y validar visualmente y contra el entorno
real; el RSS externo también puede fallar.

Los PR [#376](https://github.com/listoenlinea-labs/MisionJardines/pull/376)–[#378](https://github.com/listoenlinea-labs/MisionJardines/pull/378)
y [#380](https://github.com/listoenlinea-labs/MisionJardines/pull/380) incorporan
solicitudes públicas de Casa Club sin sesión, enlace público, sugerencias de domicilio y
revisión administrativa del pago. Una solicitud aparta temporalmente la fecha; solo la
confirmación administrativa del depósito con folio la aprueba. Se mantienen separados
el formulario público y la reserva directa administrativa. Requiere migración controlada,
frontend/backend coordinados, usuario nulo permitido, configuración bancaria, SMTP y
plantilla aprobada de WhatsApp. No se envió ningún mensaje, no se confirmó ningún
depósito ni se creó una reserva real en esta revisión.

El PR [#379](https://github.com/listoenlinea-labs/MisionJardines/pull/379) agrega a
ZKTeco una pestaña administrativa paralela para inventariar controles remotos por
vivienda, con tablas y auditoría propias; no importa asignaciones heredadas ni modifica
TAGs, pagos, C3, ZKAccess o el motor físico. Sus estados de activar/bloquear/vigencia y
botones A–D existen solo en MySQL: un control marcado como bloqueado puede seguir
abriendo el portón. Requiere migración de prueba, despliegue y confirmar receptor,
protocolo e identificación RF en sitio antes de atribuirle protección física.

El PR [#381](https://github.com/listoenlinea-labs/MisionJardines/pull/381) alinea en una
fila las cinco acciones del panel TAGs, con desplazamiento horizontal en móvil. El bloque
JavaScript original de TAGs se declaró idéntico y no cambian endpoints, sincronización,
credenciales, pagos o C3. Falta revisión visual tras publicar GitHub Pages.

GitHub devuelve cero runs y cero estados para los nueve heads. #376 reporta 28 pruebas y
Chromium simulado en 320/390/768 px; #377 reporta 8 pruebas y `git diff --check`; #378
reporta 33 pruebas y Chromium a 390 px; #380 reporta 35 pruebas dirigidas y conserva 36
fallos de pagos reproducidos en la base. Los demás PR documentan sintaxis, verificaciones
aisladas o estáticas sin suite Node completa. Ningún resultado acredita Hostinger,
MySQL real, correo/WhatsApp, pago, navegador de producción o receptor físico.

## Implementado en main el 9/nov/2026

Los PR [#357](https://github.com/listoenlinea-labs/MisionJardines/pull/357)–[#360](https://github.com/listoenlinea-labs/MisionJardines/pull/360)
amplían Análisis y sus exportaciones: diferencia informativa del período, enlaces
protegidos a PDF, tres viviendas por página y carrusel financiero en móvil, folio del
recibo del período solo para viviendas al corriente y presentación de pesos sin
centavos. La precisión histórica y bancaria permanece en datos; no se redondeó MySQL.
El balance por período no equivale al saldo de caja y la meta extraordinaria no es gasto
realizado. Falta validar cifras, enlaces, ChartML/XLSX/PDF en Microsoft Excel y el
carrusel en Android/iOS.

Los PR [#361](https://github.com/listoenlinea-labs/MisionJardines/pull/361)–[#363](https://github.com/listoenlinea-labs/MisionJardines/pull/363)
agregan marcado `tel:` desde iPhone, historial privado por vivienda de intentos de
marcado, ocultan el aviso inicial del Conmutador y dejan a SEGURIDAD solo Conmutador,
Seguridad y Visitas, con Nueva visita y controles para mostrar contraseñas. El historial
registra un intento, no una llamada conectada; el número sigue visible en el marcador y
Recientes del iPhone. Requiere ejecutar la migración del conmutador en prueba, publicar
frontend/backend y validar permisos, huso horario, privacidad, registro de visita y un
iPhone 7 real.

Los PR [#364](https://github.com/listoenlinea-labs/MisionJardines/pull/364)–[#367](https://github.com/listoenlinea-labs/MisionJardines/pull/367)
incorporan tablero móvil de Visitas, el flujo administrativo «Abono con adeudo», filtros,
Excel, historial y folio asociados, alta rápida de un residente faltante y una sola
etiqueta visual. El abono conserva estado financiero pendiente, descuenta saldo, no
adelanta el corte, no regulariza ni escribe TAGs/C3 y no se cuenta como mensualidad
completa. El alta rápida escribe condómino, vínculo y nombre en una transacción, sin
tocar pagos o contactos. No se ejecutaron contra MySQL real; falta integración con base
de prueba y despliegue coordinado.

Los PR [#368](https://github.com/listoenlinea-labs/MisionJardines/pull/368)–[#371](https://github.com/listoenlinea-labs/MisionJardines/pull/371)
crean recibos manuales administrativos con tabla, PDF e historial independientes,
captura por calle/número, diseño responsivo, sello libre, borrado permanente limitado a
ID y folio coincidentes y nueva leyenda legal. No escriben cuotas, pagos, ingresos,
egresos, Excel, TAGs o ZKTeco; quitar la marca visual anterior no convierte el documento
en movimiento contable. Requiere migración en MySQL de prueba, revisión visual del PDF,
permisos y borrado controlado. El SQL auxiliar de revisión de un abono termina en
`ROLLBACK` y no fue ejecutado.

El PR [#372](https://github.com/listoenlinea-labs/MisionJardines/pull/372) sustituye
`AbortSignal.timeout` por un helper con `AbortController` para Safari 15 en login,
restauración de sesión y shell. Conserva los límites de 30/20 segundos y no cambia
contraseñas, backend, permisos, MySQL, pagos o ZKTeco. Falta publicar GitHub Pages,
descartar caché y confirmar físicamente en el iPhone 7 que el guardia inicia sesión y
entra al Conmutador.

GitHub devuelve cero runs y cero estados para los 16 heads. Los PR documentan parseo de
JavaScript, evaluaciones unitarias o simulaciones, pero no publican comandos completos
ni una suite Node/CI verde. Las vistas previas de Hostinger fueron efímeras y ya no
existen; ningún merge acredita producción, Excel real, MySQL, llamada Telcel, iPhone o
C3 físico.

## Implementado en main el 6/nov/2026

Los PR [#354](https://github.com/listoenlinea-labs/MisionJardines/pull/354) y
[#355](https://github.com/listoenlinea-labs/MisionJardines/pull/355) incorporan una
experiencia instalable del portal: manifiesto, iconos, apertura independiente desde
`app.html`, instrucciones para Android/iPhone y un botón que usa
`beforeinstallprompt` cuando Chrome Android lo ofrece. La aplicación sigue requiriendo
conexión y el backend actual; no se agregó funcionamiento offline. Las vistas previas
de Hostinger fueron efímeras y no prueban publicación del portal principal. Quedan
pendientes Chrome Android, Safari/iPhone, inicio de sesión, navegación y selección de
un comprobante en teléfonos físicos sobre la URL desplegada.

El PR [#356](https://github.com/listoenlinea-labs/MisionJardines/pull/356) agrega,
desactivado por defecto, un piloto de recepción de comprobantes por WhatsApp Cloud API:
verificación y firma del webhook, descarga limitada a JPEG/PNG/WebP/PDF de hasta 2 MiB,
deduplicación por ID de mensaje, tabla SQL y buzón privado de listado/descarga para
ADMINISTRADOR y SUPER_ADMIN. La recepción no acredita dinero, no asigna viviendas, no
actualiza TAGs y no sustituye las guardas de validación bancaria. Falta ejecutar el SQL
en una base de prueba, configurar Meta, probar webhook y adjuntos, definir retención,
vincular número-vivienda, conectar OCR/registro de pagos, agregar acuse e interfaz y
desplegar. No se recibió ningún comprobante real ni se consultó MySQL en esta revisión.

Los PR reportan validaciones locales, pero no publican sus comandos: #354 registró
**49 aprobadas y 12 fallidas preexistentes** y no pudo iniciar Chromium; #355 registró
**18 aprobadas y 2 fallidas preexistentes** con eventos simulados; #356 registró
**54 de 58 aprobadas**, con cuatro fallos en pagos y vigencias. GitHub devuelve cero
runs y cero estados para los tres heads y para `53d1eb9`; por tanto no hay CI nuevo.
Ningún resultado acredita producción, Meta real, MySQL, navegador o teléfono físico.

## Implementado en main el 4/nov/2026

El PR #348 amplía Cuotas extraordinarias con tarjetas, dona, desglose por calle y cuatro
exportaciones Excel acotadas al proyecto seleccionado; los libros incluyen padrón,
estados, finanzas, aportaciones, No aplica y abonos parciales, con gráficas ChartML.
También incorpora envío administrativo del PDF oficial por correo, retorno desde ZKTeco
con filtros guardados y una señal de revisión en memoria para refrescar Finanzas entre
sesiones sin consultar MySQL cada 20 segundos. En procesos múltiples el respaldo es más
lento; no equivale a sincronización instantánea ni acredita Excel abierto, SMTP real,
despliegue o cifras de producción.

El PR #349 separa el transporte Gmail de recibos del SMTP existente de Listo en Línea:
usa variables `MJ_GMAIL_SMTP_*`, sin respaldo automático al transporte anterior ni
cambio de sus variables. El PR #350 oculta de los avisos solo proyectos con saldo cero,
corrige nombres largos y permite cambiar el destinatario para un envío sin persistirlo.
#351 corrige el `ReferenceError` de `proyectoId` en el navegador y conserva
`null` para mantenimiento y el ID activo para extraordinarias. No se autenticó SMTP
ni se confirmó entrega real.

El PR #352 corrige la guardia que bloqueaba una cuota cuando existía cualquier evento
C3 vinculado: únicamente los eventos con estado `ANULADO` dejan de bloquear cotización
y confirmación; bancos y los demás estados C3 siguen bloqueantes. Los seis resultados de
Workbench aportados por el administrador y resumidos en el PR acreditan para ese caso
una cuota pendiente y un evento vinculado anulado. La revisión no consultó MySQL de
nuevo, no registró un pago ni alteró el evento o la vigencia física; falta desplegar el
backend y repetir el flujo controlado.

El PR #353 añade guardado administrativo independiente de teléfono o correo en la
vivienda desde el modal de recibo, sin modificar cuentas, condóminos, pagos ni el otro
campo. Los contactos pueden seguir usándose solo para una operación sin guardarlos y
la confirmación centrada aparece únicamente después de aceptación SMTP. Requiere
desplegar backend y frontend coordinados; no se guardaron contactos ni se enviaron
correos en producción.

Los workflows de #348, #349 y #350
([41844009015](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41844009015),
[41845023807](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41845023807)
y [41885015371](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41885015371))
concluyeron `success`. En el último pasaron Excel/correo/retorno/sincronización **8/8**,
SMTP aislado **3/3** y saldo cero/correo editable **7/7**; la suite de #348 volvió a
pasar **8/8**. Persisten diagnósticos no bloqueantes UI **4/6** y bancaria **87/88**.
#351–#353 añadieron pruebas específicas, pero sus heads devuelven cero runs y cero
estados: no deben presentarse como ejecutadas por CI. Ningún check prueba Hostinger,
MySQL, Gmail real, navegador, Microsoft Excel ni C3 físico.

## Implementado en main el 3/nov/2026

Los PR #334–#335 compactan y alinean las gráficas de Ingresos/Egresos, dejan
Cumplimiento y Desglose inicialmente cerrados, reducen heurísticas de tarjeta bancaria
en los campos TAG de iPhone y concentran cuatro acciones de recibos/Drive en una barra
horizontal. #338 habilita de forma programática los calendarios Fecha desde/hasta y
#347 extiende a Cuotas extraordinarias el resaltado de la fila elegida, acotado al
proyecto activo. Son cambios de frontend; falta revisión visual en Safari/iPhone,
Android y escritorio después de publicar GitHub Pages.

El PR #336 amplía Borrar del historial de mantenimiento a folios históricos elegibles.
Archiva el movimiento antes de devolver la cuota a pendiente y, cuando existe una fecha
anterior verificable, prepara una orden C3 `REVERSA`; bloquea pagos bancarios validados,
parciales, ambiguos o con meses posteriores. El PR #344 añade anulación transaccional y
auditada de una aportación extraordinaria concreta, con doble confirmación y protección
de pagos bancarios. Ninguno acredita una anulación real, restauración física del C3 o
prueba contra MySQL de producción.

El PR #337 incorpora la categoría de egreso `PROYECTO` sin convertirla en cuota ni
reclasificar el legado `PROYECTOS`. El modelo y la verificación de esquema pueden ampliar
el ENUM al arrancar el backend; requiere permisos `ALTER TABLE`, despliegue y cotejo en
una base de prueba antes de registrar gastos reales.

Los PR #339–#346 implementan Cuotas extraordinarias por proyecto sobre el padrón esperado
de 231 viviendas: metas y aportaciones por vivienda, abonos positivos repetibles sin
recargos ni efectos C3, pagos bancarios pendientes que reservan disponibilidad, edición
auditada y concurrente, presupuesto fijo con excepciones, cuota cero/estado No aplica,
folios de recibo `-P`, ZIP y respaldos Drive separados. La interfaz final conserva
Nuevo proyecto e Importes por vivienda; #343 restaura el editor masivo que #342 había
retirado. La importación privada se ocultó de la pantalla, pero el código de importación
y el historial se conservan. El merge no demuestra que se crearon tablas, proyectos,
cargos o aportaciones en MySQL ni que frontend/backend estén desplegados.

La conciliación incorporada por #339 documenta solo agregados: 231 renglones pero 230
domicilios únicos en un archivo, diferencia de $1,000 entre suma y cabecera, y tres
tarifas especiales inferidas que requieren confirmación administrativa antes de
cualquier importación. No se publicaron archivos, nombres ni pagos por vivienda y esta
revisión no recuperó una confirmación nueva del usuario para ejecutar la importación.

Los catorce workflows **Verificar finanzas** concluyeron `success`, desde
[41664324384](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41664324384)
hasta [41740068734](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41740068734).
En el run final pasaron proyectos/presupuesto/cuota cero **20/20**, la regla específica
de tarifa especial cero **1/1** y selección de proyecto **5/5**. Siguen diagnósticos no
bloqueantes UI heredada **4/6** y bancaria **87/88**. Las suites nuevas de gráficas/UI
compacta, reversión histórica, categoría Proyecto, aportaciones libres, recibos/Drive
extraordinarios y anulación extraordinaria no están en el workflow final; los checks
verdes no prueban navegador, MySQL, OAuth/Drive, Hostinger ni C3 físicos.

## Implementado en main el 2/nov/2026

Los PR #323–#324 implementan la anulación auditada de pagos manuales de mantenimiento
con referencia MJMAN, vista previa y doble confirmación. Revierte cuotas/eventos en una
transacción y prepara una orden C3 `REVERSA` que debe validar identidad, permisos y
fecha física antes de restaurar el corte. #324 conecta los listeners que faltaban en la
primera entrega. Movimientos históricos sin instantáneas se bloquean; no se ejecutó una
anulación real y una orden en cola no acredita restauración física.

Los PR #323–#326 agregan ZIP mensual de recibos y respaldo Google Drive. #325 permite
elegir con Google Picker una carpeta existente `02_Recibos_PDF`, subir PDF individuales
en lotes de diez y mantener el Excel separado. #326 unifica historial, selector, ZIP y
Drive para que un movimiento multi-mes conserve importe, rango y folio completos; el
pago anual de dos meses no se presenta como enero–diciembre. Requieren OAuth/configuración,
frontend/backend y prueba real; no se usaron credenciales ni archivos de Drive.

Los PR #327–#330 rehacen Ingresos por calle y Egresos por concepto con ocho calles y
ocho categorías, valores del mes seleccionado y comparativos históricos en modales.
#331 corrige la superposición de Google Picker y conserva página/filtros al recargar.
#332 fija el criterio contable final: las barras mensuales usan el importe acreditado
a la cuota de cada período, reparten anualidades entre meses y no duplican recargos;
el efectivo recibido por fecha se conserva separado para caja/saldo.

El PR #333 permite editar el total mensual de un concepto de egreso mediante un asiento
nuevo por la diferencia, no sobrescribiendo gastos originales. Valida categoría, mes,
decimales y concurrencia, usa transacción SERIALIZABLE con `FOR UPDATE` y conserva
auditoría. Está en main, pero debe probarse contra respaldo/clon antes de modificar
montos reales.

Los once workflows **Verificar finanzas** concluyeron `success`, desde
[41479188352](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41479188352)
hasta [41568172055](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41568172055).
El run final conserva los diagnósticos no bloqueantes UI heredada **4/6** y bancaria
**87/88**. El workflow no añadió pasos para las nuevas suites de reversión, Drive,
recibos, reportes, Picker o ajustes de egresos; las simulaciones y sintaxis declaradas
en los PR no prueban MySQL, OAuth, Hostinger, navegador ni C3 reales.

## Implementado en main el 31/oct/2026

Los PR #318–#319 están fusionados y retiran de las lecturas operativas las viviendas
sintéticas Prueba TEST-001 y TEST-002. El filtro compartido las oculta de Análisis,
Seguridad, Casas, Residentes, búsquedas, Mis viviendas, Auto-users y el tablero ZKTeco,
incluidos DEPTNAME sin vivienda vinculada. Es una regla de visibilidad: no borra cuotas,
pagos, recibos, TAGs ni historial. El objetivo de 231 viviendas depende todavía del
padrón y despliegue reales; el merge no confirma el conteo en MySQL/Hostinger.

El PR #320 incorpora un diagnóstico C3 de solo lectura para administradores: distingue
configuración, apertura TCP, protocolo/contraseña e inventario `GETDATA user`, sin
publicar host, IP o secretos ni escribir TAGs. Los errores pasan a mostrarse en ZKTeco
y en el modal de Análisis. El PR #321 destruye sockets parciales, añade un único
reintento de 1.2 s solo para fallos transitorios y reduce sesiones TCP al usar MySQL en
búsqueda/paginación; conserva el autosync periódico y la sincronización física manual.

Los PR #321–#322 unifican la búsqueda de ZKTeco en el campo libre «Calle y número»:
acepta calle sola o domicilio completo sin listado desplegable; el selector del modal
Editar TAG se conserva. No cambian permisos, asociaciones, fechas ni operaciones C3.

Los cinco workflows **Verificar finanzas** concluyeron `success`. En el run final
[41264705409](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41264705409)
pasaron diagnóstico C3 **7/7**, resiliencia/búsqueda **9/9** y campo libre **2/2**.
Permanecen diagnósticos no bloqueantes: UI heredada **4/6** y suite bancaria **87/88**
por expectativas ya documentadas. Son simulaciones/checks de GitHub; no acreditan
despliegue, IP/DDNS estable, MySQL real ni comunicación con el C3 físico.

## Implementado en main el 29/oct/2026

Los PR #308–#317 están fusionados. #308 corrige los recibos de mantenimiento de
Análisis para tomar el importe exacto del movimiento y no volver a sumar un recargo
ya incluido; también distingue viviendas sin pagos y resalta saldos pendientes sin
quitar las acciones. El caso sintético de $650 con $50 de recargo debe conservar
$650 en historial, vista previa y PDF, no $700.

Los PR #309–#314 ajustan exclusivamente la experiencia móvil de Análisis: resumen del
historial en cuadrícula 2×2, tarjeta de Pago anual compacta, gráficas inicialmente
plegadas y de 46 px, alineación uniforme de los tres desplegables y KPI financieros
legibles en dos columnas. No cambian cálculos, registros, SQL ni C3.

El PR #315 permite que ADMINISTRADOR y SUPER_ADMIN reserven Casa Club directamente
como APROBADA usando el rol autenticado del servidor. Conserva elegibilidad financiera,
fecha única y cargos; aprobar no registra ni valida el pago. Los residentes siguen con
solicitud PENDIENTE.

Los PR #316–#317 incorporan para recibos de mantenimiento emitidos desde Análisis el
folio y nombre `MJ-MES-AÑO-CÓDIGO-CASA-M.pdf`. La descarga nativa del visor de Chrome
usa una URL HTTP firmada por cinco minutos, limitada al recibo y a roles administrativos.
No altera comprobantes históricos ni implementa todavía emisores de Proyectos/Casa Club.

Los diez heads tuvieron workflow **Verificar finanzas** con conclusión `success`.
Los pasos obligatorios pasaron, pero la suite bancaria heredada siguió como diagnóstico:
en el run de #317, `node --test backend/tests/*.test.js` quedó **87/88** por la
expectativa conocida «si falta identificador devuelve campos necesarios para modal»,
igual que main base. No hubo validación visual en dispositivo, MySQL/Casa Club real,
despliegue de main en Hostinger ni descarga nativa confirmada en navegador.

## Implementado en main el 27/oct/2026

Los PR #305 y #306 están fusionados en main. #305 habilita el reparto desde dos
viviendas activas; con una vivienda se conserva el formulario individual. #306
acepta en mantenimiento cualquier importe positivo desde $0.01, también al repartir:
aplica primero a los recargos más antiguos y después al principal de mantenimiento.
El saldo no cubierto permanece pendiente y la cobertura/C3 solo avanza cuando se
completa el principal mensual. El mismo PR retira del formulario los cuadros visibles
duplicados de Calle/Número, sin perder el contexto interno de la vivienda.

El PR #307, solo documental, fija en AGENTS.md la regla general de que un comprobante
no se rechaza por no liquidar mantenimiento, extraordinarias o casa club. Esto no
equivale a soporte completo: mantenimiento ya lo implementa #306, mientras que
extraordinarias y casa club todavía requieren adaptación y pruebas. Un abono parcial
no confirma reserva, liquidación ni acceso.

La obligación anterior de cubrir todos los recargos aparece en el commit
`6d82095656f3d5338235eabf722bed64280b2d36` del PR #288. Los metadatos no permiten
atribuir su autoría a un chat o asistente concreto.

#305 no requiere SQL ni variables; #306 requiere desplegar backend y frontend juntos.
Las pruebas usan cuotas, almacenamiento, OCR y C3 simulados. La fusión y los checks
no demuestran despliegue ni funcionamiento en Hostinger, MySQL, Titan o C3 físico.

## Implementado en main el 26/oct/2026

Los PR #295–#304 están fusionados. #295 refresca historial, tarjetas y burbuja de
adeudos cuando un pago pasa de revisión a estado final; su primer workflow falló en
la batería financiera y su aceptación en navegador sigue pendiente. #296 añade el
botón accesible para mostrar/ocultar ambas contraseñas de aceptación. #297 permite
crear desde Auto-users un prerregistro individual por vivienda, sin enviar correo ni
conceder acceso al crearlo y sin borrar al residente anterior.

Los PR #298–#300 amplían OCR móvil y formatos bancarios, y dejan el concepto como dato
informativo: la vivienda procede del vínculo autorizado del reporte. Se mantienen
remitente/asunto configurados, identificador, importe, fecha, cuenta destino,
coincidencia única y hash no reutilizable. Una imagen privada aportada se procesó
localmente con el OCR del servicio y coincidió en los campos documentados; la imagen y
sus datos no se publican. Esto no acredita recepción bancaria, despliegue ni Titan real.

Los PR #301–#302 incorporan reintento controlado del mismo comprobante rechazado, con
máximo tres intentos y relectura OCR de la imagen persistida antes de consultar Titan.
El modal muestra las etapas OCR/Titan y conserva folio, PDF, importe y evidencia; nunca
reabre un pago validado, aplicado o cuyo hash ya fue usado. #304 corrige un 404 causado
por la validación del ID y amplía candidatos multi-banco sin etiquetas, excluyendo
cuentas, importes, fechas y conceptos. La acreditación sigue siendo decisión del backend.

El PR #303 implementa el reparto de un depósito de mantenimiento solo cuando la cuenta
tiene más de dos viviendas activas. La suma por casa debe coincidir exactamente en
centavos con el OCR del servidor; se guarda un reporte bancario único y planes
individuales versión 3. Todas las cuotas se acreditan en una transacción y cada vivienda
recibe su propio historial/recibo/objetivo C3 después del commit. No requiere SQL nuevo,
pero backend y frontend deben desplegarse juntos. No se verificaron MySQL, buzón ni C3
reales. Ver [reparto por viviendas](PAGOS_REPARTO_VIVIENDAS.md).

## Implementado en main: Pagos, cuotas, Seguridad y C3

Los PR #288 y #289 ya están fusionados. Pagos y Análisis comparten la fuente contable
por vivienda; pagar no exige TAG, la acreditación financiera se confirma en una
transacción y C3 recibe después un objetivo absoluto cuando corresponde. El cálculo
de #289 parte del último corte cubierto, aplica mensualidades consecutivas y separa
la fecha bancaria del periodo pagado, sin reconstruir huecos históricos. La migración
aditiva de #288 sigue pendiente de ejecución y verificación en el MySQL de producción;
el merge no acredita despliegue, conciliación bancaria real ni escritura física.

El PR #290 también está en main y añadió saldo a favor, exenciones de recargo,
cotización compartida y cobertura desde enero de 2026 para viviendas sin pagos. Esto
entra en conflicto documental con AGENTS.md, que conserva septiembre de 2026 como base
cuando no hay cobertura registrada. La discrepancia enero/septiembre debe resolverse
antes de usar el cálculo en producción; no se infiere cuál dato corresponde a cada
vivienda. Los PR #291–#293 ajustan únicamente formato y controles de interfaz.

El PR #294 ya está fusionado: Seguridad reutiliza el mismo cálculo y clasificador de
estado que Pagos/Análisis, incluida tarifa individual, exenciones, anticipos y abonos
parciales. La regresión de Atotonilco 752 se cubrió con datos simulados para evitar que
una cuota pendiente antigua marque «Deudor» cuando un pago confirmado posterior cubre
el corte. El cambio es de lectura y no modifica cuotas, pagos ni ZKTeco. No acredita
que el caso real ya esté desplegado o corregido en la base de producción.

## Resumen operativo

| Área | Estado | Evidencia y límites |
| --- | --- | --- |
| Casa Club: reservación guiada | #553 implementado en main; CI focalizada y operación reales pendientes | Asistente exige fecha exacta, disponibilidad verificada y reglamento; siempre crea PENDIENTE. Administración puede elegir vivienda exacta; Condómino solo vinculada. #1853/#1854 no ejecutaron las pruebas nuevas y no hay MySQL/Google/SMTP/dispositivo real |
| Prórroga diciembre 2026 | Implementada en main; CI final y operación C3 pendientes | #552 fija vencimiento inclusivo al 11/dic solo para diciembre, recargo/morosidad desde el 12 y conserva enero día 10. El script para TAGs existentes no fue ejecutado; merge no prueba vigencia física |
| Notificaciones push comunitarias | Implementadas en main; configuración, tablas y dispositivos pendientes | #552 añade push para altas de Avisos/Calendario, con permiso y cola por dispositivo. Tests focalizados 6/6; no hubo push real, VAPID/Hostinger, MySQL ni iPhone/Android |
| Pagos: revisión y conciliación | #534/#535/#537/#538/#549 implementados; producción pendiente | Diagnóstico/reintento, destino flexible estricto, cotejo independiente, confirmación administrativa y CPO Titan. Pruebas focalizadas verdes en #1835; no acredita banco, Titan, pago o MySQL real |
| Cuotas, recibos e historial | #536/#540/#542–#548 implementados; datos/QA pendientes | Criterio PAGADO, Excel, recibo definitivo, bitácora, vínculo manual/automático, historial por vivienda y directorio Auto-users. No se verificaron cifras, archivos, privacidad, rendimiento o navegador reales |
| Abono con adeudo | #550/#551 implementados; CI final y operación pendientes | Estado final usa morosidad vencida después del día 10 México y excluye revisión. #1835 pasa advertencia; #1837 falla 3 pruebas por sequelize ausente antes de npm ci, no por resultado funcional comprobado |
| Asistente de navegación | #524 implementado; test Node, navegador y rendimiento pendientes | Motor local sin IA externa ni escrituras automáticas; el head y el merge no tienen checks. Diez comprobaciones V8 declaradas por el PR, sin workflow observable |
| Calendario comunitario | #525–#529 implementados; migración y operación reales pendientes | Recolección L/Mi/V 08:00, roles, modal, geometría, iconos y listado. Paso focalizado 21/21 en #1785; falta MySQL/ALTER, datos, roles y QA móvil/escritorio |
| X de modales y destinatario | #530–#533 implementados; CI y QA visual pendientes | Estilo compartido y disposición responsive sin lógica nueva. 3/3 en #1785; #1789/#1792 regresan a 2/3 por la aserción de analisis-cuotas tras cache busting |
| Casa Club: correos de estado y recordatorio | #521–#523 implementados; migración, SMTP y operación reales pendientes | Recordatorio nocturno y avisos PENDIENTE/CONFIRMADA/ALERTA persistidos; asunto final sin Fwd:. Pruebas nuevas 4/4 y 5/5, pero CI completa roja y posible duplicado ante fallo ambiguo SMTP/commit |
| Diálogos de acción y concurrencia | #518/#519 implementados; CI completa y QA visual pendientes | Componente común, cancelación segura, revalidación de contexto y cola FIFO. 13/13 pruebas focalizadas pasaron; el workflow completo falló y no hay navegador/Hostinger real |
| CI financiera actual | Head y merge #553 con workflows fallidos; heads anteriores también conservan fallos | #1853/#1854: push 6/6, calendario/permisos 19/21 por respuestas 500; las pruebas nuevas de Casa Club, prórroga y la mayoría de pasos posteriores no se ejecutaron. La suite no está verde |
| Login: identidad visual residencial | #514–#516 implementados; despliegue y QA visual pendientes | Rediseño local/autocontenido, logo más visible y emblema limpio sin cambiar autenticación, backend, BD, permisos o PWA. No se probó en Safari/Chrome o dispositivos reales |
| Residentes: tabla, filtros y LOV | #510/#511 implementados; QA visual y suite completa pendientes | Ajustes de presentación, selección y búsqueda; ID de vivienda oculto solo en UI y conservado internamente/Excel. No cambia backend, datos o pagos |
| Eventos de Casa Club para Seguridad | #512/#513 implementados como consulta; integración real pendiente | Reemplaza temporalmente Cámaras en navegación, comparte disponibilidad y limita detalle a calle/número. No permite operar reservas y no acredita MySQL/Google, roles o navegador real |
| Padrón, renta y destinatario de recibos | #505–#507 implementados en main; migración/Excel/correo/PDF reales pendientes | Edición por vivienda, importación versionada, correo de inquilino y destinatario propietario/inquilino. No acredita MySQL, datos, correo, PDF o contabilidad de producción |
| Cámaras | Código/catálogo conservados, pero navegación sustituida temporalmente por Eventos; gateway HLS y video reales pendientes | #505/#507 dejaron referencias sin simular transmisión; #512 deshabilita el acceso mientras llega la integración. Requiere MediaMTX/gateway HTTPS, variables, canales y prueba física |
| Conmutador: hasta cuatro contactos y duplicados | #505–#509 implementados; QA visual y llamadas pendientes | Contactos por comas, límite de cuatro, resumen principal + adicionales y filtro entre domicilios. Seguridad no recibe teléfonos/nombres; no hay llamadas o navegador reales |
| PWA/iPhone: recuperación de arranque | Implementado en main; ejecución Node, despliegue y dispositivos reales pendientes | #504 añade pantalla de arranque, watchdog de iframe, cancelación de cargas obsoletas y un reintento limitado. No se reprodujo físicamente la pantalla blanca ni se probó Safari/Chrome reales |
| Seguridad: selector y modales móviles | #500/#502/#503 implementados en main; despliegue y validación visual pendientes; #501 abierto | Selector táctil por calle/vivienda con privacidad por rol y modales centrados. No cambia cuotas, TAGs, telefonía o C3; el margen del encabezado de #501 aún no está en main |
| Infraestructura de caseta | Implementada en main; despliegue e instalación local pendientes | #487–#499 agregan panel admin, agente, estado persistente, recuperación PT2H y correcciones Windows. Merge no prueba Hostinger, Windows, Ubuntu, Asterisk o equipos físicos |
| ZKTeco con IP dinámica | Código final fail-closed implementado; activación y C3 real pendientes | #489/#494 usan exclusivamente IP reportada y validada cuando el modo dinámico está activo; MySQL compartido conserva estado/órdenes. El host manual solo opera en modo manual explícito |
| Monitoreo y recuperación | Revisión cada 2 h y acciones manuales en main; migración de scripts pendiente | #497 sustituye el muestreo casi en vivo de #496. Puede tardar hasta 2 h; #499 corrige XML 0x80041319 pero no fue ejecutado en caseta |
| Diagnóstico pasivo Asterisk | Implementado en main y apagado por defecto; VM/AMI y llamadas reales pendientes | #477 añade modal, tabla de eventos y observador AMI opcional de solo lectura. No cambia marcación por defecto; respuesta SIP/duración no garantizan conversación humana |
| Visitas por rol y privacidad | Implementado en main; MySQL, dispositivos y flujo extremo a extremo pendientes | #478/#482/#484–#486 separan Condómino, Seguridad y Administración, añaden contador/registro exprés, cancelación auditada, foto cifrada y contacto solo admin. Polling no es push y perder la clave impide leer fotos |
| Avisos editor/vigencia/móvil | Implementado en main; validación E2E y visual pendiente | #479–#481/#483 consolidan editor seguro, vencimiento por días, tarjetas/modal y correcciones móviles. Los cuerpos de #480/#481 están desactualizados respecto al merge real |
| Avisos oficiales y comprobantes de egresos | Implementado en main; migración, privacidad y operación reales pendientes | #470 publica avisos MySQL de solo lectura para condóminos y admite múltiples adjuntos privados en egresos. No implementa depósitos múltiples, saldos a favor, transferencias ni diario contable y no acredita ingresos |
| Rendimiento y navegación | Optimizaciones implementadas; benchmark y QA integral pendientes | #471–#472 añaden perfil compartido limitado, carga OCR/PDF diferida, paralelismo y caché LRU selectiva. Secciones sensibles no se conservan; no hay mediciones Hostinger/móvil/escritorio |
| Conmutador: historial confirmado e iPhone 7 | Implementado en main; despliegue y prueba física pendientes | #473/#475 muestran fechas con actividad y solo órdenes confirmadas por el agente, con espera/modal seguro en Safari; #476 alinea la UI. ENVIADA no demuestra llamada contestada ni audio |
| Análisis: indicadores técnicos ocultos | Ajuste visual implementado; navegador real pendiente | #474 oculta mensajes de respaldo/Google y evita una comprobación automática solo visual; conserva trabajo interno, modal Drive y lectura histórica sin cambiar cifras |
| Casa Club: presentación y elegibilidad | Implementado en main; datos y operación reales pendientes | #465 cambia etiquetas visuales sin conciliar pagos; #466 deja solo mantenimiento positivo como bloqueo financiero, conserva tarjetas rojas y añade indicadores/numeración. No se verificaron reservas, nombres, deudas ni pagos reales |
| Conmutador: agenda administrativa | Implementado en main; esquema, permisos y dispositivos pendientes | #467–#468 restringen consulta/edición al rol exacto ADMINISTRADOR, conservan padrón y contacto B, y añaden propietario/filtros. Las tablas son auto-creadas; no se probó MySQL, móvil ni marcación real |
| Contactos Recibos–Conmutador | Sincronización implementada; integración real pendiente | #469 escribe el contacto principal en ambos almacenes por vivienda y usa respaldo de lectura con correspondencia estricta. No se ejecutó la suite ni se escribió producción; no modifica pagos, TAGs o correos |
| Conmutador caseta–Asterisk | Implementado en main; integración física parcial y despliegue completo pendientes | #463 conecta portal/Hostinger/agente/spool/dialplan sin revelar teléfonos a Seguridad; #464 libera intentos y permite reintentar. El usuario confirmó timbrado y pitido en una prueba, no audio bidireccional, llamada al residente ni reintento real |
| Identificación WhatsApp por teléfono | Implementada como pista; autorización real sigue en HTTPS | #462 omite domicilio solo con coincidencia única y vínculo válido; duplicados, suspensión o varias casas requieren verificación. No se probó MySQL/Meta/Titan ni se envió información real |
| Extraordinarias y plan agrupable | Implementado en main; migración y datos reales pendientes | #455 calcula padrón efectivo, exporta faltantes sin inventarlos y agrupa egresos sin borrar originales; #456 añade Deshacer local. No se probó MySQL, Excel manual ni persistencia real |
| Piloto WhatsApp privado | Implementado pero apagado por defecto; configuración externa pendiente | #457–#460 incorporan menú, Casa Club, vinculación HTTPS, adeudos/PDF, pagos OCR/Titan y visitas con tope preventivo. Requiere tres SQL, variables, Meta/Hostinger y pruebas reales; no garantiza costo $0 |
| Calendario WhatsApp Flow | Código y JSON implementados; Flow no publicado | #461 bloquea fechas públicas, usa token de un solo uso y revalida antes de avanzar. Falta validación/publicación en Meta, Flow ID y prueba de entrega; selección no crea reserva |
| Casa Club: histórico y contabilidad visible | Iteraciones implementadas; cifras reales y despliegue pendientes | #437–#442 separan recuperación/limpieza/garantía, concilian histórico por vivienda y dejan limpieza solo informativa en el resultado final. El $25,550 es evidencia declarada del PR, no saldo bancario verificado en esta revisión |
| Egresos, extraordinarias y fondos | Backend/UI implementados; operaciones reales pendientes | #443 agrega borrado auditado, exenciones, meta automática, plan por proyectos y respaldo Drive verificable; #444–#448 ajustan UI. No se borró ni asignó nada y los jobs en memoria se pierden al reiniciar |
| Titan y OCR del comprobante | Conciliación automática reforzada; caso real no confirmado | #449–#454 reconsultan Titan, comparan CPO y releen el renglón Comprobante. #454 recuperó la captura localmente, pero no acredita despliegue, aviso único, pago, cuotas, TAGs o DB |
| Detalle administrativo Casa Club | Implementado en main; privacidad y datos reales pendientes | #433 permite consultar reservas locales y tarjetas rojas por fecha solo a Administración. No cambia pagos/sincronización ni prueba datos de producción |
| Plan mensual de fondos | Implementado y auto-inicializable; no equivale a banco | #434–#435 asignan fuentes a egresos con límites, versión y transacción; no mueven dinero. Falta MySQL, concurrencia, permisos CREATE, navegador y recuperación real |
| Histórico Google Casa Club | Lector automático de solo lectura implementado; acceso y conciliación pendientes | #434 declara $25,550/29 pagados/1 cancelado; #436 separa la lectura de Drive y sync. No se verificaron credenciales, permisos ni backend de producción y no se suma a MySQL |
| Historial y calendarios Casa Club | Implementado en main; Google/Drive e importes reales pendientes | #423–#427 consolidan históricos Google solo lectura, consulta privada, contadores y colores administrativos. No cambian estatus; el SQL manual de importes no se ejecutó y puede afectar KPI |
| Tours guiados | Implementados por rol y Casa Club; dispositivos reales pendientes | #428–#429 navegan sin ejecutar operaciones y corrigen foco/menú móvil. Falta validar accesibilidad, iframes y 320 px en hosting/Android/iPhone |
| Presupuesto y egresos pagados | Cálculos, estado y adjuntos implementados; migración y archivos reales pendientes | #430–#431 separan costo comprometido, pagado y restante; permiten adjuntar/reemplazar comprobantes privados. No alteran aportaciones ni pagos de residentes |
| Edición/eliminación de conceptos | Implementada y auditada; uso real no verificado | #432 valida, bloquea concurrencia y recalcula, pero la eliminación es irreversible y borra el archivo tras commit. Requiere respaldo y staging |
| Finanzas por ámbito | Separación y consulta implementadas; migración, almacenamiento y conciliación pendientes | #414–#417 aíslan Mantenimiento/Casa Club/proyectos, evitan duplicar presupuesto como gasto, agregan comprobantes privados y UI 10/3. No se probó con MySQL ni archivos reales |
| Presupuesto, gastos y comprobantes | Edición auditada y visor implementados; staging obligatorio | #418–#419 permiten editar presupuesto/gastos con transacción y auditoría, y consultar PDF/JPG/PNG. No cambian cuotas/aportaciones; faltan respaldo, concurrencia, permisos y archivos reales |
| Calendario Casa Club | Estados visuales implementados; datos no modificados | #420 usa Disponible/Reservada/En revisión/No disponible y bloquea fechas ocupadas; no sincroniza Google ni cambia MySQL |
| Google Sheets Casa Club | Sincronización opt-in y fallback implementados; configuración real sigue fallando | #421 importa/exporta con idempotencia y prioridad MySQL; #422 conserva el calendario local ante HTTP 404 y bloquea fechas nuevas. Faltan corregir acceso, probar ambos sentidos y adaptar el Apps Script antiguo |
| Casa Club: tarifas y flujo público | Implementado en main; migración, correo y operación real pendientes | #397 homologa importes nominales con respaldo; #398–#406 consolidan reglamento, cuenta oficial, enlace privado, OCR/Titan y vencimiento. No se ejecutó SQL ni se confirmó envío, depósito o reserva real |
| OCR y conciliación flexible | Recepción tolerante #403–#404/#519 implementada; acreditación real pendiente | #519 admite campos incompletos y corrección manual de importe/fecha, pero OCR incierto o discrepancias quedan PENDIENTE_VALIDACION y conserva guardas Titan/duplicados. Falta reconciliar reglas y probar evidencia real controlada |
| Tarjetas rojas Casa Club | Modelo, auditoría, sanción y UI implementados; MySQL/caseta pendientes | #407–#409 ligan tarjetas a vivienda, bloquean desde la cuarta y limitan PII para Seguridad. No toca TAGs/C3; faltan tablas, concurrencia, privacidad y prueba móvil |
| Reserva móvil Casa Club | Guardar/Enviar y errores implementados; dispositivos reales pendientes | #408–#411 liberan fecha de registros cerrados, muestran errores específicos y separan preparación de envío. Falta publicar y validar Android/iPhone |
| Seguridad móvil | Fichas horizontales implementadas; revisión visual pendiente | #412–#413 muestran siete renglones por vivienda y dejan Poner/quitar como único acceso a tarjetas rojas; API y permisos no cambian |
| Accesos, padrón y Casa Club $2,000 | Implementado en main; migración, despliegue y operación real pendientes | #382 limita CONDOMINO a Pagos/Casa Club, congela tarifas por reserva y permite cancelación auditada. Falta tabla/configuración, permisos, SMTP/WhatsApp y prueba real |
| TEST-001 en Análisis/ZKTeco | Excepción administrativa implementada sin alterar indicadores oficiales | #383–#384 muestran solo TEST-001 a administración y mantienen 231 viviendas/proyectos. No cambia filtros globales ni prueba C3 |
| Titan, IMAP y Casa Club automática | Guardas y autoaprobación implementadas; producción no verificada | #385–#387 omiten mensajes demasiado grandes, exigen coincidencia completa única y aprueban Casa Club transaccionalmente. Falta Titan/MySQL/SMTP real; AUTO vs DIRECT está en discrepancia entre AGENTS.md y código |
| Auto-users: borrar prerregistro | Backend/UI implementados; reporte del usuario indica que aún no funciona en su despliegue | #388–#389 protegen cuentas aceptadas/activas y corrigen `0`; el botón no fue visible tras el despliegue reportado y una creación controlada volvió a fallar |
| Reservas históricas, folios y recuperación | Implementado en main; importación privada y despliegue pendientes | #390–#392 añaden plantilla sin PII, recuperación de contraseña, folios, filtros y proyectos saldados/sin cargo. No se ejecutó la importación ni pruebas de #391–#392 |
| Reversión de laboratorio TEST-001 | Ruta contable excepcional implementada; ejecución y C3 no confirmados | #393–#395 permiten limpiar el movimiento elegido sin escribir TAGs/C3 y preservan auditoría; no aplica a viviendas reales ni revierte una acción física ya realizada |
| Selector de extraordinarias | Interfaz accesible implementada; frontend real pendiente | #396 agrupa por proyecto y sincroniza selector/tarjetas sin alterar saldos o MySQL |
| Monitor MySQL y noticias | Estimación y fallback RSS implementados en main; exactitud y despliegue pendientes | #373–#375 miden solo el proceso actual, conservan sesión ante fallos temporales y corrigen visualización. No es cuota autoritativa de Hostinger ni incluye otros procesos; falta entorno real y navegador |
| Casa Club pública | Solicitud, enlace, domicilio y revisión administrativa implementados; migración y operación real pendientes | #376–#378/#380 permiten apartar sin sesión y aprobar solo tras confirmar depósito. Faltan SQL, banco, SMTP, WhatsApp, permisos, caducidad y prueba controlada; no hubo reservas ni pagos reales |
| Controles remotos | Inventario administrativo aislado implementado; control físico no demostrado | #379 registra controles y auditoría en MySQL sin tocar TAGs/C3/pagos. Bloquear en UI no impide abrir portones; faltan migración, receptor/protocolo RF y prueba en sitio |
| Barra TAGs | Ajuste visual implementado en main; navegador pendiente | #381 alinea cinco acciones sin cambiar lógica o endpoints ZKTeco; falta publicar y revisar responsive |
| Análisis financiero y Excel | Balance, folios, móvil y pesos enteros implementados en main; aceptación real pendiente | #357–#360 agregan diferencia del período, enlace protegido a PDF, carrusel móvil, folio del período y formato sin centavos. No cambian precisión contable; faltan Microsoft Excel, PDF, enlaces y Android/iOS |
| Conmutador, Seguridad y Visitas | Flujos implementados en main; migración, despliegue y operación real pendientes | #361–#365 incorporan marcado `tel:`, historial de intentos, menú/visitas de SEGURIDAD, tablero móvil y entrada al Conmutador. Un intento no prueba llamada; faltan SQL de prueba, permisos, privacidad, MySQL e iPhone 7 |
| Abono con adeudo y alta rápida | Implementados en main; MySQL de prueba y conciliación pendientes | #364–#367 conservan morosidad, descuentan saldo sin adelantar corte ni TAGs/C3 y permiten registrar residente faltante. No se hicieron cargos ni escrituras reales |
| Recibos manuales | Módulo independiente implementado en main; migración y PDF real pendientes | #368–#371 aíslan tabla/historial/PDF de la contabilidad, permiten sello libre y borrado exacto. No acreditan pagos ni alteran cuotas/TAGs; falta probar migración, permisos, PDF y borrado |
| Login Safari 15 | Corrección compatible implementada en main; iPhone físico pendiente | #372 reemplaza `AbortSignal.timeout` en login/shell. Falta publicar, limpiar caché y confirmar en Safari iOS 15 |
| Portal instalable / Android | Implementado en main; despliegue y teléfonos físicos pendientes | #354 agrega manifiesto, iconos e instrucciones Android/iPhone; #355 muestra el botón nativo solo cuando Chrome Android ofrece `beforeinstallprompt`. Requiere conexión, no añade modo offline y las vistas previas efímeras no prueban producción |
| Comprobantes por WhatsApp | Piloto desactivado implementado en main; integración y prueba real pendientes | #356 valida firma, formatos/tamaño, deduplica y reserva el buzón a administración. No acredita pagos, asigna viviendas ni toca TAGs. Faltan SQL/configuración Meta en prueba, retención, vínculo vivienda, OCR, acuse, interfaz y despliegue |
| Pagos de mantenimiento | Unificación, reparto y guardas C3 implementados en main; despliegue y regla base pendientes | #288–#290 unifican `cuotas`/casa y C3 posterior al commit; #303/#305 reparten desde dos viviendas; #306 acepta desde $0.01 y aplica recargos antes del principal. #352 excluye solo eventos C3 ANULADO del bloqueo de cotización/registro, conservando bancos y demás estados. Continúa la discrepancia enero/septiembre y falta validar producción |
| Confirmación de comprobantes | Conciliación y reintento en main; política de remitente falsificable y producción pendientes | #300 deja el concepto como informativo; #301–#302 reintentan el mismo comprobante con OCR nuevo antes de Titan; #304 corrige el 404 de IDs y compara candidatos multi-banco. Siguen obligatorios remitente/asunto configurados, identificador, importe, fecha, cuenta, coincidencia única y no reutilización. Sin prueba en Titan/Hostinger real |
| Pagos y recibos del condómino | Refresco, reintento, reparto y formulario simplificado en main; navegador/producción pendientes | #295 actualiza historial/tarjetas/burbuja; #301–#302 muestran reintento OCR/Titan; #303/#305 generan reparto desde dos viviendas; #304 separa 404 de comprobante/ruta; #306 retira Calle/Número duplicados y admite abonos positivos de mantenimiento. La UI no valida depósitos por sí misma y falta aceptación en Safari/app.html |
| OCR | Formatos flexibles, doble lectura y candidatos multi-banco en main | #298 agrega segunda lectura segura para columnas; #299 reconoce importes/fechas sin etiquetas y excluye comisión/saldo/cuentas; #304 compara candidatos sin etiqueta contra identificadores expresos del aviso. Se conserva OCR independiente del servidor y rechazo de ambigüedad. La prueba privada local no acredita despliegue ni recepción |
| Escritura C3 por pago | Flujo general implementado en main; hardware no verificado | #288 entrega un objetivo absoluto SQL posterior al commit, conserva idempotencia y permite acreditar sin TAG; fallos C3 no revierten el abono. No se ejecutó la migración ni se comprobó Hostinger, MySQL o controlador físico |
| Edición manual de TAGs | Implementada en main; búsqueda simplificada y validación física pendientes | PR #205 permite habilitar, crear, reasignar o agregar TAGs aun con adeudo. #321–#322 dejan búsqueda libre por calle/domicilio y conservan el selector de Editar TAG. `bloqueado=false` no prueba `userauthorize` en el C3; dos expectativas históricas de `editTag` siguen fallando en simulación |
| Inventario C3 | Diagnóstico, lectura periódica y retorno con contexto implementados; conexión física pendiente | #320–#321 añaden diagnóstico, cierre/reintento acotado y evitan TCP al buscar. #348 permite volver desde ZKTeco a Análisis con proyecto, fechas, filtros y página guardados por 30 minutos; no cambia la conexión. La pérdida tras apagón/IP continúa sin recuperación, DDNS o despliegue confirmados |
| Cuentas y viviendas | Relación múltiple y contacto de recibo por vivienda implementados; migración/despliegue pendientes | #215 usa `condominos_viviendas`; #216 retira `condominos.direccion_id` del código. El CSV previo reporta 188 relaciones copiadas sin faltantes. #353 permite guardar por separado teléfono o correo en la vivienda sin modificar cuentas/condóminos. Falta despliegue coordinado, prueba de autorización y la migración final SQL 01/02 |
| Conmutador | Integración futura | No se confirmó funcionamiento con hardware en esta revisión; consultar configuración antes de habilitar telefonía |
| Automatización de pruebas PR #132 | Revertida | Reversión en main: `5828fca4d7e68e4a5d72141b9678aabba9482b36`; no usar sus comandos/workflow como si siguieran disponibles |
| Seguridad HTTP | Corrección DoS en main; despliegue pendiente | #270 actualiza body-parser a 2.4.0, fija override mínimo y rechaza cuerpos JSON/form comprimidos antes de descomprimir. La prueba HTTP real reporta 7/7; `npm audit --omit=dev` conserva cinco dependencias ajenas a esa alerta |
| Depuración de viviendas | Fusión de tres pares reportada por el usuario | Falta confirmación explícita de COMMIT y lectura posterior desde otra conexión; cinco registros externos siguen pendientes según la conversación. No hay verificación nueva de producción |
| Interfaz, navegación y fechas | Implementado en main; aceptación parcial | #208 conserva DD-MON-YYYY; #223–#239 corrigen portal, navegación y refresco. #309–#314 compactan Análisis; #334–#335 alinean/compactan gráficas, colapsables y barra de acciones, #338 habilita calendarios y #347 resalta la fila de extraordinarias. Falta validar en Safari/iPhone, Android y escritorio tras despliegue |
| Historial administrativo de pagos | Implementado en main; producción no verificada | PR #160–#162 conservan historial 11–10. PR #209 añade historial por vivienda/concepto, total del último movimiento y separación explícita entre vigencia C3 verificada y MySQL; #214 oculta solo el aviso naranja, no la diferencia. No corrige fechas automáticamente |
| Pagos manuales desde Análisis | Registro y anulaciones auditadas en main; uso real pendiente | #171/#173–#176 registran mantenimiento y #193 amplía conceptos. #323–#324 anulan MJMAN con instantáneas; #336 admite históricos elegibles y prepara C3 REVERSA solo con fecha anterior verificable. #344 anula una aportación extraordinaria auditada. No se probó con MySQL/C3 real; bloqueos de seguridad y una cola no confirman restauración física |
| Auto-users | Alta individual implementada; SMTP/producción pendientes | #296 añade mostrar/ocultar contraseñas. #297 crea prerregistro individual transaccional por vivienda, idempotente y sin enviar correo al crear; conserva cuentas/vínculos anteriores y separa la baja del inquilino saliente. La invitación individual anterior fue recibida por el usuario, pero este flujo nuevo no se probó con MySQL/SMTP reales |
| Correo de recibos | Implementado en main; configuración y entrega real pendientes | #348 envía el PDF oficial con límite por folio/actor; #349 aísla `MJ_GMAIL_SMTP_*` del SMTP existente sin fallback; #350 admite destinatario de una operación; #351 corrige proyectoId; #353 permite guardar contacto y confirma solo tras aceptación SMTP. No se configuró Hostinger ni se envió correo en esta revisión |
| Seguridad, pluma y cámaras | Parcialmente implementado; hardware no verificado | PR #159 reutiliza el endpoint de pluma y prepara proxy HLS; #163 añade diagnóstico; #164 retira el visor Dahua de Seguridad, conservando backend/documentación. PR #189 habilita Inicio operativo a Seguridad con visitas de hoy y accesos sin salida, sin finanzas. Falta gateway RTSP→HLS, despliegue y pruebas con cuentas/hardware reales |
| Visibilidad del padrón | Filtros de lectura en main; objetivo 231 pendiente de producción | #177–#178 filtran Guadalajara 707 y Valle de México 3614. #318–#319 ocultan TEST-001/002 de módulos operativos y ZKTeco sin borrar historial, pagos o TAGs. Falta desplegar y confirmar 231 viviendas y ausencia de ambas pruebas en consultas reales |
| Finanzas históricas y dashboard | Reportes/vista por proyecto y selección mensual #517 en main; producción no verificada | #327–#333/#337/#348 cubren comparativos, ajustes y proyecto extraordinario; #517 sincroniza columna, resumen y selector sin recarga. Falta cotejo MySQL, despliegue, Excel y prueba visual/táctil |
| Cuotas para Seguridad | Cálculo compartido implementado en main; producción no verificada | #140 creó la vista sin PII. #294 sustituye su criterio independiente por el mismo cálculo/clasificador de Pagos y Análisis, considerando tarifa, exenciones, anticipos y abonos parciales. La regresión Atotonilco 752 está cubierta con fixtures; no se consultó la DB real ni se confirmó despliegue |
| Respaldos Google Drive | Mantenimiento y proyectos implementados en main; OAuth y archivos reales pendientes | #323–#325 incorporan Picker, PDF de mantenimiento y Excel separado; #331 corrige Picker oculto. #341 añade recibos -P, ZIP y respaldo Drive por proyecto/año sin mezclar Excel de mantenimiento. Requiere configuración segura, permisos reales y validación de reintentos/nombres; no se conectó Drive en esta revisión |
| Históricos Google Sheets | Backend/staging opcional conservado; controles retirados de Análisis | PR #140 añadió lectura OAuth y preparación idempotente, deshabilitadas por defecto. PR #187 retiró solo la tarjeta y el script de esa vista; no borró archivo, endpoint, tabla ni datos. Requiere decisión explícita, migración y validación antes de activar |
| Análisis, historial y recibos | Mantenimiento, proyectos y correo implementados; producción no verificada | #308/#316–#326 cubren importe, folio, ZIP/Drive y movimiento completo; #341 añade recibos -P; #344 anulación auditada. #348–#351 agregan correo del PDF, destinatario de una sola operación y corrigen proyectoId; #353 permite guardar contactos por vivienda y muestra confirmación solo tras SMTP. Falta validar PDF/ZIP, correo real, navegador, Drive y MySQL |
| Navegación de Administración/Comunidad | Implementada en main; validación visual pendiente | PR #187 oculta Cuotas del menú y retira la tarjeta de conciliación; #188 oculta las pestañas de Análisis, conserva sus elementos/rutas y ordena Comunidad con Pagos primero. Son cambios de interfaz, no borrado de datos ni cambio de permisos |
| Inicio por rol | Implementado en main; producción no verificada | PR #223 restaura Inicio dentro del portal persistente: administración ve finanzas, Seguridad visitas/accesos sin cobros y Condómino solo viviendas autorizadas por `usuarios_casas`. Fallos parciales muestran «No disponible» sin inventar ceros. Faltan cuentas reales y revisión de logs/despliegue |
| Cobranza extraordinaria y casa club | Proyectos extraordinarios implementados en main; Casa Club y producción pendientes | #193/#210/#315 cubren cargos y reserva administrativa. #339–#346 implementan proyectos por vivienda, aportaciones repetibles, cuota cero/No aplica, edición, recibos y anulación. #348 añade tablero/Excel por proyecto y #350 evita que saldos cero aparezcan como adeudo sin borrar historia. Falta desplegar/migrar y probar MySQL; Casa Club aún requiere abonos parciales |
| Noticias y tráfico | Implementado en main; despliegue/visual pendientes | #220/#225/#228/#238 conservan fotos, fallbacks e ilustración etiquetada. #263 corrige TomTom a `language=es-ES` y solicita los campos que consume la UI; faltan despliegue y prueba contra la API real con la llave configurada |
| Monitor automático de adeudos C3 | Implementado en main; apagado por defecto | #204–#205 conservan piloto/dry-run y operaciones manuales. PR #210 limita el monitor exclusivamente a deuda de mantenimiento: extraordinarias y Casa club no bloquean TAGs ni cambian vigencias. No auto-reactiva al saldar. Sin prueba física ni escritura de producción |
| Continuidad documental | Reglas de concepto, reparto y abonos actualizadas; discrepancia enero/septiembre pendiente | #307 fija cualquier importe positivo como abono y #305 corrige el reparto desde dos viviendas. #340 ya implementa esa regla para extraordinarias por proyecto; Casa Club sigue pendiente. Debe conciliarse AGENTS.md (septiembre sin cobertura) con #290/código (enero de 2026 sin pagos). El manual integral sigue siendo guion, no evidencia E2E |

Un merge no acredita despliegue en Hostinger ni prueba física de una pluma.
No se verificaron los valores efectivos de producción ni la versión PHP de Hostinger;
el backend documentado continúa siendo Node.js.
Desde el SHA consultado en la revisión anterior, main avanzó 30 commits. Se excluyó
`51b0ebf`, dedicado únicamente a esta bitácora; el trabajo de producto se agrupa en
los PR #348–#353, todos fusionados. No hay PR abiertos. #348–#350 tienen workflows
exitosos; #351–#353 no tienen runs ni estados combinados recuperables. Los checks
acreditan simulaciones y estructura, no despliegue, MySQL, SMTP/Gmail, Microsoft Excel,
navegador ni C3 físico.
El PR #132 continúa revertido.

## Pruebas físicas y de operación confirmadas por el usuario

Confirmaciones anteriores conservadas de la conversación; fecha/hora exacta de cada
prueba no verificada. No se ejecutaron de nuevo al crear este archivo.

| Caso | Confirmación | Alcance |
| --- | --- | --- |
| Mini PC Asterisk (25/nov/2026) | El usuario confirmó que estaba configurándola remotamente y mostró el error de `sudo` «invalid path: /etc/asterisk/pjsip.conf» | Confirma el intento y el bloqueo concreto; no confirma que Asterisk esté instalado, que el archivo exista, que los servicios arranquen ni que haya llamada física desde la mini PC |
| Conmutador físico de caseta | El usuario confirmó que caseta timbró, que se oyó un pitido después y que una prueba pasó tras corregir la configuración de red | Confirma esa prueba puntual de señalización; no confirma audio bidireccional, marcado/contestación del residente, reintento sin recargar, despliegue completo ni estabilidad. No se publican números ni direcciones de red |
| Pago de prueba con TAGs de una misma vivienda | El usuario informó que todos cambiaron después de validar como administrador | Confirma esa prueba concreta; no prueba todas las viviendas ni autoaprobación |
| Reutilización de folio durante pruebas | Tras revisar/limpiar el diario antiguo, el usuario informó que volvió a funcionar | No autoriza reutilizar referencias reales; cada depósito distinto requiere su referencia |
| Alta directa de TAG | El usuario informó apertura con un TAG de otra vivienda | Hubo otro caso que requirió ZKAccess; no considerar todas las altas físicas confirmadas |
| Lirios 7 | Confirmó COMMIT, conservación del ID 113 y eliminación del duplicado 726 | Corrección reportada por el usuario, no nueva consulta en vivo |
| Jardines 12/120, 16/160, 36/360, 38/380 | Confirmó que se resolvieron | Distintos de los posibles duplicados 21/201, 25/205, 29/209, 37/307 |
| Depuración adicional de tres pares de viviendas | El usuario respondió «ccreo que ya quedo» después de ejecutar el bloque y aportar una captura | Reporte del usuario accesible en la transcripción del 10/oct; captura no inspeccionada en esta revisión. COMMIT, persistencia, respaldo y modo seguro no confirmados de forma independiente; no acredita cambios físicos en C3 |
| Nueve TAGs sin casa | El usuario dijo resueltos | Sigue discrepancia con 42-3.csv. El 19/oct se entregó una consulta para los nueve TAGs, pero no se recibió su resultado; no cerrar todavía |
| Tabla `condominos_viviendas` | El usuario aportó CSV de la migración: 188 relaciones originales, 188 copiadas y cero faltantes | Confirma esos archivos/resultados, no una conexión en vivo ni la eliminación de `condominos.direccion_id` |
| Precuentas pendientes | El usuario confirmó el borrado de 159 precuentas PENDIENTES/no aceptadas | Confirmación de conversación; no se recuperó una exportación posterior ni COMMIT/lectura independiente |
| Procedimiento de conciliación del padrón | El usuario mostró `CALL mj_conciliar_padron_20261019()` con error 1644: ya había respaldos o conciliación de esa ejecución | Confirma el intento bloqueado; no demuestra que la conciliación final, sus conteos o su COMMIT sean correctos |
| Invitación SMTP individual | El usuario confirmó «listo funcionó» tras habilitar el envío individual y recibió el correo de invitación | Confirma una entrega controlada con la configuración actual; no acredita lotes masivos, dirección pública definitiva, aceptación completa ni todos los proveedores/buzones |
| Total mensual de Gardenias | El PR #332 registra que el usuario verificó manualmente $2,400 como suma esperada de mensualidades de noviembre, frente a $3,900 que mezclaba anualidades completas | Confirma el cálculo manual esperado, no el valor desplegado ni las filas reales de MySQL. La simulación de #332 reprodujo $2,400 noviembre, $1,500 diciembre y $3,900 de caja; falta cotejo de producción |
| Conexión C3 tras apagón | El usuario informó que, tras un apagón, cambió la IP pública del módem y se perdió la conexión con el C3 | Confirma la incidencia observada, no su causa técnica completa ni una recuperación. #320–#321 añaden diagnóstico/reintento, pero no implementan DDNS ni actualización automática de IP y no se probaron físicamente |
| Scroll y refresco del portal en móvil | El usuario confirmó que el desplazamiento funciona después de #230; después reportó que el primer gesto de refresco de #231 no cambió nada | #239 contiene una corrección posterior para páginas directas, paneles y cabecera, pero no existe confirmación accesible de que ya esté desplegada o funcione en un teléfono |
| Excel del padrón en Microsoft Excel | La evidencia del PR #252 registra que la versión #250 abrió con cinco gráficas y que #251 volvió a provocar reparación | Confirma la regresión concreta reportada, no que #252/#253 actuales ya abran correctamente; falta nueva descarga y apertura en la misma versión de Excel |
| Diagnóstico del buzón IMAP | La documentación incorporada por #265 registra conexión/lectura real de 41 mensajes con el diagnóstico anterior | En ese momento hubo cero avisos autenticados y cero cuentas de cuatro dígitos reconocidas; no acredita conciliación, depósito, aprobación, MySQL ni TAGs. El contenido privado no fue consultado en esta revisión |
| Prueba bancaria controlada y saldo de Análisis | Los PR #280–#285 conservan evidencia de un reporte controlado que llegó a VALIDADO mientras la cuota aún mostraba saldo | Confirma la discrepancia concreta documentada y motivó #285; no prueba que el flujo general ya actualice `cuotas` ni que C3 haya cambiado. Esta revisión no consultó MySQL ni el buzón |
| Requisito de fuente única | El usuario pidió que Pagos deje de calcular desde ZKTeco y use la misma fuente contable que Análisis, actualizando después Análisis y sincronizando C3 cuando exista TAG | Es una decisión/solicitud accesible, no una prueba física ni una implementación. #285–#287 cubren solo TEST-001 |
| Despliegue de borrado de prerregistro | El usuario informó que realizó el despliegue, pero el botón seguía sin aparecer; también reportó un nuevo fallo al crear una cuenta controlada después de corregir el correo en el padrón | Confirma que el problema seguía abierto en el entorno observado. No acredita qué SHA quedó desplegado, el estado de MySQL ni que #388–#389 funcionen; no se publican datos personales del caso |
| Comprobante controlado de Mercado Pago y ausencia de aviso bancario | El usuario aportó capturas donde se distinguen importe, fecha, hora e identificador de la operación; también informó que el depósito aparecía en la aplicación bancaria pero no llegó el correo esperado | Confirma la incidencia y la existencia de evidencia visual accesible, no la autenticidad bancaria independiente, recepción por Titan, aprobación en MySQL ni cambio de TAG/C3. No se reproducen datos del comprobante |
| Diagnóstico Workbench del bloqueo por C3 anulado | El PR #352 conserva seis resultados aportados por el administrador: la cuota del caso seguía pendiente y el movimiento C3 vinculado estaba ANULADO | Evidencia puntual de consulta accesible en el PR; esta revisión no leyó MySQL directamente. No demuestra despliegue de #352, pago recibido, nuevo evento ni cambio físico en C3 |

## Pruebas automatizadas con resultado conocido

| Fecha | Código / comando | Resultado | Interpretación |
| --- | --- | --- | --- |
| 11/dic/2026 | PR #553: [Verificar finanzas #1853](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/48882535555) en el head y [#1854](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/48882956910) en el merge | **Failure en ambos:** calendario/permisos 19/21; los casos «icono persistido…» y «sin columna…» devolvieron 500 en vez de 201 | El mismo bloqueo persiste en el merge; la mayoría de pasos posteriores quedó omitida y la suite final no está verde |
| 11/dic/2026 | `node --check docs/push-sw.js`; checks de JS/rutas/servicio; `node --test backend/test/push-comunidad-20261210.test.js` en #1853/#1854 | **6 aprobadas, 0 fallidas** en cada run | Evidencia sintética de push; no prueba configuración, tablas, permisos, Hostinger o dispositivo/notificación real |
| 11/dic/2026 | Comandos documentados por #553: `node --test tests/assistant-casa-club.test.cjs`; desde backend, `node --test test/casa-club.test.js test/casa-club-publico.test.js` | **No ejecutados por #1853/#1854.** El PR declara 11 comprobaciones frontend y 8 escenarios simulados; se observan 7 casos `node:test` añadidos, sin log CI de esos comandos | Código y declaración del PR no equivalen a resultado automatizado publicado; falta ejecución tras instalar dependencias y antes de validar MySQL/Google/SMTP |
| 11/dic/2026 | Merge #553 `3e928e1`, consulta de workflows y estados | **1 workflow fallido (#1854) y 0 estados externos** | El merge tiene CI observable, pero roja; no acredita despliegue ni funcionamiento |
| 10/dic/2026 | PR #552, workflow [Verificar finanzas #1850](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/48665613901) | **Failure:** calendario/permisos 19/21; dos casos esperaban 201 y recibieron 500; pasos posteriores omitidos | La suite final no está verde. El fallo impidió ejecutar el grupo de prórroga y no acredita despliegue |
| 10/dic/2026 | `node --check docs/push-sw.js`; checks de JS/rutas/servicio; `node --test backend/test/push-comunidad-20261210.test.js` en #1850 | **6 aprobadas, 0 fallidas** | Cubre transporte, firma/cifrado, destinos, service worker y hooks; no prueba VAPID/Hostinger, tablas, permiso ni dispositivo/notificación real |
| 10/dic/2026 | Checks de calendario/controlador/rutas; `node --test backend/test/calendario-comunidad.test.js backend/test/permissions.test.js` en #1850 | **19 aprobadas, 2 fallidas**: «icono persistido…» y «sin columna…»; ambas 500 vs 201 | Regresión observable al crear eventos, incluso en fallback legado; requiere diagnóstico antes de considerar estable el calendario con push |
| 10/dic/2026 | Grupo «Prórroga única de diciembre y corte de morosidad» en #1850; merge #552 `16d5da0` | **Omitido** tras el fallo anterior; **0 workflows y 0 estados** en el merge | No existe resultado automatizado observable de prórroga en este head; merge no acredita CI, Hostinger, MySQL o C3 |
| 9/dic/2026 | PR #550, workflow [Verificar finanzas #1835](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/48431779809) | **Failure:** 42 pasos exitosos, 11 fallidos y 1 omitido | Los grupos focalizados nuevos pasaron, pero la suite completa conserva diez fallos anteriores y uno adicional de reintentos; no está verde |
| 9/dic/2026 | Tests focalizados de banco/conciliación en #1835: `banco-destino-flexible-20261209.test.js`, `banco-cotejo-independiente-20261209.test.js`, `pagos-confirmacion-directa-20261209.test.js`, `pagos-vinculo-manual-20261209.test.js`, `conciliacion-auto-seguridad-20261209.test.js` y revisión administrativa | **34 aprobadas, 0 fallidas** (8 + 3 + 4 + 10 + 9) | Evidencia sintética de reglas y guardas; no consulta banco, Titan, MySQL o comprobantes reales |
| 9/dic/2026 | Tests focalizados UI/recibos/historial en #1835: cumplimiento 10, recibos 7, botones 2, cierre 3, historial 21 y Auto-users 7 | **50 aprobadas, 0 fallidas** | Cubre contratos/estructura simulados; no prueba Excel, PDF, navegador, privacidad, rendimiento o datos reales |
| 9/dic/2026 | `node --test backend/test/action-dialogs.test.js backend/test/action-dialogs-concurrency.test.js backend/test/abono-boton-warning-20261209.test.js` en #1835 | **19 aprobadas, 0 fallidas** | Advertencia y diálogos pasaron antes de la regla final #551 |
| 9/dic/2026 | PR #551, workflow [Verificar finanzas #1837](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/48434345703), mismo comando más `abono-corte-dia10-20261209.test.js` | **21 aprobadas, 3 fallidas**; `MODULE_NOT_FOUND: sequelize`; 36 pasos posteriores omitidos | Las tres pruebas de corte no llegaron a evaluar la lógica por orden de instalación; el head final carece de ejecución completa |
| 9/dic/2026 | Merges #534–#538/#540/#542–#551 y consulta de workflows/estados | **0 workflows y 0 estados** en los 16 merges | Merge no acredita CI, despliegue ni funcionamiento; #501/#539/#541 siguen abiertos |
| 8/dic/2026 | PR #533, workflow [Verificar finanzas #1792](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/48235521521) | **Failure:** `modal-close-square.test.js` 2/3; falla «hoja compartida…» con error `analisis-cuotas`; pasos posteriores omitidos | Regresión de la comprobación focalizada después del cambio de versión del CSS; no hay evidencia de suite completa ejecutada en ese head |
| 8/dic/2026 | `node --check docs/assets/js/calendario-comunidad.js`; checks de controlador/rutas; `node --test backend/test/calendario-comunidad.test.js backend/test/permissions.test.js` en #1785 | **21 aprobadas, 0 fallidas** | Cubre recurrencia, fechas, privacidad, roles, UI, geometría, iconos y listado; no prueba navegador, MySQL, migración o datos reales |
| 8/dic/2026 | `node --test backend/test/modal-close-square.test.js` en #1785 y #1792 | **3/3** en #1785; **2/3** en #1792 | El estilo base pasó antes de #532/#533; el estado final de main conserva un fallo focalizado y requiere ajustar código o expectativa antes de declarar verde |
| 8/dic/2026 | Workflows #1775–#1787 de heads #525–#531 | **Failure:** pasos nuevos de calendario y cierre pasan, pero permanecen los mismos 10 grupos fallidos | Los fallos heredados no se atribuyen sin evidencia a estos PR, aunque la suite completa sigue roja |
| 8/dic/2026 | Merges #524–#533, heads #524/#501 y consulta de workflows/estados | **0 workflows y 0 estados** en los merges y en esos dos heads | Merge no acredita CI, despliegue ni funcionamiento; #501 sigue fuera de main |
| 7/dic/2026 | PR #523, workflow [Verificar finanzas #1771](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/47904055195) | **Failure:** 26/36 grupos exitosos y 10 fallidos; #1768 también falló | La suite completa no está verde; comparaciones diagnósticas contra main fallan 89/91 y 49/74 |
| 7/dic/2026 | `node --check backend/src/services/casa-club-correo-estado.service.js`; `node --test backend/test/casa-club-correo-estado.test.js` en #1771 | **4 aprobadas, 0 fallidas** | Cubre asuntos sin Fwd:, HTML/estados, bloqueo, reintento y deduplicación; no prueba SMTP/MySQL real |
| 7/dic/2026 | `node --check backend/src/services/casa-club-recordatorio-pago.service.js`; `node --test backend/test/casa-club-recordatorio-pago.test.js` en #1771 | **5 aprobadas, 0 fallidas** | Cubre ventana México, elegibilidad, contenido, reintento y pago concurrente; no prueba reloj/SMTP/producción real |
| 7/dic/2026 | Merges #521–#523 y head abierto #501, consulta GitHub de workflows/estados | **0 workflows y 0 estados** en esos cuatro refs; los heads #521/#523 sí conservan runs fallidos | Merge no equivale a CI verde y #501 sigue fuera de main |
| 6/dic/2026 | PR #519, workflow [Verificar finanzas #1764](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/47742887689) | **Failure:** 24/34 grupos exitosos y 10 fallidos; #1763 también falló | La suite completa no está verde. El PR reporta 27 fallos únicos heredados reproducidos en main; requieren diagnóstico, no atribución automática |
| 6/dic/2026 | `node --test backend/test/action-dialogs.test.js backend/test/action-dialogs-concurrency.test.js` dentro de #1764 | **13 aprobadas, 0 fallidas** | Cubre contexto, cancelar/X/Escape, fallback, auditoría de diálogos nativos y cola; no prueba navegador/Hostinger |
| 6/dic/2026 | Merges #518/#519 y head abierto #501, consulta GitHub de workflows/estados | **0 workflows y 0 estados** en esos tres refs; el head de #519 sí conserva los dos runs fallidos anteriores | El merge no crea evidencia verde y #501 sigue fuera de main |
| 5/dic/2026 | Commit documental `0ceda46` y head abierto #501, consulta GitHub de workflows/estado | **0 workflows y 0 estados** en ambos refs; sin pruebas nuevas | El único avance de main fue la bitácora anterior; #501 sigue fuera de main y no hay evidencia nueva de despliegue |
| 4/dic/2026 | Merges #514–#517 y head abierto #501, consulta GitHub de workflows/estados | **0 workflows y 0 estados** en los cinco refs | No hay CI observable; #501 permanece fuera de main |
| 4/dic/2026 | `tests/ui-inicio-finanzas-interactivo.test.cjs` en main | **5 bloques `node:test` presentes**; #517 declara **10** comprobaciones aisladas; sin comando/log de suite completa | Evidencia focalizada, no suite verde ni navegador real |
| 4/dic/2026 | Validaciones estáticas declaradas por #514–#516 | IDs/enlaces/scripts conservados; transparencia y referencia SVG revisadas | No prueban login, roles, autocompletado, PWA, rendimiento, encuadre o animación desplegados |
| 3/dic/2026 | Merges #510–#513 y head abierto #501, consulta GitHub de workflows/estados | **0 workflows y 0 estados** en los cinco refs | No hay CI observable; #501 permanece fuera de main |
| 3/dic/2026 | Seis archivos de prueba afectados de Residentes, permisos y Eventos | **32 bloques `node:test` presentes** (6 + 4 + 3 + 2 + 5 + 12); sin comando/log conjunto | Evidencia de código, no suite verde ni integración |
| 3/dic/2026 | Validaciones aisladas declaradas por #510–#513 | Sintaxis y formato/búsqueda; render sin ID; fechas/domicilio; **3** simulaciones UI de #513 | Resultados puntuales; no prueban MySQL/Google, Hostinger, roles, navegador o dispositivo real |
| 2/dic/2026 | Merges #505–#509 y head abierto #501, consulta GitHub de workflows/estados | **0 workflows y 0 estados** en los seis refs | No hay CI observable; #501 permanece fuera de main |
| 2/dic/2026 | Diez archivos de prueba afectados de Cámaras, residentes, recibos y Conmutador | **56 bloques `node:test` presentes** (2 + 4 + 6 + 1 + 5 + 4 + 9 + 6 + 8 + 11); sin comando/log conjunto | Evidencia de código, no suite verde ni integración |
| 2/dic/2026 | Validaciones aisladas declaradas por #506–#509 | Parsing de cuatro números; **4** casos de destinatario; **11** de resumen; **5** de duplicados | Resultados puntuales, no prueban migración, Excel, correo/PDF, navegador, cámaras o llamadas reales |
| 1/dic/2026 | Commit documental `55865f1` y head abierto #501, consulta GitHub de workflows/estado | **0 workflows y 0 estados** en ambos refs; sin pruebas nuevas | El único avance de main fue la bitácora anterior; #501 sigue fuera de main y no hay nueva evidencia de despliegue |
| 30/nov/2026 | Commit documental `f56bd30` y head abierto #501, consulta GitHub de workflows/estado | **0 workflows y 0 estados** en ambos refs; sin pruebas nuevas | El único avance de main fue la bitácora anterior; #501 sigue fuera de main y no hay nueva evidencia de despliegue |
| 29/nov/2026 | Merge #504 y head abierto #501, consulta GitHub de workflows/estados | **0 workflows y 0 estados** en ambos refs | No hay CI observable; #501 permanece fuera de main |
| 29/nov/2026 | `tests/app-boot-recovery.test.cjs` | **3 bloques `node:test` presentes**; el PR declara pendiente ejecutarlos en Node | Evidencia de código, no suite aprobada; no prueba PWA, Safari, Chrome o iPhone reales |
| 28/nov/2026 | PR #500/#502/#503 y head abierto #501, consulta GitHub de workflows/estados | **0 workflows y 0 estados** en los cuatro refs | No hay CI observable; #501 sigue fuera de main |
| 28/nov/2026 | Cuatro archivos de prueba afectados de Seguridad | **19 bloques `node:test` presentes** (7 + 2 + 6 + 4); sin comando/log conjunto recuperable | #500 declara pendiente ejecutar pruebas; presencia y sintaxis no prueban integración ni despliegue |
| 28/nov/2026 | #502/#503, comprobación inline declarada | Sintaxis comprobada según los PR; sin navegador o dispositivo real | No acredita centrado, scroll, área segura o comportamiento visual en iPhone/Android |
| 27/nov/2026 | Commit documental `b248e67`, consulta GitHub de workflows/estado | **0 workflows y 0 estados**; sin pruebas nuevas | El único avance desde el SHA revisado anterior fue esta bitácora; no aporta trabajo de producto ni evidencia de despliegue |
| 26/nov/2026 | Commit documental `0bbaca8`, consulta GitHub de workflows/estado | **0 workflows y 0 estados**; sin pruebas nuevas | El único avance desde el SHA revisado anterior fue esta bitácora; no aporta trabajo de producto ni evidencia de despliegue |
| 25/nov/2026 | PR #487–#499, consulta GitHub de workflows/estados en los trece merges | **0 workflows y 0 estados** en los 13 merges | No hay CI observable; merge y validaciones declaradas no prueban despliegue |
| 25/nov/2026 | Cuatro archivos `backend/test/infraestructura-*.test.js` en main | **16 bloques `node:test` presentes** (3 + 3 + 2 + 8); no se recuperó comando/log de ejecución conjunta | Evidencia de pruebas en código, no suite verde ni integración real |
| 25/nov/2026 | #487–#497, compilación V8 y simulaciones declaradas en los PR | Casos aislados de permisos, red/reloj, almacenamiento compartido, UI, órdenes y caducidad descritos como correctos; **suite completa no ejecutada** | No acredita PowerShell, Task Scheduler, Hostinger/MySQL, Ubuntu, C3 o Asterisk reales |
| 25/nov/2026 | #498/#499, validación visual/instalador | #498 declara **9 comprobaciones estáticas**; #499 revisión estática del XML. Sin navegador ni Windows real | El error 0x80041319 no se considera corregido físicamente hasta reinstalar y comprobar la tarea |
| 24/nov/2026 | PR #477–#486, consulta GitHub de workflows/estados en los diez merges | **0 workflows y 0 estados** en los 10 merges | No hay CI observable; merge y verificaciones declaradas no prueban despliegue |
| 24/nov/2026 | Siete archivos focalizados de Asterisk, Visitas, permisos, Avisos y cámara/cifrado | **58 bloques presentes** (5 Node + 7 Python + 19 + 8 + 3 + 12 + 4); sin ejecución conjunta recuperable | Evidencia de código, no suite integral aprobada; no prueba VM, MySQL, navegador o dispositivo real |
| 24/nov/2026 | #477, diagnóstico Asterisk/AMI | **5 Node + 7 Python presentes**; backend/eventos sintéticos declarados, Python no ejecutado contra VM | No acredita AMI, HT813, PSTN, respuesta humana ni duración física |
| 24/nov/2026 | #479–#481/#483, Avisos | PR declaran **10/10** y después **11/11** focalizadas; archivo final contiene **12 bloques** | Iteraciones aisladas y solapadas; falta backend/DB real y comprobación manual multinavegador |
| 24/nov/2026 | #478/#482/#484–#486, Visitas | Resultados simulados declarados: **7/7**, **10/10 + 2/2**, **14/14**, **19/19 + 9/9** según cada iteración | No deben sumarse como suite única; falta MySQL, dos sesiones, cámara, cifrado persistente y móvil real |
| 23/nov/2026 | PR #470–#476, consulta GitHub de workflows/estados en los siete merges | **0 workflows y 0 estados** en los 7 merges | No hay CI observable; merge y verificaciones declaradas no prueban despliegue |
| 23/nov/2026 | Ocho archivos focalizados de comprobantes, rendimiento, caché e historial/confirmación del Conmutador | **33 bloques presentes** (2 + 5 + 4 + 4 + 1 + 7 + 9 + 1); sin ejecución recuperable conjunta | Evidencia de código, no suite aprobada; no prueba MySQL, navegador, iPhone, Asterisk, banco o C3 |
| 23/nov/2026 | #471, cinco comprobaciones de regresión y sintaxis declaradas | **5 OK** según el PR, sin workflow ni log CI | Prueba local declarada; falta benchmark real y QA de navegación/archivos/Google |
| 23/nov/2026 | #472–#475, simulaciones de historial/caché/fechas/iPhone y revisión de sintaxis | Casos declarados correctos; #472 simula **37 intentos** en un día; sin salida CI | No acredita zona horaria, Safari real, Hostinger, envío a Asterisk ni llamada contestada |
| 23/nov/2026 | #470 y #476, revisión focalizada | #470: suite completa **no ejecutada**; #476: revisión CSS/estructura | No prueba SQL/archivos privados ni alineación visual en dispositivo real |
| 22/nov/2026 | Revisión GitHub del único commit desde el SHA guardado; sin comando de producto nuevo | `7a65e1c` modificó solo `docs/ESTADO_PROYECTO.md`; **0 workflows y 0 estados** | Sin cambios verificables de producto ni pruebas nuevas; se conservan resultados y pendientes anteriores |
| 21/nov/2026 | Revisión GitHub del único commit desde el SHA guardado; sin comando de producto nuevo | `36ed663` modificó solo `docs/ESTADO_PROYECTO.md`; **0 workflows y 0 estados** | Sin cambios verificables de producto ni pruebas nuevas; se conservan resultados y pendientes anteriores |
| 20/nov/2026 | PR #465–#469, consulta GitHub de workflows/estados en los cinco merges | **0 workflows y 0 estados** en los 5 merges | No hay CI observable; merge y revisión declarada no prueban despliegue |
| 20/nov/2026 | #465–#466, revisión Casa Club | #465: **sin batería extensa**; #466: **revisión estática**. Hay **6 bloques** de elegibilidad presentes en main, sin ejecución acreditada | No prueba reservas, pagos, padrón, nombres, MySQL ni interfaz real |
| 20/nov/2026 | `node --test backend/test/conmutador-caseta.test.js` (#467–#468) | **1 bloque integrado presente**; sintaxis y ampliaciones declaradas, sin salida CI | Cubre API simulada y permisos/edición; no prueba CREATE TABLE, datos, navegador ni llamada real |
| 20/nov/2026 | `node --test backend/test/recibos-contactos-guardados.test.js backend/test/contactos-conmutador-recibos-correspondencia.test.js` (#469) | **12 bloques presentes (9 + 3)**; PR deja la suite pendiente | Evidencia de código, no resultado aprobado; falta MySQL/Hostinger y sincronización real |
| 19/nov/2026 | PR #463–#464, consulta GitHub de workflows/estados en ambos heads | **0 workflows y 0 estados** en los 2 heads | No hay CI observable; merge y pruebas declaradas no prueban despliegue |
| 19/nov/2026 | `node --test backend/test/conmutador-caseta.test.js` | **1 bloque de prueba presente**; #463 declara API simulada aprobada y #464 regresión aprobada, sin salida CI recuperable | Cubre permisos, solicitud, finalización y reintento simulados; no prueba MySQL, Hostinger, Asterisk, gateway, iPhone ni audio real |
| 18/nov/2026 | PR #462, consulta GitHub de workflows/estados en el head | **0 workflows y 0 estados** | No hay CI observable; merge y revisión declarada no prueban despliegue |
| 18/nov/2026 | `node --test backend/test/whatsapp-bot-identidad.test.js` | **6 pruebas presentes**; PR declara clasificación y sintaxis verificadas, sin salida CI | No prueba BD, vínculo HTTPS, PDF, Meta, Titan, reserva, pago o visita real |
| 17/nov/2026 | PR #455–#461, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 7 heads | No hay CI observable; merge y pruebas declaradas no prueban despliegue |
| 17/nov/2026 | #455–#456, sintaxis/Excel de ejemplo/estructura UI | #455 declara sintaxis de **5 módulos** y ejemplo generado; #456 revisión estática | No prueba ALTER/SQL, MySQL, Excel descargado, agrupación guardada ni navegador |
| 17/nov/2026 | #457, piloto WhatsApp | Sintaxis de **4 archivos** y **6 casos rápidos** declarados | Sin WhatsApp, Hostinger, MySQL, OCR/Titan o reserva real |
| 17/nov/2026 | #458, presupuesto preventivo | Simulación **899→900 permitido; 901 bloqueado** y ventana bloqueada | Graph API simulado; no garantiza tarifa ni consumo total de la cuenta |
| 17/nov/2026 | `node --test backend/test/whatsapp-destinatario.test.js` (#459) | **3 casos presentes** de normalización; PR solo confirma revisión manual | No prueba envío real ni que resolviera el HTTP 400 en Hostinger |
| 17/nov/2026 | `node --test backend/test/whatsapp-bot-fechas.test.js` (#460) | **2 bloques / 16 muestras presentes**; PR declara cinco casos verificados | No prueba vinculación, PDF, visita, pago o Meta real |
| 17/nov/2026 | `node --test backend/test/whatsapp-casa-club-calendario.test.js` (#461) | **4 pruebas presentes**; JSON y sintaxis revisados | No fue aceptado/publicado en Meta Builder ni entregado por WhatsApp real |
| 16/nov/2026 | PR #437–#454, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 18 heads | No hay CI observable; merge y pruebas declaradas no prueban despliegue |
| 16/nov/2026 | #437–#440, archivos focalizados Casa Club | **13 + 5 + 3 + 6 casos presentes**; PR declaran cálculo/sintaxis o validación pendiente | Evidencia de fuente/local; no prueba Sheet, MySQL, navegador ni banco |
| 16/nov/2026 | #441–#442, `node --test tests/casa-club-limpieza-solo-egresos-20261116.test.cjs` | **5 casos presentes; comando no ejecutado** según los PR | La limpieza queda informativa en el código; falta ejecución y vista real |
| 16/nov/2026 | #443, `tests/analisis-cuotas-fondos-proyectos-respaldos-20261116.test.cjs` | **8 pruebas focalizadas agregadas**; PR pide Node CI/QA antes de usar | No prueba borrado, planes, Drive, Hostinger ni recuperación tras reinicio |
| 16/nov/2026 | #444–#448, revisión de sintaxis/estructura/CSS | Revisión ligera o estática; **sin suite extensa** | Solo UI; falta navegador, sidebar, móvil y caché reales |
| 16/nov/2026 | #449–#453, sintaxis y comparaciones Titan/OCR simuladas | Casos puntuales declarados correctos; **sin suite integral ni IMAP real** | No confirma aviso bancario único ni acreditación |
| 16/nov/2026 | #454, pruebas dirigidas de OCR del renglón y worker | PR declara **27 aprobadas** y recuperación local de la captura aportada | No ejecutó conciliación, no cambió pagos y requiere desplegar backend |
| 15/nov/2026 | PR #433–#436, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 4 heads | No hay CI observable; merge y pruebas declaradas no prueban despliegue |
| 15/nov/2026 | #433, revisión focalizada del detalle privado por fecha | PR declara revisión focalizada; **suite completa no ejecutada** | No prueba permisos, privacidad, MySQL ni móvil real |
| 15/nov/2026 | #434, archivos de prueba de plan/recomendación | **8 casos presentes** (3 + 5); PR declara sintaxis y ejemplo de importes verificados, sin salida completa | No prueba migración, fondos, Sheet, Hostinger ni conciliación real |
| 15/nov/2026 | #435, estructura UI y esquema auto-inicializable | **4 casos presentes**; PR declara sintaxis, IDs únicos y dobles de DB verificados | No prueba CREATE en Hostinger, recuperación ni navegador real |
| 15/nov/2026 | #436, parser y lector Google automático simulado | **5 casos presentes**; PR declara sintaxis/parser comprobados | Usa cuenta/HTTP simulados; no prueba credenciales, permiso o documento en producción |
| 14/nov/2026 | PR #423–#432, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 10 heads | No hay CI observable; merge y pruebas declaradas no prueban despliegue |
| 14/nov/2026 | #423, historial Google/contadores/idempotencia | **5 pruebas específicas** declaradas correctas; sintaxis de 5 módulos | Sin Sheet privado, Hostinger ni integración real |
| 14/nov/2026 | #426–#427, estados por rol/fecha | **11 casos** declarados verificados en cada PR | Revisión dirigida de frontend; no modifica ni verifica MySQL |
| 14/nov/2026 | #428–#429, tours por rol y móvil | Pruebas estáticas sin total; geometría aislada a **320×726** correcta | Falta navegador, iframe y dispositivos reales |
| 14/nov/2026 | #430, presupuesto restante/pagado/adjuntos | **6/6** pruebas específicas aprobadas | No prueba migración, archivos o MySQL real |
| 14/nov/2026 | #431, balance comprometido | **10/10** pruebas enfocadas y sintaxis JS | No prueba cifras reales ni presentación desplegada |
| 14/nov/2026 | #432, edición/eliminación de conceptos | **6/6** pruebas enfocadas aprobadas | No se editó ni eliminó ningún registro real; falta integración y concurrencia |
| 13/nov/2026 | PR #414–#422, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 9 heads | No hay CI observable; merge o pruebas añadidas no prueban despliegue |
| 13/nov/2026 | #415, datos simulados de filtros/ámbitos/paneles/totales/CSS | **8 pruebas puntuales**, sin fallos declarados | Sin MySQL, Hostinger ni navegador real |
| 13/nov/2026 | #416–#417, revisión de fuente y sintaxis | #416: **4** y luego **5** verificaciones; #417: **10** comprobaciones superadas | Evidencia estática/local; no prueba cifras ni móvil real |
| 13/nov/2026 | #418, reglas presupuesto/costo/gastos y orientación | **5/5** pruebas focalizadas con datos sintéticos | No prueba migración, auditoría, concurrencia ni edición real |
| 13/nov/2026 | #419, visor y desglose editable | **5** pruebas puntuales más cinco focalizadas declaradas correctas | No prueba archivos privados de Hostinger, iPhone o MySQL |
| 13/nov/2026 | #414/#420–#422, sintaxis, casos simulados o pruebas específicas añadidas | #422 declara **3 pruebas focalizadas** aprobadas; el resto sin total completo; **0 runs** observables | Mantener como pendiente CI e integración real |
| 12/nov/2026 | PR #397–#413, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 17 heads | No hay CI observable; merge, YAML o preview no prueban despliegue |
| 12/nov/2026 | #402, simulación aislada Node/test de modal móvil y OCR | **10 pruebas declaradas aprobadas**; sintaxis JS validada | Sin red, MySQL, Titan, fotografía real ni dispositivo |
| 12/nov/2026 | #403, parser compartido y secuencia archivo local→OCR→reserva→envío | **9 comprobaciones nuevas** y **7 básicas + 9 flexibles** anteriores declaradas correctas | Texto/simulación, no OCR visual del archivo original ni producción |
| 12/nov/2026 | #404, lectura sintética de formato Mercado Pago | Importe/fecha/hora/identificador y correspondencia exacta declarados correctos; rechazo sin monto | No prueba navegador Android, Titan, MySQL ni autenticidad del depósito |
| 12/nov/2026 | #407, servicio de tarjetas rojas con modelos simulados | 3 tarjetas permiten; 4 bloquean; retiro desbloquea; plazo de 2 años respetado | Simulación transaccional, no migración Hostinger ni caseta real |
| 12/nov/2026 | #408/#410 y #411–#413 | #408 agrega **4** pruebas; #410 agrega **4** regresiones pero su ejecución queda pendiente; #411–#413 solo revisión rápida/estática | No declarar suite verde ni experiencia móvil confirmada |
| 11/nov/2026 | PR #382–#396, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 15 heads | No hay CI observable; merge, cambios al YAML y previews no prueban despliegue |
| 11/nov/2026 | #382, validación aislada declarada de tarifas y liberación | Casos dirigidos declarados correctos; comando/totales completos no publicados | No prueba MySQL, SMTP, WhatsApp, permisos ni navegador real |
| 11/nov/2026 | #388–#389, suites locales Auto-users declaradas en los PR | #388: **60 aprobadas**; #389: **61 aprobadas** | Evidencia local, contradicha operativamente por el botón ausente reportado tras desplegar; falta identificar SHA/entorno y repetir |
| 11/nov/2026 | #385–#387/#390, suites nuevas y pasos añadidos a `verificar-finanzas.yml` | Archivos/comandos definidos, pero **sin run observable** en los heads | No presentar como CI ejecutado ni como Titan/C3/SMTP funcional |
| 11/nov/2026 | #383–#384/#393–#395, regresiones descritas o ajustadas; #391–#392 | Sin resultado CI; #391–#392 declaran **sin ejecución de pruebas** | Falta suite actual, MySQL controlado, revisión visual y verificar que no haya efectos físicos |
| 10/nov/2026 | PR #373–#381, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 9 heads | No hay CI nuevo; merge y vista previa no prueban despliegue |
| 10/nov/2026 | #373–#375, comandos no publicados; parser/contador y verificaciones estáticas de Inicio | Casos aislados declarados correctos; suite Node completa no ejecutada | No prueba cuota real de Hostinger, RSS externo ni apariencia en producción |
| 10/nov/2026 | #376, comando no publicado; suites Casa Club y Chromium simulado | **28 pruebas**; flujo público simulado en 320, 390 y 768 px | Sin envíos, depósitos ni transacciones reales |
| 10/nov/2026 | #377–#378, comandos no publicados | #377: **8 pruebas** y `git diff --check` sin errores; #378: **33 pruebas** y Chromium a 390 px | Evidencia dirigida; falta despliegue y MySQL real |
| 10/nov/2026 | #380, comando no publicado; Casa Club y navegador/API simulada | **35 pruebas**; **36 fallos** de la suite ampliada de pagos también reproducidos en la base | No declarar suite global verde; falta operación real |
| 10/nov/2026 | #379/#381, comandos no publicados; sintaxis, equivalencia y regresión estática | Bloque TAGs declarado idéntico; tests Node/BD y visuales no ejecutados | No prueba receptor PO1000, bloqueo físico ni C3 |
| 9/nov/2026 | PR #357–#372, consulta GitHub de workflows/estados en cada head | **0 workflows y 0 estados** en los 16 heads | No hay CI nuevo; fusionar no equivale a suite verde ni a despliegue |
| 9/nov/2026 | #358, comando no publicado; parseo JS y simulación de paginación/carrusel | **231 viviendas: 77 páginas móvil y 20 escritorio; navegación simulada correcta** | Evidencia local declarada en el PR; falta navegador Android/iOS |
| 9/nov/2026 | #363, #365–#367, comandos no publicados; parseo y casos simulados de rol, abono, alta y etiqueta | Casos declarados correctos; #367 evaluó **4/4** variantes visuales | No se ejecutó suite Node/CI ni integración MySQL/Hostinger |
| 9/nov/2026 | #368–#370, comandos no publicados; servicios MySQL/DOM simulados | Crear/listar/PDF, búsqueda, sello libre y borrado exacto declarados correctos; entradas inválidas rechazadas | Simulación, no migración ni documentos de producción; no se borraron recibos reales |
| 9/nov/2026 | #371–#372, pruebas nuevas declaradas pero sin comando completo | Sintaxis y referencias verificadas; **tests Node no ejecutados** | Falta PDF con `pdfkit`, suite completa y Safari iOS 15 físico |
| 6/nov/2026 | PR #354, comando no publicado; validación local y arranque de Chromium | **49 aprobadas, 12 fallidas preexistentes**; Chromium no inició | Evidencia declarada en el PR, no CI. Falta navegador y teléfono físico; no acredita Hostinger principal |
| 6/nov/2026 | PR #355, comando no publicado; eventos simulados de Android, instalación, error, iPhone y standalone | **18 aprobadas, 2 fallidas preexistentes** | Simulación local, no confirmación nativa en Chrome Android ni despliegue |
| 6/nov/2026 | PR #356, comando no publicado; suite existente | **54 de 58 aprobadas**; cuatro fallos en pagos/vigencias | Evidencia local del PR; no prueba Meta, webhook HTTPS, MySQL ni recepción real |
| 6/nov/2026 | GitHub: heads `88d73a9`, `7e6f26d`, `e10da90` y merge `53d1eb9` | **0 workflows y 0 estados** | No hay CI nuevo que permita declarar estas entregas verdes |
| 10/oct/2026 | Rama del PR #132, `DB_PORT=3306 npm run test:flujos` | 80 aprobadas, 0 fallidas | **Histórico:** ese PR fue revertido. Incluía un ajuste de simulación de OCR; no implica que main actual tenga 80 pruebas verdes |
| 10/oct/2026 | main `5828fca`, `DB_PORT=3306 node --test backend/test/pagos-acceso-c3.test.js backend/test/recargos-mantenimiento.test.js backend/test/zkteco-vigencias.test.js backend/test/zkteco-autosync.test.js` | **35 aprobadas, 2 fallidas** | SQL/TCP simulados; no se escribió al C3 ni a MySQL de producción |
| 10/oct/2026, 00:15–00:16, America/Mexico_City | PR #132, head `e9b85ad`; desde backend, `DB_PORT=3306 npm run test:flujos`; [Actions 38030320492](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/38030320492) | **80 aprobadas, 0 fallidas**; job `flujos` success; `cuentas-servidor` skipped | Logs recuperados en esta revisión; resultado histórico de código revertido, no prueba de main actual ni del servidor |
| 10/oct/2026 | Documentación de continuidad: enlaces relativos y `git diff --check` | Sin errores | Solo valida archivos/enlaces; no funcionamiento de backend o equipo |
| 11/oct/2026, 23:36, America/Mexico_City | main `ebed7ff`; `node --test tests/ui-responsive.test.cjs tests/ui-unificada.test.cjs tests/ui-inicio-kpis-reportes.test.cjs tests/ui-kpi-compact.test.cjs tests/ui-seguridad-analisis-distribucion.test.cjs backend/test/seguridad-sheets-mobile.test.js` | **26 aprobadas, 3 fallidas** | Pruebas locales/estructurales. Los tres fallos esperan versiones antiguas de cache busting (`sin-conexion`, `kpis-compact`, `mobile-operativo ...-b`) reemplazadas por versiones posteriores; la suite de main queda roja hasta actualizar/conciliar esas expectativas |
| 14/oct/2026 | PR #180–#189; archivos de prueba y validaciones aisladas descritos en cada PR; comandos completos no publicados | #181: 11; #182: 6; #183: 6; #184: 8; #185: 5; #186: 6; #187: 5 comprobaciones satisfactorias; #180/#188/#189 sin total publicado | Resultados declarados en las ramas/PR; no se volvieron a ejecutar y GitHub no acredita CI del main |
| 15/oct/2026 | PR #190, pruebas/sintaxis de columna Pago; comando completo no publicado | **18 comprobaciones pasaron** | Resultado declarado en el PR; sin ejecución nueva de esta revisión, MySQL ni C3 |
| 15/oct/2026 | PR #191, filtro Mes/Año, regresión de deuda/TAG/pagos y sintaxis; comando completo no publicado | **30 comprobaciones pasaron** | Resultado declarado en el PR; falta MySQL real y revisión visual de navegador/Safari |
| 17/oct/2026 | PR #192 antes de su integración final; suites de SMTP simulado, autenticación, login UI, prerregistro, solicitudes y permisos; comando no publicado | **76 pruebas aprobadas** | Resultado histórico de la rama; queda sustituido para el estado actual por la ejecución integrada de 112 pruebas del 18/oct |
| 17/oct/2026 | PR #193, pruebas dirigidas de adeudos, casa club, egresos, pagos, recargos, sesión y prorrateo; comando y totales no publicados | Reportadas como aprobadas; otros tests antiguos no validados por expectativas obsoletas o restricción de subprocesos | No acredita suite completa, migración, MySQL ni C3 |
| 17/oct/2026 | PR #194, `git diff --check` y comprobación estática de pestañas/CSS | Sin errores; tres pestañas y regla de tres columnas presentes | Solo valida el cambio de presentación; falta navegador real |
| 18/oct/2026 | PR #192, `DB_PORT=3306 node --test backend/test/recordar-sesion.test.js backend/test/auto-users*.test.js backend/test/telefono-cuenta.test.js backend/test/login-telefono-ui.test.js backend/test/registro-invitacion.test.js backend/test/auth-permissions.test.js backend/test/permissions.test.js backend/test/cuentas-ui.test.js backend/test/cuentas-verificacion.test.js backend/test/registro-smtp-diagnostico.test.js backend/test/cuotas-extraordinarias-casa-club-202610.test.js backend/test/casa-club.test.js backend/test/analisis-tres-conceptos.test.js backend/test/noticias-ui.test.js backend/test/noticias-locales.test.js`; además `DB_PORT=3306 node --test backend/test/sidebar-avisos-integrados.test.js` | **111 + 1 = 112 aprobadas** | DB/SMTP simulados; no prueba envío real, producción ni C3 |
| 18/oct/2026 | PR #195, `node backend/test/noticias-locales.test.js`, `node --check` y `git diff --check` | **3 pruebas pasaron**; sintaxis/diff sin errores | GDELT de siete días quedó después sustituido por FreeNewsApi en #196 |
| 18/oct/2026 | PR #196, desde backend `DB_PORT=3306 node --test test/noticias-locales.test.js test/noticias-locales-ruta.test.js`; sintaxis/diff | Todas pasaron; peticiones de prueba a FreeNewsApi devolvieron artículos recientes | No acredita conectividad desde Hostinger |
| 18/oct/2026 | PR #197, `DB_PORT=3306 node backend/test/trafico-teselas-ruta.test.js` y `... noticias-locales-ruta.test.js`; `node --check`/diff | **3 + 1 pruebas aprobadas**; sintaxis/diff sin errores | TomTom y noticias simulados; claves/visual real pendientes |
| 18/oct/2026 | PR #198–#202, comandos `DB_PORT=3306 node --test test/noticias-*.test.js test/incidencias-idioma.test.js test/trafico-teselas-ruta.test.js test/dashboard-operativo-roles.test.js` según cada PR; `node --check`/diff | #198: **5 archivos**; #199: **6**; #200: **4**; #201: **5**; #202: **5**, todos correctos | Proveedores simulados; falta despliegue y validación física Safari/iPhone/Android |
| 18/oct/2026 | PR #203, 11 archivos de Análisis/pagos/padrón + 3 de mantenimiento/C3/Casa club; comando exacto no publicado; `node --check`/diff | **14 archivos correctos**; sintaxis/diff sin errores | Dobles de prueba; falta MySQL real, despliegue y conciliación 231 |
| 18/oct/2026 | PR #204–#205, ocho suites seleccionadas/relevantes; comando exacto no publicado | **8 suites aprobadas** en cada PR; `zkteco-vigencias.test.js` conserva 2 fallos históricos | C3/MySQL simulados; no hubo escritura física |
| 18/oct/2026 | PR #206, seis archivos de test y `zkteco-vigencias.test.js`; comando exacto no publicado | Seis archivos pasan; vigencias **7/9**, con los mismos 2 fallos históricos | Auditoría documental; no E2E físico |
| 18/oct/2026 | PR #207, `git diff --check`, conteo de secciones/flujos y verificación de enlaces Markdown | Sin errores; **24 secciones, 6 flujos**, enlaces válidos | Solo documentación; no prueba código, DB, Hostinger o C3 |
| 19/oct/2026 | PR #208, `node tests/date-display.test.cjs`; `node --check`; sintaxis embebida en 24 páginas; `git diff --check` | **7/7 aprobadas**; sintaxis/diff correctos | Solo presentación; suites UI heredadas conservan expectativas obsoletas |
| 19/oct/2026 | PR #209, `node --test backend/test/historial-pagos-vivienda.test.js backend/test/pagos-manuales-analisis.test.js backend/test/analisis-columna-pago.test.js backend/test/analisis-tags-zkteco.test.js`; sintaxis/diff | **4 archivos pasan** | No prueba Hostinger, MySQL ni C3 |
| 19/oct/2026 | PR #210, `DB_PORT=3306 node --test --test-reporter=tap backend/test/casa-club.test.js backend/test/zkteco-adeudos.test.js backend/test/elegibilidad-casa-club.test.js backend/test/analisis-tres-conceptos.test.js backend/test/pagos-manuales-analisis.test.js backend/test/historial-pagos-vivienda.test.js`; sintaxis/diff | **6 archivos aprobados** | DB/C3 simulados; política física pendiente |
| 19/oct/2026 | PR #211–#214, pruebas dirigidas de `analisis-columna-pago`, elegibilidad, historial, sintaxis y diff según cada PR | #211: **2 archivos**; #212–#214: prueba dirigida correcta en cada uno | Cambios de UI; no datos, SQL ni C3 |
| 19/oct/2026 | PR #215, suites de Auto-users, residentes, búsqueda, viviendas y permisos; comando exacto no publicado | **84 pruebas aprobadas**; sintaxis/diff correctos | DB/SMTP simulados; CSV del usuario es evidencia separada |
| 19/oct/2026 | PR #216, suites de altas/correcciones y SQL generado sin `direccion_id`; comando exacto no publicado | **85 pruebas aprobadas**; sintaxis/diff correctos; cero referencias en `backend/src` | Scripts 01/02 no ejecutados por el PR en MySQL real |
| 19/oct/2026 | PR #217, siete suites relacionadas, generación PDF en memoria, comparación visual y `git diff --check` | **7 suites aprobadas**; PDF comparado con ejemplo | No modifica pagos/datos; envío por WhatsApp es manual |
| 19/oct/2026 | PR #218, siete archivos dirigidos, `node --check`, diff, render PDF y Excel sintético | **7 archivos aprobados**; PDF con logo; Excel probado con 232 filas sintéticas | Suite estructural amplia aún falla por caché/markup antiguo; sin producción |
| 19/oct/2026 | PR #219, seis suites dirigidas de Análisis/recibos, `node --check` y diff | **6 suites aprobadas** | `analisis-tags-compacto` conserva 2 expectativas obsoletas; falta visual real |
| 20/oct/2026 | PR #220, pruebas añadidas para `cd backend && node --test test/noticias-locales.test.js test/noticias-locales-ruta.test.js test/noticias-ui.test.js`; análisis estático | **No se ejecutó Node ni prueba visual** en esa entrega; sintaxis/reglas revisadas | Presencia en main sin resultado automatizado ejecutado |
| 20/oct/2026 | PR #221, desde backend `DB_PORT=3306 node --test test/auto-users.test.js test/auto-users-ui.test.js test/auto-users-routes.test.js`; sintaxis/diff | **41 aprobadas** | DB/SMTP simulados; sin producción |
| 20/oct/2026 | PR #222, pruebas nuevas de cuota/editor/noticias y validaciones locales; comando/total exactos no publicados | Casos de tarifa y sintaxis reportados correctos | Migración no ejecutada; AGENTS.md aún fija $300 |
| 20/oct/2026 | PR #223, `auth-permissions`, `dashboard-operativo-roles`, `security-navigation` y `app-shell-navigation`; sintaxis/diff | **7 + 9 + 3 + 3 = 22 aprobadas** | Sin MySQL real ni navegador físico |
| 20/oct/2026 | PR #224, desde backend `DB_PORT=3306 node --test test/auto-users.test.js test/auto-users-routes.test.js test/auto-users-admin-trials.test.js test/auto-users-email.test.js`; sintaxis/diff | **35 aprobadas** | DB/SMTP simulados; la recepción real confirmada por el usuario es evidencia separada |
| 20/oct/2026 | PR #225, `DB_PORT=3306 node --test backend/test/noticias-imagenes-zmg.test.js backend/test/noticias-locales-ruta.test.js backend/test/noticias-ui.test.js backend/test/noticias-locales.test.js`; `node --check` | **4 archivos aprobados**; nota real devolvió imagen 300×169, HTTP 200 | Proveedor público probado; Hostinger/CSP/CDN pendientes |
| 20/oct/2026 | PR #226–#227, suites `app-shell-navigation`, `ui-kpi-compact`, `ui-inicio-kpis-reportes`; sintaxis/diff | #226: **4/4 + 4/4 + 3/3**; #227: **5/5 + 3/3 + 4/4** | #226 conserva un fallo heredado en `ui-responsive` por etiqueta antigua |
| 20/oct/2026 | PR #228, `DB_PORT=3306 node --test backend/test/noticias-ui.test.js backend/test/noticias-locales.test.js backend/test/noticias-locales-ruta.test.js`; sintaxis/diff | **3/3 archivos correctos** | Falta visual/despliegue real |
| 20/oct/2026 | PR #229, `DB_PORT=3306 node --test backend/test/login-telefono-ui.test.js backend/test/auto-users-login.test.js backend/test/recordar-sesion.test.js backend/test/auto-users-routes.test.js backend/test/auto-users-ui.test.js backend/test/auto-users.test.js backend/test/auth-permissions.test.js backend/test/cuentas-verificacion.test.js`; sintaxis/diff | **76 aprobadas** | DB/SMTP simulados; sin producción |
| 20/oct/2026 | PR #230, `node --test tests/app-shell-navigation.test.cjs backend/test/login-telefono-ui.test.js`; sintaxis/diff | **11 aprobadas** | Simulación DOM; usuario confirmó scroll real por separado |
| 21/oct/2026 | PR #231 ya fusionado, `node --test tests/app-shell-navigation.test.cjs backend/test/login-telefono-ui.test.js`; sintaxis/diff | **17 aprobadas** según la versión final del PR | DOM/gestos simulados; el usuario reportó después que el gesto seguía sin funcionar físicamente |
| 21/oct/2026 | PR #232–#237, comprobaciones estáticas/sintaxis y DOM según cada PR | #235: **11/11**; #236: **11/11**; #237: **12/12**; #234 sintético; #232–#233 sin total publicado | Cambios visuales de modales/cabecera; falta navegador real |
| 21/oct/2026 | PR #238, `node --test backend/test/noticias-imagenes-medios.test.js backend/test/noticias-ui.test.js backend/test/noticias-locales-ruta.test.js` | Pruebas añadidas, **no ejecutadas** en esa entrega; sintaxis/estructura revisadas | Requiere backend/frontend desplegados y validación de medios reales |
| 21/oct/2026 | PR #239, `node --test tests/app-shell-navigation.test.cjs`; `node --check`; `git diff --check` | **20/20 aprobadas**; sintaxis/diff sin errores | Simulación; sin teléfono físico |
| 21/oct/2026 | PR #240, `DB_PORT=3306 node --test backend/test/analisis-pagos-fechas.test.js backend/test/historial-pagos-vivienda.test.js backend/test/analisis-tres-conceptos.test.js` | **26 aprobadas** | Código luego sustituido por #241; DB simulada |
| 21/oct/2026 | PR #241, `DB_PORT=3306 node --test backend/test/analisis-ultimo-registro-orden.test.js backend/test/analisis-tres-conceptos.test.js backend/test/historial-pagos-vivienda.test.js` | **25 aprobadas** | DB/DOM simulados; #244 oculta después la columna, conserva el orden |
| 21/oct/2026 | PR #242–#244, pruebas dirigidas y verificaciones estáticas descritas en cada PR | #242 añadió casos de horas/orden y TAGs, pero dejó suite completa pendiente; #243 simuló tarifa especial sin MySQL; #244: **9 verificaciones** | Sin CI, producción, C3 ni prueba visual |
| 21/oct/2026 | PR #245–#246, simulaciones de servicios/worker y regresiones añadidas | Casos anuales/historial y cinco escenarios C3 reportados correctos; **no se ejecutó suite Node completa** | Sin MySQL/C3 reales; #246 puede reducir fechas físicas y requiere conciliación de regla y prueba controlada |
| 22/oct/2026 | PR #247–#253, generador Excel/ChartML y `backend/test/analisis-excel-dashboard.test.js` | Sintaxis y simulaciones en memoria reportadas correctas; #250/#252: **6 hojas y 5 gráficas** sin etiquetas problemáticas; suite Node completa no acreditada | #249/#251 causaron reparación en Excel según evidencia del PR; #252 es la corrección vigente, pendiente de prueba final de escritorio |
| 22/oct/2026 | PR #254–#256, tests de descarga y recibos por movimiento | #254/#255: comprobaciones de patrones, ejecución Node pendiente; #256: casos lógicos aislados correctos, tests agregados pero no ejecutados como suite | Sin navegador, MySQL ni producción |
| 22/oct/2026 | PR #257–#259, conciliación Outlook→Gmail→IMAP genérico | #257: **5** verificaciones aisladas; #258: **6**; #259: **7** | #257/#258 quedaron sustituidos por #259; mensajes sintéticos, sin buzón ni DB/C3 reales |
| 22/oct/2026 | PR #260–#262, refresco/UI y validación exclusivamente bancaria | #260: **3** pruebas aisladas; #261: **10** comprobaciones estáticas + **2** regresiones; #262: **4/4** | Sin navegador real; #261 cambia el flujo operativo y requiere backend/IMAP funcional |
| 22/oct/2026 | PR #263, pruebas de TomTom y diagnóstico seguro | **3/3 aprobadas** | Aisladas; API TomTom y variables Hostinger no verificadas |
| 22/oct/2026 | PR #264, `PAGOS_IMAP_AUTH_SERVER=mx.hostinger.com node --test backend/test/diagnostico-buzon-pagos.test.js backend/test/validacion-pagos-correo.test.js`; sintaxis/diff | **11 aprobadas** | El servidor de autenticación es fixture; sin buzón, DB ni C3 reales |
| 22/oct/2026 | PR #265, `PAGOS_IMAP_AUTH_SERVER=mx.hostinger.com node --test backend/test/validacion-pagos-reenvio-admin.test.js backend/test/diagnostico-buzon-pagos.test.js backend/test/validacion-pagos-correo.test.js`; sintaxis/diff | **21 aprobadas** | Reenvío/worker simulados; no confirma despliegue ni aprobación real |
| 22/oct/2026 | PR #266, mismo grupo más `banco-correo-monto-tablas.test.js` | **28 aprobadas**; cuatro regresiones fallaban en main anterior | Ya está en main, pero usa datos sintéticos y no prueba buzón/MySQL/C3 reales |
| 23/oct/2026 | PR #267–#269, validaciones estáticas de modal/controles y caso sintético | Selectores, listeners y aislamiento de TEST-001 reportados correctos; sin suite integrada publicada | UI/SQL de prueba; sin navegador ni DB/C3 reales |
| 23/oct/2026 | PR #270, desde backend `node --test test/http-body-parser.test.js`; instalación limpia y `npm ls` | **7/7 aprobadas**; body-parser 2.4.0; cuerpos comprimidos rechazados y proceso sano | Backend local con rutas/DB sustituidas; falta redeploy |
| 23/oct/2026 | PR #271–#274, regresiones iOS/fecha SPEI/selector | Sintaxis y funciones aisladas reportadas correctas; tests Node agregados pero ejecución completa no acreditada | #271 fue corregido por #274; falta Safari/Hostinger |
| 23/oct/2026 | PR #275–#282, identificadores, trazabilidad y diagnóstico Titan | #276: **9 escenarios** funcionales; #279: **7 simulados**; #281: **6 simulados**; demás parsers/DOM reportados correctos sin suite completa | Evidencia sintética y diagnóstica; no acredita buzón, MySQL ni recepción del dinero |
| 23/oct/2026 | PR #283 abierto, pruebas dirigidas de autenticación/fecha | **26/26 dirigidas**; tres suites históricas mantienen **7 fallos** (19/26) tanto en base como en la rama | No está en main y su política fue sustituida por #284 |
| 23/oct/2026 | PR #284, pruebas de remitente exacto sin DKIM/DMARC | **8/8 aprobadas**; sintaxis/diff correctos | Política deliberadamente falsificable; sin buzón/MySQL/C3 reales |
| 23/oct/2026 | PR #285–#287, funciones y tests de TEST-001 | Deuda/acreditación/incremento simulados correctos; tests Node agregados, ejecución con dependencias/DB/IMAP/C3 pendiente | Excepción sintética, no solución general; #287 cambia temporalmente totales de Análisis |
| 24/oct/2026 | PR #288; pruebas dirigidas de cálculo/reporte/confirmación y selección ampliada | **20/20 nuevas**; selección **112/119**, con los mismos siete fallos heredados que la base (**92/99**) | SQL/TCP simulados; sin MySQL, IMAP o C3 reales |
| 24/oct/2026 | PR #289; pruebas dirigidas de corte consecutivo y selección ampliada | **45/45 dirigidas**; selección **123/130**, con siete fallos heredados igual que la base (**112/119**) | Persistencia/TCP simulados; no acredita suite global, despliegue ni hardware |
| 24/oct/2026 | PR #290, workflow `Verificar finanzas`; `node --test backend/tests/adeudos-enero-saldo-favor-exencion.test.js ...` y sintaxis JS; [Actions 40109657022](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40109657022) | Job y pasos obligatorios **success**; PR declara **30/30** obligatorias. Suite ampliada **77/84**, con siete fallos bancarios heredados; comparación de base **66/74**, con esos siete y una expectativa HTML obsoleta | CI sintético con credenciales falsas y diagnóstico heredado no bloqueante; sin DB/buzón/C3 reales |
| 24/oct/2026 | PR #291–#293, mismo workflow financiero/sintaxis; [runs 40110902436](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40110902436), [40111488434](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40111488434) y [40112484067](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40112484067) | Los tres jobs concluyeron **success**. Además, #291 verificó cinco formatos, #292 cinco escenarios UI y #293 once comprobaciones de código | #291–#293 son presentación/estado visual; no prueban navegador físico, API desplegada ni persistencia real |
| 25/oct/2026 | PR #294; `node --test backend/test/seguridad-cuotas-consistencia.test.js` y filtro `cuotas de seguridad|rutas de seguridad` sobre `seguridad-sheets-mobile.test.js`; workflow [40168871351](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40168871351) | Job `Verificar finanzas` y ambas regresiones obligatorias **success**; también pasaron sintaxis y la batería financiera obligatoria. La UI heredada y suite bancaria continúan como diagnósticos con `continue-on-error` | Fixtures/simulaciones: cubre Atotonilco 752, tarifas, exenciones, anticipos, parcialidad y ausencia de PII; no prueba MySQL, despliegue ni C3 reales |
| 26/oct/2026 | PR #295, workflow [40421185686](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40421185686) | **Failure** en «Pruebas financieras y de integración sintética TEST-001»; sintaxis e instalación pasaron, pasos posteriores quedaron omitidos | El test estático de avisos en tiempo real no quedó acreditado por ese run. Cambios posteriores integrados tuvieron CI verde, pero falta aceptación real del refresco/burbuja |
| 26/oct/2026 | PR #296–#297; comprobación DOM de contraseñas; suites Auto-users/invitaciones/permisos y workflow [40425576848](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40425576848) | #296 alternó ambos campos cuatro veces sin requests. #297: **76/76** Auto-users, **37/37** finanzas/Seguridad, **2/2** rutas y **17/17** parser/OCR; Actions **success** | DOM, MySQL y SMTP simulados; sin creación/envío/aceptación real del alta individual |
| 26/oct/2026 | PR #298–#300; parser/doble lectura/lector, concepto opcional y workflows [40424787500](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40424787500), [40427610352](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40427610352), [40429497710](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40429497710) | Tres jobs **success**. #299: **22/22** parser/doble lectura, **4/4** lector y **37/37** finanzas/Seguridad. #300: **88/88** backend/tests, **8/8** remitente y **49/49** finanzas/Seguridad/permisos; regresión amplia conserva **39/43** con cuatro fallos previos | OCR real del servicio se ejecutó localmente sobre una imagen privada sin publicarla; sin Safari/Hostinger, MySQL, buzón o C3 reales |
| 26/oct/2026 | PR #301–#302; `node --test backend/test/pagos-reintento-validacion.test.js backend/test/pagos-relectura-ocr.test.js`; workflows [40431880701](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40431880701) y [40433983445](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40433983445) | Ambos jobs y el paso obligatorio de reintento/relectura concluyeron **success** | DB, OCR y Titan simulados; no acredita reintento real ni despliegue |
| 26/oct/2026 | PR #303; pruebas de reparto servicio/reporte/UI; workflow [40434611672](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40434611672) | **125/125** grupo nuevo/integrado y job **success**; grupo ampliado conserva las mismas seis fallas antiguas en base y rama (**62/68**) | OCR/almacenamiento/PDF/C3 simulados; sin depósito, MySQL, buzón o escritura física |
| 26/oct/2026 | PR #304; workflow [40436655252](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40436655252), incluido `comprobantes-candidatos-bancarios.test.js` y regresión del ID numérico | Job **success**; pasaron reintento, reparto, concepto libre, extracción OCR, finanzas y Seguridad. Suites heredadas permanecen diagnósticas | Cubre el 404 y casos multi-banco sintéticos; no prueba el comprobante rechazado ni Titan real |
| 27/oct/2026 | PR #305; pruebas locales de reparto y workflow [40598808015](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40598808015) | **15/15** pruebas locales de reparto; job **success**, incluidos reparto, reintento, concepto, OCR, finanzas y Seguridad | Cubre cuentas sintéticas con dos viviendas; DB/OCR simulados, sin datos, depósito ni despliegue real |
| 27/oct/2026 | PR #306; regresiones de abonos y workflow [40601173808](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40601173808) | Pasaron cuatro casos nuevos ($0.01, varios recargos, HTTP $20 y secuencia $20+$30+$300), reparto/UI **15/15** y el paso obligatorio de abonos; job **success**. Un grupo amplio quedó **124/125** por una expectativa heredada del parser, además de fallos antiguos enero/septiembre y pagos/C3 en otras selecciones | Almacenamiento, TCP y C3 simulados; no prueba MySQL, buzón, depósito, cobertura física ni despliegue |
| 27/oct/2026 | PR #307, solo documentación; `git diff --check` | Sin errores; no hubo workflow de Actions por el alcance documental | Fija la regla en AGENTS.md, pero no implementa abonos arbitrarios en extraordinarias o casa club |
| 29/oct/2026 | PR #308–#317; workflows **Verificar finanzas** [40908504070](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40908504070) a [40971893271](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40971893271) | **10/10 jobs success**; sintaxis y pasos obligatorios de reintento, abonos, reparto, conciliación, OCR, finanzas y Seguridad concluyeron success | Checks sobre heads/merge de PR; no prueban despliegue, navegador físico, MySQL, Casa Club o C3 reales |
| 29/oct/2026 | PR #317; `NODE_PATH=backend/node_modules node --test backend/tests/*.test.js` en head y comparación con main | **87 aprobadas, 1 fallida** en ambos; falla «si falta identificador devuelve campos necesarios para modal» | Paso diagnóstico con `continue-on-error`; el job verde no equivale a suite heredada totalmente verde |
| 29/oct/2026 | Validaciones declaradas en PR #308–#317 | #310: 7; #311: 11; #312: 10; #313: 12; #314: 11 comprobaciones estáticas; #315/#317 sintaxis y diff. #308/#309/#316 añadieron casos pero declararon ejecución local pendiente | Evidencia de rama y CI general; falta ejecutar explícitamente todos los nuevos archivos sobre main y validar visualmente |
| 31/oct/2026 | PR #318–#319; workflows [41224628335](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41224628335) y [41225307370](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41225307370) | Ambos jobs **success**; pasaron sintaxis y pasos obligatorios de finanzas/Seguridad, incluido el código de visibilidad | Filtros con datos simulados; no acreditan conteo 231, MySQL/Hostinger ni ausencia visual tras despliegue |
| 31/oct/2026 | PR #320–#322; workflows [41226536407](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41226536407), [41227049882](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41227049882) y [41264705409](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41264705409); en el último: `node --test backend/test/zkteco-diagnostico-conexion.test.js`, `node --test backend/test/zkteco-address-filter.test.js backend/test/zkteco-autosync.test.js` y `node --test backend/test/zkteco-calle-libre.test.js` | **3/3 jobs success**; diagnóstico **7/7**, resiliencia/búsqueda **9/9**, campo libre **2/2**. Diagnósticos no bloqueantes: UI heredada **4/6** y bancaria **87/88** | Clientes, sockets y DOM simulados; no prueba Hostinger, router, IP/DDNS, MySQL ni C3 físico |
| 2/nov/2026 | PR #323–#333; workflows [41479188352](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41479188352) a [41568172055](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41568172055) | **11/11 jobs success** en el workflow existente. El run final conservó diagnóstico UI **4/6** y bancario **87/88**; los fallos coinciden con las expectativas heredadas ya registradas | El workflow no contiene pasos para los nuevos archivos de reversión, Drive, recibos, reportes, Picker o ajustes; job verde no acredita esas suites |
| 2/nov/2026 | Validaciones declaradas por #324, #326, #328, #331–#333 | #324 simuló clics de Borrar/ZIP/Drive; #326 reportó **4/4** variantes con mismo folio y $600; #328 obtuvo $1,100 acumulado en memoria; #332 reportó **PASS** con $2,400 noviembre/$1,500 diciembre/$3,900 caja. Los demás declaran sintaxis/casos añadidos sin total ejecutado publicado | Evidencia local/de rama; no sustituye ejecutar `finanzas-botones-respaldos.test.js`, `drive-recibos-2026.test.js`, `recibo-mantenimiento-analisis.test.js`, `finanzas-ingresos-calles-egresos-conceptos.test.js`, `analisis-picker-paginacion.test.js` y `ajustes-egresos-mensuales.test.js` en main |
| 3/nov/2026 | PR #334–#347; workflows [41664324384](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41664324384) a [41740068734](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41740068734) | **14/14 jobs success** | Cada head pasó el workflow disponible al momento; los previews de Hostinger pertenecen a ramas y no prueban despliegue de main ni funcionamiento |
| 3/nov/2026 | Run #347: `node --test backend/test/proyectos-presupuesto.test.js backend/test/proyectos-cuotas-version.test.js backend/test/proyectos-cero-edicion.test.js`; patrón de tarifa cero; `node --test backend/test/analisis-seleccion-proyectos.test.js` | **20/20**, **1/1** y **5/5**. Diagnósticos no bloqueantes: UI **4/6**, bancaria **87/88**, esta última igual en main | Pruebas estructurales/servicios con entorno simulado; no ejecutan MySQL, navegador, Drive, Hostinger o C3 real. Varias suites añadidas por #334–#344 siguen fuera del workflow |
| 4/nov/2026 | Heads #348–#350; workflows [41844009015](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41844009015), [41845023807](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41845023807) y [41885015371](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/41885015371) | **3/3 jobs success** | Los heads #351–#353 devuelven cero workflow runs y cero estados combinados; sus archivos de prueba no cuentan como ejecución CI |
| 4/nov/2026 | Run #350: `node --test backend/test/finanzas-proyectos-correo-live.test.js`; `node --test backend/test/mj-gmail-smtp-aislado.test.js`; `node --test backend/test/proyectos-pendientes-correo-editable.test.js` y repetición de la primera suite | **8/8**, **3/3**, **7/7** y **8/8**. Diagnósticos no bloqueantes: UI **4/6**, bancaria **87/88**, igual en main | SMTP, DOM, libros y sincronización simulados; no prueban entrega Gmail, Excel real, Hostinger, MySQL o C3. `recibos-correo-proyecto-id.test.js`, `pagos-c3-anulados-no-bloquean.test.js` y `recibos-contactos-guardados.test.js` están en main pero sin run recuperable |

Los dos fallos están en `backend/test/zkteco-vigencias.test.js`:

- `manual date edit persists without queueing the old maintenance cutoff`.
- `editing a house association never queues an old SQL cutoff`.

En ambos casos el C3 simulado conservó EndTime `20260910`, cuando se esperaba
`20261110`. Falta investigar código y preparación de la prueba; no se corrigió
al añadir documentación. Conservar estos resultados hasta una ejecución nueva
que explique y confirme su resolución.

GitHub no devolvió estados de commit para #295–#307 ni workflow runs en sus commits
de merge. En los heads: #295 tuvo un run fallido; #296 no activó el workflow; #297–#306
tuvieron diez ejecuciones exitosas; #307, solo documental, no activó Actions. El run
verde de #297 integró cambios anteriores, y los runs de #305/#306 verifican sus
regresiones sintéticas, pero ninguno sustituye la aceptación en navegador ni el
despliegue. La UI heredada, la suite bancaria y la comparación con main
siguen como pasos diagnósticos con `continue-on-error`; por ello no convierten fallos
históricos en aprobados. Se conservan los fallos de ZKTeco/pagos documentados hasta
una ejecución específica que los resuelva. No se probaron MySQL, C3, buzón, Hostinger
o Dahua reales.

## Cotejo de base: exportaciones del 10 de octubre

No es un estado en vivo. Fuente: padrón oficial y CSV detallados en el índice.

| Resultado | Estado |
| --- | --- |
| 233 direcciones del padrón presentes en CSV SQL | Confirmado por comparación de calle/número, normalizando Av. y acentos; incluye Jardines 142 marcada inexistente |
| 242 filas de viviendas en SQL exportado | 206 con TAG asociado y 36 sin asociación |
| 36 viviendas SQL sin TAG | 27 aparecen en padrón; 8 fuera del padrón y Jardines 142 marcada CASA NO EXISTE |
| Vivienda ficticia | Prueba TEST-001, ID 738, TAG 5112343, ya asociado en el CSV; fuera del padrón por su propósito |

Las 27 viviendas del padrón sin TAG y los 8 registros externos se enumeran en
[el índice](INDICE_DOCUMENTOS.md#estado-del-cotejo-fotografía-del-10-de-octubre).
Sin una lista anterior comparable, no afirmar cuáles de las antiguas 42 se
resolvieron solo por diferencia de conteos. Una vivienda real puede no tener
TAG entregado; confirmar antes de asignar. Ninguna fila fue borrada durante el cotejo inicial.
Posteriormente el usuario reportó completada la fusión de tres pares. Conservar los conteos
anteriores como fotografía histórica, sin restar filas para inferir el estado actual de SQL.
El índice conserva la hipótesis antigua de coincidencia de residente para uno de los pares;
la conversación posterior la retiró y dejó ese destino sin confirmar. Este proceso no modifica
el índice ni publica datos personales o contenido adicional del padrón.

## Pendientes y próxima evidencia necesaria

| Pendiente | Qué falta para cerrarlo |
| --- | --- |
| Reservación guiada Casa Club #553 | Ejecutar los dos comandos documentados después de instalar dependencias y conservar log/fecha/resultado. Cubrir fecha exacta/ambigua/inválida, Google no verificado, domicilio único/ambiguo, Condómino ajeno, Admin en otra vivienda, reglamento completo, colisión, adeudos, estado PENDIENTE, una sola escritura y no reintento incierto |
| Casa Club #553 extremo a extremo | Desplegar frontend/backend coordinadamente en entorno de ensayo y probar MySQL/Google/SMTP, correo, folio, importe/plazo, enlace privado, comprobante, efectivo administrativo, actualización de calendario y fallo parcial. Validar Safari/iPhone y escritorio sin crear reservas ni enviar correos reales de producción |
| CI #553 | Corregir primero las dos respuestas 500 del calendario; incorporar o ejecutar explícitamente las pruebas nuevas de asistente/Casa Club y repetir el workflow completo, incluida prórroga. No considerar estable el merge mientras #1854 permanezca rojo |
| Prórroga diciembre 2026 #552 | Ejecutar en entorno controlado las pruebas omitidas de fecha efectiva, zona México, 11/12 de diciembre, recargo, morosidad, enero 2027, deuda previa, habilitación manual y claves nominales. Antes de C3: respaldo/lectura, simulación del script, revisión de elegibles/omisiones/conflictos y autorización explícita; esta revisión no debe aplicar la operación |
| Calendario tras #552 | Diagnosticar las dos respuestas 500 de #1850 sin debilitar fallback legado ni permisos; repetir 21/21 y luego el workflow completo. Probar que publicar un evento no falle si push está desactivado, sin suscripción o si el transporte devuelve error |
| Push comunitario #552 | Configurar en ensayo VAPID estable y `MJ_PUSH_SUBJECT`; respaldar/verificar creación idempotente de las dos tablas y mínimos privilegios. Probar permiso/denegación, alta/baja, sesión/cuenta, cola/reintentos, expiración, destino y iPhone/Android; no enviar avisos reales ni publicar secretos |
| CI #552 | Corregir la regresión calendario, ejecutar el grupo de prórroga omitido y repetir el estado final completo. Conservar comando, fecha y resultado; no considerar verde el merge sin run propio ni inferir despliegue |
| Conciliación y confirmación #534/#535/#537/#538/#549 | Respaldar y aplicar esquema aditivo en clon; probar reintentos, autorización, destino legible/omitido/contradictorio, CPO completo, fecha/hora, huella única, concurrencia y rollback con mensajes ficticios/controlados. Confirmar banco y Titan por separado antes de acreditar; no reutilizar reportes #40/#41 ni depositar para la prueba |
| Indicadores, Excel y recibos #536/#540/#542 | Cotejar padrón oficial, PAGADO/abonos, dona/tarjetas/desglose y los cuatro Excel contra MySQL de ensayo; validar folio, regeneración posterior al commit, PDF, otros conceptos, perfil por vivienda, bitácora/reintentos y no duplicación. No inferir ingreso por mostrar recibo |
| Vinculación e historial #544–#548 | Probar en clon coincidencia única/ambigua, efectivo, transferencia, mensualidades/recargo, bloqueo de reversión, evento C3 existente, comprobante bajo demanda, alertas y paginación. Validar roles, privacidad, LOV/teclado/modal, 220+ cuentas, red y rendimiento sin modificar pagos reales |
| Abono con adeudo #550/#551 | Mover o aislar las tres pruebas que requieren Sequelize después de `npm ci`; repetir #1837 completo. Luego validar zona México en día 10/11, enero, anticipos, abono previo, revisión pendiente, duplicados, pago ordinario, recibo con leyenda y ausencia de ampliación TAG/C3 en datos de ensayo |
| CI #534–#551 | Diagnosticar el fallo nuevo «Reintentos de comprobantes fallidos…» además de los diez grupos históricos; corregir el orden de dependencia de #1837 y ejecutar el estado final de main completo. No considerar verdes los merges sin run propio |
| PR abiertos #501/#539/#541 | Revisar #501 visualmente. Determinar y cerrar administrativamente #539 si #540 lo sustituyó y #541 si #543 lo sustituyó; mientras sigan abiertos, conservarlos como ramas pendientes y no duplicar implementación |
| Asistente de navegación #524 | Ejecutar `node --test tests/assistant-navigation.test.cjs` con log; probar teclado/lector, permisos, ambigüedad, cierre, cambio de modo, coincidencia exacta, sesión y carga diferida en escritorio/iPhone/Android. Confirmar que no exponga datos ni escriba al navegar y medir red/rendimiento |
| Calendario comunitario #525–#529 | Respaldar y probar en clon la columna nullable `calendario.icono`, ALTER idempotente/fallback, roles, vivienda vinculada, lectura mensual, recurrencia L/Mi/V, excepción/restauración, concurrencia, zona México, eventos legados y catálogo cerrado. Después validar visualmente móvil/escritorio sin crear o borrar eventos reales |
| X de modales #530–#533 | Corregir o actualizar la expectativa de `modal-close-square.test.js` para `analisis-cuotas` sin debilitar la cobertura; repetir workflow completo. Validar X, foco, Escape, lectores, colores forzados y destinatario/títulos largos en escritorio y móvil, sin ejecutar pagos ni recibos |
| CI #525–#533 | Resolver el fallo focalizado 2/3 de #1789/#1792 y diagnosticar los diez grupos heredados que fallan en #1775–#1787. Ejecutar el estado final de main completo; no considerar verdes los merges sin run propio |
| Correos Casa Club #521–#523 | Respaldar y aplicar la migración aditiva en clon; probar SMTP controlado, zona America/Mexico_City, ventana 20:00–23:59, urgentes, plazo, pago concurrente, reinicio, reintento, bloqueo/deduplicación, destinatario, asuntos sin Fwd:, enlaces y estados PENDIENTE/CONFIRMADA/ALERTA. Simular fallo entre SMTP/commit y definir manejo del posible duplicado antes de producción |
| Diálogos y concurrencia #518/#519 | Resolver primero CI; desplegar frontend versionado y probar escritorio/iPhone/Android: aceptar/cancelar/X/Escape, foco/teclado, fallback, modales anidados, cambio de sección/iframe, cola FIFO, doble confirmación, contexto cambiado y sincronización. Confirmar que ninguna cancelación, navegación o carrera produzca mutaciones |
| Comprobantes flexibles #519/#520 | Con archivos ficticios/controlados, probar campos ausentes, edición de importe/fecha, hora opcional, OCR fallido/inconcluso, discrepancias, relectura, coincidencia explícita, duplicados, aviso usado, folio/hash/remitente/cuenta y rollback. Todo incierto debe permanecer PENDIENTE_VALIDACION; no usar depósitos reales ni acreditar por datos manuales |
| Login visual #514–#516 | Desplegar y probar Safari/Chrome en escritorio/iPhone/Android: encuadre del emblema y hojas, fondo/transparencia, animación y reduced-motion, scroll, teclado/autocompletado, recordar sesión, recuperación, registro, roles e instalación PWA. Medir carga en dispositivos reales sin cambiar autenticación |
| Inicio financiero #517 | Ejecutar la suite Node completa con comando/log y validar navegador táctil/teclado: meses con ceros/negativos, primero/último, periodo actual vs histórico, franja única, filtros, redimensionado, resumen/cuotas/comparación/selector, Agenda, tooltips y ausencia de recarga o consulta adicional. Cotejar cifras con backend/MySQL sin ejecutar pagos |
| Residentes #510/#511 | Ejecutar suite Node con comando/log y validar visualmente escritorio/iPhone: orden de Excel, seis filtros, scroll interno, fila seleccionada por clic/teclado, teléfonos con/sin espacios, LOV simples/múltiples y modales. Confirmar que el ID siga disponible solo donde es técnico y que exportar/importar no cambie |
| Eventos Casa Club #512/#513 | Desplegar frontend/backend coordinadamente en entorno de ensayo y probar roles Administración/Seguridad, disponibilidad compartida, periodo de 365 días, reservado/en revisión, domicilio conciliado/no conciliado, expiración, fallo parcial/HTTP, reentrada, cambio de mes, pestaña y respuestas antiguas. Validar MySQL/Google y móvil sin crear/cancelar reservas ni exponer datos |
| Padrón/Excel/renta #505–#507 | Respaldar y probar en clon la migración aditiva, columnas nullable, versión/conflictos, importación atómica/rollback, duplicados, persona compartida, terminar renta y roles. Descargar plantilla nueva; validar Excel exportar/editar/importar y destinatario propietario/inquilino sin mezclar contactos ni alterar pagador histórico |
| Recibos y destinatarios #507 | Probar mantenimiento/extraordinarias y el indicador de Casa Club con datos de ensayo: nombre/teléfono/correo elegidos, cambio de rol, envío, PDF, reenvío, histórico y privacidad. Casa Club no tiene visor equivalente; no inventar flujo contable |
| Cámaras #505/#507/#512 | La navegación quedó sustituida temporalmente por Eventos. Antes de reactivarla, configurar en entorno controlado MediaMTX, gateway HTTPS protegido y variables requeridas; validar permisos Admin/Seguridad, diagnóstico, firma/token, 11 canales, fallos y móvil. Las tarjetas de referencia no acreditan video ni hardware |
| Contactos #505–#509 | Validar UI escritorio/iPhone, comas/saltos, normalización, 0–4 números, quinto/duplicado/ inválido, resumen y búsqueda, filtro entre viviendas, sincronización del principal con recibos y llamadas reales en orden. No publicar números ni nombres |
| PWA/iPhone #504 | Desplegar el frontend y ejecutar los tres tests Node con comando/log conservado. Reproducir o descartar la pantalla blanca en iPhone/PWA, Safari y Chrome; probar arranque frío, regreso de suspensión, ruta cacheable, URL con parámetros, cargas obsoletas, timeout, único reintento, login/navegación directa y limpieza de caché. Verificar que no haya bucles ni pérdida de sesión |
| Seguridad #500/#502/#503 | Desplegar frontend/backend coordinadamente y probar con cuentas SEGURIDAD y ADMINISTRADOR: padrón completo, agrupación Exterior, estados de mantenimiento, omisión de fechas/meses/datos personales, gestión separada de tarjetas rojas, cierre/foco/scroll y modales centrados en escritorio, iPhone y Android. No ejecutar pagos ni acciones C3 para validar la UI |
| PR #501 abierto | Revisar/terminar el margen del encabezado, área segura iOS y acomodo de título/indicador; comprobarlo visualmente y fusionarlo antes de considerarlo parte de main. Mantenerlo explícitamente separado de #500/#502/#503 |
| Infraestructura #487–#499 | Desplegar frontend/backend en ambiente controlado; comprobar permisos exactos, rutas, timeout, ausencia de datos privados, estado desconocido y rollback. Confirmar que #497 es el comportamiento final y que no queda polling de #496 |
| MySQL/IP dinámica ZKTeco #489/#494 | Respaldar y verificar creación idempotente de las dos tablas, transacciones/concesiones y reinicio multiinstancia. Mantener modo manual hasta confirmar agente, IPv4, serie, protocolo e inventario de solo lectura; luego activar dinámico y probar cambio de IP, caducidad, caída MySQL y retorno manual sin escribir TAGs |
| Windows/Ubuntu de caseta #491–#499 | Ejecutar primero el parser de #493; respaldar scripts/XML; instalar #499 como administrador y verificar principal S4U, PT2H, arranque, historial y restauración ante fallo. Instalar solo comandos SSH restringidos de estado/recuperación y comprobar permisos sin exponer secretos |
| Validación física de infraestructura | Probar desde red externa: revisión inicial y PT2H, acción manual, reinicio de backend, reinicio/apagón Windows, VM, Asterisk/CLI, contactos SIP, Grandstream, TCP/serie C3, latencia/carga Hostinger y rollback. Una respuesta HTTP o un contacto SIP no prueban audio, apertura ni acceso |
| Diagnóstico Asterisk #477 | Desplegar primero frontend/backend con telemetría apagada y verificar el modal sin afectar llamadas. En ventana controlada, crear usuario AMI local mínimo, aplicar SQL/auto-creación, activar observador y probar timbrado/no respuesta/ocupado/fallo/respuesta/duración y reversión. Revisar privacidad y no equiparar SIP contestado con persona contestando |
| Nueva mini PC de Asterisk | La conversación solo confirma preparación/script, no instalación. Verificar sistema, secretos SIP existentes sin publicarlos, servicio principal, spool, AMI local, observador opcional, reinicio/rollback y una llamada controlada antes de sustituir la VM anterior |
| Visitas #478/#482/#484–#486 | Desplegar frontend/backend juntos en clon; fijar y respaldar de forma segura la clave de cifrado antes de guardar fotos. Probar Condómino/Seguridad/Admin/Mesa, casa de sesión, privacidad JSON, contador/polling, doble entrada 409, cancelación auditada, cámara iPhone/Android, EXIF, tamaños/MIME, contacto solo admin y dos dispositivos reales |
| Avisos #479–#481/#483 | Probar con MySQL real de ensayo publicación/lectura/borrado, sanitización XSS, texto histórico, límites 4000/4001, cinco vigencias/zonas horarias, expiración sin recarga, imagen y vista previa. Validar 390 px/iPhone, escritorio, teclado, foco, modal y roles sin publicar contenido privado |
| Avisos y comprobantes de egresos #470 | Respaldar y probar en clon el SQL/Sequelize, roles de alta/borrado/lectura, caducidad, privacidad, 12 archivos de 1 MB, MIME, descargas, adjuntos antiguos, borrado y rollback en Mantenimiento/Extraordinarias/Casa Club. No confundir comprobante de egreso con ingreso bancario |
| Saldos y depósitos NO implementados de #470 | Diseñar y conciliar diario por vivienda/ámbito, folios únicos, varios depósitos por reserva, sobrantes, transferencias voluntarias auditadas, reversos, concurrencia y doble gasto. Validar banco antes de acreditar; no implementar desde los ejemplos sin reglas y pruebas completas |
| Rendimiento #471–#472 | Desplegar en ambiente de prueba y medir primera carga/regreso, móvil/escritorio, Data Saver/2G, token/vivienda, expiración de caché, iframes, OCR/PDF, Google online/offline, contadores, modales, adjuntos y creación/edición financiera. Revisar logs sin datos privados y no prometer porcentajes sin medición |
| Conmutador #473/#475/#476 | Aplicar SQL/auto-creación y desplegar ambas copias frontend/backend; probar iPhone 7 nuevo, WiFi/datos, modal, confirmación tardía, caída de red, solicitud no confirmada, fechas/flechas/zona horaria y CSS móvil/escritorio. Hacer llamada controlada y revisar agente/Asterisk; no declarar contestación por ENVIADA |
| Análisis #474 | Tras desplegar, comprobar que ambos mensajes no aparezcan, que el respaldo siga sondeando y descargando, el modal consulte Drive y el histórico Google conserve cifras/errores. Validar caché y navegador real |
| Casa Club #465–#466 | Desplegar frontend/backend y probar con datos controlados aprobada/rechazada/pendiente, motivo vacío/histórico, propietario/no propietario, paginación y nombres parciales. Verificar que solo mantenimiento positivo bloquee, que extraordinarias solas no bloqueen y que tarjetas rojas sigan aplicando; cotejar sin tratar «Pagado» visual como conciliación bancaria |
| Agenda de Contactos #467–#468 | Respaldar y probar en clon permisos CREATE TABLE, migración/auto-creación, rol ADMINISTRADOR frente a Seguridad/SUPER_ADMIN, propietario y teléfono, filtros globales, móvil 3/escritorio 10, concurrencia y rollback. Confirmar que B/padrón no se alteren y que caseta use el contacto correcto sin exponerlo |
| Sincronización Recibos–Conmutador #469 | Ejecutar los 12 bloques y el test integrado; desplegar en clon y verificar escritura bidireccional, lectura de respaldo, preservación de B, formatos mexicanos, calles/números homónimos, Jardines 1/2/3, ambiguos/inválidos, transacción fallida y permisos. Revisar duplicados antes de tocar producción |
| Conmutador caseta–Asterisk #463–#464 | Confirmar revisión desplegada de backend/frontend/agente y migración #463; probar con vivienda controlada: caseta timbra primero, dejar sonar no marca, contestar marca al destino, audio en ambos sentidos, colgar libera, reintento sin recargar y cierre tardío no afecta otra solicitud. Revisar logs sanitizados y rollback sin exponer teléfonos ni secretos |
| Identidad WhatsApp #462 | Desplegar backend y probar con datos controlados: número único 52/521, vínculo vigente/vencido, desconocido, duplicado, varias viviendas, suspendido, cambio de contraseña y desvinculación. Confirmar que sin login no se revelen adeudos, PDF, identidad, reservas o visitas y que OCR/Titan mantenga sus guardas |
| Extraordinarias/agrupaciones #455–#456 | Respaldar y probar en clon la columna agrupaciones o SQL alternativo, padrón efectivo, No aplica, cargos faltantes, Excel, filtros, ciclos/límites, guardar/recargar, Deshacer/Ctrl+Z y mini tarjetas. No agrupar sin comprobar que A ya está contenido en B |
| Piloto WhatsApp #457–#460 | Mantener apagado hasta aplicar los SQL del bot, presupuesto y vinculación; configurar secretos/URL/Meta en Hostinger sin publicarlos. Probar webhook HMAC, número autorizado, límite, sesión HTTPS, Casa Club, adeudos/PDF, foto OCR/Titan y visita con datos controlados y rollback |
| Costos Meta #458 | Confirmar en Insights la política/tarifa vigente y todo uso del número; el guard local no ve otras apps, Manager ni cambios de precio. Apagar si aparecen cargos y no prometer $0 |
| Destinatario WhatsApp #459 | Desplegar/reiniciar y enviar un mensaje nuevo desde número autorizado; revisar el error sanitizado si persiste. No alterar ni reintentar eventos históricos en ERROR |
| Flow calendario #461 | Validar el JSON en Meta Flow Builder, publicar una versión, configurar el Flow ID y probar fecha libre, ocupada y carrera con disponibilidad cambiante. Confirmar fallback manual y ausencia de datos personales; no afirmar reserva al seleccionar |
| Casa Club final #437–#442 | Desplegar frontend/backend, releer el Sheet y cotejar 29 movimientos, viviendas ambiguas y total sin datos privados. Verificar que limpieza sea informativa y que garantía/recuperación no se dupliquen ni se presenten como banco o MySQL |
| Egresos, extraordinarias y fondos #443–#448 | Respaldar y probar en clon borrado/versionado/auditoría/archivo, 231 cargos y exenciones, metas, filtros, asignaciones y exclusiones. Ejecutar los 8 casos, validar UI 10 filas/móvil/sidebar y no borrar registros históricos dudosos sin conciliación |
| Respaldos Drive #443 | Probar OAuth/carpeta autorizada con archivos ficticios, PDF/Excel, creación/actualización, verificación MIME/padre/tamaño, errores y reinicio de Node. Para durabilidad real sustituir la cola en memoria por persistencia |
| Titan/OCR #449–#454 | Desplegar backend y repetir Actualizar estado sobre el caso controlado; confirmar un único aviso autorizado/no usado, cuenta, importe, fecha y número íntegro. Revisar logs sin datos bancarios; si no coincide, mantener En revisión. Solo después verificar pago/cuotas y nunca inferir C3 |
| Detalle privado Casa Club #433 | Desplegar frontend/backend juntos y probar con datos ficticios roles 200/403, fecha válida, caché privada, reservas múltiples, vivienda faltante, tarjetas activas/históricas, modal móvil y ausencia de datos personales en API pública |
| Plan mensual #434–#435 | Respaldar y probar en clon la auto-inicialización con/sin permiso CREATE y el SQL alternativo; validar versión 409, límites por fuente/egreso, meses, caída parcial, reintento, iPhone/escritorio y rollback. No usar el plan como evidencia bancaria ni ejecutar transferencias |
| Histórico Google #434/#436 | Desplegar backend/frontend y reiniciar Node; verificar API, cuenta de servicio y permiso Lector sin publicar credenciales. Releer total/filas, conciliar los siete pares históricos y su banco/MySQL antes de sumar, borrar o normalizar; confirmar que Drive y sincronización siguen independientes |
| Historial Google y Drive #423–#424 | Desplegar con sincronización aún controlada; cotejar MySQL, filas MJ/CC, contadores, K:L sin contenido ajeno, paginación 4/3 y estado Drive real. Confirmar que filas Google sigan solo lectura y no afecten ingresos |
| Homologación de importes #424 | No ejecutar el SQL manual hasta comparar respaldo, tarifa nominal y cobros reales de cada reserva; revisar si la migración anterior ya lo hizo. Simular impacto en KPI, documentar rollback y nunca inferir dinero recibido por cambiar columnas |
| Calendario/consulta privada #424–#427 | Validar zona America/Mexico_City, hoy, pasado por rol/estado, leyendas, modal de observaciones y firma privada. Confirmar que el público no reciba históricos ni pueda reservar fechas pasadas |
| Tours #428–#429 | Publicar frontend, limpiar caché y recorrer cada rol en escritorio, Android e iPhone: permisos, 60/26/18 pasos, iframes, scroll, rotación, menú cerrado, Omitir/Repetir y ausencia de submits/fetch operativos |
| Egresos pagados y adjuntos #430–#431 | Respaldar y ejecutar migración en clon; probar Pagado/Pendiente, incluido/adicional, restante, balance comprometido, archivo PDF/JPG/PNG, reemplazo atómico, MIME/tamaño, permisos, auditoría y rollback |
| Editar/eliminar conceptos #432 | Antes de habilitar en producción, probar en staging autorización, fecha/monto/booleanos, bloqueo 409, cuotas vinculadas, auditoría, recálculo y eliminación del archivo solo después del commit. Mantener respaldo y procedimiento de recuperación, pues la UI no deshace |
| Finanzas por ámbito #414–#417 | Respaldar y ejecutar migración en clon; desplegar backend/frontend juntos; comprobar 231 viviendas, separación Mantenimiento/Casa Club/proyecto, paginación 10/3, totales y modo Proyectos solo lectura. Conciliar manualmente históricos sin proyecto_id y asegurar almacenamiento privado persistente |
| Edición financiera #418–#419 | En staging, probar permisos, bloqueo concurrente, auditoría, presupuesto base, incluidos/adicionales, costo comprometido, ajustes negativos controlados y rollback. Verificar que cuotas/aportaciones y pagos originales no cambien |
| Comprobantes de egresos #414/#419 | Cargar archivos ficticios PDF/JPG/PNG dentro del límite, probar descarga autorizada, ausencia/archivo perdido, extensión correcta, limpieza de URL y privacidad. No usar comprobantes reales ni publicar storage |
| Calendario Casa Club #420 | Publicar frontend, limpiar caché y validar en móvil/escritorio los cuatro estados, accesibilidad y bloqueo de pendientes/aprobadas contra datos controlados |
| Google Sheets #421–#422 | Mantener sincronización deshabilitada. Corregir el HTTP 404 verificando identificador, cuenta de servicio y permiso del archivo sin publicar secretos; después probar Google→MySQL y MySQL→Google, idempotencia, vivienda ambigua, fallback, prioridad MySQL y worker. Adaptar el Apps Script antiguo para consultar disponibilidad o retirarlo |
| Aprobación de reservas #421 | Validar filtros, contador, 10 tarjetas escritorio/3 móvil también en horizontal, actualización que importa nuevos folios y que una fecha ocupada en MySQL nunca se recoloree, reapruebe o duplique por Google |
| Casa Club #397: homologación histórica | Antes de desplegar, respaldar y ejecutar en clon; comparar tabla de respaldo con reservas, comprobantes y cobros reales. Confirmar que cambiar importes nominales históricos no reescriba ni represente dinero recibido y definir rollback |
| Flujo público #398–#406 | Desplegar frontend/backend coordinados, revisar columnas nuevas, SMTP y token privado; probar calendario, reglamento, correo, plazo, uploader, OCR, seguimiento y expiración en incógnito/móvil sin usar depósitos reales |
| Reglas bancarias y abonos parciales #403–#404 | Resolver por decisión explícita la discrepancia entre main y AGENTS.md: qué campos mínimos permiten reportar y cómo Casa Club acepta cualquier abono positivo sin marcar reserva pagada. Mantener Titan, cuenta oficial, monto/fecha, unicidad y no reutilización |
| Tarjetas rojas #407–#409 | Respaldar y crear/verificar tablas en MySQL de prueba; probar 3/4 tarjetas, retiro, sanción 1–20 años, carrera reserva/asignación, roles, ausencia de PII para Seguridad, historial y que mantenimiento/TAGs/C3 no cambien |
| Casa Club móvil #408–#411 | Publicar GitHub Pages y reiniciar backend cuando corresponda; limpiar caché y probar Guardar/Enviar, reglamento, fecha faltante, errores, cancelación/rechazo con comprobante pendiente y nueva solicitud en Android/iPhone |
| Seguridad móvil #412–#413 | Publicar frontend y verificar en Safari/Android 3 filas por página móvil, 10 escritorio, rotación, filtros, paginación, siete renglones, acción Poner/quitar y ausencia de scroll lateral |
| Incidencia Mercado Pago/correo | Mantener el pago pendiente hasta contar con evidencia bancaria independiente; diagnosticar por qué no llegó el aviso, reintentar Titan sin duplicar y cotejar el identificador de rastreo de forma segura. La captura y el movimiento visible en la app no autorizan por sí solos |
| PR #382: permisos, tarifa y Casa Club | Desplegar frontend/backend coordinados, verificar/crear `casa_club_tarifas`, probar roles 403, caché, total $2,000, históricos congelados, cancelación, SMTP/WhatsApp y navegador sin efectuar pagos reales |
| TEST-001 #383–#384 | Publicar y confirmar con administrador que solo aparece en Análisis/ZKTeco, no modifica 231 viviendas, proyectos o indicadores y no queda visible para Seguridad; no usar la revisión visual para escribir al C3 |
| Titan/IMAP/Casa Club #385–#387 | Ejecutar CI y luego prueba controlada en clon: mensaje grande/pequeño, coincidencia única/ambigua, transacción de Casa Club, no reutilización y ausencia de cambios TAG/C3. Resolver primero la discrepancia AGENTS.md=AUTO frente a código #386=DIRECT |
| Borrado de prerregistro #388–#389 | Identificar el SHA realmente desplegado, limpiar caché, revisar respuesta API/rol/estado y repetir con una cuenta controlada. El usuario reportó botón ausente y creación fallida; no borrar cuentas aceptadas, activas o con historial ni editar padrón por ensayo |
| #390–#392: reservas, contraseña y extraordinarias | Probar recuperación SMTP, folios, eliminación protegida, filtros y proyectos saldados/sin cargo. La importación requiere copia privada, respaldo, previsualización de domicilios/fechas y ejecución manual en clon; no subir contactos ni asumir que el Excel acredita pagos |
| TEST-001 #393–#395 | Desplegar backend y repetir solo sobre laboratorio con respaldo: vista previa, confirmación, auditoría, rechazo del reporte asociado y conservación de otras cuotas/TAGs. Verificar que no hubo llamada TCP/bridge; no generalizar la excepción a viviendas reales |
| Selector #396 | Publicar frontend, limpiar caché y comprobar con proyectos múltiples, saldados, parciales y sin cargo que selector/tarjetas coincidan y nunca habiliten un pago sin cargo real |
| Medidor MySQL y noticias #373–#375 | Desplegar backend/frontend, configurar límites conocidos, comparar la estimación con métricas de Hostinger y otros procesos, probar 403 por rol, conservación de sesión y RSS/fallback; validar visualmente Inicio tras recarga sin caché |
| Casa Club pública #376–#378/#380 | Ejecutar `backend/sql/2026-11-10-casa-club-reserva-publica.sql` en prueba, permitir usuario nulo de forma controlada, configurar banco/SMTP/WhatsApp y probar apartar, caducar, confirmar folio, colisiones, consentimiento, enlace público y administración sin usar pagos reales |
| Controles remotos #379 | Ejecutar `backend/sql/2026-11-10-controles-remotos-mj.sql` en prueba, validar roles/CRUD/auditoría y confirmar con instalador el receptor, protocolo e identificación por botón. No presentar activar/bloquear MySQL como bloqueo físico |
| ZKTeco visual #381 | Publicar GitHub Pages y comprobar en escritorio/móvil la fila de cinco botones, desplazamiento horizontal y que búsqueda, diagnóstico, logs y sincronización conserven comportamiento; no ejecutar acciones físicas como prueba documental |
| Análisis, Excel y móvil de #357–#360 | Publicar coordinadamente y cotejar cifras del período, folios/enlaces con y sin sesión, anticipos y filas deudoras; abrir XLSX/ChartML y PDF reales en Microsoft Excel, y probar paginación/carrusel en Android/iOS sin confundir balance informativo con caja |
| Conmutador y caseta #361–#365 | Ejecutar `backend/sql/2026-11-09-conmutador-intentos.sql` en MySQL de prueba, validar roles, privacidad y huso horario; probar marcado/cancelación/historial en iPhone 7 y registro de visita con SEGURIDAD. No declarar llamada conectada por registrar un intento |
| Abono con adeudo y residente rápido #364–#367 | En clon MySQL, probar una vivienda controlada, duplicados, saldo, historial, folio, filtro/Excel, 403/409 y que corte/TAGs/C3 no cambien. No usar movimientos reales ni ejecutar reversión fuera de una conciliación explícita |
| Recibos manuales #368–#371 | Ejecutar la migración de `recibos_manuales` en prueba, validar permisos, captura libre/padrón, folio, PDF/leyenda, historial y borrado exacto. Confirmar ausencia de escrituras contables; el SQL auxiliar permanece en ROLLBACK hasta revisión humana |
| Safari 15 / iPhone 7 #372 | Publicar GitHub Pages, recargar sin caché y probar login, sesión recordada, timeout/error de red y entrada automática de SEGURIDAD al Conmutador en el dispositivo físico |
| Portal instalable y botón Android | Publicar frontend por HTTPS y probar en Chrome Android y Safari/iPhone físicos: instalación, icono, apertura standalone, login, navegación por rol y selección de comprobante. Confirmar que el botón aparece solo con `beforeinstallprompt`; la vista previa cerrada no acredita producción |
| Piloto de comprobantes por WhatsApp | En base y número de prueba: ejecutar `backend/sql/whatsapp_comprobantes.sql`, configurar variables `WHATSAPP_*` sin publicar secretos, registrar callback HTTPS y validar firma, formatos, límite, deduplicación, roles y descarga. Antes de producción definir retención, vínculo número-vivienda, OCR/registro bancario, acuse e interfaz; mantenerlo desactivado hasta cerrar estas pruebas |
| Conectividad C3, IP pública y recuperación | Desplegar #320–#322 y ejecutar Diagnosticar C3 desde el servidor. Confirmar etapa/código sin publicar IP o secretos; revisar IP pública/DDNS, NAT/port-forwarding TCP y contraseña. El reintento de #321 no corrige una IP cambiada. No existe en main actualización automática basada en la IP del navegador del administrador; diseñarla solo con autenticación fuerte, verificación C3 inequívoca, auditoría y rollback |
| Dos pruebas históricas fallidas de edición de TAG | PR #205 restauró la conducta manual solicitada, pero `zkteco-vigencias.test.js` sigue 7/9 por expectativas antiguas de `editTag`. Diagnosticar, acordar el comportamiento esperado y repetir sin ocultar SQL/C3 divergentes |
| Tres regresiones estructurales posteriores a los PR #138–#141 | Repetir la suite actual y confirmar si las expectativas antiguas de assets siguen fallando o ya fueron sustituidas; no declarar main verde sin ejecución nueva |
| CI y regresiones históricas | Resolver el estado rojo vigente: #1768/#1771 fallaron; en #1771 pasaron 26/36 grupos y fallaron 10, aunque correos quedaron 4/4, recordatorio 5/5 y diálogos 13/13. Las comparaciones de main fallan 89/91 y 49/74; separar regresiones heredadas de nuevas, corregir o aislar con justificación y volver a ejecutar un workflow completo verde. Conservar la evidencia histórica y no declarar éxito por pasos diagnósticos o `continue-on-error` |
| Auto-users por SMTP | La prueba individual anterior recibió correo. #297 añade alta individual sin envío automático. Falta desplegar y probar con una vivienda controlada: creación idempotente, invitación separada, enlace en incógnito, aceptación completa, reintento SMTP, duplicados y conservación del residente anterior |
| Migración de cobranza por concepto | Respaldar DB, revisar y ejecutar manualmente `backend/sql/2026-10-18-cuotas-extraordinarias-casa-club.sql` primero en prueba; después correr consultas diagnósticas. No desplegar backend/frontend nuevo antes del esquema |
| Padrón y relaciones condómino-vivienda | El CSV reporta 188 pares copiados sin faltantes y #318–#319 dejan en código el objetivo operativo de 231 al ocultar TEST-001/002. Falta desplegar, revisar respaldos/bitácora, confirmar 231 en MySQL desde otra conexión y verificar que casas reales, relaciones e indicadores financieros no se ocultaron ni alteraron |
| Casa club y tres conceptos | #315 permite reserva directa administrativa, pero falta probar con MySQL controlado roles, spoofing, colisión, cargos, plazo y que APROBADA siga impaga. #340 ya acepta aportaciones positivas repetibles para proyectos extraordinarios sin liquidar ni tocar C3; adaptar Casa Club con el mismo principio conservando saldo, reserva y verificación bancaria |
| Proyectos extraordinarios por vivienda | Respaldar y probar en clon MySQL antes de desplegar #339–#350. Confirmar migración, 231 viviendas, aportaciones, presupuesto/excepciones, 409, cuota cero/No aplica, recibos/anulación y que saldo cero no genere aviso. Abrir los cuatro libros de #348 en Excel y cotejar tablero por proyecto. No importar archivos privados hasta resolver la diferencia agregada y confirmar tarifas inferidas; previews no equivalen a main desplegado |
| Inicio por rol | Validar con cuentas reales de administrador, Seguridad y Condómino (una y varias viviendas): alcance de listas, ausencia de finanzas en no administradores y ausencia de datos de casas ajenas |
| Adeudo acumulado, anticipos y advertencias TAG | Cotejar contra MySQL una casa al corriente, parcial, morosa y con anticipo 2027; confirmar que Último mes pagado muestra el período real sin sumar deuda futura. Abrir modal en casas con 0/1/varios TAGs y confirmar C3 bajo demanda sin escrituras |
| Paridad Seguridad–Análisis | Desplegar #294 y cotejar en MySQL controlado Atotonilco 752 y otras viviendas con tarifa especial, exención, anticipo, abono parcial y pendientes antiguos. Confirmar mismo estado/adeudo en ambas vistas y ausencia de PII; no cambiar registros para forzar el resultado |
| Portal móvil y navegación | El scroll fue confirmado y el primer refresco de #231 fue reportado sin efecto. Desplegar #239 y #309–#314; validar en Safari/iPhone/Android las cuadrículas 2×2, Pago anual, gráficas/desplegables de 46 px, KPI, caché, modales, navegación y descargas. Los checks estáticos no sustituyen revisión visual |
| Anulación de pagos y reversión C3 | Antes de usar #323–#324/#336: respaldo, clon MySQL, MJMAN e histórico elegible, vista previa, doble confirmación, concurrencia y auditoría. Para #344 probar una aportación extraordinaria sin banco y el rechazo de una conciliada. Verificar COMPLETADO y lectura física de TAGs; no asumir que una orden en cola restauró C3 |
| Respaldos Google Drive | Configurar OAuth/Picker sin publicar secretos, autorizar la carpeta existente y probar lotes, actualización, cancelación/errores, ZIP/Excel/PDF de mantenimiento. Añadir pruebas #341 de recibos -P, ZIP y carpetas por proyecto/año sin mezclar Excel ni duplicar reintentos. Confirmar #331 al frente; no borrar PDF antiguos con folios distintos sin revisión |
| SMTP de recibos y contactos guardados | Configurar únicamente `MJ_GMAIL_SMTP_*` en Hostinger sin tocar `SMTP_*`; desplegar #348–#353 frontend/backend, probar una cuenta controlada, entrega/adjunto/remitente, errores 503, límite de 60 s y destinatario alternativo. Verificar que Guardar teléfono/correo exige ADMIN, actualiza solo una columna de la vivienda y nunca expone ni modifica cuentas vinculadas |
| Cuota bloqueada por evento C3 anulado | Respaldar y desplegar #352. Repetir SELECT de solo lectura; confirmar que cuota siga pendiente y evento siga ANULADO. Cotizar sin bloqueo por ese evento y registrar únicamente si administración comprobó pago e importe. El movimiento nuevo debe ser independiente; no reactivar el anulado ni inferir que C3 físico cambió |
| Sincronización de Finanzas entre sesiones | Desplegar #348 y probar dos sesiones/instancias: revisión en memoria sin consultas MySQL cada 20 s, recarga sin interrumpir modales y respaldo multi-proceso. Medir conexiones frente al límite del hosting; no describirla como tiempo real garantizado |
| Reportes financieros por calle/concepto | Desplegar #327–#332/#337 y cotejar calles y las nueve categorías contra MySQL. Verificar Gardenias $2,400 como cuotas cubiertas y separar $3,900 de caja; revisar PROYECTO frente al legado PROYECTOS, permiso ALTER del ENUM, modales, mensual/anual, Excel y caché sin alterar filas |
| Ajuste mensual de egresos | Ejecutar `ajustes-egresos-mensuales.test.js` y probar #333 en respaldo/clon: ajuste negativo/positivo, alias históricos, ediciones sucesivas, 409 por concurrencia, SERIALIZABLE/FOR UPDATE, folio/auditoría y actualización de reportes. No editar totales reales hasta confirmar rollback operativo |
| Mis recibos, refresco y reintento | Desplegar #295, #301–#304, #308/#316/#317, #341 y #348–#353 en frontend/backend. Validar refresco OCR→Titan, importes/folios MJ y -P, descarga/WhatsApp/correo, proyectoId, rol, límite de reenvío, CSP, contactos de una operación frente a persistidos y ausencia de confirmación falsa cuando SMTP falla |
| TomTom | Desplegar #263 y probar incidencias reales en español con la llave del proyecto; distinguir un HTTP 400 anterior de una respuesta válida con los campos consumidos por la UI |
| Body-parser y dependencias | Redesplegar backend desde el lock de #270, confirmar rechazo 415 de gzip/deflate/Brotli y ejecutar smoke de login/pagos. Revisar por separado los cinco avisos restantes de npm audit sin aplicar `audit fix --force` a ciegas |
| Retiro operativo de TEST-001/002 | #318–#319 ya revierten la excepción temporal y ocultan ambas viviendas sintéticas en lecturas, sin borrar historial. Falta desplegar y verificar Análisis, Seguridad, Casas, Residentes, Auto-users y ZKTeco; no ejecutar DELETE ni tocar `zk_tarjetas` para forzar el conteo |
| Despliegue de unificación Pagos–Análisis–C3 | #288–#290 y #306 ya están en main. Respaldar, aplicar/verificar la migración aditiva, desplegar backend/frontend compatibles y probar una vivienda con y sin TAG, incluido un abono menor al recargo. Confirmar persistencia ante fallo C3, idempotencia, saldo común y que la cobertura solo avance al completar principal |
| Reparto de depósito entre viviendas | Desplegar juntos frontend/backend de #303/#305/#306 y probar una cuenta con dos o más vínculos: suma exacta en centavos, abono positivo inferior al recargo, cero para casa excluida, cambio de tarifa/vínculo, rollback total, privacidad, historial por casa y C3 solo después del commit y de completar principal. No usar depósito real hasta validar en clon |
| OCR móvil y formatos multi-banco | Probar #298–#304 en Safari/Android y backend Hostinger con comprobantes controlados de varios bancos. Confirmar doble lectura sin mezclar pases contradictorios, exclusión de cuenta/comisión/saldo, importe exacto, candidato identificador y mensaje de error preciso; no acreditar solo por OCR |
| Monitor automático de adeudos | Mantener apagado hasta respaldo/cotejo, piloto autorizado, padrón exacto, dry-run y lectura física. Probar que solo mantenimiento bloquea TAGs, que extraordinarias/Casa club no escriben C3, reactivación manual y ausencia de desbloqueo automático al saldar |
| Manual integral de aceptación | Ejecutar y registrar los 24 apartados A01–A24, seis FTI y casos Z01–Z18 del manual raíz; el merge documental no los da por superados |
| Noticias y tráfico | Desplegar frontend/backend y comprobar fotos de fondo, fallback sin imagen, Tráfico ZMG, proxy/CSP/CDN, buscador, orden por fecha y estados de error con fuente real en móvil/escritorio |
| Cámaras Dahua y pluma | Para video falta gateway RTSP→HLS privado y configuración Hostinger. Para pluma, coordinar prueba física; ORDEN ENVIADA no confirma posición |
| Guadalajara 707 / Valle de México 3614 | Verificar en producción que filtros, paginación, ZKTeco y conmutador oculten solo los domicilios previstos; los registros siguen en MySQL y requieren conciliación separada si contienen relaciones |
| Finanzas históricas y saldo inicial | Confirmar que producción usa el esquema esperado, que existen las tablas/asientos requeridos y cotejar API Inicio/Análisis con MySQL sin doble conteo; las cifras de los PR son valores esperados, no verificación de esta revisión |
| Google Sheets histórico | Ejecutar migración opcional solo al decidir activarlo, configurar credenciales/rangos en backend y validar lectura/staging con una hoja y MySQL de prueba; acordar conciliación antes de afectar contabilidad oficial |
| 27 viviendas del padrón sin TAG | Confirmar entrega/posesión y asociación; nueva consulta/exportación tras ajustes |
| Tres pares con fusión reportada | Confirmar COMMIT y persistencia desde otra conexión; verificar respaldo y modo seguro. No dar por cerrado a partir de la frase del usuario o del resumen de una captura |
| Cinco registros fuera del padrón aún pendientes + vivienda marcada inexistente | Identificar destinos y conservar referencias. La conversación reporta cuotas/historial en tres y un residente/permiso en otro; falta revisar evidencia original antes de actuar |
| Correspondencia descartada en el cotejo posterior | Residentes distintos según la conversación; no trasladar automáticamente al destino inicialmente propuesto |
| Nueve TAGs y discrepancia CSV | Ejecutar la consulta entregada el 19/oct, aportar CSV y confirmar vivienda correcta por TAG; tener `casa_id` no demuestra por sí solo que la asociación sea correcta |
| Asociación previa de 35 TAGs a 20 viviendas | Confirmación del COMMIT no documentada; verificar persistencia con consulta nueva |
| Rosas 33, ID 97 | Leer fecha real del C3 para TAGs 9909769 y 9909783; CSV de asociaciones no incluye fechas |
| Recargos históricos | Identificar cortes ya cubiertos para no cobrarlos nuevamente |
| Conciliación bancaria por correo | Desplegar #299–#304 y validar Titan/Hostinger con reporte controlado, sin repetir depósitos. El concepto ya es informativo; deben mantenerse remitente/asunto configurados, identificador, monto, fecha, cuenta, coincidencia única y hash no reutilizable. La política #284 sigue confiando en From exacto/asunto sin DKIM/DMARC; #283 está cerrado sin merge |
| Migración final de `direccion_id` | Respaldar; ejecutar SQL 01; desplegar todo el backend nuevo y retirar instancias/importadores antiguos; probar; después, sin escrituras, ejecutar SQL 02. DDL no revierte con ROLLBACK y código antiguo no puede volver tras retirar la columna |
| Tarifa y exención por vivienda | AGENTS.md ya reconoce `direcciones.cuota_por_cobrar` con default $300 y #290 añade exenciones persistentes. Falta migrar/verificar esquema, probar cambios de tarifa/exención y confirmar que pagos históricos, referencias y C3 no se alteran |
| Recibos, Excel y exportación de Análisis | Además de validar XLSX vigente, desplegar #323–#326/#341/#348 y comprobar folio/importe/rango, ZIP/Drive y cuatro libros por proyecto con hojas y cinco gráficas editables. Abrirlos en la misma versión de Microsoft Excel, cotejar 231 viviendas/estados y confirmar que mantenimiento no se mezcla. Regenerar documentos solo tras revisar duplicados/folios antiguos |
| Orden por fecha, UI y pago anual en Análisis | Comprobar que #240 ya no aparece, que #244 conserva el filtro de orden, que #245 cobra solo meses faltantes y que #247 filtra Pago anual sin confundir diciembre ordinario. No registrar pagos reales hasta conciliar #243/#246 y validar con datos controlados |
| Fechas DD-MON-YYYY | Revisar visualmente 24 páginas y selectores nativos en Safari iOS/Chrome Android; confirmar que valores ISO, zona México y folios permanecen intactos |
| Base de deuda sin pagos: enero vs septiembre | Resolver la discrepancia antes de desplegar: #290/código limita cortes heredados a enero de 2026, mientras AGENTS.md indica septiembre de 2026 cuando no hay cobertura. Definir la regla, actualizar fuentes rectoras/código y probar casos sin historial sin inventar periodos |
| Versión PHP en Hostinger | No hay evidencia recuperada de una consulta al entorno ni de una actualización. Confirmar en hPanel/CLI la versión efectiva y su relación con el sitio; el backend del repositorio es Node.js, por lo que no asumir que una actualización de PHP corrige este servicio |
| Prueba integral en producción | La excepción temporal TEST-001 ya fue retirada en main por #318–#319; confirmar el despliegue y conteo 231. Después, con vivienda/TAG dedicados y referencia nueva: comprobar `cuotas` antes/después, Análisis, historial, evento C3, idempotencia y lectura física; no repetir transferencia ante una falla |

## Actualización recurrente

Tarea de ChatGPT programada **todos los días a las 23:30, America/Mexico_City**,
para revisar evidencia y publicar un commit normal de este archivo en main.
La primera ejecución está programada para el 10/oct/2026 a las 23:30.
No es un cron de Hostinger ni necesita una computadora de caseta encendida.

- Leer main, AGENTS.md, el índice y este archivo antes de actualizar.
- Revisar commits/PR y evidencia posterior al último punto de revisión. Diferenciar
  propuesto, implementado, revertido, prueba simulada y confirmación física del usuario.
- No inferir novedades de la DB o pruebas físicas desde commits. Si las confirmaciones
  de conversación no son accesibles, mantener su estado anterior y señalar la falta de evidencia.
- Registrar fecha/hora y SHA consultado. Una sola entrada por fecha local, actualizada
  al reintentar; conservar el historial de pruebas y actualizar el resumen actual.
- Si no hay novedades, registrar sin cambios verificables. No anunciar una publicación
  si GitHub la rechazó. Preservar cambios concurrentes; nunca force push de main.
- Esta tarea solo escribe `docs/ESTADO_PROYECTO.md`: no cambia código, DB, TAGs ni
  reglas de negocio. No ejecuta pruebas físicas ni registra pagos. No publica secretos.

## Bitácora

### 2026-12-11

- Main consultado a las 23:28, America/Mexico_City, en `3e928e1ab79fc4d552cda21ca934d3289bd2f79c`, 14 commits por delante del SHA guardado.
- Se excluyó `ba9fb45c`, que solo actualizó esta bitácora. Los 13 commits restantes corresponden a los 12 commits y el merge de #553; #501/#539/#541 siguen abiertos y no hay revertidos nuevos.
- #553 implementa reservación guiada de Casa Club: fecha exacta, disponibilidad verificada, reglamento y solicitud PENDIENTE; Administración puede elegir vivienda exacta y Condómino queda limitado a la vinculada. No cambia pagos, TAGs, tarifas o vencimientos.
- #1853 y #1854 fallaron en calendario/permisos 19/21; push pasó 6/6. Los comandos nuevos de Asistente/Casa Club no se ejecutaron en esos workflows, la prórroga quedó omitida y la suite no está verde.
- No hubo confirmaciones nuevas accesibles sobre despliegue, reservas, Google, SMTP, MySQL, correo, comprobantes, TAGs o pruebas físicas. Esta revisión no consultó producción ni ejecutó SQL, reservas, pagos, correos, C3 o pruebas físicas.

### 2026-12-10

- Main consultado a las 23:28, America/Mexico_City, en `16d5da09ed81cd0b5675358ac63004f0a4ff85ce`, 44 commits por delante del SHA guardado.
- Se excluyó `880925c8`, que solo actualizó esta bitácora. Los 43 commits restantes corresponden a los 42 commits y el merge de #552; #501/#539/#541 siguen abiertos y no hay revertidos nuevos.
- #552 implementa la prórroga exclusiva de diciembre de 2026 y Web Push para altas de Avisos/Calendario. El script para vigencias físicas existentes requiere simulación y aplicación explícita; no fue ejecutado. No hubo push real, configuración Hostinger/VAPID, tablas de producción, MySQL, C3 ni dispositivos.
- #1850 falló: push pasó 6/6, calendario/permisos quedó 19/21 por dos respuestas 500 en vez de 201 y el grupo de prórroga fue omitido. El merge no tiene workflow ni estados propios.
- No hubo confirmaciones nuevas accesibles sobre despliegue, banco, Titan, MySQL, push, TAGs o pruebas físicas. Esta revisión no consultó producción ni ejecutó SQL, pagos, notificaciones reales, escrituras C3 o pruebas físicas.

### 2026-12-09

- Main consultado a las 23:32, America/Mexico_City, en `aefd37ea68d351a03965bf2e954c1b2550aeb73d`, 45 commits por delante del SHA guardado.
- Se excluyó `5c6a0fc`, que solo actualizó esta bitácora. Se fusionaron 16 PR: #534–#538, #540 y #542–#551. #501/#539/#541 siguen abiertos; #540 cubre #539 y #543 declara sustituir #541. No hay revertidos nuevos.
- Se implementaron revisión/conciliación de comprobantes, confirmación administrativa guardada, criterio PAGADO y Excel, recibos/bitácora, vínculo a pagos existentes, historial por vivienda, directorio Auto-users, ajustes UI y la regla final de abono con adeudo al corte del día 10. Ningún merge acredita banco, Titan, MySQL, navegador, recibo, pago o TAG real.
- #1835 pasó todos los grupos focalizados nuevos, pero terminó con 42 pasos exitosos, 11 fallidos y uno omitido. #1837 pasó 21/24 del grupo ampliado; tres casos no cargaron Sequelize antes de npm ci y 36 pasos posteriores no se ejecutaron. Los merges no tienen runs propios.
- No hubo confirmaciones nuevas accesibles sobre despliegue, banco, Titan, MySQL, pagos, recibos, TAGs o pruebas físicas. Esta revisión no consultó producción ni ejecutó SQL, confirmaciones, conciliaciones, correos, pagos, llamadas o escrituras C3.

### 2026-12-08

- Main consultado a las 23:28, America/Mexico_City, en `aff44a77df022fe3fa73511f782aa3160b7883f6`, 26 commits por delante del SHA guardado.
- Se excluyó `5b4de805`, que solo actualizó esta bitácora. Los PR #524–#533 están fusionados; #501 continúa abierto y fuera de main. No hay revertidos nuevos.
- #524 incorpora asistente local de navegación; #525–#529 calendario comunitario, recurrencia, UI, iconos y listado; #530–#533 unifican las X y ajustan el destinatario en modales de pagos/recibos. Ningún merge acredita despliegue, migración, datos, navegador o dispositivo real.
- En #1775–#1787 los pasos nuevos pasan y persisten diez grupos heredados fallidos. Calendario/permisos llegó a 21/21 y cierre de modales pasó 3/3 en #1785; #1789/#1792 falla 1 de 3 en `analisis-cuotas` y omite el resto. Los merges no tienen runs propios.
- No hubo confirmaciones nuevas accesibles sobre Hostinger, MySQL, calendario, roles, navegador, pagos, recibos o equipos. Esta revisión no consultó producción ni ejecutó SQL, eventos, pagos, correos, TAGs, llamadas o pruebas físicas.

### 2026-12-07

- Main consultado a las 23:27, America/Mexico_City, en `c7a234a3a52526e1d7afe455c34cee2c27bb1a2d`, ocho commits por delante del SHA guardado.
- Se excluyó `ce7ad86`, que solo actualizó esta bitácora. Los PR #521–#523 están fusionados; #501 continúa abierto y fuera de main. No hay revertidos nuevos.
- #521 añade recordatorio nocturno de apartados; #522 correos HTML por estado; #523 elimina Fwd: de los asuntos. Ningún merge acredita migración, SMTP, destinatarios, vencimiento, reserva o pago reales.
- Los pasos nuevos de #1771 pasaron 4/4 y 5/5, pero el workflow completo falló: 26/36 grupos exitosos y 10 fallidos; #1768 también falló. Los diagnósticos contra main conservan fallos 89/91 y 49/74, por lo que la suite sigue no verde.
- No hubo confirmaciones nuevas accesibles sobre despliegue, migración, Casa Club, correo, Hostinger o MySQL. Esta revisión no consultó producción ni ejecutó SQL, reservas, pagos, correos, TAGs, llamadas o pruebas físicas.

### 2026-12-06

- Main consultado a las 23:29, America/Mexico_City, en `276aa82588190c570688f05f64b94cc85926b0b6`, 14 commits por delante del SHA guardado.
- Se excluyó `4646d6e`, que solo actualizó esta bitácora. Los PR #518/#519 están fusionados; #520 se cerró sin fusionar como duplicado incorporado en #519; #501 continúa abierto. No hay revertidos nuevos.
- #518 unifica diálogos de acción; #519 protege confirmaciones concurrentes y admite comprobantes incompletos sin acreditarlos automáticamente. Merge no prueba despliegue, depósito, OCR/Titan, MySQL, navegador o C3 real.
- El head de #519 tiene dos workflows fallidos. En #1764 pasaron 24/34 grupos y fallaron 10; diálogos/concurrencia pasaron 13/13. El PR reproduce 27 fallos heredados en main, por lo que requieren diagnóstico y la suite sigue no verde.
- No hubo confirmaciones nuevas accesibles sobre despliegue, modales, comprobantes, banco, OCR/Titan, Hostinger, MySQL o pruebas físicas. Esta revisión no consultó producción ni ejecutó SQL, pagos, acreditaciones, TAGs, llamadas o pruebas físicas.

### 2026-12-05

- Main consultado a las 23:30, America/Mexico_City, en `0ceda46ec93b3f71ddf1c53118492fb45fd81112`, un commit por delante del SHA guardado.
- El único commit fue `0ceda46`, que solo actualizó esta bitácora y se excluyó del trabajo de producto. No hubo commits o PR de producto nuevos ni revertidos nuevos.
- El PR #501 continúa abierto, sin fusionar y fuera de main. El commit documental y su head devuelven cero workflows y cero estados; no se identificaron pruebas nuevas.
- No hubo confirmaciones nuevas accesibles sobre despliegue, login/PWA, navegador/iPhone, Hostinger, MySQL, C3 o pruebas físicas. Se conservaron el resumen, las reglas, las pruebas históricas y todos los pendientes.
- Esta revisión no consultó ni modificó producción y no ejecutó SQL, pagos, reservas, importaciones, TAGs, llamadas o pruebas físicas.

### 2026-12-04

- Main consultado a las 23:27, America/Mexico_City, en `7533d8ed47a3797c987e00a0381dd39db1a3c990`, 14 commits por delante del SHA guardado.
- Se excluyó `551ee4a`, que solo actualizó esta bitácora. Los PR #514–#517 están fusionados; #501 continúa abierto y fuera de main. No hay revertidos nuevos.
- #514–#516 rediseñan visualmente el login y su emblema sin cambiar autenticación/BD; #517 hace seleccionable el mes de la gráfica financiera y sincroniza el resumen sin recarga/API nueva. Ningún merge acredita despliegue, datos o navegador real.
- Los cuatro merges y el head de #501 devuelven cero workflows y cero estados. Hay cinco bloques Node en el archivo focalizado; #517 declara diez comprobaciones aisladas y #514–#516 validaciones estáticas, sin suite completa.
- No hubo confirmaciones nuevas accesibles sobre login/PWA, navegador/iPhone, cifras, Hostinger o MySQL. Esta revisión no consultó producción ni ejecutó SQL, pagos, reservas, importaciones, llamadas, TAGs o pruebas físicas.

### 2026-12-03

- Main consultado a las 23:27, America/Mexico_City, en `b81a2cb185f56402b3a58ecc09a391bd73d4b03f`, 14 commits por delante del SHA guardado.
- Se excluyó `04ab838`, que solo actualizó esta bitácora. Los PR #510–#513 están fusionados; #501 continúa abierto y fuera de main. No hay revertidos nuevos y los cuatro cuerpos conservan texto «No fusionado» desactualizado.
- #510/#511 mejoran tabla, filtros, LOV y privacidad visual del ID en Residentes. #512/#513 sustituyen temporalmente Cámaras por Eventos de Casa Club de solo consulta y sincronizan su disponibilidad. Ningún merge acredita despliegue o funcionamiento real.
- Los cuatro merges y el head de #501 devuelven cero workflows y cero estados. Hay 32 bloques Node en seis archivos afectados y validaciones aisladas declaradas, sin suite completa o integración observable.
- No hubo confirmaciones nuevas accesibles sobre MySQL/Google, Hostinger, Excel, roles, navegador/iPhone, Cámaras/HLS o Casa Club real. Esta revisión no consultó producción ni ejecutó SQL, reservas, pagos, importaciones, llamadas, TAGs o pruebas físicas.

### 2026-12-02

- Main consultado a las 23:26, America/Mexico_City, en `c90f5fc86586c63bf7d7eb4cf73d6260f9e5224f`, 20 commits por delante del SHA guardado.
- Se excluyó `993c5ba`, que solo actualizó esta bitácora. Los PR #505–#509 están fusionados; #501 continúa abierto y fuera de main. No hay revertidos nuevos. Los cinco cuerpos conservan texto de no fusionado ya desactualizado.
- #505–#507 agregan Cámaras, padrón/Excel, datos de renta y destinatario de recibos; #508/#509 resumen Contactos y detectan números compartidos entre domicilios. Ningún merge acredita despliegue, migración, datos, video, correo, PDF o llamada real.
- Los cinco merges y el head de #501 devuelven cero workflows y cero estados. Hay 56 bloques Node en diez archivos afectados y validaciones aisladas declaradas, sin suite completa o integración observable.
- No hubo confirmaciones nuevas accesibles sobre respaldo/migración MySQL, Excel, cámaras/HLS, correo/PDF, navegador/iPhone o llamadas. Esta revisión no consultó producción ni ejecutó SQL, importaciones, correos, pagos, TAGs, llamadas o pruebas físicas.

### 2026-12-01

- Main consultado a las 23:30, America/Mexico_City, en `55865f1e2b24bca48cb770b789781da9c3d28fb7`, un commit por delante del SHA guardado.
- El único commit fue `55865f1`, que solo actualizó esta bitácora y se excluyó del trabajo de producto. No hubo commits o PR de producto nuevos ni revertidos nuevos.
- El PR #501 continúa abierto, sin fusionar y fuera de main. El commit documental y su head devuelven cero workflows y cero estados; no se identificaron pruebas nuevas.
- No hubo confirmaciones nuevas accesibles sobre despliegue, PWA/iPhone, navegador, Seguridad, Hostinger, MySQL, C3, Asterisk o pruebas físicas. Se conservaron el resumen, las reglas, las pruebas históricas y todos los pendientes.
- Esta revisión no consultó ni modificó producción y no ejecutó SQL, pagos, TAGs, llamadas, reinicios o pruebas físicas.

### 2026-11-30

- Main consultado a las 23:27, America/Mexico_City, en `f56bd3079a2246efc2f1fde4516de9273a5fcec3`, un commit por delante del SHA guardado.
- El único commit fue `f56bd30`, que solo actualizó esta bitácora y se excluyó del trabajo de producto. No hubo commits o PR de producto nuevos ni revertidos nuevos.
- El PR #501 continúa abierto, sin fusionar y fuera de main. El commit documental y su head devuelven cero workflows y cero estados; no se identificaron pruebas nuevas.
- No hubo confirmaciones nuevas accesibles sobre despliegue, reproducción de la pantalla blanca, PWA/iPhone, navegador, Seguridad, Hostinger, MySQL, C3, Asterisk o pruebas físicas. Se conservaron el resumen, las reglas, las pruebas históricas y todos los pendientes.
- Esta revisión no consultó ni modificó producción y no ejecutó SQL, pagos, TAGs, llamadas, reinicios o pruebas físicas.

### 2026-11-29

- Main consultado a las 23:28, America/Mexico_City, en `643d8c24f30e9561544cc1de03a2ec2706255887`, tres commits por delante del SHA guardado.
- Se excluyó `4b18599`, que solo actualizó esta bitácora. El PR #504 está fusionado; #501 continúa abierto y fuera de main. No hay revertidos nuevos.
- #504 añade recuperación limitada del arranque de la PWA y watchdog de iframe sin cambiar backend, permisos, pagos, ZKTeco o telefonía. Su texto «No fusionar sin revisar» quedó desactualizado respecto al merge real.
- El merge de #504 y el head de #501 devuelven cero workflows y cero estados. El archivo nuevo contiene tres bloques Node, pero el PR declara pendiente ejecutarlos y no existe log CI.
- No hubo confirmación accesible de reproducción o corrección física de la pantalla blanca, despliegue, iPhone/PWA, Safari o Chrome. Esta revisión no consultó producción ni ejecutó SQL, pagos, TAGs, llamadas o pruebas físicas.

### 2026-11-28

- Main consultado a las 23:30, America/Mexico_City, en `a8fcf6ccb9af6761bf4445912fbac563360953ba`, siete commits por delante del SHA guardado.
- Se excluyó `4fe1e7a`, que solo actualizó esta bitácora. Los PR #500, #502 y #503 están fusionados; #501 sigue abierto y fuera de main. No hay revertidos nuevos.
- #500 implementa en Seguridad selector táctil de calles/viviendas y privacidad de mantenimiento por rol; #502/#503 centran los dos modales. No cambian TAGs, telefonía, puertas o C3. #501 propone el margen del encabezado móvil, todavía pendiente.
- Los tres merges y el head de #501 devuelven cero workflows y cero estados. Hay 19 bloques Node en cuatro archivos afectados, pero #500 declara pendiente ejecutarlos y no hay log de suite conjunta ni prueba visual real.
- No hubo confirmaciones nuevas accesibles sobre despliegue, MySQL, cuentas reales, navegador, iPhone/Android o pruebas físicas. Esta revisión no consultó producción ni ejecutó SQL, pagos, visitas, TAGs o acciones C3.

### 2026-11-27

- Main consultado a las 23:25, America/Mexico_City, en `b248e67948eb13f2dc6f3923fc75fda5512cea55`, un commit por delante del SHA guardado.
- El único commit fue `b248e67`, que solo actualizó esta bitácora y se excluyó del trabajo de producto. No hubo commits o PR de producto nuevos, PR abiertos/actualizados ni revertidos nuevos.
- El commit documental devuelve cero workflows y cero estados. No se identificaron pruebas automatizadas nuevas ni comandos/resultados adicionales.
- No hubo confirmaciones nuevas accesibles sobre despliegue, Hostinger, MySQL, Windows, mini PC, Ubuntu, C3, Asterisk, llamadas o pruebas físicas. Se conservaron el resumen, las reglas, las pruebas históricas y todos los pendientes.
- Esta revisión no consultó ni modificó producción y no ejecutó SQL, pagos, visitas, TAGs, llamadas, reinicios o pruebas físicas.

### 2026-11-26

- Main consultado a las 23:28, America/Mexico_City, en `0bbaca8fb8fb909d5669cff5863955eb53ed413c`, un commit por delante del SHA guardado.
- El único commit fue `0bbaca8`, que solo actualizó esta bitácora y se excluyó del trabajo de producto. No hubo commits o PR de producto nuevos, PR abiertos ni revertidos nuevos.
- El commit documental devuelve cero workflows y cero estados. No se identificaron pruebas automatizadas nuevas ni comandos/resultados adicionales.
- No hubo confirmaciones nuevas accesibles sobre despliegue, Hostinger, MySQL, Windows, mini PC, Ubuntu, C3, Asterisk, llamadas o pruebas físicas. Se conservaron el resumen, las reglas, las pruebas históricas y todos los pendientes.
- Esta revisión no consultó ni modificó producción y no ejecutó SQL, pagos, visitas, TAGs, llamadas, reinicios o pruebas físicas.

### 2026-11-25

- Main consultado a las 23:31, America/Mexico_City, en `6aeb3c6cfa1348f2c461910de1f283fccb633329`, 36 commits por delante del SHA guardado.
- Se excluyó `3b25edb`, que solo actualizó esta bitácora. Como producto se verificaron los PR #487–#499 fusionados; no hay PR abiertos ni revertidos nuevos. El cuerpo de #487 conserva «borrador/no fusionado» aunque GitHub confirma el merge.
- #487–#499 implementan panel/estado de Infraestructura, IP dinámica C3 fail-closed, persistencia MySQL, agente IPv4, revisión/recuperación PT2H y correcciones de UI/instalador. #493 corrige la rotura introducida por #492; #497 sustituye el monitoreo casi en vivo de #496.
- Los trece merges devuelven cero workflows y cero estados. Hay 16 bloques Node en cuatro archivos focalizados; se conservan resultados V8/simulados/estáticos declarados, sin suite conjunta, PowerShell, navegador, Hostinger/MySQL o hardware real.
- El usuario confirmó un intento remoto de configurar la mini PC y el error de ruta de `sudo` para `/etc/asterisk/pjsip.conf`; no instalación ni llamada exitosa. #499 registra una corrección estática para el error 0x80041319 de caseta, pendiente de ejecutar.
- Esta revisión no consultó ni modificó Hostinger, MySQL o C3, ni ejecutó pagos, TAGs, llamadas, reinicios o pruebas físicas.

### 2026-11-24

- Main consultado a las 23:30, America/Mexico_City, en `d1f34977cf8aa1079feb04c078817b65021b88fc`, 89 commits por delante del SHA guardado.
- Se excluyó `2ae81f1`, que solo actualizó esta bitácora. Como producto se verificaron los PR #477–#486 fusionados; no hay PR abiertos ni revertidos nuevos. Los cuerpos de #477/#480/#481 conservan estados textuales anteriores al merge.
- Los diez merges devuelven cero workflows y cero estados. Se registraron 58 bloques focalizados presentes y resultados aislados/simulados declarados por los PR, sin CI ni integración observable.
- #477 incorpora diagnóstico Asterisk pasivo y opcional; #478/#482/#484–#486 separan Visitas por rol con foto cifrada/contador/cancelación; #479–#481/#483 consolidan Avisos. Ningún merge acredita despliegue o funcionamiento físico.
- No hubo confirmaciones nuevas accesibles de instalación de la mini PC, Hostinger, MySQL, cámara, iPhone, AMI/Asterisk o llamadas. Esta revisión no ejecutó SQL, visitas, pagos, llamadas, escrituras C3 ni pruebas físicas.

### 2026-11-23

- Main consultado a las 23:26, America/Mexico_City, en `9b7ea86540abaa4d55982aa7e0e7f5beff1a74a2`, 71 commits por delante del SHA guardado.
- Se excluyó `6972e3e`, que solo actualizó esta bitácora. Como producto se verificaron los PR #470–#476 fusionados; no hay PR abiertos ni revertidos nuevos.
- Los siete merges devuelven cero workflows y cero estados. Se registraron 33 bloques focalizados presentes, cinco comprobaciones locales declaradas OK y simulaciones de rendimiento/historial/iPhone, sin CI ni integración observable.
- #470 implementa Avisos y comprobantes múltiples de egresos, pero no los saldos, depósitos múltiples, transferencias o diario contable solicitados. #471–#476 optimizan navegación/Análisis y endurecen el historial del Conmutador; ENVIADA no significa llamada contestada.
- No hubo confirmaciones nuevas accesibles del usuario sobre despliegue, MySQL, iPhone, Asterisk, llamadas, pagos, reservas o pruebas físicas. Esta revisión no consultó ni modificó Hostinger, MySQL o C3 ni ejecutó operaciones reales.

### 2026-11-22

- Main consultado a las 23:25, America/Mexico_City, en `7a65e1cd76f06d082babe7604046f7e105749abb`, 1 commit por delante del SHA guardado.
- El único commit fue `7a65e1c`, que solo actualizó esta bitácora y se excluyó del trabajo de producto. No hubo commits o PR de producto nuevos, PR abiertos ni revertidos nuevos.
- El commit documental devuelve cero workflows y cero estados. No se ejecutaron ni declararon pruebas automatizadas nuevas.
- No hubo confirmaciones nuevas accesibles del usuario sobre despliegue, MySQL, Casa Club, teléfonos, recibos, llamadas o pruebas físicas.
- Sin cambios verificables de producto: se conservaron el resumen operativo, el historial de pruebas y todos los pendientes. Esta revisión no consultó ni modificó Hostinger, MySQL o C3, ni ejecutó operaciones reales.

### 2026-11-21

- Main consultado a las 23:27, America/Mexico_City, en `36ed66310793ef56c79d87328bffd17dc802ddec`, 1 commit por delante del SHA guardado.
- El único commit fue `36ed663`, que solo actualizó esta bitácora y se excluyó del trabajo de producto. No hubo commits o PR de producto nuevos, PR abiertos ni revertidos nuevos.
- El commit documental devuelve cero workflows y cero estados. No se ejecutaron ni declararon pruebas automatizadas nuevas.
- No hubo confirmaciones nuevas accesibles del usuario sobre despliegue, MySQL, Casa Club, teléfonos, recibos, llamadas o pruebas físicas.
- Sin cambios verificables de producto: se conservaron el resumen operativo, el historial de pruebas y todos los pendientes. Esta revisión no consultó ni modificó Hostinger, MySQL o C3, ni ejecutó operaciones reales.

### 2026-11-20

- Main consultado a las 23:26, America/Mexico_City, en `c18bdc24d4bd67f7ffddceae23d669b62b0fc473`, 48 commits por delante del SHA guardado.
- Se excluyó `bbb0b4a`, que solo actualizó esta bitácora. Como producto se verificaron los PR #465–#469 fusionados; no hay PR abiertos ni revertidos nuevos.
- Los cinco merges devuelven cero workflows y cero estados. #465 no ejecutó batería extensa; #466 fue revisión estática; #467–#468 declaran sintaxis y ampliaciones del bloque integrado; #469 deja la suite pendiente. Se registraron 6, 1 y 12 bloques presentes, sin declararlos aprobados.
- No hubo confirmaciones nuevas accesibles del usuario sobre despliegue, MySQL, Casa Club, teléfonos, recibos, llamadas o pruebas físicas.
- Esta revisión no consultó ni modificó Hostinger, MySQL o C3, no ejecutó SQL, pagos, reservas, llamadas, escrituras ni pruebas físicas y no publicó datos privados. Se conservaron los pendientes y límites anteriores.

### 2026-11-19

- Main consultado a las 23:28, America/Mexico_City, en `05d203a6583ed196a940ddae40ebba35881630bc`, 5 commits por delante del SHA guardado.
- Se excluyó `669fc16`, que solo actualizó esta bitácora. Como producto se verificaron los PR #463–#464 fusionados; no hay PR abiertos ni revertidos nuevos.
- Ambos heads devuelven cero workflows y cero estados. Se registró un bloque de prueba de API presente y las aprobaciones locales declaradas por los PR; no hay CI verde observable y #463 conserva el reporte de dos fallos preexistentes reproducidos en main.
- La conversación accesible confirma timbrado de caseta, un pitido posterior y una prueba que pasó tras corregir la configuración de red. No confirma audio bidireccional, llamada al residente, reintento real ni operación sostenida.
- Esta revisión no consultó ni modificó Hostinger, MySQL o C3, no ejecutó SQL, pagos, escrituras ni pruebas físicas y no publicó datos privados. Se conservaron los pendientes de despliegue y validación integral.

### 2026-11-18

- Main consultado a las 23:31, America/Mexico_City, en `1d5a54dc8202bfc6fa33ccff4a6f22e508d4a8ae`, 16 commits por delante del SHA guardado.
- Se excluyó `6f61874`, que solo actualizó esta bitácora. Como producto se verificó el PR #462 fusionado; no hay PR abiertos ni revertidos nuevos.
- El head devuelve cero workflows y cero estados. Se registraron seis pruebas presentes de clasificación y normalización, sin CI ni integración observable.
- No hubo confirmaciones nuevas accesibles del usuario sobre despliegue, MySQL, Meta/WhatsApp, Titan, identidad, PDF, reservas, pagos, visitas o pruebas físicas.
- No se consultaron ni modificaron Hostinger, MySQL, Meta, Titan/IMAP o C3 y no se ejecutó ninguna operación real. El teléfono queda documentado únicamente como pista; el vínculo HTTPS conserva la autorización.

### 2026-11-17

- Main consultado a las 23:25, America/Mexico_City, en `1a4906414e9b0f355fe0d35b1c9d2a29346310a9`, 83 commits por delante del SHA guardado.
- Se excluyó `dcd695d`, que solo actualizó esta bitácora. Como producto se verificaron siete PR fusionados: #455–#461; no hay PR abiertos ni revertidos nuevos.
- Los siete heads devuelven cero workflows y cero estados. Se registraron sintaxis/ejemplos locales de fondos, simulación de presupuesto y 3/2/4 bloques de prueba presentes para destinatario, fechas y Flow; no hay CI verde observable.
- No hubo confirmaciones nuevas accesibles del usuario sobre despliegue, MySQL, Meta/WhatsApp, Titan, reservas, pagos, visitas o pruebas físicas. Los PR solo describen verificaciones locales/simuladas.
- No se consultaron ni modificaron Hostinger, MySQL, Meta, Google, Titan/IMAP o C3; no se ejecutaron SQL, agrupaciones, mensajes, reservas, pagos ni visitas. El piloto queda apagado y el Flow pendiente de publicación/configuración externa.

### 2026-11-16

- Main consultado a las 23:34, America/Mexico_City, en `8ee62038031115280413d958beb51928a3ed68bb`, 200 commits por delante del SHA guardado.
- Se excluyó `31376c4`, que solo actualizó esta bitácora. Como producto se verificaron dieciocho PR fusionados: #437–#454; no hay PR abiertos ni revertidos nuevos. #440 terminó fusionado aunque su texto aún lo describe como borrador.
- Los dieciocho heads devuelven cero workflows y cero estados. Se conservaron pruebas/casos locales de Casa Club y fondos, revisiones estáticas de UI y las 27 pruebas dirigidas declaradas por #454; no hay CI verde observable.
- La conversación accesible confirma que el usuario aportó una captura controlada, pidió automatizar la lectura del renglón Comprobante y autorizó el merge. #454 declara recuperación local del número esperado; esto no confirma conciliación, acreditación, MySQL, Hostinger, Titan real o prueba física.
- No se consultaron ni modificaron Hostinger, MySQL, Google Sheets/Drive, Titan/IMAP o C3; no se ejecutaron SQL, borrados, planes, respaldos, pagos ni pruebas físicas. Se preservaron guardas bancarias, privacidad y pendientes de verificación.

### 2026-11-15

- Main consultado a las 23:33, America/Mexico_City, en `0bdfb37f4cbabf37ebea2f3b9be712c694560771`, 65 commits por delante del SHA guardado.
- Se excluyó `684636c`, que solo actualizó esta bitácora. Como producto se verificaron cuatro PR fusionados: #433–#436; no hay PR abiertos ni revertidos nuevos.
- Los cuatro heads devuelven cero workflows y cero estados. Se registraron como evidencia limitada la revisión focalizada de #433 y los 8, 4 y 5 casos presentes para #434, #435 y #436; no hay CI verde observable.
- #434 declara haber cotejado $25,550 MXN en 29 filas pagadas y una cancelada de la hoja original; esta revisión no accedió a Google ni confirma depósito, conciliación, MySQL o despliegue. No hubo confirmaciones nuevas accesibles del usuario sobre DB o pruebas físicas.
- No se consultaron ni modificaron Hostinger, MySQL, Google Sheets/Drive, Titan o C3; no se ejecutaron SQL, planes, transferencias, reservas ni pruebas físicas. Se preservaron privacidad, separación contable y pendientes de conciliación.

### 2026-11-14

- Main consultado a las 23:34, America/Mexico_City, en `ace4cc3434a605163a4081fa4dd155a97566778e`, 121 commits por delante del SHA guardado.
- Se excluyó `0a1fce8`, que solo actualizó esta bitácora. Como producto se verificaron diez PR fusionados: #423–#432; no hay PR abiertos ni revertidos nuevos.
- Los diez heads devuelven cero workflows y cero estados. Se conservaron como evidencia limitada 5 pruebas de #423, 11 casos de #426/#427, simulaciones de tours, 6/6 de #430, 10/10 de #431 y 6/6 de #432; no hay CI verde observable.
- No hubo confirmaciones nuevas accesibles de despliegue, Google Sheets/Drive, MySQL, homologación de importes, edición/eliminación financiera, archivos privados, navegador, Titan o C3.
- Se actualizaron resumen y pendientes preservando historial solo lectura, separación contable, privacidad y auditoría. Ningún SQL manual, adjunto, edición o eliminación fue ejecutado por esta revisión.

### 2026-11-13

- Main consultado a las 23:29, America/Mexico_City, en `75e60a109524c05a4f54c0cf46ca35616f170464`, 96 commits por delante del SHA guardado.
- Se excluyó `f3f415f`, que solo actualizó esta bitácora. Como producto se verificaron nueve PR fusionados: #414–#422; no hay PR abiertos ni revertidos nuevos.
- Los nueve heads devuelven cero workflows y cero estados. Se conservaron como evidencia limitada las pruebas simuladas/estáticas declaradas: 8 de #415, 4+5 de #416, 10 de #417, 5/5 de #418 y pruebas puntuales de #419, además de 3 focalizadas de #422; no hay CI verde observable.
- No hubo confirmaciones nuevas accesibles de despliegue, migración, edición financiera, archivos privados, Google Sheets, MySQL, navegador, Titan o C3.
- Se actualizaron resumen y pendientes preservando aislamiento financiero y privacidad. La sincronización Google queda opt-in; el HTTP 404 exige corregir acceso/configuración y el Apps Script antiguo sigue siendo un riesgo de doble reserva hasta consultar disponibilidad de MySQL.

### 2026-11-12

- Main consultado a las 23:29, America/Mexico_City, en `18e8c3e9164bcca9681f0ab4976b8f01c8792955`, 222 commits por delante del SHA guardado.
- Se excluyó `cd97f81`, que solo actualizó esta bitácora. Como producto se verificaron diecisiete PR fusionados: #397–#413; no hay PR abiertos ni revertidos nuevos.
- Los diecisiete heads devuelven cero workflows y cero estados. Se conservaron como evidencia limitada 10 pruebas de #402, 9 nuevas más 16 anteriores de parser en #403, lectura sintética de #404, simulaciones de #407 y pruebas agregadas/no ejecutadas de #408/#410.
- La conversación accesible confirma un comprobante controlado con importe/fecha/hora/identificador visible y un depósito observado en la aplicación bancaria sin correo recibido. Se registra como incidencia pendiente, sin publicar datos del comprobante y sin afirmar aprobación, MySQL o C3.
- No se consultaron ni modificaron Hostinger, MySQL, Titan o C3 y no se ejecutaron migraciones, pagos, reservas, correos ni pruebas físicas. Se dejaron explícitas las discrepancias sobre campos bancarios mínimos, abonos parciales de Casa Club e importes históricos antes de producción.

### 2026-11-11

- Main consultado a las 23:27, America/Mexico_City, en `4458a7b9b6720ff0cfd2954551d8fa9d2855a143`, 114 commits por delante del SHA guardado.
- Se excluyó `d15903d`, que solo actualizó esta bitácora. Como producto se verificaron quince PR fusionados: #382–#396; no hay PR abiertos ni revertidos nuevos.
- Los quince heads devuelven cero workflows y cero estados. Se conservaron como evidencia limitada las 60/61 pruebas locales de #388–#389 y validaciones dirigidas declaradas; #391–#392 no ejecutaron pruebas.
- La conversación accesible confirma un despliegue tras el cual el botón de borrar prerregistro no apareció y una creación controlada volvió a fallar. Se registra como pendiente, sin datos personales y sin afirmar qué SHA o estado de MySQL estaba activo.
- No se consultaron ni modificaron Hostinger, Titan, MySQL o C3; no se ejecutaron importaciones, pagos, reservas, mensajes ni pruebas físicas. Se dejó explícita la discrepancia entre AGENTS.md (AUTO) y el código de #386 (DIRECT) antes de cualquier verificación física.

### 2026-11-10

- Main consultado a las 23:31, America/Mexico_City, en `5be37dc0f0e77657b698f4c8eea0bb6b56d88e87`, 45 commits por delante del SHA guardado.
- Se excluyó `3709fd2`, que solo actualizó esta bitácora. Como producto se verificaron nueve PR fusionados: #373–#375 (monitor MySQL/noticias e Inicio), #376–#378/#380 (Casa Club pública), #379 (controles remotos administrativos) y #381 (barra TAGs). No hay PR abiertos ni revertidos nuevos.
- Los nueve heads devuelven cero workflows y cero estados. Se documentaron pruebas dirigidas: 28, 8, 33 y 35 en Casa Club, junto con 36 fallos de pagos reproducidos en la base; el resto son verificaciones aisladas/estáticas, sin suite Node completa.
- Las vistas previas del bot de Hostinger fueron efímeras y se eliminaron al cerrar los PR. No hubo acceso directo a Hostinger, MySQL o C3, reservas, confirmaciones de depósito, mensajes ni pruebas físicas de receptores o portones.
- Se actualizaron resumen, pruebas y pendientes conservando las reglas: el medidor no es cuota autoritativa, una solicitud no equivale a pago confirmado y el inventario de controles no controla físicamente el receptor.

### 2026-11-09

- Main consultado a las 23:33, America/Mexico_City, en `870b6f934bfc5f38b568c09e351b0b996572e875`, 185 commits por delante del SHA guardado.
- Se excluyó `9eddc65`, que solo actualizó esta bitácora. Como producto se verificaron 16 PR fusionados: #357–#360 (Análisis/Excel/móvil/formato), #361–#363 (Conmutador y caseta), #364–#367 (Visitas, abono con adeudo y residentes), #368–#371 (recibos manuales) y #372 (Safari 15). No hay PR abiertos ni revertidos nuevos.
- Los 16 heads devuelven cero workflows y cero estados. Se conservaron como evidencia limitada los parseos y simulaciones descritos en los PR; no hay comando completo ni suite Node/CI verde para estas entregas.
- Las vistas previas del bot de Hostinger fueron efímeras y se eliminaron al cerrar los PR. No hubo acceso directo a Hostinger, MySQL o C3, llamadas reales, pagos, borrado de recibos ni pruebas físicas de iPhone.
- Se actualizaron resumen, pruebas y pendientes. Permanecen obligatorios el aislamiento contable de recibos manuales y abonos, la precisión bancaria, las guardas C3/TAG y las migraciones/pruebas controladas antes de producción.

### 2026-11-08

- Main consultado a las 23:25, America/Mexico_City, en `389c9ed435f61a2b031d37cd24cb0f0c72336b84`, un commit por delante del SHA guardado.
- El único commit nuevo fue `389c9ed`, que modificó exclusivamente `docs/ESTADO_PROYECTO.md`; se excluyó del trabajo verificable de producto.
- No hay PR abiertos, cambios de código, PR fusionados, revertidos, workflows ni checks nuevos. Se conservan #354–#356 y sus resultados ya documentados, sin contarlos otra vez.
- No hubo confirmaciones nuevas accesibles de despliegue, Hostinger, Meta, MySQL, teléfonos físicos o C3. Se preservan las reglas vigentes, el historial de pruebas, el resumen operativo y todos los pendientes.

### 2026-11-07

- Main consultado a las 23:30, America/Mexico_City, en `ea33562f79e4fb91e8c3e3f230885764cfd21596`, un commit por delante del SHA guardado.
- El único commit nuevo fue `ea33562`, que modificó exclusivamente `docs/ESTADO_PROYECTO.md`; se excluyó del trabajo verificable de producto.
- No hay PR abiertos, cambios de código, PR fusionados, revertidos, workflows ni checks nuevos. Se conservan #354–#356 y sus resultados ya documentados, sin contarlos otra vez.
- No hubo confirmaciones nuevas accesibles de despliegue, Hostinger, Meta, MySQL, teléfonos físicos o C3. Se preservan las reglas vigentes, el historial de pruebas, el resumen operativo y todos los pendientes.

### 2026-11-06

- Main consultado a las 23:30, America/Mexico_City, en `53d1eb9b36ffd5b1473e318fe18ca1109c9f1898`, doce commits por delante del SHA guardado.
- Se excluyó `03eca3a`, que solo actualizó esta bitácora. Como trabajo de producto se verificaron #354 (portal instalable), #355 (botón de instalación Android) y #356 (piloto desactivado de comprobantes por WhatsApp), todos fusionados en main; no hay PR abiertos ni revertidos nuevos.
- #354 reportó 49/61, #355 18/20 y #356 54/58 en validaciones locales con comandos no publicados. Los heads y el merge actual tienen cero workflows y cero estados; los fallos declarados y la falta de Chromium/pruebas físicas se conservan como pendientes.
- Los comentarios del bot muestran vistas previas efímeras de Hostinger para los tres PR, eliminadas al cerrarlos; no acreditan despliegue del portal principal. No hubo acceso directo a Hostinger, Meta, MySQL o C3 ni confirmación física nueva del usuario.
- Se actualizan resumen operativo y pendientes sin cambiar reglas de pagos/C3: WhatsApp no acredita dinero, no asigna viviendas ni modifica TAGs, y el portal instalable requiere conexión.

### 2026-11-05

- Main consultado a las 23:27, America/Mexico_City, en `d64b8e6b897185617f87d18b49c2ccd49992771c`: un commit por delante del SHA guardado.
- El único commit nuevo fue `d64b8e6`, que modificó exclusivamente `docs/ESTADO_PROYECTO.md`; se excluyó del trabajo verificable de producto.
- No hay PR abiertos, cambios de código, PR fusionados, workflows ni checks nuevos. Se conservan sin cambios los PR #348–#353 y los resultados ya documentados, sin contarlos otra vez.
- No hubo confirmaciones nuevas accesibles de despliegue, Hostinger, Gmail, Microsoft Excel, MySQL o C3 físico. Se preservan las reglas, pruebas históricas, resumen operativo y todos los pendientes.

### 2026-11-04

- Main consultado a las 23:26, America/Mexico_City, en `9def48327b5a983dc769989530c91acfad4b0ebf`: 30 commits por delante del SHA guardado. Se excluyó `51b0ebf`, dedicado solo a esta bitácora.
- PR #348–#351 fusionados: tablero y Excel por proyecto, correo de recibos con SMTP Gmail aislado, avisos solo por saldo pendiente, destinatario de una operación y corrección de proyectoId. No hubo Excel, SMTP, navegador o despliegue real.
- PR #352 fusionado: los resultados Workbench aportados confirman el caso puntual de cuota pendiente bloqueada por un evento C3 ANULADO; main ahora excluye solo ese estado del bloqueo. No se registró pago ni se alteró MySQL/C3.
- PR #353 fusionado: guardar teléfono/correo por vivienda y confirmación centrada solo tras SMTP. No se guardaron contactos ni se enviaron correos reales.
- Los workflows de #348–#350 concluyeron **success**; el run final pasó **8/8**, **3/3**, **7/7** y **8/8**, con diagnósticos UI **4/6** y bancario **87/88**. #351–#353 no devolvieron runs ni estados combinados.
- No hay PR abiertos. Se preservan reglas, pruebas históricas y pendientes; los merges no acreditan despliegue, Hostinger, Gmail, MySQL, Microsoft Excel ni C3 físico.

### 2026-11-03

- Main consultado a las 23:29, America/Mexico_City, en `d32916e68b0bf06ea242500c9e616dcec29ab3f4`: 146 commits por delante del SHA guardado. Se excluyó `a6ff758`, dedicado solo a esta bitácora.
- PR #334–#338 fusionados: ajustes de gráficas/toolbar/calendarios, reversión segura de pagos históricos y categoría de egreso Proyecto. No hubo validación real de navegador, MySQL, Hostinger o C3.
- PR #339–#347 fusionados: proyectos extraordinarios por 231 viviendas, aportaciones libres, presupuesto/excepciones, recibos -P/Drive, anulación auditada, cuota cero/No aplica y resaltado de selección. No se importaron datos privados ni se acreditan despliegue o escrituras en producción.
- Los catorce workflows concluyeron **success**. El run final pasó proyectos/cuota cero **20/20 + 1/1** y selección **5/5**; mantiene diagnósticos UI **4/6** y bancario **87/88**, y todavía omite varias suites nuevas.
- No hay PR abiertos ni confirmaciones nuevas accesibles de despliegue, MySQL, Drive, navegador o C3 físico; se conservan los pendientes y confirmaciones anteriores.

### 2026-11-02

- Main consultado a las 23:26, America/Mexico_City, en `6cc8e7f4f9b6e7ad88830fe6ba3873481b8079ed`: 133 commits por delante del SHA guardado. Se excluyó `53886ef`, dedicado solo a esta bitácora.
- PR #323–#326 fusionados: anulación auditada de pagos MJMAN con reversión C3 controlada, ZIP/Drive y recibos de movimiento completo. No hubo anulación, OAuth, Drive o C3 real.
- PR #327–#333 fusionados: ocho calles/categorías, reportes mensuales e históricos en modales, Picker/paginación, criterio de cuotas por período y edición auditada de totales mensuales de egresos. La suma manual esperada de Gardenias noviembre quedó documentada en $2,400, pendiente de cotejo MySQL.
- Los once workflows concluyeron **success**, pero no ejecutan las nuevas suites específicas. El run final conserva UI heredada 4/6 y bancaria 87/88 como diagnósticos no bloqueantes.
- No hay PR abiertos. No se consultaron ni modificaron Hostinger, MySQL, Google Drive, pagos o C3 físicos; un merge no acredita despliegue ni funcionamiento.

### 2026-11-01

- Main consultado a las 23:30, America/Mexico_City, en `1b4ba3185c50f30007fac5c149a16e68f5adbef4`: un commit por delante del SHA guardado.
- El único commit nuevo fue `1b4ba31`, que actualizó exclusivamente `docs/ESTADO_PROYECTO.md`; se excluyó del trabajo de producto.
- No hay PR abiertos, cambios verificables de producto ni checks nuevos. Se conservan los PR #318–#322 y sus resultados ya documentados, sin contarlos otra vez.
- No hubo confirmaciones nuevas accesibles de despliegue, MySQL, IP/DDNS, navegador o C3 físico. Se preservan las reglas, el historial de pruebas y todos los pendientes.

### 2026-10-31

- Main consultado a las 23:34, America/Mexico_City, en `4775252f3e1ab183ea9d5090b5eb2f9e2ec001dd`: 34 commits por delante del SHA guardado. Se excluyó `6c03525`, dedicado solo a esta bitácora.
- PR #318–#319 fusionados: TEST-001/002 quedan fuera de las lecturas operativas sin borrar historial, cuotas, pagos o TAGs. El objetivo de 231 viviendas requiere despliegue y comprobación en MySQL real.
- PR #320–#322 fusionados: diagnóstico C3 de solo lectura, cierre de sockets parciales, un reintento transitorio, menos sesiones TCP y búsqueda libre «Calle y número». No implementan DDNS ni cambio automático de IP.
- Los cinco workflows concluyeron **success**. En el run final pasaron diagnóstico 7/7, resiliencia/búsqueda 9/9 y campo libre 2/2; la UI heredada quedó 4/6 y la suite bancaria 87/88 como diagnósticos no bloqueantes.
- El usuario reportó pérdida de conexión con el C3 tras un apagón/cambio de IP pública. No se verificó recuperación, despliegue, Hostinger, MySQL o hardware en esta revisión; no se escribieron TAGs ni se publicaron secretos.

### 2026-10-30

- Main consultado a las 23:28, America/Mexico_City, en `3084ff40d02aaba4271b018708cc3de559cf41b6`: un commit por delante del SHA guardado en la revisión anterior.
- El único commit nuevo fue `3084ff4`, que consolidó exclusivamente `docs/ESTADO_PROYECTO.md`; se excluyó del trabajo de producto.
- No hay PR abiertos, cambios verificables de producto ni checks nuevos. Se conservan los PR #308–#317 y sus resultados ya documentados, sin contarlos otra vez ni duplicar la entrada del 29/oct.
- No hubo confirmaciones físicas nuevas accesibles y no se consultaron ni modificaron Hostinger, MySQL, Titan, Casa Club, C3 o datos privados. Se preservan reglas, historial de pruebas y pendientes.

### 2026-10-29

- Main consultado inicialmente a las 23:30 en `26b5ffea50c538dcbaf93a81eebbfcf33f721682` y releído a las 23:35, America/Mexico_City, en `7f66b501541f6e3f913d3e0c73d821a722345c55`. Desde el primer corte solo avanzó `7f66b50`, commit de esta bitácora, y se excluyó del trabajo de producto; se mantiene una sola entrada del 29/oct.
- PR #308–#314 fusionados: recibos sin recargo duplicado, adeudos resaltados y ajustes móviles de historial, Pago anual, gráficas, desplegables y KPI. Son cambios en main; no hay confirmación visual ni de despliegue.
- PR #315 fusionado: administradores autenticados pueden reservar Casa Club directamente como APROBADA, sin registrar pago. PR #316–#317 fusionados: folio/nombre MJ para recibos de mantenimiento de Análisis y descarga nativa de Chrome mediante pase firmado temporal.
- Los diez workflows de #308–#317 concluyeron **success**. En el run [40971893271](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40971893271), la suite heredada diagnóstica quedó **87/88** por la misma expectativa de identificador que falla en main; no se considera resuelta.
- En la relectura no aparecieron PR, checks ni cambios de producto adicionales. No hay nuevas confirmaciones físicas accesibles; los previews de ramas no acreditan despliegue de main y no se consultaron ni modificaron MySQL, Titan, Casa Club, Hostinger, C3 o datos reales.


### 2026-10-28

- Main consultado a las 23:25, America/Mexico_City, en `4cb42defbe74243d0ce2edc1f024a3a2307101ee`: un commit por delante del SHA de producto revisado el 27/oct.
- El único commit nuevo fue `4cb42def`, que actualizó exclusivamente `docs/ESTADO_PROYECTO.md`; se excluyó de la lista de trabajo de producto.
- No hay PR abiertos, cambios verificables de producto ni checks nuevos. Tampoco hubo confirmaciones accesibles de despliegue, MySQL, Titan o pruebas físicas.
- Se conservan las reglas vigentes, el historial de pruebas y todos los pendientes, incluidos extraordinarias/casa club, la discrepancia enero/septiembre y la validación real en Hostinger/C3.


### 2026-10-27

- Main consultado a las 23:25, America/Mexico_City, en `01ffc661de5ea1609d9d31cd6a6b7be4c18b6fb2`: ocho commits por delante del SHA revisado el 26/oct. Se excluyó `61c7f9c`, que solo actualizó esta bitácora.
- PR #305 fusionado: el reparto se habilita desde dos viviendas activas; una sola conserva el formulario individual. PR #306 fusionado: mantenimiento acepta desde $0.01, aplica primero recargos antiguos y luego principal, conserva saldo y no avanza cobertura/C3 hasta completar la mensualidad; además retira Calle/Número duplicados.
- PR #307, solo documental, fija la regla de aceptar cualquier depósito positivo en todos los conceptos. Extraordinarias y casa club todavía no la implementan; quedan pendientes código y pruebas. Los metadatos del PR #288 no permiten atribuir la restricción anterior a un chat concreto.
- Checks: #305 [40598808015](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40598808015) y #306 [40601173808](https://github.com/listoenlinea-labs/MisionJardines/actions/runs/40601173808) concluyeron **success**; #307 no activó Actions. Se conservaron el 124/125 y demás fallos amplios heredados como pendientes, sin presentarlos como resueltos.
- No hay PR abiertos ni confirmaciones físicas nuevas accesibles. No se consultaron ni modificaron Hostinger, MySQL, Titan, buzón o C3, y un merge no acredita despliegue.


### 2026-10-26

- Main consultado a las 23:25, America/Mexico_City, en `737f1f4dee50f85a8f5d39a7ac02beb6f0b0e068`: 72 commits por delante del SHA revisado el 25/oct. Se excluyó `be23ae4`, que solo actualizó esta bitácora.
- PR #295–#304 fusionados; no hay PR abiertos. Se implementaron refresco de pagos, mostrar contraseñas, alta individual, OCR móvil/formatos flexibles, concepto informativo, reintento OCR→Titan, reparto para más de dos viviendas y corrección del 404/identificadores multi-banco.
- #303 responde a la solicitud accesible del usuario: un depósito único puede repartirse entre viviendas autorizadas, con suma exacta, reporte/hash únicos, transacción conjunta y plan/recibo/C3 por casa. No se hizo depósito ni prueba física.
- Checks: #295 falló su run inicial en finanzas; #296 no activó Actions; #297–#304 tuvieron ocho runs exitosos. Los pasos heredados con `continue-on-error` y los fallos amplios preexistentes no se declaran resueltos.
- La imagen privada citada por #299 se procesó localmente sin publicarse; esto valida extracción en ese entorno, no recepción bancaria. No se consultaron MySQL, Titan, Hostinger o C3 reales ni se confirmó despliegue.
- Se conservan la discrepancia enero/septiembre, la política de remitente falsificable y todos los pendientes de producción.


### 2026-10-25

- Main consultado a las 23:30, America/Mexico_City, en `853200d7460d5d8141ef7b8e09b034ca1b6cf864`: nueve commits por delante del SHA revisado el 24/oct. Se excluyó `dc3721d`, que solo actualizó esta bitácora.
- PR #294 fusionado: Seguridad ahora comparte con Pagos/Análisis el cálculo y clasificador de mantenimiento. Considera tarifa individual, exenciones, pagos adelantados y abonos parciales sin modificar cuotas, pagos ni ZKTeco.
- La regresión Atotonilco 752 quedó cubierta con fixtures: un pago confirmado que cubre el corte evita clasificar como deudor por una fila pendiente antigua. Esto no confirma la base ni el despliegue reales.
- GitHub Actions run 40168871351 concluyó exitosamente para el head de #294; las regresiones Seguridad/Análisis fueron obligatorias. Las suites UI/bancaria heredadas siguen como diagnóstico no bloqueante.
- No hay PR abiertos ni confirmaciones físicas/operativas nuevas accesibles. Se conservan la discrepancia enero/septiembre y todos los pendientes de Hostinger, MySQL y C3.


### 2026-10-24

- Main consultado a las 23:26, America/Mexico_City, en `bd983ec8705b9b9020d59845ba0e521dad651b09`: 60 commits por delante del SHA revisado el 23/oct. Se excluyó `1ea0ac6`, que solo actualizó esta bitácora.
- PR #288–#289 fusionados: unifican Pagos/Análisis por vivienda, aceptan pagos sin TAG, acreditan antes de sincronizar C3 y calculan meses consecutivos desde el último corte. La migración, Hostinger, MySQL, buzón y C3 reales no fueron verificados.
- PR #290 fusionado: añade saldo a favor, exenciones y base enero de 2026 para casas sin pagos. Queda explícito el conflicto con AGENTS.md, que conserva septiembre; no se da por resuelto.
- PR #291–#293 fusionados: formato sin decimales en tarjetas/historial y ajustes de la interfaz/confirmación de exención. No cambian pagos ni C3.
- GitHub Actions acreditó cuatro runs exitosos para los heads de #290–#293. Los siete fallos bancarios heredados siguen siendo diagnóstico no bloqueante; #288–#289 no tuvieron workflow runs. No se ejecutaron pruebas nuevas de producción ni físicas.
- PR #283 fue cerrado sin merge. No hay PR abiertos. Tampoco se recuperó evidencia para afirmar una versión PHP actualizada en Hostinger; se conserva como pendiente.


### 2026-10-23

- Revisión de las 23:28: main leído en `c5e044e1e0008ea21d7f99a51a6dd8e391c3d4f9`, 139 commits después de `cd24e60`. Se excluyó `d83d5ae7829eef681d590afa794bb1ef34d4a392`, dedicado al estado del 22/oct.
- Se fusionaron #267–#282 y #284–#287. #283 sigue abierto, pero #284 sustituyó su propuesta de autenticación; GitHub devolvió cero estados y cero workflow runs para 20 merges y el head abierto.
- #267–#269 mejoran Pagos y crean un modo de $10 aislado. #270 corrige body-parser 2.4.0 y bloquea cuerpos comprimidos: 7/7 pruebas HTTP locales. #271–#274 corrigen iPhone, fecha SPEI y restauran selector nativo.
- #275–#282 amplían OCR por tipo, trazabilidad, diagnóstico de Titan, lectura de importes y cuenta oficial. Las comprobaciones son simuladas; los diagnósticos de producción conservados no acreditan que esta revisión leyera el buzón o MySQL.
- #284 aplica la instrucción documentada de confiar en remitente exacto/asunto sin DKIM/DMARC; AGENTS.md reconoce el riesgo de suplantación. El PR #283 permanece pendiente y ya no representa la política vigente.
- #285 confirmó en código/documentación que validar un reporte no actualiza de forma general `cuotas`. #285–#286 agregan solo una excepción TEST-001 y #287 la hace visible temporalmente en Análisis. El usuario pidió unificar Pagos con la fuente de Análisis y sincronizar C3 después; no existe aún implementación general en main.
- No se consultó ni modificó Hostinger, MySQL, C3 o buzón; no se ejecutaron scripts SQL, pagos ni pruebas físicas. Un merge no acredita despliegue ni funcionamiento.

### 2026-10-22

- Revisión de las 23:27: main leído en `cd24e60d0b325a735cad72a089dd05f34f74e9da`, 153 commits después de `d12ad50`. Se excluyó `0acc3bee1b87ca4508631abe13b0d36b74f1ecd6`, dedicado al estado del 21/oct.
- Se fusionaron #247–#266 y no hay PR abiertos. GitHub devolvió cero estados y cero workflow runs para los 20 merges.
- #247–#253 dejan un Excel de seis hojas/cinco gráficas; #249 y #251 introdujeron regresiones de reparación y #250/#252 las retiraron. #253 muestra pagadas/total por calle y #254–#255 añaden iconos. La evidencia conserva una apertura correcta de #250 y un fallo de #251, pero falta validar la versión vigente #252/#253.
- #256 añade recibo PDF por movimiento. #260/#262 agregan y alinean refresco en Mis recibos. Son cambios en main sin prueba visual de producción.
- #257 (Outlook) y #258 (Gmail) fueron reemplazados por #259 (IMAP genérico). #261 elimina aprobación/rechazo manual: solo correo autenticado puede validar. #264 corrige el entorno del diagnóstico y #265 permite reenvíos del administrador configurado; la fuente confiada pasa a ser ese administrador, no la firma bancaria exterior.
- El diagnóstico real previamente documentado leyó 41 mensajes, pero no acreditó avisos autenticados ni aprobación. #266 ya corrige en main la lectura del importe en fila separada y reporta 28 pruebas sintéticas; aún falta desplegarlo y repetir el diagnóstico real.
- #263 corrige TomTom a español `es-ES`. No se consultó ni modificó Hostinger, MySQL, C3 o buzón; no se aprobaron pagos, ejecutaron migraciones ni hicieron pruebas físicas. Un merge no acredita despliegue ni funcionamiento.

### 2026-10-21

- Revisión de las 23:31: main leído en `d12ad500ac39689b1072fb48a85f1b33f66fcff0`, 131 commits después de `91a4bb3`. Se excluyó `fe7dc35475874d7a6f71a46e25a09a976143f7e2`, dedicado al estado del 20/oct.
- Se fusionaron #231–#246 y no hay PR abiertos. GitHub devolvió cero estados y cero workflow runs para los 16 merges.
- #232–#237 corrigen la superposición de cabecera/modales, conservan el menú de escritorio, unifican la X morada y fijan la posición de Modificar cuotas. #238 garantiza foto real o ilustración etiquetada y quita la flecha de Ayuda. Son cambios en main, no pruebas visuales de producción.
- El usuario reportó que el refresco inicial de #231 no funcionó. #239 amplía el gesto a páginas directas, paneles y cabecera y reporta 20/20 pruebas simuladas; aún falta despliegue y confirmación física en Android/iOS.
- La solicitud de pagos por fecha de #240 fue corregida por el usuario: #241 la reemplazó por orden en la tabla existente, #242 añadió fecha/hora y controles; #244 ocultó la columna y el contador, conservando el filtro de orden. No hubo prueba visual ni MySQL real.
- #243 implementa conciliación explícita de una tarifa especial y #245 agrega Pago anual de meses faltantes. #246 permite fijar el corte absoluto C3 y reducir una vigencia posterior para pagos manuales validados. Estas reglas requieren conciliación con AGENTS.md ($300 y avance desde fecha física) antes de uso real.
- No se consultó ni modificó Hostinger, MySQL o C3; no se ejecutaron migraciones, pagos ni pruebas físicas. Un merge no acredita despliegue ni funcionamiento.
### 2026-10-20

- Revisión de las 23:26: main leído en `91a4bb3f40211096b09be55bea24003df5c39831`, 23 commits después de `9e226f5`. Se excluyó `7f9a3e648fa48d00118870bf1a838a6f39d6b233`, dedicado al estado del 19/oct.
- Se fusionaron #220–#230. #231, que añade deslizar hacia abajo para refrescar una sección en móvil, sigue abierto y no forma parte de main. GitHub devolvió cero estados y cero workflow runs para los 11 merges y el head abierto.
- Auto-users: #221 valida credenciales antes de confirmar vivienda, #224 habilita correo individual de prueba y #229 elimina el login por teléfono. El usuario confirmó la configuración SMTP y recepción de una invitación individual; no se publica el remitente. La dirección pública y la aceptación completa siguen pendientes.
- #222 incorpora cuota configurable por vivienda y SQL manual, pero AGENTS.md todavía declara $300 como regla vigente. La discrepancia se conserva como bloqueo: no se considera autorizada la migración ni una tarifa distinta por el solo merge.
- #223 crea navegación persistente y restaura Inicio por rol; #226–#227 corrigen estilos/caché; #230 corrige scroll móvil. El usuario confirmó que el scroll ya funciona. El pull-to-refresh de #231 aún requiere merge y prueba física.
- #220/#225/#228 incorporan fotografías propias por noticia, recuperación de miniaturas de Tráfico ZMG y fondo con degradado. Las pruebas dirigidas de #225/#228 pasan; #220 añadió pruebas pero no ejecutó Node en esa entrega. Falta validación Hostinger/CSP/CDN y visual.
- No se consultó MySQL/C3 ni se ejecutaron migraciones, pagos o pruebas físicas de hardware durante esta revisión. Se conservan los pendientes e historial anterior.

### 2026-10-19

- Revisión de las 23:27: main leído en `9e226f5124688aaeeebe57850723b10fb3e12e40`, 32 commits después de `3fcff016`. Se excluyó `402de9951fa8fdd4f35638c93843f41154840a3f`, dedicado al estado del 18/oct.
- Se fusionaron #208–#219 y no hay PR abiertos. #208 unifica fechas visibles; #209–#214 mejoran historial, importes, estados y la comparación C3/MySQL sin escribir al controlador.
- #210 limita los bloqueos TAG automáticos a mantenimiento y deja Casa club condicionada por mantenimiento/extraordinarias, no por deuda previa exclusiva de club. Seis archivos de prueba pasan con simulaciones; no hubo C3 físico.
- #215–#216 migran el código a relaciones múltiples `condominos_viviendas` y retiran `direccion_id` del modelo. El usuario aportó CSV con 188 relaciones originales/copiadas y cero faltantes. Los SQL 01/02 para retirar la columna física siguen pendientes de ejecución/despliegue verificado.
- La conversación también registra que el usuario confirmó borrar 159 precuentas pendientes. Un intento posterior de `CALL mj_conciliar_padron_20261019()` devolvió error 1644 porque ya existían respaldos o una conciliación de esa ejecución; esto no certifica conteos finales ni COMMIT.
- #217–#219 añaden recibos PDF mensuales de mantenimiento, apertura manual de WhatsApp y exportación Excel. Las pruebas dirigidas pasan; quedan expectativas estructurales obsoletas y validación real en móvil/escritorio.
- GitHub devolvió cero estados y cero workflow runs para los 12 merges. Esta revisión no consultó directamente Hostinger/MySQL ni ejecutó migraciones, pagos, correos reales, operaciones C3 o pruebas físicas; las operaciones confirmadas por el usuario quedan separadas arriba.

### 2026-10-18

- Revisión de las 23:31: main leído en `3fcff016c3fbd000f9bb2c16da4ec86619cf9a12`, 30 commits después de `5aab812`. Se excluyó `cb772b3ec3388525b7a40a50bc2134e7c7f5f56a`, dedicado a esta bitácora.
- Quedaron fusionados #192 y #195–#207; no hay PR abiertos. #192 deja Auto-users por SMTP y login progresivo por teléfono integrado con sesiones/avisos actuales: 112 pruebas locales con DB/SMTP simulados, sin correo real ni despliegue.
- #195–#202 dejan Noticias locales de siete días con FreeNewsApi, búsqueda vial, prioridad local, tráfico TomTom/Google y correcciones móviles/Safari. Los comandos publicados pasan; falta conectividad desde Hostinger, credenciales reales y revisión visual física.
- #203 incorpora las tres vistas de Análisis y Casa club cobrado sin doble conteo; el universo visible de 232 sigue sin conciliar con el requisito de 231. #204 añade monitor automático de adeudos apagado por defecto; #205 restaura operaciones manuales de TAG aun con deuda. No hubo escritura C3 y continúan dos fallos históricos de `editTag`.
- #206 documenta 18 casos ZKTeco y seis hallazgos; #207 publica el manual raíz con 24 secciones y seis flujos. Son guiones/auditorías, no evidencia de despliegue ni E2E físico.
- GitHub devolvió cero estados y cero workflow runs para los 14 merges. No se consultó Hostinger/MySQL, no se ejecutaron migraciones, pagos, correo real, operaciones C3 ni pruebas físicas; se conservan las confirmaciones anteriores sin añadir novedades.

### 2026-10-17

- Revisión de las 23:33: main leído en `5aab812f944628022d5283b92794153ed3f8d593`, cinco commits después del SHA anterior. Se excluyó `a91d632`, que solo actualizó la bitácora del 16/oct.
- #193 quedó fusionado: cobranza separada de mantenimiento, cuota extraordinaria y casa club; pagos manuales por concepto; avisos de adeudo; sesión recordada opcional; autorización y vencimiento de reservas. Su SQL no se ejecutó en producción y el backend/frontend requieren el esquema nuevo.
- La emisión de extraordinarias queda bloqueada hasta conciliar el padrón elegible: la evidencia del PR contrasta 232 viviendas visibles con el requisito de 231. No se documenta ninguna exclusión automática.
- #194 quedó fusionado y mantiene las tres pestañas de Pagos en una sola fila, incluido móvil. Solo cambia CSS; su revisión visual real sigue pendiente.
- #192 continúa abierto, no está en main: propone cambiar Auto-users de WhatsApp a SMTP, login progresivo por teléfono y alertas de solicitudes. Reporta 76 pruebas locales simuladas, sin envío de correo real ni despliegue.
- Checks: GitHub devolvió cero estados y cero workflow runs para #192–#194. No se consultó Hostinger/MySQL ni se ejecutaron migraciones, pagos, correos reales, escrituras C3 o pruebas físicas.

### 2026-10-16

- Revisión de las 23:27: main leído en `b3188c74117e14fd9b36f79edfeac87ceca5981f`.
- Sin cambios verificables de producto desde `fbd6ebb7091fd114f8b4263c561536a7c156e0e4`. El único avance fue `b3188c7`, commit documental de la bitácora del 15/oct, excluido de la lista de trabajo de producto.
- No hay PR abiertos. El commit documental devolvió cero estados y cero workflow runs; no hubo nuevas pruebas automatizadas ni evidencia de despliegue.
- No se consultó Hostinger/MySQL ni se realizaron pagos, escrituras C3 o pruebas físicas. Se conservan sin cambios el resumen operativo, el historial de pruebas y todos los pendientes anteriores.

### 2026-10-15

- Revisión de las 23:28: main leído en `fbd6ebb7091fd114f8b4263c561536a7c156e0e4`, 21 commits después del punto anterior. Se excluyó `82496d8`, que solo actualizó esta bitácora. Los PR #190–#191 están fusionados y no quedaron PR abiertos.
- Pagos en Análisis: #190 coloca «Registrar pago» en una columna propia por vivienda y lo retira del modal TAGs. Reutiliza el flujo existente y no modifica backend, cálculos, DB ni C3. Falta validar visualmente escritorio/iPhone y apertura de la vivienda correcta sin efectuar un cobro.
- Último mes pagado: #191 añade filtro inclusivo Mes/Año y muestra anticipos confirmados de 2027 o posteriores aunque el período financiero consultado sea anterior. El saldo conserva su corte y no proyecta meses futuros; no toma la vigencia TAG como pago. Falta cotejo con MySQL real y navegador/Safari.
- Pruebas declaradas: #190 reporta 18 comprobaciones y #191 reporta 30, sin comandos completos publicados. GitHub devolvió cero estados y cero workflow runs para ambos merges; no se ejecutó una suite nueva sobre main.
- No se consultó Hostinger/MySQL ni se hicieron pagos, escrituras C3 o pruebas físicas. Se conservan los pendientes anteriores y no hay nueva confirmación del usuario sobre DB o hardware.

### 2026-10-14

- Revisión de las 23:32: main leído en `7ab74ebbc08e168f64f3f5f0dfb405ca34b1f0ea`, 98 commits después del punto anterior. Se excluyó `f8dad14`, que solo actualizó esta bitácora. Los PR #180–#189 están fusionados y no quedaron PR abiertos.
- Análisis financiero: #180 calcula adeudo acumulado, recargos y último mes pagado desde septiembre de 2026. #181–#184 añaden resumen/modal TAG, diagnóstico C3 de solo lectura al abrir, advertencias deuda–TAG, filtro Advertencias y ajustes móviles. Presencia en main no prueba cifras MySQL ni estado físico C3.
- Interfaz: #183–#186 alinean fichas y egresos, centran la dona y encapsulan fechas nativas de Safari. #185 documenta emulación Chromium en 320, 375, 390, 430, 440 y 700 px; Safari/iPhone y producción siguen pendientes.
- Navegación: #187 oculta Cuotas del menú y retira la tarjeta de conciliación histórica de Análisis sin borrar página, endpoint, archivo ni datos. #188 oculta las pestañas de Análisis y ordena Comunidad con Pagos primero; falta verificación visual tras despliegue.
- Inicio por rol: #189 mantiene el tablero financiero para administradores, da a Seguridad listas generales de visitas/accesos y limita a Condómino a viviendas vinculadas desde el servidor. No se probó con cuentas ni MySQL de producción; la suite completa está pendiente.
- Checks: los diez merges devolvieron cero estados y cero workflow runs. Las validaciones descritas en los PR son locales/aisladas, sin comandos completos publicados; no se repitieron. No se consultó Hostinger/MySQL ni se hicieron pagos, escrituras C3 o pruebas físicas.

### 2026-10-13

- Revisión de las 23:26: main leído en `13a3a2334053cdde223cea8fd9a6c89f766fe7c1`, 149 commits después del punto anterior. Se excluyó `de57d88`, que solo actualizó la bitácora del 12/oct. Los PR #154–#179 están fusionados y no quedaron PR abiertos.
- Inicio/Análisis: #154–#158 dejan la gráfica móvil a ancho completo con ejes y puntos táctiles no deformados; #179 coloca Consulta de viviendas inmediatamente debajo de las gráficas. Validación visual en navegador/dispositivo sigue pendiente.
- Seguridad/Dahua: #159 conecta los botones al endpoint ZKTeco existente y prepara HLS seguro; #163 añade diagnóstico. #164–#165 retiran el visor de Seguridad y reordenan cuotas/pluma. No se probó la pluma ni el NVR físicamente y el video requiere gateway externo.
- Pagos: #160–#162 publican historial administrativo 11–10 y fechas anteriores guardadas. #171 y #173–#176 incorporan registro manual de meses, conciliación HIST/referencias protegida, una entrega durable C3 por lote y cierre seguro del modal. No se consultó MySQL/C3 real ni se confirmó el caso Lirios 13.
- Auto-users: #166–#170 y #172 quedaron en main con prerregistro, aceptación, pruebas administrativas, diagnóstico de borrado y confirmaciones masivas. Requiere despliegue, migración validada y configuración real de WhatsApp; no se crearon cuentas ni se enviaron mensajes en producción.
- Padrón visible: #177 restringe Guadalajara a 707 y #178 Valle de México a 3614 en listados compartidos. Son filtros de lectura: no borran ni trasladan direcciones, cuotas, pagos o TAGs.
- Checks: los 26 merges #154–#179 devolvieron cero estados y cero workflow runs. Se conservan resultados locales documentados por cada PR, pero no hay CI de main ni pruebas nuevas de Hostinger, MySQL, WhatsApp, Dahua o C3.

- Auto-users integrado en main mediante PR #166: prerregistro por condómino con vínculo único a
  vivienda/usuario, cuenta_aceptada=false y credenciales aleatorias no entregadas.
  Creación por lotes idempotente; datos ambiguos/inactivos requieren revisión.
  Invitaciones únicas, reemplazables, con hash y caducidad; confirmación del número
  de casa, contraseña, activación transaccional y sesión hacia Inicio. Reportes,
  corrección de datos/vivienda y reenvío individual o de pendientes no aceptados.
- Auto-users requiere migración incremental (preserva cuentas existentes aceptadas),
  frontend/backend y configuración de WhatsApp Business con plantilla de 3 parámetros.
  Sin configuración no simula envíos. No se crearon usuarios ni se enviaron mensajes
  reales; MySQL/Hostinger/C3 de producción no consultados. Inicio se habilita para
  Condómino; Seguridad sigue sin Inicio y Auto-users queda exclusivo de administración.
- Validación: 56 pruebas aprobadas de flujo, HTTP local, DOM, login, permisos,
  migración/proveedor simulados y compatibilidad de registro/revocación. Sintaxis y
  diff sin errores. Revisión visual y prueba de migración/WhatsApp reales pendientes.

- Fecha anterior al pago integrada mediante PR #162: se muestran las fechas
  físicas guardadas en fecha_antes por TAG y movimiento de ese comprobante; no se
  sustituye por la vigencia actual. Sin lectura se indica No registrada; abonos sin
  avance/extraordinarios indican No aplica. Lectura tomada antes de escribir C3,
  después de validar financieramente. No se crea una captura retroactiva.
- Validación de fecha anterior: 9 pruebas de historial aprobadas, sintaxis y diff
  sin errores. Suite pagos/C3: 37 aprobadas y los dos fallos anteriores de edición
  manual/asociación. Producción no consultada; requiere frontend y backend.

- Corrección del historial integrada mediante PR #161 después de #160: periodos
  inclusivos 11–10 (fin exclusivo día 11); selector por hora de México. Meses
  aplicados destacados junto al monto, con entregas parciales/pendientes separadas
  y vista móvil sin desplazamiento horizontal. No se altera el corte de cobro
  inclusivo del día 10 ni el cálculo financiero.

- Historial administrativo de pagos integrado mediante PR #160: selector por
  fecha bancaria en periodos 10–9, tabla de todos los estados/abonos, folios,
  fecha de subida existente (`creadoEn`), monto/reportante y diario de meses.
  TAGs muestran todas las fechas registradas y última lectura; no se consulta TCP.
  API paginada, roles SUPER_ADMIN/ADMINISTRADOR en servidor y página; sin migración.
- Validación del historial: 6 pruebas nuevas y 11 de permisos aprobadas. La suite
  requerida de pagos/C3: 37 aprobadas y los dos fallos previos de edición manual.
  Sintaxis/diff sin errores. Validación visual pendiente (Chromium no disponible
  en este entorno); producción/MySQL/C3 no consultados. Requiere ambos despliegues.

- Datos bancarios de condóminos: folio, monto, fecha y hora se muestran de solo
  lectura y se llenan por OCR. Una lectura incompleta no habilita el reporte;
  se pide releer, una imagen clara o ayuda administrativa. Campos de vivienda y
  concepto conservan su condición de solo lectura.
- El servidor exige detectar los cuatro campos para roles no administrativos y
  coteja valores enviados contra su propia lectura (incluidos segundos). Administración
  conserva captura manual si falta un dato, sin contradecir valores detectados.
- Validación de este ajuste: 33 pruebas aprobadas de OCR, interfaz, campos y reportes;
  sintaxis y diff sin errores. La suite requerida de pagos/C3 conserva los dos fallos
  previamente documentados de edición manual/asociación; no se modificó esa lógica.
  No se consultó ni modificó MySQL o C3 reales. Requiere despliegue frontend y backend.

- OCR del navegador: se reprodujo que SINGLE_BLOCK omite el importe grande en un
  comprobante con bloques de tamaños distintos. Se crea el worker explícitamente y
  se configura PSM.AUTO antes de reconocer; se termina también ante un error.
- Prueba local con el comprobante aportado: el flujo runOcr llenó 300.00 y verificó
  destino. La imagen y el texto bancario no se incorporan al repositorio.
- Validación: 15 pruebas aprobadas de parser, interfaz y OCR independiente del servidor;
  sintaxis JavaScript y diff sin errores. La prueba de imagen usó Tesseract.js local;
  no acredita despliegue ni ejecución en el navegador de producción.
- Asset pagos.js versionado para renovar caché. Solo requiere desplegar frontend;
  backend, reglas financieras, MySQL y C3 no se modificaron.

**Auto-users: prueba individual**

- Se añade una cuenta ficticia por clave de prueba, limitada a viviendas identificadas como Prueba/TEST. Creación transaccional e idempotente en la misma pestaña.
- Enlace individual sin WhatsApp, con expiración, rotación y el mismo flujo público de aceptación/reportes. Cuentas de prueba excluidas de envío, incluso después de editar el teléfono.
- Validación local: 39 pruebas de Auto-users, permisos, autenticación y registro aprobadas; incluye creación concurrente, rechazo de viviendas reales, número incorrecto, corrección de reportes, aceptación única y rollback. Sin consultas/escrituras a producción ni mensajes reales. Requiere desplegar frontend y backend para probar manualmente.

**Auto-users: administración de cuentas de prueba**

- Auto-users incorpora tabla paginada de cuentas de prueba pendientes/aceptadas, consulta de datos y fechas, edición de perfil y vivienda de pruebas, y borrado confirmado del conjunto ficticio. Conserva viviendas e historial externo; validación de marca/rol en servidor, transacción y bloqueo por referencias.
- Editar mantiene aceptación/contraseña/rol, actualiza condómino y vínculo, e invalida enlaces y sesiones anteriores. No incluye cuentas manuales sin marca de prueba.
- Validación local: 43 pruebas aprobadas de Auto-users, interfaz administrativa, autenticación, permisos y registro; incluye rechazo de cuentas reales, edición aceptada, cancelación/confirmación de borrado y rollback. Sin cambios de DB de producción ni mensajes reales. Requiere despliegue de frontend/backend.

**Auto-users: borrado sin respuesta visible**

- El usuario reportó que Borrar no eliminaba y no mostraba mensaje. El flujo anterior salía silenciosamente al cancelar/suprimir la confirmación nativa; no se verificó la causa concreta en su navegador/DB.
- Se sustituye confirmación nativa por dialog de la página, con ID, cancelación explícita, estado de solicitud y errores persistentes; límite de espera de 45 segundos sin reintento automático. Se distingue DELETE completado de fallo posterior refrescando la tabla y se corrige el cursor de botones deshabilitados por estado.
- Validación local: 43 pruebas aprobadas; UI prueba cancelación, rechazo 409, respuesta HTML 404, timeout simulado, recuperación de botones y borrado confirmado. Sin cambios en DB de producción ni relajación de validaciones de borrado. Requiere actualizar frontend; el servidor sigue comprobando la marca y referencias de prueba.

**Auto-users: error de servidor al borrar prueba**

- Captura del usuario muestra panel de borrado de cuenta #8 y respuesta genérica de operación fallida. Confirma que el nuevo panel funciona y la petición obtiene un rechazo del backend; no revela la excepción SQL concreta.
- Se corrige consulta de dependencias: antes seleccionaba modelos completos y asumía todas las tablas/columnas. Ahora comprueba esquema físico y proyecta solo referencias disponibles, omite módulos físicamente ausentes y mantiene bloqueo por historial/FK. Errores administrativos muestran tabla/código seguro, sin SQL ni datos privados.
- Validación local: 45 pruebas aprobadas, incluidas tablas opcionales ausentes, campos heredados, consulta mínima, rollback y diagnóstico HTTP sanitizado. Sin acceso a DB de producción; la causa específica allí requiere confirmar tras desplegar backend o revisar el código de error.

**Auto-users: confirmación antes de acciones masivas**

- Crear usuarios y Mandar invitación requieren panel Sí/No antes de empezar el flujo por lotes. No/Escape no ejecuta solicitudes masivas y Sí se consume una vez para evitar repetir por clics sucesivos. No cambia los botones de pruebas ni el envío individual.
- Validación local: 45 pruebas aprobadas; interfaz comprueba ausencia de solicitudes antes de Sí y al cancelar, selección de la operación correcta, confirmación única y creación de prueba sin panel masivo. Sin creación de cuentas ni mensajes reales en producción. Requiere actualizar frontend.

### 2026-10-12

- Main quedó en `3d25888592a4a2996d7fca70edb66a95b6efbf7a`, 45 commits por delante del SHA revisado el día anterior. Se excluyó `05aab7c`, que solo actualizó esta bitácora.
- PR #143–#147 fusionados: conectan cuotas históricas, egresos, ingresos manuales y saldo inicial al dashboard/Análisis, con protección contra doble conteo. Requieren comprobar tablas, asientos, API y cifras en el MySQL realmente usado por producción; el merge no confirma esos datos ni el despliegue.
- PR #148–#149 y #152–#153 fusionados: gradientes, filtros, tooltips, detalle mensual, tarjeta Agenda y rediseño de la gráfica financiera para móvil. La validación visual y la ejecución de las pruebas UI en un checkout completo siguen pendientes.
- PR #151 fusionado: el porcentaje de viviendas pagadas usa el padrón documentado para Atotonilco, Guadalajara y Valle de México, excluye Prueba y deduplica el indicador sin borrar ni trasladar cuotas, pagos o direcciones. Falta cotejo con nombres/números reales de producción.
- PR #142 fue cerrado sin merge. PR #150 permanece abierto; sus seis líneas de ajuste no están en main.
- GitHub no acreditó estados ni workflow runs para #143–#147, #149 y #151–#153. #148 devolvió cero runs y un error transitorio al consultar el estado combinado. No se ejecutaron pruebas nuevas contra Hostinger, MySQL real o C3 en esta revisión.

- OCR del monto: el lector de navegador/servidor solo toma valores monetarios
  asociados a Monto/Importe/Total; no usa terminaciones de cuenta ni atraviesa
  secciones Destino/Origen/Folio/Fecha. Si la lectura es ambigua, deja el importe
  vacío para completarlo. La validación independiente del servidor se conserva.
  Se cambia la versión del asset en pagos.html para actualizar el lector en caché.
  Pruebas: parser en ambos entornos, llenado del formulario y OCR sintético del servidor.
  No se consultaron ni modificaron comprobantes, DB o C3 de producción.

- Pagos: se admiten abonos parciales positivos que cubran recargos pendientes. El caso
  $300 depositados después del corte aplica $50 al recargo y conserva $250 netos;
  tras validar, un complemento de $50 en Mantenimiento completa un mes sin repetir
  el recargo del corte. Se mantiene la revisión administrativa y el bloqueo de otro
  reporte mientras el anterior esté pendiente. Otro corte vencido puede agregar recargo.
- Formulario: acepta el abono, muestra saldo estimado/faltante y explica cómo subir
  el complemento con su propio folio. Sin meses completos no se prepara una escritura
  C3. No requiere cambios de esquema para este flujo. Despliegue y prueba real pendientes.
- Validación local de abonos: 41 pruebas aprobadas en pagos-pruebas, pagos-acceso-c3,
  recargos-mantenimiento y recargos-ui. La suite ampliada conserva los dos fallos ya
  documentados de edición manual/asociación en zkteco-vigencias. SQL/TCP simulados;
  no se consultaron ni modificaron C3, MySQL o Hostinger de producción.

- Navegación del rol SEGURIDAD: únicamente el grupo Seguridad, con Conmutador,
  Seguridad, Visitas, Mapa y Reportes. Mapa y Reportes se trasladan a ese grupo para
  todos los roles. El login de guardia entra directamente en seguridad.html.
- Inicio y Mis viviendas quedan denegados en la política del navegador y en las API
  dashboard/viviendas. Mi cuenta permanece accesible. Se retira el selector de vivienda
  del guardia y se ignora su contexto de vivienda heredado en autenticación.
- Residentes/ZKTeco conservan permisos operativos requeridos por el centro de Seguridad;
  no aparecen en el menú del guardia. Conexión conserva su API interna, sin página pública.
- Validación local: 23 pruebas aprobadas de permisos, autenticación, navegación/login,
  interfaz unificada y rutas de viviendas; git diff --check sin errores. Son simulaciones,
  no pruebas con cuentas reales ni confirmación de despliegue de frontend/backend.


### 2026-10-11

- Main avanzó desde `8ec5019` hasta `ebed7ff`; se fusionaron los PR #133–#141. Se excluyó
  `e987281`, que solo actualizó esta bitácora, de la lista de trabajo de producto.
- #133–#139: nueva agrupación/orden del menú y rediseño responsive compacto; KPIs
  horizontales, Directorio recuperado y página `conexion.html` retirada. El endpoint interno
  de estado usado por Seguridad no fue eliminado. Falta validación visual y de despliegue.
- #140: incorporó consulta autenticada de cuotas por vivienda para Seguridad, mejoras móviles
  y una integración Google Sheets de solo lectura con staging aislado. Sheets queda deshabilitado
  por defecto y la migración es manual; no se confirmó configuración ni ejecución en producción.
- #141: reordenó Seguridad para colocar Cuotas antes de Comunicación directa y alineó fichas
  móviles de Análisis. Solo cambió frontend/pruebas; no acredita operaciones de pagos o C3.
- GitHub no devolvió check-runs ni estados de commit para los heads de #133–#141; cero PR abiertos.
- Ejecución local de seis archivos de pruebas relevantes: 26 aprobadas y 3 fallidas. Los fallos
  corresponden a expectativas de cache busting antiguas que no reconocen las versiones finales
  de assets tras PR posteriores; deben corregirse o explicarse antes de declarar la suite verde.
- No se consultó ni modificó producción, Hostinger, Google Sheets, DB o C3; no se realizaron
  pagos, escrituras de TAG ni pruebas físicas. Se conservan pendientes y confirmaciones anteriores.

### 2026-10-10

- OCR: se conservaron las reglas de revisión independiente y confirmación administrativa.
  La lectura de notificaciones bancarias se discutió como propuesta, sin implemen
