/** Divide la lectura para que las voces del navegador reciban fragmentos breves. */
export function speechChunks(text, limit = 140) {
  const words = text.replace(/\s+/gu, ' ').trim().split(' ').filter(Boolean);
  const chunks = [];
  let current = '';
  for (const word of words) {
    if (current && (current + ' ' + word).length > limit) {
      chunks.push(current);
      current = '';
    }
    if (word.length > limit) {
      if (current) { chunks.push(current); current = ''; }
      for (let start = 0; start < word.length; start += limit) chunks.push(word.slice(start, start + limit));
    } else {
      current += (current ? ' ' : '') + word;
      if (/[.!?]$/u.test(word) && current.length > 70) { chunks.push(current); current = ''; }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Una sola sesión de voz, con cancelación de eventos de lecturas anteriores. */
export class PageSpeech {
  constructor({ synthesis, Utterance, onChange = () => {} }) {
    this.synthesis = synthesis;
    this.Utterance = Utterance;
    this.onChange = onChange;
    this.supported = Boolean(synthesis && Utterance);
    this.state = 'idle';
    this.rate = 1;
    this.version = 0;
    this.chunks = [];
    this.index = 0;
  }

  notify(message) {
    this.onChange({ state: this.state, message });
  }

  start(text) {
    if (!this.supported) {
      this.notify('Este navegador no admite la lectura en voz alta. Puedes usar un lector de pantalla o abrir la página en otro navegador.');
      return;
    }
    this.stop();
    this.chunks = speechChunks(text);
    this.index = 0;
    if (!this.chunks.length) {
      this.notify('Esta sección todavía no tiene contenido para leer.');
      return;
    }
    this.state = 'starting';
    this.notify('Preparando la lectura en español…');
    this.synthesis.resume();
    this.speak();
  }

  speak() {
    const version = this.version;
    const utterance = new this.Utterance(this.chunks[this.index]);
    const voices = this.synthesis.getVoices().filter(voice => /^es[-_]?/iu.test(voice.lang));
    const voice = voices.find(voice => voice.localService && /^es[-_]PE$/iu.test(voice.lang))
      || voices.find(voice => voice.localService) || voices[0];
    utterance.lang = voice?.lang || 'es-PE';
    if (voice) utterance.voice = voice;
    utterance.rate = this.rate;
    this.utterance = utterance;
    utterance.onstart = () => {
      if (version !== this.version) return;
      clearTimeout(this.startTimer);
      if (this.state === 'paused') return;
      this.state = 'playing';
      this.notify('Leyendo en español.');
    };
    utterance.onend = () => {
      if (version !== this.version) return;
      clearTimeout(this.startTimer);
      this.utterance = null;
      this.index++;
      if (this.index === this.chunks.length) {
        this.state = 'idle';
        this.utterance = null;
        this.notify('Lectura terminada.');
      } else if (this.state !== 'paused') {
        this.speak();
      }
    };
    utterance.onerror = event => {
      if (version !== this.version) return;
      clearTimeout(this.startTimer);
      this.version++;
      this.state = 'idle';
      this.utterance = null;
      const message = ['language-unavailable', 'voice-unavailable'].includes(event.error)
        ? 'No hay una voz en español disponible. Activa una voz en español en tu dispositivo y vuelve a intentarlo.'
        : 'La voz no pudo iniciar o se interrumpió. Pulsa Escuchar para volver a intentarlo.';
      this.notify(message);
    };
    try {
      this.startTimer = setTimeout(() => {
        if (version !== this.version) return;
        utterance.onerror({ error: 'synthesis-failed' });
        this.synthesis.cancel();
      }, 10000);
      this.startTimer.unref?.();
      this.synthesis.speak(utterance);
    } catch {
      utterance.onerror({ error: 'synthesis-failed' });
    }
  }

  pause() {
    if (!['playing', 'starting'].includes(this.state)) return;
    clearTimeout(this.startTimer);
    this.synthesis.pause();
    this.state = 'paused';
    this.notify('Lectura pausada.');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.synthesis.resume();
    if (this.index < this.chunks.length && this.utterance === null) this.speak();
    this.notify('Lectura en curso.');
  }

  stop(message = '') {
    clearTimeout(this.startTimer);
    this.version++;
    if (this.supported) {
      this.synthesis.cancel();
      this.synthesis.resume();
    }
    this.state = 'idle';
    this.utterance = null;
    this.chunks = [];
    this.notify(message);
  }

  setRate(value) {
    const rate = Number(value);
    if (![0.75, 1, 1.25, 1.5, 2].includes(rate)) return;
    this.rate = rate;
    if (['playing', 'starting', 'paused'].includes(this.state)) {
      this.notify('Velocidad ajustada. Se aplicará en el siguiente fragmento.');
    }
  }
}
