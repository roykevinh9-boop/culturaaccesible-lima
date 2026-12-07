import { NaturalSpeech } from '../models/natural-speech.js';
import { ReaderView } from '../views/reader-view.js';

/** Lee el texto que se presenta en pantalla y respeta el contexto de cada diálogo. */
export class ReaderController {
  constructor() {
    this.views = [];
    this.player = new NaturalSpeech({
      synthesis: window.speechSynthesis,
      Utterance: window.SpeechSynthesisUtterance,
      audio: new Audio(),
      fetchAudio: async (text, voice, signal) => {
        const response = await fetch('/api/speech', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,voice}),signal});
        if (!response.ok) throw new Error('Voz no disponible');
        return response.blob();
      },
      makeUrl: blob => URL.createObjectURL(blob), revokeUrl: url => URL.revokeObjectURL(url),
      onChange: state => this.views.forEach(view => view.update(state, this.player.rate, this.player.voice)),
    });
  }

  start() {
    this.mount(document.getElementById('page-reader'), {
      id: 'page-reader', label: 'Escuchar esta página', collapseOptions: true,
      scopes: [['main', 'Contenido principal'], ['introduccion', 'Presentación'], ['catalogo', 'Catálogo'], ['planes', 'Planes para personas'], ['organizaciones', 'Para organizaciones'], ['estados', 'Estados de los apoyos']].filter(([id])=>id==='main'||document.getElementById(id)),
    }, () => {
      const value = this.views[0].scope.value;
      return value === 'main' ? document.querySelector('main') : document.getElementById(value);
    });
    document.getElementById('account-dialog')?.addEventListener('cal:dialog-opened',()=>{
      if(this.player.state!=='idle')this.stop('Lectura detenida al abrir tu cuenta.');
      else this.player.notify('');
    });
    for (const dialog of document.querySelectorAll('dialog:not(#account-dialog)')) {
      const container = document.createElement('div');
      const heading = dialog.querySelector('.planning-top,.dialog-top,.chat-header') || dialog.querySelector('h2');
      heading.after(container);
      this.mount(container, { id: dialog.id + '-reader', label: 'Escuchar esta sección' },
        () => dialog.id === 'assistant-dialog' ? document.getElementById('chat-log') : dialog);
      dialog.addEventListener('close', () => {
        if (this.currentRoot && dialog.contains(this.currentRoot)) this.stop('Lectura detenida al cerrar la ventana.');
      });
      dialog.addEventListener('cal:dialog-opened', () => {
        if (this.player.state !== 'idle') this.stop('Lectura detenida. Puedes escuchar el contenido de esta ventana.');
        else this.player.notify('');
      });
    }
    window.addEventListener('pagehide', () => this.stop());
    if (!this.player.supported) this.player.start('');
  }

  mount(root, options, getRoot) {
    const view = new ReaderView(root, options);
    this.views.push(view);
    view.start.addEventListener('click', () => {
      const target = getRoot();
      this.observer?.disconnect();
      this.currentRoot = target;
      this.player.start(this.text(target));
      if (this.player.state !== 'idle') this.watch(target);
    });
    view.pause.addEventListener('click', () => this.player.pause());
    view.resume.addEventListener('click', () => this.player.resume());
    view.voice.addEventListener('change', () => this.player.setVoice(view.voice.value));
    view.stop.addEventListener('click', () => this.stop('Lectura detenida.'));
    view.speed.addEventListener('change', () => {
      this.player.setRate(view.speed.value);
      this.views.forEach(other => { other.speed.value = String(this.player.rate); });
    });
    view.scope?.addEventListener('change', () => {
      if (this.player.state !== 'idle') this.stop('Sección cambiada. Pulsa Escuchar para iniciar la nueva lectura.');
    });
  }

  text(root) {
    if (!root) return '';
    const ignored = 'button,input,select,textarea,nav,form,script,style,template,[hidden],[aria-hidden="true"],[data-reader-tools]';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const parts = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (parent.closest(ignored) || parent.closest('.chat-message.user') || !parent.getClientRects().length || getComputedStyle(parent).visibility === 'hidden') continue;
      const value = node.textContent.trim();
      if (value) parts.push(value);
    }
    return parts.join(' ').replace(/\bLSP\b/gu, 'Lengua de Señas Peruana')
      .replace(/S\/\s*([\d.,]+)/gu, '$1 soles');
  }

  watch(root) {
    this.observer = new MutationObserver(mutations => {
      const changed = mutations.some(mutation => {
        const element = mutation.target.nodeType === Node.TEXT_NODE
          ? mutation.target.parentElement : mutation.target;
        return !element.closest('[data-reader-tools],form,button');
      });
      if (changed && this.player.state !== 'idle') {
        this.stop('El contenido cambió. Pulsa Escuchar para leer la versión actual.');
      }
    });
    this.observer.observe(root, { childList: true, characterData: true, subtree: true });
  }

  stop(message = '') {
    this.observer?.disconnect();
    this.currentRoot = null;
    this.player.stop(message);
  }
}
