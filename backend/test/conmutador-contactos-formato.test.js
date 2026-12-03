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
