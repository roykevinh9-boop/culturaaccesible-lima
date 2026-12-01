import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NaturalSpeech } from '../frontend/models/natural-speech.js';

function setup(fetchAudio = async () => ({audio:true})) {
  const notices = [], revocations = [];
  const audio = {paused:true, src:'', playbackRate:1, plays:0,
    play(){this.paused=false;this.plays++;return Promise.resolve();},
    pause(){this.paused=true;}, removeAttribute(){this.src='';},load(){} };
  const synthesis = {calls:[],cancel(){},resume(){},pause(){},getVoices(){return[];},speak(u){this.calls.push(u);u.onstart();}};
  const player = new NaturalSpeech({audio,fetchAudio,synthesis,Utterance:class{constructor(text){this.text=text;}},
    makeUrl:()=> 'blob:audio',revokeUrl:url=>revocations.push(url),onChange:state=>notices.push(state)});
  return {player,audio,synthesis,notices,revocations};
}
test('la voz natural no se inicia al cargar la página',()=>{
  const {player,audio}=setup();assert.equal(player.state,'idle');assert.equal(audio.plays,0);
});
test('reproduce, pausa, continúa y detiene el audio del adaptador',async()=>{
  const {player,audio,revocations}=setup();await player.start('Una visita cultural.');
  assert.equal(player.state,'playing');player.pause();assert.equal(audio.paused,true);
  await player.resume();assert.equal(player.state,'playing');player.setRate(1.25);assert.equal(audio.playbackRate,1.25);
  player.stop();assert.equal(player.state,'idle');assert.equal(audio.src,'');assert.equal(revocations.length,1);
});
test('detener mientras se genera audio impide que una respuesta tardía suene',async()=>{
  let resolve;const {player,audio}=setup(()=>new Promise(done=>resolve=done));
  const started=player.start('Audio todavía pendiente.');player.stop();resolve({audio:true});await started;
  assert.equal(audio.plays,0);assert.equal(player.state,'idle');
});
test('pausar durante la generación no reproduce hasta continuar',async()=>{
  let resolve;const {player,audio}=setup(()=>new Promise(done=>resolve=done));
  const started=player.start('Texto de la sección.');player.pause();resolve({audio:true});await started;
  assert.equal(player.state,'paused');assert.equal(audio.plays,0);await player.resume();assert.equal(audio.plays,1);
});
test('si falla el servicio en línea usa la alternativa y la explica',async()=>{
  const {player,synthesis,notices}=setup(async()=>{throw Error('Sin conexión');});
  await player.start('Información de la cartelera.');assert.equal(synthesis.calls.length,1);
  assert.match(notices.at(-1).message,/voz del dispositivo/);player.stop();
});
test('cambiar de voz cancela la sesión anterior y conserva la velocidad',async()=>{
  const voices=[];const {player,audio}=setup(async(text,voice)=>{voices.push(voice);return {audio:true};});
  player.setRate(1.5);await player.start('Primera lectura.');player.setVoice('alex');assert.equal(player.state,'idle');
  await player.start('Segunda lectura.');assert.deepEqual(voices,['camila','alex']);assert.equal(audio.playbackRate,1.5);player.stop();
});
test('el fallo de un fragmento precargado no termina en un rechazo sin manejar',async()=>{
  let count=0;const {player,synthesis}=setup(async()=>{if(++count>1)throw Error('Sin conexión');return {audio:true};});
  await player.start('Esta es una frase de la página. '.repeat(60));await player.next();
  assert.equal(player.usingNative,true);assert.ok(synthesis.calls.length>0);player.stop();
});
