# Notificaciones push de Avisos y Calendario

Notificaciones del sistema (pantalla bloqueada y centro de notificaciones), incluso con la app cerrada, para dispositivos compatibles suscritos. Cada publicación oficial de Aviso y alta de evento comunitario en Calendario encola una notificación para las instalaciones registradas; no se envía por editar, eliminar, consultar ni por eventos recurrentes generados solo en el cliente. La notificación abre la sección correspondiente. No incluye datos de pagos, viviendas ni comprobantes. El usuario puede desactivar y el cierre de sesión intenta retirar la suscripción. El sistema operativo decide la presentación, sonidos, concentración y entrega.

## Activación en Hostinger
Desde backend, generar una única pareja estable con `node scripts/generar-claves-push.js`. Guardarla en variables del entorno **privado** del backend:
- MJ_PUSH_ENABLED=true
- MJ_PUSH_PUBLIC_KEY=<clave pública>
- MJ_PUSH_PRIVATE_KEY=<clave privada>
- MJ_PUSH_SUBJECT=mailto:soluciones@listoenlinea.com

No publicar la clave privada ni regenerar en cada despliegue. Si se rota, los dispositivos deben renovar la suscripción. El arranque crea dos tablas aditivas (mj_push_dispositivos y mj_push_entregas); requiere permisos CREATE y conectividad HTTPS saliente a los proveedores permitidos. Si falla configuración/esquema, no se impide iniciar el servidor. Publicaciones funcionan sin push; la cola se escribe después de guardar, por lo que un fallo SQL en ese momento puede perder la notificación sin perder la publicación. Los envíos pendientes se reintentan hasta seis veces o 24 h; una respuesta ambigua puede causar duplicado, mitigado con tag por evento. No se añaden paquetes npm ni se modifica package-lock. Transporte usa crypto/fetch estándar de Node (RFC 8291/8292). Verificar interoperabilidad real antes de activar globalmente.

Desplegar backend y GitHub Pages. En iPhone/iPad (iOS 16.4+), abrir la app instalada en pantalla de inicio y tocar Activar notificaciones. En Android compatible, abrir la PWA y autorizar. Se muestra una tarjeta de activación y un acceso Notificaciones en el menú. La autorización del sistema no se puede imponer. Los dispositivos que no han vuelto a abrir la app tras el despliegue o no han aceptado no reciben push.

## Aceptación
1. En entorno de ensayo, activar en un iPhone y Android, con usuarios distintos; confirmar que el backend registró las instalaciones sin imprimir sus claves.
2. Publicar un aviso y crear un evento como administrador: comprobar pantalla bloqueada, app cerrada, título, navegación al pulsar, y que una edición no notifica.
3. Desactivar y cerrar sesión: comprobar que no llegan nuevas notificaciones; probar múltiples dispositivos, permiso denegado, usuario suspendido y suscripción expirada.
4. Confirmar que publicación sigue funcionando al deshabilitar MJ_PUSH_ENABLED y que no se exponen datos privados. Revisar CI y hardware; no se ha enviado ninguna notificación real en este PR.

La excepción de mantenimiento de diciembre y la facultad administrativa de habilitar TAGs son independientes de esta función.
