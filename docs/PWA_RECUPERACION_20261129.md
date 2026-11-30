# Recuperación del arranque PWA — 29 noviembre 2026

El shell mostraba solo una barra de 3 px y ocultaba los iframes. El timeout de autorización se iniciaba únicamente después de recibir load/READY; una carga sin eventos podía quedar indefinida.

Cambios: pantalla inicial visible, altura 100vh de respaldo, watchdog del shell independiente (65 s), plazo de iframe de 18 s desde antes de asignar src, cancelación de callbacks obsoletos, reintento automático único solo para rutas simples de caché durante el arranque, recuperación de espera tras suspensión, enlace directo real sujeto a la política de roles y alternativa de login. Versiones nuevas de CSS/JS y parámetro de actualización para reintentos. No se borra almacenamiento de sesión ni se recargan automáticamente formularios o módulos sensibles. Sin cambios de backend, SQL, pagos, C3 ni telefonía.

Prueba focalizada: node --test tests/app-boot-recovery.test.cjs.
Pendiente de verificación real en iOS instalado y Safari/Chrome: iniciar con sesión válida y vencida, sin red y al volver de segundo plano, comprobar que no hay pantalla blanca, reintentar y abrir ruta directa; comprobar roles y navegación rápida. No se ha reproducido todavía el incidente en un iPhone real.
