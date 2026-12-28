import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { createEntry, createSession, resetState } from './setup.js';
import { createBackup, prepareData, restoreBackup } from '../js/domain/backup.js';
import {
  daysForAverage,
  forecastText,
  loadProgress,
  longestActiveStreak,
  suggestPlan,
  weeklyMuscleSets,
  weekStreak,
} from '../js/domain/statistics.js';
import { state } from '../js/state.js';
import { dayStart } from '../js/utils/dates.js';

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-26T12:00:00') });
  resetState();
});

const chestDay = (date, kg = 30, fields) =>
  createSession(date, [createEntry('chest-press', { kg })], fields);

test('la Home propone la prima scheda che manca in settimana', () => {
  assert.equal(suggestPlan().key, 'A');
  state.sessions = [chestDay('2026-12-21'), chestDay('2026-12-22', 30, { w: 'C' })];
  assert.deepEqual(suggestPlan(), { key: 'B', isWeekComplete: false });
  state.sessions.push(chestDay('2026-12-23', 30, { w: 'B' }));
  assert.deepEqual(suggestPlan(), { key: 'A', isWeekComplete: true });
});

test('la media non conta i giorni prima del primo allenamento', () => {
  assert.equal(daysForAverage([], 30), 7);
  assert.equal(daysForAverage([{ date: '2026-12-24' }], 30), 7);
  assert.equal(daysForAverage([{ date: '2026-12-07' }], 30), 20);
  assert.equal(daysForAverage([{ date: '2025-01-01' }], 30), 30);
});

test('settimane di fila', () => {
  const week = (days) => days.map((day) => chestDay(`2026-12-${day}`));
  state.sessions = [...week([8, 9, 10]), ...week([14, 16, 18]), ...week([22])];
  assert.equal(weekStreak(), 2);
  assert.equal(longestActiveStreak(['2026-12-08', '2026-12-14', '2026-12-28']), 2);
});

test('i muscoli che aiutano contano metà', () => {
  state.sessions = [chestDay('2026-12-24')];
  const muscles = weeklyMuscleSets();
  assert.equal(muscles.petto.sets, 3);
  assert.equal(muscles.tricipiti.sets, 1.5);
});

test('progressione dei carichi', () => {
  const [progress] = loadProgress([chestDay('2026-12-01', 30), chestDay('2026-12-20', 36)]);
  assert.equal(progress.percent, 20);
  assert.equal(progress.points.length, 2);
});

test('la stima dell’obiettivo segue la tendenza', () => {
  const points = ['2026-11-01', '2026-11-11', '2026-11-21', '2026-12-01'].map((date, index) => ({
    date,
    time: dayStart(date),
    value: 30 + index,
  }));
  assert.equal(forecastText(points, 32), 'Raggiunto il 21 nov 2026');
  assert.match(forecastText(points, 36), /^Stima: fine gennaio 2027$/);
  assert.match(forecastText(points.slice(0, 2), 36), /^Servono almeno 4/);
});

test('un backup torna identico', () => {
  state.sessions = [chestDay('2026-12-01'), chestDay('2026-12-20')];
  state.weights = [{ d: '2026-12-01', kg: 70 }];
  prepareData();
  const backup = createBackup(Date.now());
  const { sessions, plan } = structuredClone(state);
  resetState();
  restoreBackup(backup, () => {});
  assert.deepEqual(state.sessions, sessions);
  assert.deepEqual(state.plan, plan);
  assert.equal(state.weights.length, 1);
});

test('un backup rovinato non cambia niente', () => {
  state.sessions = [chestDay('2026-12-01')];
  prepareData();
  const before = structuredClone(state);
  assert.throws(() => restoreBackup('{"sessions": 3}', () => {}));
  assert.throws(() => restoreBackup('non è json', () => {}));
  assert.throws(() =>
    restoreBackup('{"sessions": []}', () => {
      throw new Error('la schermata non si disegna');
    }),
  );
  assert.deepEqual(state, before);
});

test('un backup importato durante un allenamento tiene gli esercizi di quell’allenamento', async () => {
  const { exercises, itemName, saveExercise } = await import('../js/domain/exercises.js');
  const { createItem, plans, rebuildPlans } = await import('../js/domain/plans.js');
  const { startWorkout, workoutItems } = await import('../js/domain/workout.js');
  const backup = createBackup(Date.now());
  saveExercise('u-mio', {
    name: 'Esercizio mio',
    primary: 'petto',
    secondary: [],
    bodyweight: false,
  });
  state.loads['u-mio'] = { kg: 12, d: '' };
  rebuildPlans();
  plans().A.ex.push(createItem('u-mio', { s: 3, r: 10 }));
  startWorkout('A');
  restoreBackup(backup, () => workoutItems().map(itemName));
  assert.equal(exercises['u-mio'].name, 'Esercizio mio');
  assert.equal(state.loads['u-mio'].kg, 12);
  assert.ok(state.act);
});
