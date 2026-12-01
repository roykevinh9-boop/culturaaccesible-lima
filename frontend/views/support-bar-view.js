import {$,element} from './catalog-view.js';

/** Barra de navegación de apoyos; el controlador decide cómo aplicar el filtro. */
export class SupportBarView {
  render(supports,onChange){
    const create=(code,label)=>{const button=element('button','support-shortcut',label);button.type='button';button.dataset.support=code;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed','false');if(code){const count=element('span','support-count','…');count.setAttribute('aria-hidden','true');button.append(count);}button.addEventListener('click',()=>onChange(code));return button;};
    $('support-shortcuts').replaceChildren(create('','Todos los apoyos'),...supports.map(s=>create(s.code,s.label)));
  }
  selected(codes){
    for(const button of $('support-shortcuts').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.support?codes.includes(button.dataset.support):codes.length===0));
    $('support-selection').textContent=codes.length?`${codes.length} ${codes.length===1?'apoyo elegido':'apoyos elegidos'}`:'Sin filtro de apoyos';
  }
  counts(values){
    for(const button of $('support-shortcuts').querySelectorAll('[data-support]')){
      const badge=button.querySelector('.support-count');if(!badge)continue;
      const count=values[button.dataset.support]??0;badge.textContent=String(count);button.title=`${count} funciones con este apoyo y los filtros actuales`;
    }
  }
}
