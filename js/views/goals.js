/** Obiettivi di carico e diario delle trazioni, dentro le Statistiche. */
import { DAY_MS } from '../config.js';
import { ICONS } from '../data/icons.js';
import { exercises } from '../domain/exercises.js';
import { deletePullUps, PULL_UPS_GOAL, pullUpRecords, savePullUps } from '../domain/pull-ups.js';
import { forecastText } from '../domain/statistics.js';
import { save, state } from '../state.js';
import { $, onClick } from '../ui/dom.js';
import { bigInputHtml, bindQuickSteps, inputValue, quickStepsHtml } from '../ui/form.js';
import { drawLineChart } from '../ui/line-chart.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { dayStart, isDateKey, shortDate, today } from '../utils/dates.js';
import { formatNumber, parseNumber } from '../utils/numbers.js';
import { lastItem } from '../utils/objects.js';
import { escapeHtml } from '../utils/text.js';

const CHART_HEIGHT = 190;
const MAX_GOAL = 1000;
const MAX_PULL_UPS = 199;
const RECENT_PULL_UPS = 6;

/** Le trazioni si contano, i carichi si pesano: cambia solo come si scrivono. */
const goalUnit = (id) =>
  id === PULL_UPS_GOAL
    ? {
        name: 'Trazioni',
        unit: 'di fila',
        inputMode: 'numeric',
        steps: ['-1', '+1', '+2', '+5'],
        suggestion: 2,
        format: (value) => String(Math.round(value)),
        parse: (text) => Math.round(parseNumber(text) || 0),
      }
    : {
        name: escapeHtml(exercises[id].name),
        unit: 'kg',
        inputMode: 'decimal',
        steps: ['-2,5', '-1', '+1', '+2,5'],
        suggestion: 5,
        format: formatNumber,
        parse: (text) => parseNumber(text) || 0,
      };

/** Spazio ai lati del grafico, così il primo e l'ultimo punto non toccano il bordo. */
export function chartPeriod(firstTime) {
  const now = dayStart(today());
  const span = Math.max(14 * DAY_MS, now - firstTime);
  return {
    from: firstTime - span * 0.05 - DAY_MS,
    to: now + Math.max(DAY_MS, span * 0.04),
  };
}

/** @param {Array} points storia da cui stimare quando si arriva */
export function goalRowHtml(id, current, points) {
  const goal = state.goals[id];
  const text =
    goal == null
      ? '<b>Imposta un obiettivo</b>'
      : `<b>Obiettivo ${formatNumber(goal)} ${goalUnit(id).unit}</b><small>${forecastText(points, goal)}</small>`;
  return `
    <button class="goal-row" data-goal="${id}" data-current="${current ?? ''}">
      <span>${text}</span>${ICONS.edit}
    </button>`;
}

/** `onChange` riceve l'esercizio o le trazioni da rimettere in vista. */
export function bindGoalRows(onChange) {
  onClick('[data-goal]', ({ dataset }) => {
    const current = dataset.current === '' ? null : Number(dataset.current);
    editGoal(dataset.goal, current, onChange);
  });
}

function editGoal(id, current, onChange) {
  const goal = state.goals[id];
  const { name, unit, inputMode, steps, suggestion, format, parse } = goalUnit(id);
  const suggested = current == null ? null : current + suggestion;
  const initial = goal ?? suggested;

  openSheet(`
    <h3>Obiettivo · ${name}</h3>
    <div class="sheet-subtitle">${current == null ? 'Scrivi dove vuoi arrivare.' : `Adesso sei a ${format(current)} ${unit}.`}</div>
    ${bigInputHtml({ id: 'goal-value', value: initial == null ? '' : format(initial), unit, inputMode })}
    ${quickStepsHtml(steps)}
    <button class="button is-primary" id="goal-save">Salva obiettivo</button>
    ${goal == null ? '' : '<button class="button is-danger" id="goal-remove">Togli obiettivo</button>'}`);

  bindQuickSteps($('#goal-value'), format);
  onClick('#goal-save', () => {
    const value = parse(inputValue('#goal-value'));
    if (value <= 0 || value > MAX_GOAL) {
      toast('Valore non valido');
      return;
    }
    state.goals[id] = value;
    save();
    closeSheet();
    onChange(id);
    toast('Obiettivo salvato');
  });
  onClick('#goal-remove', () => {
    delete state.goals[id];
    save();
    closeSheet();
    onChange(id);
    toast('Obiettivo tolto');
  });
}

