'use strict';
require('dotenv').config();
const aplicar=process.argv.includes('--aplicar');
if(process.argv.slice(2).some(x=>x!=='--aplicar'))throw new Error('Argumento inválido');
const {ejecutar}=require('../src/services/prorroga-tags-diciembre-2026.service');
(async()=>{
 try{
  const resumen=await ejecutar({aplicar});
  console.log(JSON.stringify(resumen));
  if(resumen.errores)process.exitCode=1;
 }catch(e){console.error(e.message);process.exitCode=1;}
 finally{try{await require('../src/config/database').close();}catch{}}
})();
