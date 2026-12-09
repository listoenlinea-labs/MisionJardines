'use strict';
const { Casa, Cuota } = require('../models');
const { filtrarViviendasVisibles } = require('../services/viviendas-visibles.service');
const { calcularAdeudoVivienda } = require('../services/adeudo-vivienda-analisis.service');
const { tarifaParaCasa } = require('../services/tarifa-mantenimiento.service');
const { fechaMexico } = require('../services/vigencia-calculo');
// El corte de Seguridad es distinto del cumplimiento mensual de Finanzas.
const MESES = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
const numeric = (a,b) => String(a).localeCompare(String(b),'es-MX',{numeric:true,sensitivity:'base'});
function resumenVivienda(casa, registros, fecha=new Date()) {
  const hoy = fechaMexico(fecha);
  const anio = Number(hoy.slice(0,4));
  const mes = Number(hoy.slice(5,7));
  const dia=Number(hoy.slice(8,10));

  // La misma fuente de deuda que usa Análisis de cuotas y Pagos.
  // No se decide morosidad por una cuota histórica aislada ni por el C3.
  const adeudo = calcularAdeudoVivienda(registros,{
    anio,mes,hoy,tarifa:tarifaParaCasa(casa),
    exencionesRecargo:casa.exencionesRecargo||[]
  });
  // Hasta el día 10 inclusive solamente las mensualidades anteriores
  // están vencidas. Usar el corte previo evita que un abono del mes actual
  // oculte una deuda anterior. No tocar el cálculo de Análisis de cuotas.
  const corteVencido=dia<=10?new Date(Date.UTC(anio,mes-1,0)).toISOString().slice(0,10):hoy;
  const vencido=dia<=10?calcularAdeudoVivienda(registros,{
    anio:Number(corteVencido.slice(0,4)),mes:Number(corteVencido.slice(5,7)),hoy:corteVencido,
    tarifa:tarifaParaCasa(casa),exencionesRecargo:casa.exencionesRecargo||[]
  }):adeudo;
  const estado=Number(vencido.saldoPendiente)>0?'DEUDOR':'AL_CORRIENTE';

  let fechaUltima=null;
  for(const cuota of registros){
    if(!['PAGADO','PAGO_PARCIAL'].includes(String(cuota.estatusPago).toUpperCase()) ||
       Number(cuota.montoPagado)<=0 || !cuota.fechaPago)continue;
    const fp=new Date(cuota.fechaPago);
    if(!Number.isNaN(fp.getTime()) && (!fechaUltima || fp>fechaUltima))fechaUltima=fp;
  }
  const ultimo=adeudo.ultimoMesPagado;
  return {
    casaId:Number(casa.id),
    calle:String(casa.calleCorrecta||casa.calle||''),
    numero:String(casa.numero||''),
    estado,
    ultimaFechaPago:fechaUltima?fechaUltima.toISOString().slice(0,10):null,
    ultimoMesPagado:ultimo?ultimo.mes+' '+ultimo.anio:null
  };
}
async function consultar(req,res) {
  try {
    const paginaSolicitada=Math.max(1,Math.min(10000,Number.parseInt(req.query.pagina,10)||1));
    // El cliente elige únicamente 3 (móvil) o 10 (escritorio), sin valores arbitrarios.
    const limite=Number(req.query.limite)===3?3:10;
    const calle=String(req.query.calle||'').trim().toLocaleLowerCase('es-MX').slice(0,100);
    const numero=String(req.query.numero||'').trim().slice(0,20);
    const estado=String(req.query.estado||'').trim();
    if(estado&&!['AL_CORRIENTE','DEUDOR','SIN_DATOS'].includes(estado))return res.status(400).json({ok:false,message:'Estado inválido'});
    const [casas,cuotas]=await Promise.all([
      Casa.findAll({attributes:['id','calle','calleCorrecta','numero','cuotaPorCobrar','exencionesRecargo']}),
      Cuota.findAll({attributes:['casaId','anio','mes','estatusPago','fechaPago','montoPagado','montoCuota','recargo','recargoPagado','saldoPendiente','origenImportacion']})
    ]);
    const agrupadas=new Map();
    for(const cuota of cuotas){const key=String(cuota.casaId);if(!agrupadas.has(key))agrupadas.set(key,[]);agrupadas.get(key).push(cuota);}
    const rows=filtrarViviendasVisibles(casas).map(c=>resumenVivienda(c,agrupadas.get(String(c.id))||[]))
      .filter(c=>(!calle||c.calle.toLocaleLowerCase('es-MX').includes(calle))&&
        (!numero||c.numero.includes(numero))&&(!estado||c.estado===estado))
      .sort((a,b)=>numeric(a.calle,b.calle)||numeric(a.numero,b.numero));
    // El selector usa una única respuesta del padrón visible, sin datos personales.
    // Seguridad no necesita fechas ni meses pagados; se mantienen para administración.
    const viviendas=req.usuario?.rol==='SEGURIDAD'
      ? rows.map(({casaId,calle,numero,estado})=>({casaId,calle,numero,estado}))
      : rows;
    const paginas=Math.max(1,Math.ceil(rows.length/limite));
    const pagina=Math.min(paginaSolicitada,paginas);
    res.setHeader('Cache-Control','private, no-store');
    res.json({ok:true,periodo:new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',month:'long',year:'numeric'}).format(new Date()),
      total:rows.length,pagina,paginas,limite,
      viviendas:req.query.vista==='selector'?viviendas:viviendas.slice((pagina-1)*limite,pagina*limite)});
  }catch(e){console.error('[seguridad-cuotas]',e);res.status(503).json({ok:false,message:'No fue posible consultar el estado de cuotas'});}
}
module.exports={consultar,resumenVivienda};
