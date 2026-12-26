import { DAY_MS, LIME } from '../config.js';
import { ICONS } from '../data/icons.js';
import { PLAN_ICONS } from '../data/plan-icons.js';
import { SPORTS } from '../data/sports.js';
import { exercises } from '../domain/exercises.js';
import { activePlanKeys, allPlanKeys, plans } from '../domain/plans.js';
import { PULL_UPS_GOAL } from '../domain/pull-ups.js';
import { oldestFirst, personalRecords } from '../domain/sessions.js';
import { daysForAverage, loadHistory, loadProgress, weekStreak } from '../domain/statistics.js';
import { state } from '../state.js';
import { animateNumbers, countUpAttributes } from '../ui/count-up.js';
import { $, $$, onClick } from '../ui/dom.js';
import { segmentedHtml } from '../ui/form.js';
import { drawLineChart } from '../ui/line-chart.js';
import { isTabOpen, isWorkoutOnScreen, render, showPage } from '../ui/router.js';
import {
  dayStart,
  durationText,
  fullDate,
  mondayIndex,
  parseDateKey,
  today,
  toDateKey,
} from '../utils/dates.js';
import { formatDecimal, formatNumber, sum } from '../utils/numbers.js';
import { countText, escapeHtml, plural } from '../utils/text.js';
import { bindGoalRows, bindPullUps, chartPeriod, goalRowHtml, pullUpsHtml } from './goals.js';
import { openHangar } from './hangar.js';
import { bindMuscleMap, muscleMapHtml } from './muscle-map.js';

const ALL_TIME = 0;
const PERIODS = [
  [30, '1 mese'],
  [91, '3 mesi'],
  [182, '6 mesi'],
  [365, '1 anno'],
  [ALL_TIME, 'Tutto'],
];
/** Da lunedì a domenica: nome intero per il titolo, le prime tre lettere sotto le barre. */
const WEEKDAY_NAMES = [
  'lunedì',
  'martedì',
  'mercoledì',
  'giovedì',
  'venerdì',
  'sabato',
  'domenica',
];
const CHART_HEIGHT = 220;
const MIN_LABELED_SHARE = 0.1;

let period = 30;
let includesExtras = false;
/** Cosa rimettere in vista dopo aver cambiato un obiettivo. */
let highlighted = null;

/** L'interruttore degli extra si spegne ogni volta che si esce dall'app. */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !includesExtras) return;
  includesExtras = false;
  if (isTabOpen('stats') && !isWorkoutOnScreen()) render();
});

function renderStatistics() {
  const start = period ? toDateKey(Date.now() - period * DAY_MS) : '';
  const isInPeriod = (activity) => activity.date > start;
  const sessions = oldestFirst(state.sessions.filter(isInPeriod));
  const sports = state.acts.filter(isInPeriod);
  const progress = loadProgress(sessions);

  showPage(`
    <div class="view">
      ${headerHtml()}
      ${includesExtras ? activitySummaryHtml(sessions, sports) : ''}
      ${sessions.length ? sessionsHtml(sessions, progress) : `${EMPTY_HTML}${pullUpsHtml()}${recordsHtml()}`}
    </div>`);

  animateNumbers($('#app'));
  onClick('[data-period]', ({ dataset }) => {
    period = Number(dataset.period);
    render();
  });
  onClick('#extras-switch', () => {
    includesExtras = !includesExtras;
    render();
  });
  onClick('#open-hangar', () => {
    const [, label] = PERIODS.find(([days]) => days === period);
    openHangar(totalVolume(sessions), period === ALL_TIME ? null : label);
  });
  onClick('[data-progress]', (row) => toggleProgressChart(row, progress));
  if (sessions.length) bindMuscleMap($('#muscle-map'));
  bindPullUps(refresh);
  bindGoalRows(refresh);
  showHighlighted();
}

export const statisticsView = { render: renderStatistics };

function refresh(goalId = null) {
  highlighted = goalId;
  render();
}

function showHighlighted() {
  const id = highlighted;
  highlighted = null;
  if (!id) return;
  const row = $$('[data-progress]').find((element) => element.dataset.progress === id);
  row?.click();
  (row || (id === PULL_UPS_GOAL && $('#pull-ups')))?.scrollIntoView?.({ block: 'center' });
}

/* ---------- Intestazione ---------- */

const headerHtml = () => `
  <div class="page-header"><div><h1>Statistiche</h1><p>Frequenza, schede e carichi</p></div></div>
  <div class="segmented">${segmentedHtml('period', PERIODS, period)}</div>
  <div class="extras-switch">
    <span>Includi sport ed extra</span>
    <button class="switch is-small${includesExtras ? ' is-active' : ''}" id="extras-switch" aria-label="Includi sport ed extra"></button>
  </div>`;

