import assert from 'node:assert/strict';
import {featuredEvents} from '../frontend/models/hero-events.js';
const good={id:1,title:'Visita cultural',venue:'Museo',district:'Lima',date:'2026-12-10',image_url:'https://example.org/foto.jpg'};
assert.deepEqual(featuredEvents([good]),[good]);
assert.equal(featuredEvents([{...good,image_url:null},{...good,image_url:'javascript:alert(1)'},{...good,image_url:'http://example.org/foto.jpg'},{...good,title:''},{...good,venue:''}]).length,0);
assert.equal(featuredEvents([good,{...good,id:2,title:' VISITA CULTURAL '}]).length,1);
assert.equal(featuredEvents([good,{...good,id:2,title:'Otra visita'}],1).length,1);
console.log('Carrusel: solo imágenes HTTPS con información, sin títulos repetidos.');
