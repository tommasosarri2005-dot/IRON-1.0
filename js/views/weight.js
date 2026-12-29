/** Diario del peso. */
import { DAY_MS } from '../config.js';
import { ICONS } from '../data/icons.js';
import { deleteWeighIn, isValidWeight, saveWeighIn, weighIns } from '../domain/weights.js';
import { save, state } from '../state.js';
import { linkStatusText, linkTitle, openWeightLink } from '../stormo/link-sheet.js';
import { animateNumbers, countUpAttributes } from '../ui/count-up.js';
import { $, onClick } from '../ui/dom.js';
import {
  bigInputHtml,
  bindQuickSteps,
  inputValue,
  quickStepsHtml,
  segmentedHtml,
} from '../ui/form.js';
import { drawLineChart } from '../ui/line-chart.js';
import { render, showPage } from '../ui/router.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { dayStart, daysAgoText, fullDate, isDateKey, today, weekdayName } from '../utils/dates.js';
import { formatDecimal, parseNumber } from '../utils/numbers.js';
import { lastItem } from '../utils/objects.js';
import { countText } from '../utils/text.js';

const ALL_TIME = 0;
/** [giorni, testo del pulsante, testo esteso] */
const PERIODS = [
  [30, '1M', '1 mese'],
  [61, '2M', '2 mesi'],
  [91, '3M', '3 mesi'],
  [182, '6M', '6 mesi'],
  [365, '1A', '1 anno'],
  [730, '2A', '2 anni'],
  [ALL_TIME, 'Tutto', ''],
];
const CHART_HEIGHT = 290;
const FIRST_WEIGHT_KG = 70;
const STEPS = ['-1', '-0,1', '+0,1', '+1'];
const SAME_WEIGHT_KG = 0.05;

let period = 365;

/** Il grafico si ridisegna quando cambia la larghezza, per esempio ruotando il telefono. */
const chartObserver = new ResizeObserver(() => drawChart());

const isSameWeight = (difference) => Math.abs(difference) < SAME_WEIGHT_KG;

function signedKg(difference) {
  const sign = difference > 0 ? '+' : difference < 0 ? '−' : '';
  return `${sign}${formatDecimal(Math.abs(difference))}`;
}

/** Verde se ci si avvicina all'obiettivo, che può essere sia salire sia scendere. */
function changeClass(difference, startKg) {
  if (isSameWeight(difference)) return 'trend-flat';
  const isGood = state.wgoal < startKg ? difference < 0 : difference > 0;
  return isGood ? 'trend-up' : 'trend-down';
}

/** La pesata con cui confrontare quella di oggi: l'ultima prima del periodo, o la prima dentro. */
function findPeriodStart(all) {
  if (!period) return all[0];
  const start = dayStart(today()) - period * DAY_MS;
  const before = all.filter(({ d }) => dayStart(d) < start);
  return lastItem(before) || all[0];
}

function headerHtml(all) {
  const last = lastItem(all);
  if (!last) return '';
  const start = findPeriodStart(all);
  const difference = last.kg - start.kg;
  const missing = last.kg - state.wgoal;
  const [, , periodName] = PERIODS.find(([days]) => days === period);
  return `
    <div class="weight-header">
      <div class="big-number numeric"><span ${countUpAttributes(last.kg, 1)}>0</span><small>kg</small></div>
      <div class="weight-change numeric ${changeClass(difference, start.kg)}">${signedKg(difference)} kg ${periodName ? `in ${periodName}` : "dall'inizio"}</div>
      <button class="goal-button" id="weight-goal">Obiettivo <b class="numeric">${formatDecimal(state.wgoal)} kg</b> · ${isSameWeight(missing) ? 'raggiunto' : `mancano ${formatDecimal(Math.abs(missing))} kg`} ${ICONS.edit}</button>
    </div>`;
}

function historyRowHtml({ d, kg }, previous) {
  const difference = previous ? kg - previous.kg : null;
  const change = previous ? signedKg(difference) : '';
  const color = previous ? changeClass(difference, previous.kg) : '';
  return `
    <button class="weight-row" data-weigh-in="${d}">
      <span class="date">${fullDate(d)}<span>${weekdayName(d)}</span></span>
      <span class="value numeric">${formatDecimal(kg)}</span>
      <span class="difference numeric ${color}">${change}</span>
    </button>`;
}

const EMPTY_HTML = `
  <div class="weight-chart-card is-empty">
    <b>Ancora nessuna pesata</b>
    <span>Tocca «Nuova pesata»: da qui parte il grafico.</span>
  </div>`;

function chartHtml(all) {
  return `
    <div class="segmented">${segmentedHtml('weight-period', PERIODS, period)}</div>
    <div class="weight-chart-card">
      <svg id="weight-chart" class="line-chart" role="img" aria-label="Grafico del peso nel tempo"></svg>
      <div class="chart-legend">
        <span><i></i>Peso</span>
        <span><i class="is-average"></i>Andamento medio</span>
        <span><i class="is-goal"></i>Obiettivo</span>
        <span><i class="is-gap"></i>Senza pesate</span>
      </div>
    </div>
    <div class="section-title">Storico · ${countText(all.length, 'pesata', 'pesate')}</div>
    <div>${all
      .map((weighIn, index) => historyRowHtml(weighIn, all[index - 1]))
      .reverse()
      .join('')}</div>`;
}

