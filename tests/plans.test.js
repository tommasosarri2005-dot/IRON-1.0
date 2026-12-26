import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createEntry, createSession, resetState } from './setup.js';
import { deleteExercise, exercises, saveExercise } from '../js/domain/exercises.js';
import {
  activePlanKeys,
  addPlan,
  archivePlan,
  canDeletePlan,
  createDefaultPlans,
  estimateMinutes,
  plans,
  reactivatePlan,
  readyPlanKeys,
  rebuildPlans,
  saveItemOrder,
  setPlanOrder,
} from '../js/domain/plans.js';
import { state } from '../js/state.js';

beforeEach(() => resetState());

const newPlan = { name: 'Full body', sub: '', c: '#FF9EC7', ic: 'D' };

test('si parte da tre schede', () => {
  assert.deepEqual(activePlanKeys(), ['A', 'B', 'C']);
  assert.equal(estimateMinutes(plans().A), 70);
});

test('una scheda nuova può copiarne un’altra e finisce in fondo', () => {
  addPlan('D', newPlan, 'A');
  assert.deepEqual(activePlanKeys(), ['A', 'B', 'C', 'D']);
  assert.equal(plans().D.ex.length, plans().A.ex.length);
  assert.notEqual(plans().D.ex[0].u, plans().A.ex[0].u);
  assert.equal(canDeletePlan('D'), true);
  assert.equal(canDeletePlan('A'), false);
});

test('archiviare toglie dalla Home, riattivare cambia colore se è già preso', () => {
  archivePlan('A');
  assert.deepEqual(readyPlanKeys(), ['B', 'C']);
  addPlan('D', { ...newPlan, c: '#C6F432' }, 'B');
  reactivatePlan('A');
  assert.equal(activePlanKeys().at(-1), 'A');
  assert.notEqual(plans().A.c, '#C6F432');
});

test('l’ordine scelto resta e le archiviate vanno in coda', () => {
  archivePlan('B');
  setPlanOrder(['C', 'A']);
  assert.deepEqual(state.plan.order, ['C', 'A', 'B']);
});

test('l’ordine di oggi si salva senza perdere gli esercizi che oggi mancavano', () => {
  const keys = plans().A.ex.map((item) => item.u);
  const [first, second, third, ...others] = keys;
  saveItemOrder('A', [third, first, ...others]);
  const saved = plans().A.ex.map((item) => item.u);
  assert.deepEqual(saved, [third, first, second, ...others]);
});

test('dati rovinati: doppioni, numeri assurdi e schede mancanti si sistemano', () => {
  state.plan = createDefaultPlans();
  plans().A.ex = [
    { id: 'chest-press', s: 99, r: -4 },
    { id: 'chest-press', s: 3, r: 10 },
    { id: 'non-esiste', s: 3, r: 10 },
    null,
  ];
  plans().A.c = 'rosso';
  state.sessions = [createSession('2026-01-01', [createEntry('vecchio')], { w: 'Z' })];
  rebuildPlans();
  assert.equal(plans().A.ex.length, 1);
  assert.deepEqual([plans().A.ex[0].s, plans().A.ex[0].r], [10, 1]);
  assert.equal(plans().A.c, '#C6F432');
  assert.equal(plans().Z.arc, 1);
  assert.equal(exercises.vecchio.custom, true);
});

test('senza schede utilizzabili tornano quelle originali', () => {
  state.plan = { order: ['A'], w: { A: { name: 'Vuota', ex: [] } } };
  rebuildPlans();
  assert.deepEqual(readyPlanKeys(), ['A', 'B', 'C']);
});

test('creare ed eliminare un esercizio', () => {
  saveExercise('mio', {
    name: 'Panca declinata',
    primary: 'petto',
    secondary: [],
    bodyweight: false,
  });
  rebuildPlans();
  assert.equal(exercises.mio.muscles.primary, 'petto');
  deleteExercise('mio');
  rebuildPlans();
  assert.equal(exercises.mio, undefined);
});
