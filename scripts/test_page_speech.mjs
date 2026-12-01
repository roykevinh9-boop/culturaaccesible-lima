import test from 'node:test';
import assert from 'node:assert/strict';
import { PageSpeech, speechChunks } from '../frontend/models/page-speech.js';

function playerFixture() {
  const updates = [];
  const synthesis = {
    queue: [], pauses: 0, resumes: 0, cancels: 0,
    getVoices() { return [{ lang: 'en-US' }, { lang: 'es-ES', localService: true }]; },
    speak(utterance) { this.queue.push(utterance); },
    pause() { this.pauses++; },
    resume() { this.resumes++; },
    cancel() { this.cancels++; },
  };
  const player = new PageSpeech({
    synthesis,
    Utterance: class { constructor(text) { this.text = text; } },
    onChange: update => updates.push(update),
  });
  return { player, synthesis, updates };
}

test('la voz solo empieza tras una acción explícita y elige español', () => {
  const { player, synthesis } = playerFixture();
  assert.equal(synthesis.queue.length, 0);
  player.start('Consulta los apoyos antes de asistir.');
  assert.equal(synthesis.queue.length, 1);
  assert.equal(synthesis.queue[0].lang, 'es-ES');
  assert.equal(player.state, 'starting');
  synthesis.queue[0].onstart();
  assert.equal(player.state, 'playing');
  player.stop();
});

test('pausar, continuar y detener usan la misma sesión y cancelan la cola', () => {
  const { player, synthesis } = playerFixture();
  player.start('La visita empieza con información clara.');
  synthesis.queue[0].onstart();
  player.pause();
  assert.equal(player.state, 'paused');
  assert.equal(synthesis.pauses, 1);
  player.resume();
  assert.equal(player.state, 'playing');
  assert.equal(synthesis.queue.length, 1);
  player.stop('Lectura detenida.');
  assert.equal(player.state, 'idle');
  assert.deepEqual(player.chunks, []);
});

test('un evento tardío de una lectura cancelada no reinicia la voz', () => {
  const { player, synthesis } = playerFixture();
  player.start('La primera lectura. '.repeat(25));
  const old = synthesis.queue[0];
  player.stop();
  old.onend();
  old.onstart();
  assert.equal(player.state, 'idle');
  assert.equal(synthesis.queue.length, 1);
});

test('una nueva lectura descarta eventos de error de la lectura anterior', () => {
  const { player, synthesis } = playerFixture();
  player.start('La primera lectura.');
  const old = synthesis.queue[0];
  player.start('La nueva lectura.');
  old.onerror({ error: 'canceled' });
  assert.equal(player.state, 'starting');
  assert.equal(player.utterance.text, 'La nueva lectura.');
  player.stop();
});

test('la velocidad se aplica al siguiente fragmento y respeta la pausa', () => {
  const { player, synthesis } = playerFixture();
  player.start('Una lectura de varias frases que sigue hasta completar la sección. '.repeat(8));
  synthesis.queue[0].onstart();
  player.pause();
  player.setRate(1.5);
  synthesis.queue[0].onend();
  assert.equal(synthesis.queue.length, 1);
  player.resume();
  assert.equal(synthesis.queue[1].rate, 1.5);
  player.setRate(-1);
  assert.equal(player.rate, 1.5);
  player.stop();
});

test('una sección vacía no inicia audio y comunica el motivo', () => {
  const { player, synthesis, updates } = playerFixture();
  player.start('   ');
  assert.equal(synthesis.queue.length, 0);
  assert.match(updates.at(-1).message, /contenido/u);
});

test('un navegador sin síntesis ofrece una explicación y conserva los demás controles', () => {
  const updates = [];
  const player = new PageSpeech({ onChange: value => updates.push(value) });
  assert.doesNotThrow(() => player.start('Texto'));
  assert.match(updates.at(-1).message, /no admite/u);
  assert.equal(player.state, 'idle');
});

test('el error de voz en español se comunica y permite volver a iniciar', () => {
  const { player, synthesis, updates } = playerFixture();
  player.start('Texto de prueba.');
  synthesis.queue[0].onerror({ error: 'language-unavailable' });
  assert.equal(player.state, 'idle');
  assert.match(updates.at(-1).message, /voz en español/u);
  player.start('Otra sección.');
  assert.equal(synthesis.queue.length, 2);
  player.stop();
});

test('los textos largos se leen en orden y terminan con un estado verificable', () => {
  const { player, synthesis, updates } = playerFixture();
  const text = 'La persona consulta una ficha y revisa las fuentes disponibles. '.repeat(20).trim();
  player.start(text);
  const spoken = [];
  while (player.state !== 'idle') {
    const utterance = synthesis.queue.at(-1);
    spoken.push(utterance.text);
    utterance.onstart();
    utterance.onend();
  }
  assert.equal(spoken.join(' '), text);
  assert.equal(updates.at(-1).message, 'Lectura terminada.');
});

test('los fragmentos admiten texto vacío, espacios y palabras muy largas', () => {
  assert.deepEqual(speechChunks(''), []);
  assert.equal(speechChunks(' A  B\nC ').join(' '), 'A B C');
  assert.ok(speechChunks('x'.repeat(500)).every(chunk => chunk.length <= 140));
});
