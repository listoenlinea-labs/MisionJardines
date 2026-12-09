'use strict';
const {calcularAdeudoVivienda}=require('./adeudo-vivienda-analisis.service');
// Día 10 inclusive. La deuda del mes en curso solo vence el día 11.
// La fecha de entrada es el día calendario de America/Mexico_City.
function adeudoVencido(cuotas,hoy,tarifa,exencionesRecargo=[],actual=null){
 const [anio,mes,dia]=hoy.split('-').map(Number);
 if(dia>10)return actual||calcularAdeudoVivienda(cuotas,{anio,mes,hoy,tarifa,exencionesRecargo});
 const corteVencido=new Date(Date.UTC(anio,mes-1,0)).toISOString().slice(0,10);
 return calcularAdeudoVivienda(cuotas,{
  anio:Number(corteVencido.slice(0,4)),mes:Number(corteVencido.slice(5,7)),
  hoy:corteVencido,tarifa,exencionesRecargo
 });
}
module.exports={adeudoVencido};
