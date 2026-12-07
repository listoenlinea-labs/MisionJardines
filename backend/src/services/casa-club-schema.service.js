const ReservaCasaClub=require('../models/ReservaCasaClub');
const TarifaCasaClub=require('../models/TarifaCasaClub');
const TarjetaRoja=require('../models/TarjetaRojaCasaClub');
const Sancion=require('../models/SancionCasaClub');
const ConfigRojas=require('../models/ConfiguracionTarjetasRojas');
async function asegurarCasaClub(){
 await ReservaCasaClub.sync();
 // La homologación única respalda importes anteriores y aplica la tarifa aprobada.
 await TarifaCasaClub.sync();
 await TarjetaRoja.sync();
 await Sancion.sync();
 await ConfigRojas.sync();
 await ConfigRojas.findOrCreate({where:{id:1},defaults:{id:1,aniosBloqueo:1}});
 await TarifaCasaClub.findOrCreate({where:{id:1},defaults:{id:1,cuotaRecuperacion:1000,depositoGarantia:700,limpieza:300}});
 const db=require('../config/database');
 const {DataTypes}=require('sequelize');
 const qi=db.getQueryInterface(),cols=await qi.describeTable('reservas_casa_club');
 if(!cols.fecha_limite_pago)await qi.addColumn('reservas_casa_club','fecha_limite_pago',{type:DataTypes.DATEONLY,allowNull:true});
 if(!cols.recordatorio_pago_enviado_en)await qi.addColumn('reservas_casa_club','recordatorio_pago_enviado_en',{type:DataTypes.DATE,allowNull:true});
 if(!cols.aviso_estado_pendiente)await qi.addColumn('reservas_casa_club','aviso_estado_pendiente',{type:DataTypes.STRING(16),allowNull:true});
 if(!cols.aviso_estado_motivo)await qi.addColumn('reservas_casa_club','aviso_estado_motivo',{type:DataTypes.STRING(220),allowNull:true});
 if(!cols.aviso_estado_enviado_en)await qi.addColumn('reservas_casa_club','aviso_estado_enviado_en',{type:DataTypes.DATE,allowNull:true});
 if(!cols.reglamento_version)await qi.addColumn('reservas_casa_club','reglamento_version',{type:DataTypes.STRING(60),allowNull:true});
 if(!cols.reglamento_aceptado_en)await qi.addColumn('reservas_casa_club','reglamento_aceptado_en',{type:DataTypes.DATE,allowNull:true});
 if(!cols.token_pago_publico_hash)await qi.addColumn('reservas_casa_club','token_pago_publico_hash',{type:DataTypes.STRING(64),allowNull:true,unique:true});
 if(cols.usuario_id?.allowNull===false)await qi.changeColumn('reservas_casa_club','usuario_id',{type:DataTypes.BIGINT.UNSIGNED,allowNull:true});
 await require('./casa-club-homologar-importes.service').homologar();
}
module.exports={asegurarCasaClub};
