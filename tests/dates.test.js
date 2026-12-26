import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countdown,
  durationText,
  fullDate,
  parseDateKey,
  previousWeek,
  stopwatch,
  toDateKey,
  weekStart,
} from '../js/utils/dates.js';
import { clampInteger, formatDecimal, formatNumber, parseNumber } from '../js/utils/numbers.js';
import { cleanText, escapeHtml, normalizeText } from '../js/utils/text.js';

test('una data fa andata e ritorno', () => {
  assert.equal(toDateKey(parseDateKey('2026-12-31')), '2026-12-31');
  assert.equal(fullDate('2026-12-24'), '24 dic 2026');
});

test('la settimana comincia di lunedì, anche a cavallo dell’anno', () => {
  assert.equal(toDateKey(weekStart(parseDateKey('2027-01-03'))), '2026-12-28');
  assert.equal(toDateKey(weekStart(parseDateKey('2026-12-28'))), '2026-12-28');
});

test('la settimana prima è giusta anche col cambio dell’ora', () => {
  const afterChange = weekStart(parseDateKey('2026-10-26'));
  assert.equal(toDateKey(previousWeek(afterChange)), '2026-10-19');
  const afterSpring = weekStart(parseDateKey('2026-03-30'));
  assert.equal(toDateKey(previousWeek(afterSpring)), '2026-03-23');
});

test('tempi', () => {
  assert.equal(countdown(89_001), '1:30');
  assert.equal(countdown(-5), '0:00');
  assert.equal(stopwatch(3_730_000), '1:02:10');
  assert.equal(durationText(65 * 60_000), '1 h 05');
});

test('numeri scritti all’italiana', () => {
  assert.equal(parseNumber(' 11,25 '), 11.25);
  assert.equal(parseNumber('abc'), null);
  assert.equal(formatNumber(11.25), '11,25');
  assert.equal(formatNumber(null), '—');
  assert.equal(formatDecimal(70), '70,0');
  assert.equal(clampInteger('99', 1, 10, 3), 10);
  assert.equal(clampInteger('x', 1, 10, 3), 3);
});

test('il testo dell’utente non può diventare HTML', () => {
  assert.equal(escapeHtml('<b>"ciao"</b>'), '&lt;b&gt;&quot;ciao&quot;&lt;/b&gt;');
  assert.equal(cleanText('  <Push> & "Pull" ', 20), 'Push  Pull');
  assert.equal(normalizeText('Più Forza'), 'piu forza');
});
