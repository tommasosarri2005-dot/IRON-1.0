import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { resetState } from './setup.js';
import {
  buildSession,
  changeSetsAndReps,
  completeSet,
  correctLastReps,
  currentPhase,
  finishWorkout,
  goToExercise,
  lockUsedLoads,
  overwriteUsedLoads,
  PHASE,
  remainingMs,
  reorderWorkout,
  setsDone,
  startCardio,
  startWorkout,
  undoLastSet,
} from '../js/domain/workout.js';
import { currentLoad } from '../js/domain/loads.js';
import { plans } from '../js/domain/plans.js';
import { state } from '../js/state.js';

const MINUTE = 60_000;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-26T18:00:00') });
  resetState();
  startWorkout('A');
});

const doSets = (count) => {
  for (let i = 0; i < count; i++) {
    mock.timers.tick(MINUTE);
    completeSet();
  }
};

test('dopo una serie parte il recupero di 90 secondi', () => {
  completeSet();
  assert.equal(currentPhase(), PHASE.REST);
  mock.timers.tick(89_999);
  assert.equal(currentPhase(), PHASE.REST);
  mock.timers.tick(1);
  assert.equal(currentPhase(), PHASE.REST_OVER);
});

test('finite le serie si passa all’esercizio dopo, e Annulla torna indietro', () => {
  doSets(3);
  assert.equal(state.act.cur, 1);
  undoLastSet();
  assert.equal(state.act.cur, 0);
  assert.equal(setsDone(0), 2);
  assert.equal(currentPhase(), PHASE.WORK);
});

test('un carico cambiato a metà non tocca le serie già fatte', () => {
  goToExercise(1);
  doSets(2);
  lockUsedLoads('chest-press', currentLoad('chest-press'));
  state.loads['chest-press'] = { kg: 35, d: '' };
  completeSet();
  const entry = () => buildSession().ex[1];
  assert.deepEqual(entry().ps, [29, 29, 35]);
  overwriteUsedLoads('chest-press');
  assert.equal(entry().ps, undefined);
  assert.equal(entry().kg, 35);
});

test('le ripetizioni corrette finiscono nell’allenamento salvato', () => {
  doSets(2);
  correctLastReps(-3);
  assert.deepEqual(buildSession().ex[0].rp, [8, 5]);
});

test('"solo oggi" non cambia la scheda, "sempre" sì', () => {
  changeSetsAndReps(0, { s: 5, r: 6 }, { permanent: false });
  assert.equal(plans().A.ex[0].s, 3);
  changeSetsAndReps(0, { s: 5, r: 6 }, { permanent: true });
  assert.equal(plans().A.ex[0].s, 5);
});

test('riordinando, serie fatte e registro seguono gli esercizi', () => {
  doSets(1);
  reorderWorkout([2, 0, 1, 3, 4, 5, 6, 7]);
  assert.equal(setsDone(1), 1);
  assert.deepEqual(state.act.log, [1]);
  assert.equal(state.act.cur, 1);
});

test('la fine prevista scende mentre ci si allena', () => {
  const atStart = remainingMs(currentPhase());
  doSets(3);
  assert.ok(remainingMs(currentPhase()) < atStart);
});

test('un allenamento dimenticato aperto finisce all’ultima serie', () => {
  doSets(2);
  const lastSet = Date.now();
  mock.timers.tick(5 * 60 * MINUTE);
  assert.equal(buildSession().end, lastSet);
});

test('la cyclette ha il suo timer e a fine allenamento si impara il ritmo', () => {
  goToExercise(7);
  startCardio(15);
  assert.equal(currentPhase(), PHASE.CARDIO);
  mock.timers.tick(15 * MINUTE);
  assert.equal(currentPhase(), PHASE.CARDIO_OVER);
  completeSet();
  goToExercise(0);
  doSets(1);
  finishWorkout();
  assert.equal(state.act, null);
  assert.equal(state.sessions.length, 1);
  assert.equal(state.pace['panca-piana'], MINUTE);
});
