/** Il riepilogo a tutto schermo di fine allenamento, prima di salvare. */
import { letScreenSleep } from '../device/wake-lock.js';
import { MINUTE_MS } from '../config.js';
import { LANDMARKS } from '../data/landmarks.js';
import { plans } from '../domain/plans.js';
import {
  bestKg,
  entryResults,
  personalRecords,
  timeRange,
  totalLiftedKg,
} from '../domain/sessions.js';
import {
  buildSession,
  finishedCardioIndex,
  finishWorkout,
  isValidDistance,
  isWorkoutComplete,
  setDistance,
} from '../domain/workout.js';
import { save, state } from '../state.js';
import { throwConfetti } from '../ui/confetti.js';
import { animateNumbers, countUpAttributes } from '../ui/count-up.js';
import { $, $$, onClick } from '../ui/dom.js';
import { render, selectTab } from '../ui/router.js';
import { closeSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { formatNumber, parseNumber } from '../utils/numbers.js';
import { escapeHtml } from '../utils/text.js';
import { tonsText } from './hangar.js';

const LEAVE_MS = 320;

function newRecords(session) {
  const records = personalRecords();
  return session.ex
    .map((entry) => ({ name: entry.n, before: records[entry.id]?.kg, now: bestKg(entry) }))
    .filter(({ before, now }) => now != null && before != null && now > before);
}

function newLandmarks(session) {
  const before = totalLiftedKg() / 1000;
  const after = before + session.vol / 1000;
  return LANDMARKS.filter(({ tons }) => before < tons && after >= tons);
}

/** `rows` è una lista di [nome, valore]. */
function highlightHtml(title, rows) {
  if (!rows.length) return '';
  const lines = rows.map(
    ([name, value]) => `<div><span>${name}</span><b class="numeric">${value}</b></div>`,
  );
  return `<div class="summary-highlight"><b>${title}</b>${lines.join('')}</div>`;
}

function recordsHtml(session) {
  const records = newRecords(session);
  const title = records.length === 1 ? 'Nuovo record' : `${records.length} nuovi record`;
  const rows = records.map(({ name, before, now }) => [
    escapeHtml(name),
    `${formatNumber(before)} → ${formatNumber(now)} kg`,
  ]);
  return highlightHtml(title, rows);
}

const landmarksHtml = (session) =>
  highlightHtml(
    "Nuovo nell'hangar",
    newLandmarks(session).map(({ name, tons }) => [name, tonsText(tons)]),
  );

function exerciseHtml(entry) {
  const results = [`${entry.done}/${entry.s}`, ...entryResults(entry)].join(' · ');
  return `<div><span>${escapeHtml(entry.n)}</span><b class="numeric">${results}</b></div>`;
}

function cardioHtml(entries) {
  const cardio = entries.find((entry) => entry.min);
  if (!cardio?.done) return '';
  const km = cardio.km ? formatNumber(cardio.km) : '';
  return `
    <div>
      <span>Cyclette · ${cardio.min} min</span>
      <b class="numeric"><input id="summary-km" class="numeric" inputmode="decimal" value="${km}" placeholder="—" aria-label="Chilometri di cyclette"> km</b>
    </div>`;
}

const totalHtml = (value, label, style = '') =>
  `<div class="${style}"><b class="numeric" ${countUpAttributes(value)}>0</b><span>${label}</span></div>`;

export function openSummary() {
  if (!state.act || $('.summary:not(.is-leaving)')) return;
  closeSheet();
  const session = buildSession();
  const plan = plans()[session.w];
  const isComplete = isWorkoutComplete();

  const screen = document.createElement('div');
  screen.className = 'summary';
  screen.style.setProperty('--tint', plan.c);
  screen.innerHTML = `
    <canvas></canvas>
    <div class="summary-content">
      <div class="summary-kicker">${plan.name} · ${timeRange(session)}</div>
      <h2>${isComplete ? 'Allenamento<br>completato' : 'Termina<br>allenamento'}</h2>
      <div class="summary-grid">
        ${totalHtml(Math.round(session.dur / MINUTE_MS), 'minuti')}
        ${totalHtml(session.sets, 'serie')}
        ${totalHtml(Math.round(session.vol), 'kg sollevati', 'is-wide')}
      </div>
      ${recordsHtml(session)}
      ${landmarksHtml(session)}
      <div class="summary-exercises">
        ${session.ex
          .filter((entry) => !entry.min)
          .map(exerciseHtml)
          .join('')}
        ${cardioHtml(session.ex)}
      </div>
      <button class="summary-save">Salva allenamento</button>
      <button class="summary-back">${isComplete ? 'Indietro' : 'Continua ad allenarti'}</button>
    </div>`;
  document.body.appendChild(screen);
  animateNumbers(screen);
  if (isComplete) throwConfetti($('canvas', screen), plan.c);

  const close = () => {
    $$('button, input', screen).forEach((element) => {
      element.onclick = null;
      element.oninput = null;
    });
    screen.classList.add('is-leaving');
    setTimeout(() => screen.remove(), LEAVE_MS);
  };
  const kmInput = $('#summary-km', screen);
  if (kmInput) kmInput.oninput = () => saveDistance(kmInput.value);
  onClick('.summary-back', close, screen);
  onClick('.summary-save', () => saveWorkout(close), screen);
}

function saveDistance(text) {
  if (!state.act) return;
  const km = parseNumber(text);
  setDistance(finishedCardioIndex(), isValidDistance(km) ? km : null);
  save();
}

function saveWorkout(closeSummary) {
  closeSummary();
  if (!state.act) return;
  closeSheet();
  finishWorkout();
  save();
  letScreenSleep();
  selectTab('home');
  render();
  toast('Allenamento salvato');
}
