import {$,element} from '../views/catalog-view.js';
import {ChatController} from './chat-controller.js';
import {SupportBarView} from '../views/support-bar-view.js';
import {SupportPreferences} from '../models/support-preferences.js';
import {bindDialogKeyboard,openDialog} from './dialog-controller.js';
import {PlanningController} from './planning-controller.js';
import {AccountModel} from '../models/account-model.js';
import {AccountController} from './account-controller.js';

/** Coordina búsqueda, contexto, recuperación de errores y navegación por teclado. */
export class CatalogController {
  constructor(model,view){this.model=model;this.view=view;this.requestNumber=0;this.detailNumber=0;this.origin=null;this.metadata=null;}
  async start(){
    document.querySelectorAll('dialog').forEach(bindDialogKeyboard);
    const helpMenu=document.querySelector('.nav-help');
    helpMenu.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||!helpMenu.open)return;
      event.preventDefault();
      helpMenu.open=false;
      helpMenu.querySelector('summary').focus();
    });
    this.account=new AccountModel(this.model);
    this.accountController=new AccountController(this.account,this.view);this.accountController.start();
    this.planning=new PlanningController(this.model,this.view,this.account);
    this.planning.start(()=>this.search());
    let storage;try{storage=window.sessionStorage;}catch{}
    this.supportPreferences=new SupportPreferences(storage);this.supportBar=new SupportBarView();
    const supportPanel=$('filtros-apoyo');
    supportPanel.open=window.matchMedia('(min-width: 1000px)').matches;
    document.querySelector('.results-support-link').addEventListener('click',event=>{
      event.preventDefault();
      supportPanel.open=true;
      $('support-title').focus();
      $('support-title').scrollIntoView({block:'nearest'});
    });
    this.view.onOpen=(id,button)=>{this.origin=button;location.hash=`funcion=${id}`;};
    $('search-form').addEventListener('submit',event=>{event.preventDefault();clearTimeout(this.timer);this.search();});
    $('search-form').addEventListener('change',event=>{
      clearTimeout(this.timer);
      if(event.target.name==='source'){this.undoFilters=null;this.view.undoAvailable(false);this.loadSource();}else this.search();
    });
    $('search').addEventListener('input',()=>{clearTimeout(this.timer);this.timer=setTimeout(()=>this.search(),300);});
    for(const id of ['clear-filters','empty-clear'])$(id).addEventListener('click',()=>this.clear());
    this.view.onRelax=(code)=>{const filters=this.view.filters();filters.needs=filters.needs.filter(value=>value!==code);this.view.setFilters(filters);this.search();this.view.showResults();};
    this.view.onAllDates=()=>{const filters=this.view.filters();filters.date='all';this.view.setFilters(filters);this.search();this.view.showResults();};
    $('undo-filters').addEventListener('click',()=>{
      if(!this.undoFilters)return;
      this.view.setFilters(this.undoFilters);this.undoFilters=null;this.view.undoAvailable(false);this.search();$('search').focus();
    });
    $('retry-catalog').addEventListener('click',()=>this.metadata?this.search():this.loadSource());
    $('close-detail').addEventListener('click',()=>$('detail-dialog').close());
    $('detail-dialog').addEventListener('close',()=>{
      this.detailNumber++;this.detailAbort?.abort();
      if(location.hash.startsWith('#funcion='))history.replaceState(null,'',location.pathname+location.search+'#catalogo');
    });
    for(const [open,dialog,close] of [['how-button','help-dialog','close-help'],['access-button','access-dialog','close-access']]){
      $(open).addEventListener('click',()=>openDialog($(dialog),$(open)));$(close).addEventListener('click',()=>$(dialog).close());
    }
    this.chat=new ChatController(this.model,this.view);this.chat.start();this.accessibility();
    window.addEventListener('hashchange',()=>this.route());await this.loadSource();await this.route();
  }
  clear(){
    clearTimeout(this.timer);const previous=this.view.filters();
    if(previous.q||previous.district||previous.category||previous.needs.length||previous.date!=='all'||previous.price!=='all'){
      this.undoFilters=structuredClone(previous);this.view.undoAvailable(true);
    }
    this.view.setFilters({source:previous.source});this.search();$('search').focus();
  }
  setupSupportBar(filters){
    const codes=this.metadata.supports.map(s=>s.code);
    this.view.setFilters({...filters,needs:this.supportPreferences.load(codes)});
    this.supportBar.render(this.metadata.supports,code=>{
      for(const input of $('support-filters').querySelectorAll('input')){if(!code)input.checked=false;else if(input.value===code)input.checked=!input.checked;}
      clearTimeout(this.timer);this.search();
      this.view.showResults();
    });
    this.supportBar.selected(this.view.filters().needs);
  }
  async loadSource(){
    const filters=this.view.filters();const number=this.sourceNumber=(this.sourceNumber||0)+1;
    this.metadata=null;this.abort?.abort();this.metadataAbort?.abort();this.metadataAbort=new AbortController();
    this.requestNumber++;this.view.loading(true);this.planning.loading(filters);
    try{
      const meta=await this.model.metadata(filters.source,this.metadataAbort.signal);
      if(number!==this.sourceNumber)return;
      this.metadata=meta;this.view.metadata(meta);this.planning.metadata(meta);this.setupSupportBar(filters);await this.search();
    }catch(error){if(number===this.sourceNumber&&error.name!=='AbortError'){this.view.loading(false);this.view.error(error.message);this.planning.error();}}
  }
  accessibility(){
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
  async search(){
    if(!this.metadata)return this.loadSource();
    const filters=this.view.filters();this.supportPreferences.save(filters.needs);this.supportBar.selected(filters.needs);
    this.planning.loading(filters);
    this.view.activeFilters(filters,(key,value)=>{
      const next=this.view.filters();
      if(key==='needs')next.needs=next.needs.filter(code=>code!==value);else next[key]=['date','price'].includes(key)?'all':'';
      this.view.setFilters(next);this.search();
    });
    const number=++this.requestNumber;this.abort?.abort();this.abort=new AbortController();this.view.loading(true);
    try{const result=await this.model.search(filters,this.abort.signal);if(number===this.requestNumber){this.view.results(result);this.supportBar.counts(result.support_counts||{});this.planning.results(result);}}
    catch(error){if(number===this.requestNumber&&error.name!=='AbortError'){this.view.error(error.message);this.planning.error();}}
    finally{if(number===this.requestNumber)this.view.loading(false);}
  }
  async route(){
    const number=++this.detailNumber;this.detailAbort?.abort();
    const match=location.hash.match(/^#funcion=(\d+)$/);
    if(!match){if($('detail-dialog').open)$('detail-dialog').close();return;}
    this.detailAbort=new AbortController();this.view.toast('Abriendo la ficha…');
    try{
      const item=await this.model.detail(match[1],this.detailAbort.signal);if(number!==this.detailNumber)return;
      this.view.detail(item,{estimate:value=>this.model.estimate(value),report:value=>this.model.report(value),share:(id,box)=>this.share(id,box)});
      if(!$('detail-dialog').open)openDialog($('detail-dialog'),this.origin,$('detail-title'));else $('detail-title').focus();$('toast').hidden=true;
    }catch(error){
      if(number!==this.detailNumber||error.name==='AbortError')return;
      this.view.toast(error.message+' Vuelve a abrir la ficha para reintentar.');history.replaceState(null,'',location.pathname+location.search+'#catalogo');
    }
  }
  async share(id,box){
    const url=new URL(location.pathname,location.origin);url.hash=`funcion=${id}`;
    try{await navigator.clipboard.writeText(url.href);this.view.toast('Enlace de la función copiado. Funciona mientras esta aplicación esté disponible.');}
    catch{const label=element('label','','Copia este enlace');const input=element('input','share-field');input.value=url.href;input.readOnly=true;input.setAttribute('aria-label','Enlace de la función para copiar');label.append(input);box.replaceChildren(label);input.focus();input.select();}
  }
}
