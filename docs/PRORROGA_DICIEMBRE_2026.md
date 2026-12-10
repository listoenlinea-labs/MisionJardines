# Prórroga única de mantenimiento — diciembre 2026

- 10 y 11 de diciembre: tarifa de la vivienda, sin recargo nuevo por diciembre ni morosidad de diciembre. A las 00:00 del 12, hora America/Mexico_City, vuelve a ser exigible y aplica el recargo habitual de $50 si corresponde.
- No cambia ningún otro período ni se eliminan adeudos previos, exenciones o bloqueos manuales. Enero 2027 vence el 10 inclusive.
- Se mantienen las claves contables del día 10 para no duplicar recargos ni invalidar referencias. La entrega nueva de vigencia nominal 10/dic al C3 utiliza 11/dic. Los TAGs existentes tienen EndTime físico persistido: fusionar el PR no los actualiza por sí solo.

## Operación requerida antes de finalizar el 10/dic
Desplegar backend y frontend, confirmar que los tests pasan, verificar hora del C3 y credenciales/infraestructura en el entorno autorizado. Desde backend, con sus dependencias y entorno real configurados, ejecutar primero:

```sh
node scripts/prorroga-tags-diciembre-2026.js
```

La simulación lee el padrón oficial, cuotas y C3; no escribe. Revisar los omitidos (incluye pagos en tránsito, fechas distintas, tarjetas sin permiso o PIN no coincidente). Solo después de validar los elegibles, y sin cambios concurrentes desde ZKAccess, ejecutar:

```sh
node scripts/prorroga-tags-diciembre-2026.js --aplicar
```

Exige ZKTECO_DRY_RUN=false y fecha local 10 u 11/dic. Solo extiende TAGs activos y vinculados al padrón, con último corte financiero nominal 10/dic y EndTime físico exactamente 10/dic. No habilita permisos, no cambia StartTime, no toca pagos. El escritor existente verifica EndTime y autorizaciones; se actualiza el espejo SQL tras la lectura. Repetir simulación y verificar los resultados en el equipo; un fallo parcial requiere conciliación, nunca forzar fechas. Si el TAG ya fue extendido no se vuelve a escribir. El monitor de deuda usa la nueva fecha si está habilitado; la expiración física depende de que C3 confirme EndTime. Los intentos preparados antes del despliegue deben reconciliarse antes de la operación.

El administrador conserva la acción manual Habilitar TAG aunque exista deuda; no se agrega ningún veto ni exención permanente. Si el monitor de bloqueo por deuda está habilitado, puede volver a bloquear en el siguiente barrido (comportamiento preexistente). La prórroga no reactiva por sí sola.

No se ejecutaron escrituras ni pruebas sobre el controlador o MySQL de producción desde el PR. La fecha nominal de referencias/recibos se conserva intencionadamente.
