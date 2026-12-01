import { PageSpeech, speechChunks } from './page-speech.js';

/** Una sesión compartida: voz neuronal con alternativa del navegador. */
export class NaturalSpeech {
  constructor({ synthesis, Utterance, audio, fetchAudio, makeUrl, revokeUrl, onChange }) {
    Object.assign(this, { audio, fetchAudio, makeUrl, revokeUrl, onChange });
    this.state = 'idle'; this.rate = 1; this.voice = 'camila'; this.version = 0;
    this.supported = true;
    this.native = new PageSpeech({ synthesis, Utterance, onChange: value => {
      if (this.usingNative) { this.state = value.state; this.notify(value.message); }
    }});
    audio.onended = () => this.next();
    audio.onerror = () => { if (!this.usingNative && this.state !== 'idle') this.fallback(); };
  }
  notify(message) { this.onChange({state: this.state, message}); }
  async start(text) {
    this.stop(); this.text = text; this.chunks = speechChunks(text, 900); this.index = 0;
    if (!this.chunks.length) { this.notify('Esta sección todavía no tiene contenido para leer.'); return; }
    if (this.voice === 'device') { this.fallback(false); return; }
    const version = this.version;
    this.state = 'starting'; this.notify('Preparando la voz natural…');
    this.abort = new AbortController();
    try { await this.load(version); }
    catch (error) { if (version === this.version && error.name !== 'AbortError') this.fallback(); }
  }
  request(index) {
    return this.fetchAudio(this.chunks[index], this.voice, this.abort.signal);
  }
  async load(version) {
    this.ready = false;
    const result = this.prefetched || this.request(this.index);
    this.prefetched = null;
    const blob = await result;
    if (version !== this.version) return;
    if (blob?.error) throw blob.error;
    this.release(); this.url = this.makeUrl(blob); this.audio.src = this.url;
    this.audio.playbackRate = this.rate; this.ready = true;
    if (this.index + 1 < this.chunks.length) {
      // Guardar el error como valor evita rechazos sin manejar al detener la lectura.
      this.prefetched = this.request(this.index + 1).catch(error => ({error}));
    }
    if (this.state !== 'paused') await this.play(version);
  }
  async play(version) {
    await this.audio.play();
    if (version !== this.version) return;
    if (this.state === 'paused') { this.audio.pause(); return; }
    this.state = 'playing'; this.notify('Leyendo con voz natural en español.');
  }
  async next() {
    if (this.usingNative || this.state === 'idle') return;
    this.index++;
    if (this.index >= this.chunks.length) { this.stop('Lectura terminada.'); return; }
    const version = this.version;
    if (this.state !== 'paused') { this.state = 'starting'; this.notify('Cargando el siguiente fragmento…'); }
    try { await this.load(version); }
    catch { if (version === this.version) this.fallback(); }
  }
  fallback(explain = true) {
    const remaining = this.chunks.slice(this.index).join(' ');
    const paused = this.state === 'paused';
    this.version++; this.abort?.abort(); this.prefetched = null; this.audio.pause(); this.release();
    this.usingNative = true; this.native.setRate(this.rate);
    this.native.start(remaining);
    if (paused) this.native.pause();
    if (explain && this.native.supported) this.notify('La voz en línea no está disponible. Continúo con la voz del dispositivo.');
  }
  pause() {
    if (!['starting','playing'].includes(this.state)) return;
    if (this.usingNative) { this.native.pause(); return; }
    this.audio.pause(); this.state = 'paused'; this.notify('Lectura pausada.');
  }
  async resume() {
    if (this.state !== 'paused') return;
    if (this.usingNative) { this.native.resume(); return; }
    if (!this.ready) { this.state = 'starting'; this.notify('Preparando la voz natural…'); return; }
    const version = this.version;
    this.state = 'starting'; this.notify('Reanudando la lectura…');
    try { await this.play(version); } catch { if (version === this.version) this.fallback(); }
  }
  release() { if (this.url) this.revokeUrl(this.url); this.url = null; }
  stop(message = '') {
    this.version++; this.abort?.abort(); this.prefetched = null;
    this.usingNative = false; this.native.stop(); this.audio.pause();
    this.audio.removeAttribute('src'); this.audio.load(); this.release();
    this.ready = false; this.state = 'idle'; this.chunks = []; this.notify(message);
  }
  setRate(value) {
    const rate = Number(value); if (![.75,1,1.25,1.5,2].includes(rate)) return;
    this.rate = rate; this.audio.playbackRate = rate; this.native.setRate(rate);
    if (this.state !== 'idle') this.notify('Velocidad ajustada.');
  }
  setVoice(voice) {
    if (!['camila','alex','device'].includes(voice)) return;
    const active = this.state !== 'idle'; this.stop(); this.voice = voice;
    this.notify(active ? 'Voz cambiada. Pulsa Escuchar para iniciar.' : '');
  }
}
