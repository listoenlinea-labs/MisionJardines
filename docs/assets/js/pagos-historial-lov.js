(function(root){
 'use strict';
 const collator=new Intl.Collator('es-MX',{numeric:true,sensitivity:'base'});
 function ordenar(rows){
  return [...rows].sort((a,b)=>collator.compare(String(a.calle||''),String(b.calle||''))||collator.compare(String(a.numero||''),String(b.numero||''))||collator.compare(String(a.nombre||''),String(b.nombre||''))||Number(a.id)-Number(b.id));
 }
 function crear(select,host,label,modal,onOpen){
  const doc=select.ownerDocument,trigger=doc.createElement('button'),list=doc.createElement('div');
  trigger.type='button';trigger.id=select.id+'Trigger';trigger.className='house-lov-trigger';
  trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-labelledby',label.id+' '+select.id+'Value');
  trigger.innerHTML='<span class="house-lov-value"></span><span class="house-lov-arrow"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>';
  const value=trigger.firstElementChild;value.id=select.id+'Value';
  list.id=select.id+'List';list.className='house-lov-list';list.hidden=true;list.tabIndex=0;
  list.setAttribute('role','listbox');list.setAttribute('aria-labelledby',label.id);
  trigger.setAttribute('aria-controls',list.id);
  host.append(trigger,list);select.hidden=true;label.htmlFor=trigger.id;
  let active=-1,options=[],typed='',lastTyped=0;
  const isOpen=()=>!list.hidden;
  function setActive(i){
   if(!options.length)return;
   active=Math.max(0,Math.min(i,options.length-1));
   for(const child of list.children)child.classList.toggle('is-active',child===list.children[active]);
   const node=list.children[active];if(!node)return;
   list.setAttribute('aria-activedescendant',node.id);
   if(node.offsetTop<list.scrollTop)list.scrollTop=node.offsetTop;
   else if(node.offsetTop+node.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=node.offsetTop+node.offsetHeight-list.clientHeight;
  }
  function render(){
   options=Array.from(select.options);list.replaceChildren();
   const fragment=doc.createDocumentFragment();
   options.forEach((o,i)=>{
    const row=doc.createElement('div'),copy=doc.createElement('span'),main=doc.createElement('strong'),check=doc.createElement('span');
    row.id=list.id+'-'+i;row.className='house-lov-option';row.dataset.index=String(i);row.setAttribute('role','option');
    row.setAttribute('aria-selected',String(i===select.selectedIndex));
    if(o.disabled)row.setAttribute('aria-disabled','true');
    const parts=o.textContent.split(' · ');main.textContent=parts.shift();copy.append(main);
    if(parts.length){const sub=doc.createElement('small');sub.textContent=parts.join(' · ');copy.append(sub);}
    check.className='house-lov-check';check.textContent='✓';check.setAttribute('aria-hidden','true');
    row.append(copy,check);fragment.append(row);
   });
   list.append(fragment);setActive(Math.max(0,select.selectedIndex));
  }
  function sync(){
   value.textContent=select.selectedOptions[0]?.textContent||'Selecciona una opción';
   trigger.disabled=select.disabled;if(isOpen())render();
  }
  function close(focus=false){
   if(!isOpen())return;list.hidden=true;list.replaceChildren();options=[];active=-1;typed='';
   trigger.setAttribute('aria-expanded','false');list.removeAttribute('aria-activedescendant');
   if(focus)trigger.focus({preventScroll:true});
  }
  function show(){
   onOpen?.();list.hidden=false;trigger.setAttribute('aria-expanded','true');render();list.focus({preventScroll:true});
   list.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function choose(i){
   const o=options[i];if(!o||o.disabled)return;
   const changed=select.value!==o.value;select.value=o.value;close(true);sync();
   if(changed)select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  trigger.addEventListener('click',()=>isOpen()?close(true):show());
  trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();show();}});
  list.addEventListener('click',e=>{const row=e.target.closest('[data-index]');if(row&&list.contains(row))choose(Number(row.dataset.index));});
  list.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}
   else if(e.key==='Tab'){close(true);}
   else if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Home'||e.key==='End'){e.preventDefault();setActive(e.key==='Home'?0:e.key==='End'?options.length-1:active+(e.key==='ArrowDown'?1:-1));}
   else if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(active);}
   else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    const now=Date.now();typed=(now-lastTyped>650?'':typed)+e.key.toLocaleLowerCase('es-MX');lastTyped=now;
    const i=options.findIndex(o=>o.textContent.toLocaleLowerCase('es-MX').startsWith(typed));if(i>=0)setActive(i);
   }
  });
  select.addEventListener('change',sync);
  modal.addEventListener('click',e=>{if(!host.contains(e.target))close();});
  modal.addEventListener('cancel',e=>{if(isOpen()){e.preventDefault();close(true);}});
  sync();return {sync,close,isOpen};
 }
 const api={ordenar,crear};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.MJHouseHistoryLov=api;
})(typeof window!=='undefined'?window:globalThis);
