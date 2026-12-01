import test from 'node:test';
import assert from 'node:assert/strict';
import { VisitPlan } from '../frontend/models/visit-plan.js';
import { catalogInsights } from '../frontend/models/catalog-insights.js';

const memory = () => {
  const values = new Map();
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
};

test('la visita persiste identificadores y recupera el estado entre instancias', () => {
  const storage = memory();
  const plan = new VisitPlan(storage);
  assert.equal(plan.toggle(44), true);
  assert.deepEqual(new VisitPlan(storage).load(), [44]);
  assert.equal(new VisitPlan(storage).toggle(44), false);
  assert.deepEqual(plan.load(), []);
});

test('las listas inválidas y los identificadores inexistentes no bloquean el catálogo', () => {
  const storage = memory();
  storage.setItem('cal-visit-plan', '[44,44,"11",null,-1,2.5,9007199254740992]');
  assert.deepEqual(new VisitPlan(storage).load(), [44]);
  storage.setItem('cal-visit-plan', '{"incompleto"');
  assert.deepEqual(new VisitPlan(storage).load(), []);
});

test('una visita funciona en memoria cuando el almacenamiento está bloqueado o ausente', () => {
  for (const storage of [undefined, {
    getItem() { throw Error('bloqueado'); },
    setItem() { throw Error('bloqueado'); },
  }, {
    getItem() { return null; },
    setItem() { throw Error('sin espacio'); },
  }]) {
    const plan = new VisitPlan(storage);
    plan.toggle(44);
    assert.equal(plan.has(44), true);
    assert.equal(plan.toggle(44), false);
    assert.deepEqual(plan.load(), []);
  }
});

test('las instancias conservan las selecciones más recientes de otra pestaña', () => {
  const storage = memory();
  const first = new VisitPlan(storage);
  const second = new VisitPlan(storage);
  first.toggle(11);
  second.toggle(44);
  assert.deepEqual(first.load(), [11, 44]);
  first.toggle(11);
  assert.deepEqual(second.load(), [44]);
});

test('datos distingue un precio desconocido del ingreso gratuito y cuenta cada apoyo por función', () => {
  const items = [
    { category: 'Museo', district: 'Lima', official_price: null, conditions: [
      { state: 'DISPONIBLE' }, { state: 'NO_CONFIRMADO' },
    ] },
    { category: 'Museo', district: 'Lima', official_price: 0, conditions: [
      { state: 'DISPONIBLE' }, { state: 'NO_DISPONIBLE' },
    ] },
    { category: 'Teatro', district: 'San Borja', official_price: 15, conditions: [
      { state: 'NO_CONFIRMADO' },
    ] },
  ];
  const summary = catalogInsights(items);
  assert.equal(summary.total, 3);
  assert.equal(summary.free, 1);
  assert.equal(summary.unknownPrice, 1);
  assert.deepEqual(summary.states, { DISPONIBLE: 2, NO_DISPONIBLE: 1, NO_CONFIRMADO: 2 });
  assert.deepEqual(summary.categories, [['Museo', 2], ['Teatro', 1]]);
  assert.equal(catalogInsights(items.slice(1)).unknownPrice, 0);
});

test('una búsqueda sin coincidencias produce valores cero', () => {
  assert.deepEqual(catalogInsights([]), {
    total: 0, free: 0, unknownPrice: 0,
    states: { DISPONIBLE: 0, NO_DISPONIBLE: 0, NO_CONFIRMADO: 0 },
    categories: [], districts: [],
  });
});
