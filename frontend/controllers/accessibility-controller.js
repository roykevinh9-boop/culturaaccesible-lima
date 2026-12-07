import {$} from '../views/catalog-view.js';

export function startAccessibility(){
    const toggles=['high-contrast','underline-links','reduce-motion'];
    const ids=['text-size','color-palette',...toggles];
    const defaults={'text-size':'100','color-palette':'standard'};
    let saved={};
    try{saved=JSON.parse(localStorage.getItem('cal-access')||'{}');}catch{}
    for(const id of toggles)$(id).checked=saved?.[id]===true;
    for(const [id,fallback] of Object.entries(defaults)){
      const select=$(id);
      select.value=Array.from(select.options).some(option=>option.value===saved?.[id])?saved[id]:fallback;
    }
    const apply=()=>{
      document.documentElement.style.fontSize=$('text-size').value+'%';
      document.documentElement.dataset.palette=$('color-palette').value;
      for(const id of toggles)document.documentElement.classList.toggle(id,$(id).checked);
      try{localStorage.setItem('cal-access',JSON.stringify(Object.fromEntries(ids.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))));}catch{}
    };
    ids.forEach(id=>$(id).addEventListener('change',apply));
    $('reset-access').addEventListener('click',()=>{
      for(const [id,value] of Object.entries(defaults))$(id).value=value;
      toggles.forEach(id=>$(id).checked=false);
      apply();
    });apply();
  }
