import {$, element} from './catalog-view.js';

/** Presenta los apoyos como filtros combinables. */
export class SupportBarView {
  render(supports, onChange) {
    $('support-shortcuts').replaceChildren(...supports.map(({code, label}) => {
      const button = element('button', 'support-shortcut');
      button.type = 'button';
      button.dataset.support = code;
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-labelledby', `support-name-${code}`);
      button.setAttribute('aria-describedby', `support-total-${code}`);
      const mark = element('span', 'support-mark', '✓');
      mark.setAttribute('aria-hidden', 'true');
      const name = element('span', 'support-name', label);
      name.id = `support-name-${code}`;
      const count = element('span', 'support-count', 'Consultando…');
      count.id = `support-total-${code}`;
      button.append(mark, name, count);
      button.addEventListener('click', () => onChange(code));
      return button;
    }));
    $('clear-supports').onclick = () => onChange('');
  }

  selected(codes) {
    for (const button of $('support-shortcuts').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(codes.includes(button.dataset.support)));
    }
    $('clear-supports').disabled = !codes.length;
    $('support-selection').textContent = codes.length
      ? `${codes.length} ${codes.length === 1 ? 'apoyo seleccionado' : 'apoyos seleccionados'}`
      : 'Sin apoyos seleccionados';
  }

  counts(values) {
    for (const button of $('support-shortcuts').querySelectorAll('[data-support]')) {
      const count = values[button.dataset.support] ?? 0;
      button.querySelector('.support-count').textContent = count === 1 ? '1 función' : `${count} funciones`;
    }
  }
}
