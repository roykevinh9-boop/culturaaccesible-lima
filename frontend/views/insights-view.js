import { $, element } from './catalog-view.js';
import { catalogInsights } from '../models/catalog-insights.js';

export class InsightsView {
  render(data) {
    const summary = catalogInsights(data.items);
    const metrics = [
      ['Funciones en esta búsqueda', summary.total],
      ['Con ingreso gratuito', summary.free],
      ['Con precio por confirmar', summary.unknownPrice],
    ];
    $('insights-metrics').replaceChildren(...metrics.map(([label, count]) => {
      const card = element('div', 'insight-metric');
      card.append(element('strong', '', String(count)), element('span', '', label));
      return card;
    }));
    $('insights-status').textContent = data.demo
      ? 'Ejemplos ficticios del curso · resultados de los filtros actuales.'
      : 'Cartelera con fuentes · resultados de los filtros actuales.';
    this.bars('insights-categories', summary.categories, summary.total);
    this.bars('insights-districts', summary.districts, summary.total);
    const totalConditions = Object.values(summary.states).reduce((sum, count) => sum + count, 0);
    this.bars('insights-states', [
      ['Disponible', summary.states.DISPONIBLE],
      ['No disponible', summary.states.NO_DISPONIBLE],
      ['No confirmado', summary.states.NO_CONFIRMADO],
    ], totalConditions);
  }

  bars(id, values, total) {
    const rows = values.map(([label, count]) => {
      const row = element('div', 'insight-bar');
      const text = element('div', 'insight-bar-label');
      text.append(element('span', '', label), element('strong', '', String(count)));
      const track = element('div', 'insight-track');
      track.setAttribute('aria-hidden', 'true');
      const fill = element('span');
      fill.style.width = (total ? count * 100 / total : 0) + '%';
      track.append(fill);
      row.append(text, track);
      return row;
    });
    $(id).replaceChildren(...rows);
    if (!values.length) $(id).append(element('p', '', 'Sin resultados para estos filtros.'));
  }
}
