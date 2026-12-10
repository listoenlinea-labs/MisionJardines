'use strict';
const {calcularAdeudoVivienda}=require('./adeudo-vivienda-analisis.service');
const {vencido}=require('./corte-mantenimiento.service');
// Día 10 inclusive, excepto diciembre 2026 (día 11 inclusive).
// La fecha de entrada es el día calendario de America/Mexico_City.
function adeudoVencido(cuotas,hoy,tarifa,exencionesRecargo=[],actual=null){
 const [anio,mes]=hoy.split('-').map(Number);
 if(vencido(hoy.slice(0,7),hoy))return actual||calcularAdeudoVivienda(cuotas,{anio,mes,hoy,tarifa,exencionesRecargo});
 const corteVencido=new Date(Date.UTC(anio,mes-1,0)).toISOString().slice(0,10);
 return calcularAdeudoVivienda(cuotas,{
  anio:Number(corteVencido.slice(0,4)),mes:Number(corteVencido.slice(5,7)),
  hoy:corteVencido,tarifa,exencionesRecargo
 });
}
module.exports={adeudoVencido};
