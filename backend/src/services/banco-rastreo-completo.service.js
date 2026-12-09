'use strict';
// La imagen no es la acreditación. Para mantenimiento, un aviso recibido
// con rastreo SPEI completo, destino oficial, titular e importe exactos
// permite recuperar una lectura inconclusa sin falsificar el resultado OCR.
const {validarDia,mexico}=require('./fecha-operativa-spei.service');
const oficial=require('./pagos-cuenta-oficial.service');
const ids=require('./identificadores-bancarios.service');
const clave=v=>{
 const s=String(v||'').trim().toUpperCase();
 return /^CP[O0]\d{10,17}$/.test(s)?'CPO'+s.slice(3):'';
};
function elegible(p){
 return p?.tipoPago==='MANTENIMIENTO'&&Boolean(clave(p.folioOperacion));
}
function fechaCompatible(p,a){
 const f=String(p.fechaOperacion||'').slice(0,10);
 if(!validarDia(f)||!validarDia(a.fecha))return false;
 if(f===a.fecha)return true;
 // Variante observada: reporte en la noche del día anterior, aviso con
 // fecha siguiente y misma hora aproximada. No usar medianoche de relleno.
 // Exigir fecha de carga real del sistema y margen de 15 min alrededor
 // del minuto de operación informado por el aviso.
 const diferencia=(Date.parse(a.fecha+'T00:00:00Z')-Date.parse(f+'T00:00:00Z'))/86400000;
 if(diferencia!==1||!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(a.hora||''))||a.hora<'18:00'||!p.creadoEn)return false;
 const stamp=new Date(p.creadoEn);if(!Number.isFinite(stamp.getTime()))return false;
 const local=mexico(stamp);
 const min=h=>Number(h.slice(0,2))*60+Number(h.slice(3,5));
 return local.fecha===f&&Math.abs(min(local.hora)-min(a.hora))<=15;
}
function evaluar(p,a,config=process.env){
 if(!elegible(p))return {ok:false,checks:{}};
 const capturada=clave(p?.folioOperacion),notificada=clave(a?.tracking);
 const typed=ids.identificadoresPago(p||{});
 const declarada=typed.claveRastreo;
 const contradiccion=Boolean(declarada&&declarada!==capturada&&clave(declarada)!==capturada&&declarada!==capturada.slice(3));
 const cuenta=String(a?.cuenta||'');
 const destino=a?.estadoDestino==='COINCIDE'&&/^\d{3,4}$/.test(cuenta)&&oficial.obtener(config).destinosUltimos4.some(s=>s.endsWith(cuenta));
 const importe=Number(p?.monto)>0&&Number.isFinite(a?.monto)&&Math.round(Number(p.monto)*100)===Math.round(a.monto*100);
 const checks={identificador:Boolean(capturada&&capturada===notificada&&!contradiccion),
  importe,fecha:fechaCompatible(p||{},a||{}),destino:Boolean(destino&&a?.titularDestinoCoincide===true&&!a?.titularDestinoDistinto)};
 const ok=elegible(p)&&Boolean(a?.autorizado&&a?.reciente&&a?.id)&&Object.values(checks).every(Boolean);
 return {ok,checks};
}
function variantes(v){
 const c=clave(v);return c?[c,'CP0'+c.slice(3),c.slice(3)]:[];
}
module.exports={clave,elegible,evaluar,fechaCompatible,variantes};
