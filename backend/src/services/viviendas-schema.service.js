const db=require('../config/database');
const {UsuarioCasa,InvitacionCasa,HistorialVinculo}=require('../models');
async function asegurarViviendas(){
 const qi=db.getQueryInterface();
 const cols=await qi.describeTable('direcciones');
 const {DataTypes}=require('sequelize');
 for(const [name,type] of [['inquilino_nombre',DataTypes.STRING(150)],['inquilino_telefono',DataTypes.STRING(25)],['inquilino_correo',DataTypes.STRING(150)],['destinatario_recibo',DataTypes.STRING(12)]]){
   if(!cols[name]){try{await qi.addColumn('direcciones',name,{type,allowNull:true});}catch(error){if(error.original?.code!=='ER_DUP_FIELDNAME')throw error;}}
 }
 await UsuarioCasa.sync(); await InvitacionCasa.sync(); await HistorialVinculo.sync();
 // Unique membership rows preserve revocations across restarts. Never reactivate here.
 await db.query(`INSERT IGNORE INTO usuarios_casas
 (usuario_id,casa_id,tipo,activo,vinculado_en)
 SELECT id,casa_id,'MIEMBRO',1,NOW() FROM usuarios WHERE casa_id IS NOT NULL`);
}
module.exports={asegurarViviendas};
