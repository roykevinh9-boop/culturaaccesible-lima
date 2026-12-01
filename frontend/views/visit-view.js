import { $, element } from './catalog-view.js';

export class VisitView {
  constructor(catalogView) {
    this.catalogView = catalogView;
  }

  render(entries, { onOpen, onRemove, onRetry }) {
    const root = $('visit-results');
    root.replaceChildren();
    $('visit-empty').hidden = entries.length > 0;
    for (const entry of entries) {
      const card = element('article', 'visit-card');
      const item = entry.item;
      const heading = element('h3', '', item ? item.title : 'Función pendiente de consultar');
      const remove = element('button', 'text-button visit-remove', 'Quitar de mi visita');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Quitar de mi visita ' + (item?.title || 'esta función'));
      remove.addEventListener('click', () => onRemove(entry.id));
      card.append(heading);
      if (item) {
        card.append(element('p', 'visit-meta', this.catalogView.date(item.date) +
          ' · ' + item.venue + ' · ' + this.catalogView.price(item)));
        if (item.demo) card.append(element('p', 'notice', 'Ejemplo ficticio del curso'));
        const list = element('ul', 'visit-supports');
        for (const condition of item.conditions) {
          const row = element('li');
          const state = this.catalogView.state(condition.state);
          row.append(element('span', '', condition.label),
            element('span', 'state ' + state.className, state.label),
            element('small', '', condition.scope === 'RECINTO' ? 'Recinto' : 'Esta función'));
          list.append(row);
        }
        const open = element('button', 'secondary-button', 'Ver ficha y fuentes');
        open.type = 'button';
        open.addEventListener('click', () => onOpen(item.id, open));
        card.append(list, open);
      } else {
        card.append(element('p', 'notice', entry.missing
          ? 'Esta función ya no está en el catálogo. Puedes quitarla de tu lista.'
          : 'No pudimos actualizar esta función. Vuelve a intentar antes de planificar la visita.'));
        if (!entry.missing) {
          const retry = element('button', 'secondary-button', 'Volver a consultar');
          retry.type = 'button';
          retry.addEventListener('click', onRetry);
          card.append(retry);
        }
      }
      card.append(remove);
      root.append(card);
    }
    $('visit-status').textContent = entries.length
      ? entries.length + (entries.length === 1 ? ' función en tu visita.' : ' funciones en tu visita.')
      : '';
  }
}
