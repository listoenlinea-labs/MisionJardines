'use strict';
// Las claves de cortes y referencias históricas conservan el día 10.
// Solo el vencimiento efectivo del período diciembre 2026 se prorroga.
function fechaLimite(periodo){return periodo+(periodo==='2026-12'?'-11':'-10');}
function vencido(periodo,hoy){return hoy>fechaLimite(periodo);}
function vigenciaEfectiva(fecha){return fecha==='2026-12-10'?'2026-12-11':fecha;}
module.exports={fechaLimite,vencido,vigenciaEfectiva};