/* ---------- Trazioni ---------- */

const toPoints = (records) => records.map(({ d, n }) => ({ date: d, time: dayStart(d), value: n }));

function lastPullUpsText(records) {
  if (!records.length) return 'Segna quante ne fai di fila';
  const last = lastItem(records);
  const best = Math.max(...records.map((record) => record.n));
  return `di fila · ${shortDate(last.d)}${best > last.n ? ` · massimo ${best}` : ''}`;
}

function recentPullUpsHtml(records) {
  if (!records.length) return '';
  const buttons = records
    .slice(-RECENT_PULL_UPS)
    .reverse()
    .map(
      ({ d, n }) =>
        `<button data-pull-ups="${d}" class="numeric"><b>${n}</b> ${shortDate(d)}</button>`,
    );
  return `<div class="pull-ups-history">${buttons.join('')}</div>`;
}

export function pullUpsHtml() {
  const records = pullUpRecords();
  const last = lastItem(records);
  const hasGoal = state.goals[PULL_UPS_GOAL] != null;
  return `
    <div class="section-title">Trazioni</div>
    <div class="card" id="pull-ups">
      <div class="pull-ups-header">
        <div><b class="numeric">${last ? last.n : '—'}</b><span>${lastPullUpsText(records)}</span></div>
        <button class="button is-primary" id="pull-ups-add">${ICONS.plus}Segna</button>
      </div>
      ${records.length > 1 ? `<svg id="pull-ups-chart" class="line-chart" role="img" aria-label="Grafico delle trazioni" style="height:${CHART_HEIGHT}px;width:100%;display:block;margin-top:10px"></svg>` : ''}
      ${last || hasGoal ? goalRowHtml(PULL_UPS_GOAL, last?.n, toPoints(records)) : ''}
      ${recentPullUpsHtml(records)}
    </div>`;
}

export function bindPullUps(onChange) {
  onClick('#pull-ups-add', () => editPullUps(null, onChange));
  onClick('[data-pull-ups]', ({ dataset }) => editPullUps(dataset.pullUps, onChange));
  const points = toPoints(pullUpRecords());
  if (points.length < 2) return;
  requestAnimationFrame(() =>
    drawLineChart($('#pull-ups-chart'), {
      points,
      ...chartPeriod(points[0].time),
      goal: state.goals[PULL_UPS_GOAL],
      height: CHART_HEIGHT,
      wholeNumbers: true,
      unit: ' di fila',
    }),
  );
}

function editPullUps(date, onChange) {
  const records = pullUpRecords();
  const existing = records.find((record) => record.d === date);
  const count = (existing || lastItem(records))?.n ?? '';

  openSheet(`
    <h3>${existing ? 'Modifica trazioni' : 'Trazioni di fila'}</h3>
    <div class="sheet-subtitle">Il massimo che hai fatto senza staccarti.</div>
    ${bigInputHtml({ id: 'pull-ups-count', value: count, unit: 'di fila', inputMode: 'numeric' })}
    ${quickStepsHtml(['-5', '-1', '+1', '+5'])}
    <div class="field-label">Data</div>
    <input type="date" id="pull-ups-date" value="${existing ? date : today()}" max="${today()}">
    <div style="height:16px"></div>
    <button class="button is-primary" id="pull-ups-save">Salva</button>
    ${existing ? '<button class="button is-danger" id="pull-ups-delete">Elimina</button>' : ''}`);

  bindQuickSteps($('#pull-ups-count'), (value) => String(Math.floor(value)));
  onClick('#pull-ups-save', () => {
    const newCount = parseInt(inputValue('#pull-ups-count'), 10);
    const newDate = $('#pull-ups-date').value;
    if (!(newCount > 0 && newCount <= MAX_PULL_UPS)) {
      toast('Scrivi quante ne hai fatte');
      return;
    }
    if (!isDateKey(newDate) || newDate > today()) {
      toast('Data non valida');
      return;
    }
    savePullUps(newDate, newCount, existing?.d);
    save();
    closeSheet();
    onChange(PULL_UPS_GOAL);
    toast('Trazioni salvate');
  });
  onClick('#pull-ups-delete', () => {
    deletePullUps(date);
    save();
    closeSheet();
    onChange();
    toast('Eliminato');
  });
}
