'use strict';
// Only an additive nullable column. If Hostinger refuses ALTER, calendar remains usable.
let ready=false;
async function asegurarIconosCalendario(qi,DataTypes){
 ready=false;
 const columns=await qi.describeTable('calendario');
 if(!columns.icono){
  try{await qi.addColumn('calendario','icono',{type:DataTypes.STRING(24),allowNull:true});}
  catch(error){if(!(await qi.describeTable('calendario')).icono)throw error;}
 }
 ready=true;
}
const iconosDisponibles=()=>ready;
module.exports={asegurarIconosCalendario,iconosDisponibles};
