import { $, element } from '../views/catalog-view.js';
import { VisitPlan } from '../models/visit-plan.js';
import { VisitView } from '../views/visit-view.js';
import { InsightsView } from '../views/insights-view.js';
import { openDialog } from './dialog-controller.js';

/** Coordina la comparación personal y los datos de la búsqueda actual. */
export class PlanningController {
  constructor(model, catalogView, account) {
    this.model = model;
    this.catalogView = catalogView;
    this.account=account;this.pending=new Set();
    let storage;
    try { storage = window.localStorage; } catch {}
    this.plan = new VisitPlan(storage);
    this.visitView = new VisitView(catalogView);
    this.insightsView = new InsightsView();
    this.entries = [];
    this.requestNumber = 0;
  }

  start(onSearch) {
    this.catalogView.isSaved = id => this.savedIds().includes(Number(id));
    this.catalogView.onSave = id => this.toggle(id);
    this.account.addEventListener('change',()=>{this.updateSavedButtons();if($('visit-dialog').open)this.loadVisit();});
    $('visit-import').addEventListener('click',async()=>{
      $('visit-import').disabled=true;
      try{await this.account.merge(this.plan.load());this.catalogView.toast('Los guardados de este navegador se agregaron a tu cuenta.');}
      catch(error){this.catalogView.toast(error.message);}
      finally{$('visit-import').disabled=false;this.updateSavedButtons();}
    });
    $('visit-button').addEventListener('click', () => {
      openDialog($('visit-dialog'), $('visit-button'), $('visit-title'));
      this.loadVisit();
    });
    $('visit-browse').addEventListener('click', () => {
      $('visit-dialog').close('browse');
      location.hash = 'catalogo';
      $('search').focus();
    });
    $('insights-button').addEventListener('click', () => {
      openDialog($('insights-dialog'), $('insights-button'), $('insights-title'));
    });
    for (const name of ['visit', 'insights']) {
      $('close-' + name).addEventListener('click', () => $(name + '-dialog').close());
    }
    $('visit-dialog').addEventListener('close', () => this.abort?.abort());
    $('insights-form').addEventListener('submit', event => event.preventDefault());
    $('insights-form').addEventListener('change', () => {
      const filters = this.catalogView.filters();
      for (const key of ['date', 'price', 'district', 'category']) {
        filters[key] = $('insights-' + key).value;
      }
      this.catalogView.setFilters(filters);
      onSearch();
    });
    $('insights-retry').addEventListener('click', onSearch);
    window.addEventListener('storage', event => {
      if (event.key === this.plan.key || event.key === null) {
        this.updateSavedButtons();
        if ($('visit-dialog').open) this.loadVisit();
      }
    });
    this.updateSavedButtons();
  }

  metadata(meta) {
    for (const [key, values] of [['district', meta.districts], ['category', meta.categories]]) {
      const input = $('insights-' + key);
      input.replaceChildren(input.options[0]);
      for (const value of values) {
        const option = element('option', '', value);
        option.value = value;
        input.append(option);
      }
    }
    $('insights-date-note').textContent = meta.demo
      ? 'Datos ficticios preparados para las pruebas del curso.'
      : 'Catálogo consultado el ' + this.catalogView.date(meta.consulted_at) +
        '. Verifica cambios con el organizador.';
  }

  loading(filters) {
    if (filters) {
      for (const key of ['date', 'price', 'district', 'category']) {
        $('insights-' + key).value = filters[key];
      }
    }
    $('insights-dialog').setAttribute('aria-busy', 'true');
    $('insights-content').hidden = true;
    $('insights-retry').hidden = true;
    $('insights-status').textContent = 'Consultando los datos de esta búsqueda…';
  }

  results(data) {
    this.insightsView.render(data);
    $('insights-content').hidden = false;
    $('insights-dialog').setAttribute('aria-busy', 'false');
  }

  error() {
    $('insights-dialog').setAttribute('aria-busy', 'false');
    $('insights-status').textContent = 'No pudimos actualizar los datos de esta búsqueda.';
    $('insights-content').hidden = true;
    $('insights-retry').hidden = false;
  }

  savedIds(){return this.account.user?[...this.account.ids]:this.plan.load();}

  async toggle(id) {
    id=Number(id);if(this.pending.has(id))return;
    this.pending.add(id);this.updateSavedButtons();
    let saved;
    try{
      if(this.account.user){saved=!this.account.ids.includes(id);await this.account.setSaved(id,saved);}
      else saved=this.plan.toggle(id);
    }catch(error){this.catalogView.toast(error.message);return;}
    finally{this.pending.delete(id);this.updateSavedButtons();}
    this.updateSavedButtons();
    this.catalogView.toast(saved
      ? (this.account.user?'Función guardada en tu cuenta.':'Función guardada en Mi visita, en este navegador.')
      : 'Función quitada de Mi visita.');
    if ($('visit-dialog').open) {
      await this.loadVisit();
      ($('visit-results').querySelector('.visit-remove') || $('visit-browse')).focus();
    }
  }

  updateSavedButtons() {
    $('visit-count').textContent = String(this.savedIds().length);
    $('visit-description').textContent =
      'Compara las funciones que guardaste y abre cada ficha para revisar sus fuentes. ' +
      (this.account.user?'Tu lista se guarda en tu cuenta.':this.plan.storage ? 'Tu lista se guarda en este navegador. Puedes iniciar sesión para conservarla en tu cuenta.' : 'Tu lista se conserva durante esta sesión.');
    const pendingImport=this.account.user?this.plan.load().filter(id=>!this.account.ids.includes(id)).length:0;
    $('visit-import').hidden=!pendingImport;
    $('visit-import').textContent=`Agregar ${pendingImport} ${pendingImport===1?'función guardada':'funciones guardadas'} de este navegador a mi cuenta`;
    document.querySelectorAll('[data-save-id]').forEach(button => {
      const saved = this.savedIds().includes(Number(button.dataset.saveId));
      button.disabled=this.pending.has(Number(button.dataset.saveId));
      button.setAttribute('aria-pressed', String(saved));
      button.textContent = saved ? 'Guardada en mi visita' : 'Guardar en mi visita';
      button.setAttribute('aria-label', (saved ? 'Quitar de mi visita ' : 'Guardar en mi visita ') +
        button.dataset.saveTitle);
    });
  }

  async loadVisit() {
    const requestNumber = ++this.requestNumber;
    this.abort?.abort();
    this.abort = new AbortController();
    const ids = this.savedIds();
    $('visit-status').textContent = 'Actualizando las fichas guardadas…';
    $('visit-results').replaceChildren();
    $('visit-results').setAttribute('aria-busy', 'true');
    $('visit-empty').hidden = true;
    const results = await Promise.allSettled(ids.map(id => this.model.detail(id, this.abort.signal)));
    if (requestNumber !== this.requestNumber || !$('visit-dialog').open) return;
    this.entries = results.map((result, index) => result.status === 'fulfilled'
      ? { id: ids[index], item: result.value }
      : { id: ids[index], missing: result.reason.status === 404 });
    $('visit-results').setAttribute('aria-busy', 'false');
    this.renderVisit();
  }

  renderVisit() {
    this.visitView.render(this.entries, {
      onRemove: id => this.toggle(id),
      onRetry: () => this.loadVisit(),
      onOpen: id => {
        $('visit-dialog').close();
        this.catalogView.onOpen(id, $('visit-button'));
      },
    });
  }
}
