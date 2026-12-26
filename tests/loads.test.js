import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { createEntry, createSession, resetState } from './setup.js';
import {
  freeDetail,
  joinDetail,
  liftedKg,
  loadAtDate,
  loadText,
  writtenKg,
} from '../js/domain/loads.js';
import {
  addManualSession,
  bestKg,
  entryResults,
  entryVolume,
  personalRecords,
  shouldIncreaseLoad,
} from '../js/domain/sessions.js';
import { state } from '../js/state.js';

beforeEach(() => resetState());

test('i kg sollevati contano entrambi i lati e il bilanciere', () => {
  assert.equal(liftedKg('panca-piana', 5, 'a lato'), 30);
  assert.equal(liftedKg('push-down', 4.5, 'a braccio'), 9);
  assert.equal(liftedKg('chest-press', 29, ''), 29);
  assert.equal(liftedKg('alzate-laterali', 2.3, '+ 1,3'), 3.5999999999999996);
  assert.equal(writtenKg(2.3, '+ 1,3'), 3.6);
});

test('il dettaglio libero si separa dal tipo di peso', () => {
  assert.equal(freeDetail('a lato · + 1,3'), '+ 1,3');
  assert.equal(joinDetail('lato', '+ 1,3'), 'a lato · + 1,3');
  assert.equal(joinDetail('tot', ''), '');
});

test('testo del carico', () => {
  assert.equal(loadText('hammer-curl'), 'Imposta carico');
  assert.equal(loadText('dip'), 'Corpo libero');
  state.loads['lat-machine'] = { kg: 45, d: '', ps: [39, 39, 45] };
  assert.equal(loadText('lat-machine'), '39–45 kg');
});

test('volume, serie incomplete e record', () => {
  const entry = createEntry('chest-press', { kg: 35, ps: [30, 35], done: 2, rp: [10, 8] });
  assert.equal(entryVolume(entry), 30 * 10 + 35 * 8);
  assert.equal(bestKg(entry), 30);
  assert.deepEqual(entryResults(entry), ['30·35 kg', '10·8 rip']);
});

test('i record ignorano gli allenamenti aggiunti a mano', () => {
  state.sessions = [
    createSession('2026-01-01', [createEntry('chest-press', { kg: 30 })]),
    createSession('2026-01-08', [createEntry('chest-press', { kg: 99 })], { manual: 1 }),
    createSession('2026-01-15', [createEntry('chest-press', { kg: 32 })]),
  ];
  assert.deepEqual(personalRecords()['chest-press'], { kg: 32, date: '2026-01-15', previous: 30 });
});

test('consiglia di salire dopo tre allenamenti completi con lo stesso carico', () => {
  const complete = () => createEntry('chest-press', { kg: 29 });
  state.sessions = ['2026-01-01', '2026-01-08'].map((date) => createSession(date, [complete()]));
  assert.equal(shouldIncreaseLoad('chest-press'), false);
  state.sessions.push(createSession('2026-01-15', [complete()]));
  assert.equal(shouldIncreaseLoad('chest-press'), true);
  state.sessions[2].ex[0].done = 2;
  assert.equal(shouldIncreaseLoad('chest-press'), false);
});

test('un allenamento aggiunto a mano usa i carichi di quella data', () => {
  state.sessions = [
    createSession('2026-01-01', [createEntry('chest-press', { kg: 20 })]),
    createSession('2026-03-01', [createEntry('chest-press', { kg: 40 })]),
  ];
  state.loads['chest-press'] = { kg: 50, d: '' };
  assert.equal(loadAtDate('chest-press', '2026-02-01').kg, 20);
  assert.equal(loadAtDate('chest-press', '2025-12-01').kg, 20);
  addManualSession('A', '2026-02-01', new Date('2026-02-01T18:00:00').getTime());
  const added = state.sessions.at(-1).ex.find((entry) => entry.id === 'chest-press');
  assert.equal(added.kg, 20);
});