const EMPTY_HTML = `
  <div class="empty-state"><b>Nessun allenamento nel periodo</b>Completa un allenamento e qui vedrai frequenza, schede preferite e progressi sui carichi.</div>`;

/** Palestra e sport insieme, solo con l'interruttore acceso. */
function activitySummaryHtml(sessions, sports) {
  const total = sessions.length + sports.length;
  const weeks = daysForAverage([...state.sessions, ...state.acts], period) / 7;
  const rows = [
    { name: 'Palestra', color: LIME, icon: PLAN_ICONS.A, count: sessions.length, isGym: true },
    ...SPORTS.map((sport) => ({
      ...sport,
      count: sports.filter((activity) => activity.k === sport.key).length,
    })),
  ]
    .filter((row) => row.count)
    .sort((a, b) => b.count - a.count);
  const rowHtml = ({ name, color, icon, count, isGym }) => `
    <div class="activity-row${isGym ? ' is-gym' : ''}" style="--tint:${color}">
      <span class="activity-icon">${icon}</span>
      <span class="activity-name">${name}</span>
      <span class="activity-bar"><i style="width:${(count / rows[0].count) * 100}%"></i></span>
      <b class="numeric">${count}</b>
    </div>`;
  return `
    <div class="card activity-summary">
      <div class="activity-total">
        <b class="numeric" ${countUpAttributes(total)}>0</b>
        <span>${plural(total, 'allenamento', 'allenamenti')} in tutto<br><span class="numeric">${formatDecimal(total / weeks)}</span> a settimana</span>
      </div>
      ${rows.map(rowHtml).join('') || '<div class="activity-name" style="color:var(--text-muted)">Niente nel periodo</div>'}
    </div>`;
}

/* ---------- Allenamenti del periodo ---------- */

const totalVolume = (sessions) => sum(sessions, (session) => session.vol);

function sessionsHtml(sessions, progress) {
  return `
    ${heroHtml(sessions)}
    ${totalsHtml(sessions)}
    ${planShareHtml(sessions)}
    <div class="section-title">Muscoli · ultimi 7 giorni</div>
    <div class="card" id="muscle-map">${muscleMapHtml()}</div>
    ${weekdaysHtml(sessions)}
    <div class="section-title">Progressione carichi</div>
    <div class="card" style="padding:4px 18px">${progress.map(progressRowHtml).join('')}</div>
    ${recordsHtml()}
    ${pullUpsHtml()}`;
}

function averageDuration(sessions) {
  const timed = sessions.filter((session) => !session.manual && session.dur > 0);
  return timed.length ? sum(timed, (session) => session.dur) / timed.length : 0;
}

function heroHtml(sessions) {
  const count = sessions.length;
  const perWeek = count / (daysForAverage(state.sessions, period) / 7);
  const streak = weekStreak();
  const duration = averageDuration(sessions);
  return `
    <div class="hero">
      <div class="big-number numeric" ${countUpAttributes(count)}>0</div>
      <div class="hero-label">${plural(count, 'allenamento', 'allenamenti')} in palestra</div>
      <div class="hero-metrics">
        <div><b class="numeric" ${countUpAttributes(perWeek, 1)}>0</b><span>a settimana</span></div>
        <div><b class="numeric" ${countUpAttributes(streak)}>0</b><span>${plural(streak, 'settimana', 'settimane')} di fila da 3+</span></div>
        <div><b class="numeric">${duration ? durationText(duration) : '—'}</b><span>durata media</span></div>
      </div>
    </div>`;
}

const totalsHtml = (sessions) => `
  <div class="metrics">
    <button class="metric-button" id="open-hangar"><b class="numeric" ${countUpAttributes(Math.round(totalVolume(sessions)))}>0</b><span>kg sollevati ›</span></button>
    <div><b class="numeric" ${countUpAttributes(sum(sessions, (session) => session.sets))}>0</b><span>serie totali</span></div>
  </div>`;

