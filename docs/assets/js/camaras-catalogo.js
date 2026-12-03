(function(root){
'use strict';
// Referencia documental del 13 de octubre. No constituye configuración de red
// ni confirma que el canal exista o esté conectado actualmente.
const names=['Jardines 1','Portón 1','Magnolias','Rosas','Portón 2','Cancha','Jardines 2','Gardenias','Lirios','Peatonal 1','Peatonal 2'];
function catalogo(data){
 const list=Array.isArray(data?.channels)?data.channels:[];
 if(list.length)return list.map(c=>({id:c.id,name:String(c.name||c.id),playable:data.configured===true&&typeof c.playbackPath==='string'&&c.playbackPath.length>0,reference:false}));
 if(data?.configured===false&&Array.isArray(data.channels))return names.map((name,i)=>({id:'referencia-'+(i+1),name,playable:false,reference:true}));
 return [];
}
function normalizar(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function pagina(list,query,index){const filtered=list.filter(c=>normalizar(c.name).includes(normalizar(query)));const pages=Math.max(1,Math.ceil(filtered.length/4));const page=Math.max(0,Math.min(index,pages-1));return{items:filtered.slice(page*4,page*4+4),page,pages,total:filtered.length};}
const api={catalogo,pagina};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MJCameraCatalog=api;
})(typeof window!=='undefined'?window:globalThis);
