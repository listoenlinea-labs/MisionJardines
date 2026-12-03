const test=require('node:test'),assert=require('node:assert/strict');
const {parse}=require('../../docs/assets/js/conmutador-contactos-formato');
test('comas, espacios, saltos y prefijos mantienen el orden exacto',()=>{assert.deepEqual(parse('3312345678,  3398765432, +52 (33) 1111-2222,\n 5213333334444'),['3312345678','3398765432','3311112222','3333334444']);assert.deepEqual(parse('3312345678,\n  , 3398765432, '),['3312345678','3398765432']);assert.deepEqual(parse('  '),['']);});
test('rechaza quinto contacto, duplicados y entradas que no sean teléfonos',()=>{assert.throws(()=>parse('3311111111,3322222222,3333333333,3344444444,3355555555'),/máximo 4/);assert.throws(()=>parse('3312345678, +523312345678'),/repitas/);assert.throws(()=>parse('3312345678, hola'),/Opción 2/);assert.throws(()=>parse('3312345678 3398765432'),/Opción 1/);});

const {resumen}=require('../../docs/assets/js/conmutador-contactos-formato');
test('resumen muestra principal y cantidad adicional sin reordenar ni modificar contactos',()=>{
 const phones=['3311111111','3322222222','3333333333','3344444444'];
 for(let n=0;n<=4;n++)assert.deepEqual(resumen(phones.slice(0,n)),{principal:n?phones[0]:'',adicionales:Math.max(0,n-1)});
 assert.deepEqual(resumen(['',phones[0],null,phones[1]]),{principal:phones[0],adicionales:1});
 assert.deepEqual(resumen(null),{principal:'',adicionales:0});
 resumen(phones);assert.deepEqual(phones,['3311111111','3322222222','3333333333','3344444444']);
});

const {viviendasDuplicadas}=require('../../docs/assets/js/conmutador-contactos-formato');
test('detecta coincidencias de cualquier posición entre viviendas distintas, normalizando prefijos',()=>{
 const rows=[
 {grupo:'Gardenias',numero:'1',telefonos:['3311111111','3322222222']},
 {grupo:'Rosas',numero:'1',telefonos:['+52 (33) 2222-2222','3333333333']},
 {grupo:'Lirios',numero:'5',telefonos:['3344444444','5213333333333']},
 {grupo:'Gardenias',numero:'4',telefonos:['3355555555','3355555555']},
 {grupo:'Gardenias',numero:'5',telefonos:['',null,'invalid']},
 {grupo:'Gardenias',numero:'6',telefonos:['','invalid']},
 ];
 assert.deepEqual([...viviendasDuplicadas(rows)].sort(),['Gardenias|1','Lirios|5','Rosas|1']);
 assert.deepEqual([...viviendasDuplicadas([rows[3],rows[3]])],[]);
 assert.deepEqual([...viviendasDuplicadas([])],[]);
 rows[1].telefonos=['3366666666'];assert.deepEqual([...viviendasDuplicadas(rows)],[]);
});
test('el filtro usa toda la agenda antes de aplicar calle, búsqueda y paginación',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const ui=fs.readFileSync(path.resolve(__dirname,'../../docs/assets/js/conmutador-contactos-admin.js'),'utf8');
 const html=fs.readFileSync(path.resolve(__dirname,'../../docs/conmutador.html'),'utf8');
 assert.match(html,/<option value="duplicados">Duplicados<\/option>/);
 assert.ok(ui.indexOf('viviendasDuplicadas(records)')<ui.indexOf('records.filter(row=>matches(row,duplicadas))'));
 assert.match(ui,/statusFilter.value==='duplicados'&&!duplicadas.has\(key\(row\)\)/);
});