function planShareHtml(sessions) {
  const countOf = (key) => sessions.filter((session) => session.w === key).length;
  const used = allPlanKeys().filter(countOf);
  const listed = allPlanKeys().filter((key) => !plans()[key].arc || countOf(key));
  // A parità di allenamenti vince la prima tra quelle attive.
  const [favorite] = [
    ...new Set([...activePlanKeys(), ...sessions.map((session) => session.w)]),
  ].sort((a, b) => countOf(b) - countOf(a));
  const shareHtml = (key) => {
    const share = countOf(key) / sessions.length;
    const label = share < MIN_LABELED_SHARE ? '' : `${Math.round(share * 100)}%`;
    return `<div style="--tint:${plans()[key].c};flex:${countOf(key)}">${label}</div>`;
  };
  const legendHtml = (key) => `
    <div style="--tint:${plans()[key].c}"><i></i><b>${plans()[key].name}</b> <span class="numeric">${countText(countOf(key), 'volta', 'volte')}</span></div>`;
  return `
    <div class="section-title">Schede: la più fatta è ${plans()[favorite].name}</div>
    <div class="card">
      <div class="split-bar">${used.map(shareHtml).join('')}</div>
      <div class="split-legend">${listed.map(legendHtml).join('')}</div>
    </div>`;
}

function weekdaysHtml(sessions) {
  const counts = Array(7).fill(0);
  sessions.forEach((session) => {
    counts[mondayIndex(parseDateKey(session.date))]++;
  });
  const most = Math.max(...counts);
  const top = counts.indexOf(most);
  const bars = counts.map((count, day) => {
    const name = WEEKDAY_NAMES[day];
    const label = name[0].toUpperCase() + name.slice(1, 3);
    return `
      <div class="${day === top ? 'is-top' : ''}"><b class="numeric">${count || ''}</b><i style="height:${(count / most) * 100}%"></i>${label}</div>`;
  });
  return `
    <div class="section-title">Il tuo giorno è il ${WEEKDAY_NAMES[top]}</div>
    <div class="card"><div class="weekday-bars">${bars.join('')}</div></div>`;
}

function recordsHtml() {
  const records = Object.entries(personalRecords()).sort((a, b) =>
    a[1].date < b[1].date ? 1 : -1,
  );
  if (!records.length) return '';
  const rows = records.map(([id, { kg, date, previous }]) => {
    const before = previous == null ? '' : ` · prima ${formatNumber(previous)} kg`;
    return `
      <div class="record-row">
        <span><b>${escapeHtml(exercises[id].name)}</b><small>${fullDate(date)}${before}</small></span>
        <b class="numeric">${formatNumber(kg)} kg</b>
      </div>`;
  });
  return `
    <div class="section-title">Record personali</div>
    <div class="card" style="padding:4px 18px">${rows.join('')}</div>`;
}

/* ---------- Progressione carichi ---------- */

function sparklineSvg(points) {
  if (points.length < 2) return '';
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const coordinates = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 60 + 2;
    const y = 24 - ((value - min) / range) * 20;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `<svg viewBox="0 0 64 28" preserveAspectRatio="none"><polyline fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${coordinates.join(' ')}"/></svg>`;
}

function trendClass(percent) {
  if (percent > 0.05) return 'trend-up';
  return percent < -0.05 ? 'trend-down' : 'trend-flat';
}

function progressRowHtml({ id, points, first, last, percent }) {
  const trend = trendClass(percent);
  const visits = countText(points.length, 'seduta', 'sedute');
  return `
    <button class="progress-row" data-progress="${id}">
      <span class="text"><b>${escapeHtml(exercises[id].name)}</b><span class="numeric">${formatNumber(first)} → ${formatNumber(last)} kg · ${visits}</span></span>
      <span class="${trend}">${sparklineSvg(points)}</span>
      <span class="percent numeric ${trend}">${percent > 0 ? '+' : ''}${Math.round(percent)}%</span>
      <span class="chevron">${ICONS.chevronRight}</span>
    </button>`;
}

function closeProgressCharts() {
  $$('.progress-row.is-open').forEach((row) => row.classList.remove('is-open'));
  $$('.progress-chart').forEach((chart) => chart.remove());
}

/** Se ne può tenere aperto uno alla volta. */
function toggleProgressChart(row, progress) {
  const wasOpen = row.classList.contains('is-open');
  closeProgressCharts();
  if (wasOpen) return;
  row.classList.add('is-open');

  const id = row.dataset.progress;
  const { points, last } = progress.find((item) => item.id === id);
  const container = document.createElement('div');
  container.className = 'progress-chart';
  container.innerHTML = `
    <svg id="progress-chart" class="line-chart" role="img" aria-label="Grafico del carico nel tempo"></svg>
    ${goalRowHtml(id, last, loadHistory(id))}`;
  row.after(container);
  bindGoalRows(refresh);

  const { from, to } = chartPeriod(points[0].time);
  requestAnimationFrame(() =>
    drawLineChart($('#progress-chart'), {
      points,
      from: period ? dayStart(today()) - period * DAY_MS : from,
      to,
      goal: state.goals[id],
      height: CHART_HEIGHT,
    }),
  );
}
