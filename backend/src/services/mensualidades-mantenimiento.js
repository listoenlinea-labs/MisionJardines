const { centavos, fechaMexico } = require('./vigencia-calculo');
const { fechaReal } = require('./pago-acceso-calculo');
const {vencido}=require('./corte-mantenimiento.service');
const INICIO = '2026-10-01', BASE = 300, RECARGO = 50, MAX_MESES = 36;
function validarOperacion(value, hoy = fechaMexico()) {
  let fecha;
  try { fecha = fechaReal(value); } catch (_) { throw Object.assign(new Error('Fecha del depósito inválida'), { status: 400 }); }
  if (fecha < INICIO || fecha > hoy) throw Object.assign(new Error('Selecciona una fecha desde octubre de 2026, no futura'), { status: 400 });
  return fecha;
}
function cortesVencidos(fechaFinal, fechaOperacion) {
  fechaReal(fechaFinal); fechaReal(fechaOperacion);
  // Mantener la clave histórica de recargo en día 10; evaluar el límite efectivo.
  if (!vencido(fechaFinal.slice(0,7),fechaOperacion)) return [];
  let month = Number(fechaFinal.slice(0,4)) * 12 + Number(fechaFinal.slice(5,7)) - 1;
  const last = Number(fechaOperacion.slice(0,4)) * 12 + Number(fechaOperacion.slice(5,7)) - 1;
  const result = [];
  for (; month <= last; month++) {
    const corte = String(Math.floor(month / 12)).padStart(4,'0') + '-' + String(month % 12 + 1).padStart(2,'0') + '-10';
    if (vencido(corte.slice(0,7),fechaOperacion)) result.push(corte);
  }
  return result;
}
function cotizar(fechaOperacion, monto, { hoy = fechaMexico(), fechaFinal, cortesPagados = [], saldoParcial = 0, tarifa = BASE } = {}) {
  if (!Number.isInteger(tarifa) || tarifa < 1 || tarifa > 10000) throw Object.assign(new Error('Tarifa mensual no válida'), {status:400});
  const fecha = validarOperacion(fechaOperacion, hoy);
  const pagados = new Set(cortesPagados);
  const cortes = cortesVencidos(fechaFinal, fecha).filter(c => !pagados.has(c));
  const recargo = cortes.length * RECARGO, amount = centavos(monto), saldo = centavos(saldoParcial);
  const principal = amount - recargo * 100;
  // A confirmed partial deposit retains its principal without buying a month.
  // Recargos must be covered in full so their per-cutoff ledger stays unambiguous.
  if (amount <= 0 || principal < 0)
    throw Object.assign(new Error('El importe debe ser mayor que cero y cubrir los recargos pendientes de $' + recargo.toFixed(2)), { status: 400 });
  const meses = Math.floor((principal + saldo) / (tarifa * 100));
  if (meses > MAX_MESES) throw Object.assign(new Error('Registra como máximo 36 mensualidades por movimiento'), { status: 400 });
  return { base: tarifa, recargo, total: amount / 100, principal: principal / 100, meses,
    cortesRecargo: cortes, fechaFinalC3: fechaFinal, saldoParcial: ((principal + saldo) % (tarifa * 100)) / 100,
    faltante: Math.max(0, tarifa * 100 - principal - saldo) / 100,
    abonoParcial: meses === 0, tardio: cortes.length > 0 };
}
module.exports = { INICIO, BASE, RECARGO, MAX_MESES, validarOperacion, cortesVencidos, cotizar };