/** Il collegamento con YOLK, in fondo alla pagina. */
const linkRowHtml = () => `
  <div class="section-title">STORMO</div>
  <button class="weight-row is-link" id="weight-link">
    <span class="date"><b data-link-title>${linkTitle()}</b><span data-link-status>${linkStatusText()}</span></span>
    ${ICONS.chevronRight}
  </button>`;

function renderWeight() {
  const all = weighIns();
  const last = lastItem(all);
  showPage(`
    <div class="view">
      <div class="page-header"><div><h1>Peso</h1><p>Diario delle pesate</p></div></div>
      ${headerHtml(all)}
      <div class="weight-add">
        <button class="button is-primary" id="weight-new">${ICONS.plus}Nuova pesata</button>
        ${last ? `<div class="weight-ago">Ultima pesata<b>${daysAgoText(last.d)}</b></div>` : ''}
      </div>
      ${all.length ? chartHtml(all) : EMPTY_HTML}
      ${linkRowHtml()}
    </div>`);

  animateNumbers($('#app'));
  onClick('#weight-new', () => editWeighIn());
  onClick('#weight-goal', editWeightGoal);
  onClick('#weight-link', openWeightLink);
  onClick('[data-weight-period]', ({ dataset }) => {
    period = Number(dataset.weightPeriod);
    render();
  });
  onClick('[data-weigh-in]', ({ dataset }) => editWeighIn(dataset.weighIn));
  chartObserver.disconnect();
  if (!all.length) return;
  drawChart();
  chartObserver.observe($('#weight-chart'));
}

export const weightView = { render: renderWeight };

function drawChart() {
  const all = weighIns();
  if (!all.length) return;
  const now = dayStart(today());
  const first = dayStart(all[0].d);
  const span = period ? period * DAY_MS : now - first;
  drawLineChart($('#weight-chart'), {
    points: all.map(({ d, kg }) => ({ date: d, time: dayStart(d), value: kg })),
    from: period ? now - span : first - span * 0.03 - DAY_MS,
    to: now + Math.max(DAY_MS, span * 0.04),
    goal: state.wgoal,
    height: CHART_HEIGHT,
    showAverage: true,
  });
}

/* ---------- Finestre ---------- */

function weighInHint(existing, last) {
  if (existing) return 'Correggi il valore o la data.';
  const advice = 'Al mattino, prima di colazione.';
  if (!last) return advice;
  return `${advice} Ultima: ${formatDecimal(last.kg)} kg, ${daysAgoText(last.d)}`;
}

function editWeighIn(date) {
  const all = weighIns();
  const last = lastItem(all);
  const existing = all.find(({ d }) => d === date);
  const kg = (existing || last)?.kg ?? FIRST_WEIGHT_KG;

  openSheet(`
    <h3>${existing ? 'Modifica pesata' : 'Nuova pesata'}</h3>
    <div class="sheet-subtitle">${weighInHint(existing, last)}</div>
    ${bigInputHtml({ id: 'weight-kg', value: formatDecimal(kg), unit: 'kg' })}
    ${quickStepsHtml(STEPS)}
    <div class="field-label">Data</div>
    <input type="date" id="weight-date" value="${existing ? date : today()}" max="${today()}">
    <div style="height:16px"></div>
    <button class="button is-primary" id="weight-save">Salva</button>
    ${existing ? '<button class="button is-danger" id="weight-delete">Elimina pesata</button>' : ''}`);

  bindQuickSteps($('#weight-kg'), formatDecimal);
  onClick('#weight-save', () => {
    const newKg = parseNumber(inputValue('#weight-kg'));
    const newDate = $('#weight-date').value;
    if (!isValidWeight(newKg)) {
      toast('Peso non valido');
      return;
    }
    if (!isDateKey(newDate) || newDate > today()) {
      toast('Data non valida');
      return;
    }
    saveWeighIn(newDate, newKg, existing?.d);
    save();
    closeSheet();
    render();
    toast(existing ? 'Pesata aggiornata' : 'Pesata salvata');
  });
  onClick('#weight-delete', () => {
    deleteWeighIn(date);
    save();
    closeSheet();
    render();
    toast('Pesata eliminata');
  });
}

function editWeightGoal() {
  openSheet(`
    <h3>Obiettivo</h3>
    <div class="sheet-subtitle">La linea tratteggiata sul grafico si sposta di conseguenza.</div>
    ${bigInputHtml({ id: 'weight-goal-kg', value: formatDecimal(state.wgoal), unit: 'kg' })}
    ${quickStepsHtml(STEPS)}
    <button class="button is-primary" id="weight-goal-save">Salva obiettivo</button>`);

  bindQuickSteps($('#weight-goal-kg'), formatDecimal);
  onClick('#weight-goal-save', () => {
    const kg = parseNumber(inputValue('#weight-goal-kg'));
    if (!isValidWeight(kg)) {
      toast('Valore non valido');
      return;
    }
    state.wgoal = Math.round(kg * 10) / 10;
    save();
    closeSheet();
    render();
    toast('Obiettivo aggiornato');
  });
}
