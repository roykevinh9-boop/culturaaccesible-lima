import { element } from './catalog-view.js';

export class ReaderView {
  constructor(root, { id, label, scopes = [], collapseOptions = false }) {
    this.root = root;
    root.classList.add('reader-tools');
    root.dataset.readerTools = '';
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Lectura en voz alta');
    const start = element('button', 'reader-start', label);
    start.type = 'button';
    this.start = start;
    root.append(start);
    let fields = root;
    if (collapseOptions) {
      const options = element('details', 'reader-options');
      fields = element('div', 'reader-settings');
      options.append(element('summary', '', 'Opciones de lectura'), fields);
      root.append(options);
    }
    if (scopes.length) {
      const label = element('label', 'reader-field', 'Qué escuchar');
      this.scope = element('select');
      this.scope.id = id + '-scope';
      label.htmlFor = this.scope.id;
      for (const [value, title] of scopes) {
        const option = element('option', '', title); option.value = value; this.scope.append(option);
      }
      label.append(this.scope); fields.append(label);
    }
    const speedLabel = element('label', 'reader-field', 'Velocidad');
    this.speed = element('select');
    this.speed.id = id + '-rate'; speedLabel.htmlFor = this.speed.id;
    for (const [value, title] of [[0.75, '0,75×'], [1, 'Normal'], [1.25, '1,25×'], [1.5, '1,5×'], [2, '2×']]) {
      const option = element('option', '', title); option.value = String(value); this.speed.append(option);
    }
    this.speed.value = '1'; speedLabel.append(this.speed); fields.append(speedLabel);
    const voiceLabel = element('label', 'reader-field', 'Voz');
    this.voice = element('select'); this.voice.id = id + '-voice'; voiceLabel.htmlFor = this.voice.id;
    for (const [value, title] of [['camila','Camila · Perú'],['alex','Alex · Perú'],['device','Voz del dispositivo']]) {
      const option = element('option', '', title); option.value = value; this.voice.append(option);
    }
    voiceLabel.append(this.voice); fields.append(voiceLabel);
    this.voiceNote = element('small','reader-voice-note','Voz sintética en línea · Microsoft procesa el texto para generar el audio.');
    this.actions = element('div', 'reader-actions'); this.actions.hidden = true;
    for (const [name, text] of [['pause', 'Pausar'], ['resume', 'Continuar'], ['stop', 'Detener']]) {
      const button = element('button', 'reader-control', text); button.type = 'button';
      this[name] = button; this.actions.append(button);
    }
    this.status = element('p', 'reader-status');
    this.status.setAttribute('role', 'status');
    this.status.setAttribute('aria-live', 'polite');
    this.status.setAttribute('aria-atomic', 'true');
    root.append(this.actions, this.status);
    fields.append(this.voiceNote);
  }

  update({ state, message }, rate, voice = 'camila') {
    const active = state !== 'idle';
    const focusedElement = document.activeElement;
    const focusedControl = this.actions.contains(focusedElement);
    this.actions.hidden = !active;
    this.pause.disabled = !['playing', 'starting'].includes(state);
    this.resume.disabled = state !== 'paused';
    this.stop.disabled = !active;
    this.speed.value = String(rate);
    this.voice.value = voice;
    this.voiceNote.textContent = voice === 'device' ? 'Voz sintética del navegador o dispositivo.' : 'Voz sintética en línea · Microsoft procesa el texto para generar el audio.';
    this.status.textContent = message;
    if (focusedControl && (!active || focusedElement.disabled)) {
      (state === 'paused' ? this.resume : active ? this.pause : this.start).focus();
    }
  }
}
