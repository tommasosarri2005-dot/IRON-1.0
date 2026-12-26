/** L'allenamento a schermo intero: esercizio attuale, pulsante principale, timer ed elenco. */
import { beep, unlockAudio } from '../device/sound.js';
import { keepScreenOn } from '../device/wake-lock.js';
import { MINUTE_MS, SECOND_MS } from '../config.js';
import { ICONS } from '../data/icons.js';
import { itemName, itemNote, itemSets } from '../domain/exercises.js';
import { currentKg, currentLoad, loadText } from '../domain/loads.js';
import { plans } from '../domain/plans.js';
import {
  entryLoadText,
  entryRepsText,
  lastTimeOf,
  shouldIncreaseLoad,
} from '../domain/sessions.js';
import {
  clearCardioMinutes,
  completeSet,
  correctLastReps,
  currentPhase,
  goToExercise,
  isTimeOver,
  isWorkoutComplete,
  lastLoggedSet,
  nextUnfinished,
  PHASE,
  recordCardioMinutes,
  remainingMs,
  resetCardio,
  runningTimer,
  setsDone,
  skipRest,
  startCardio,
  totalSets,
  totalSetsDone,
  undoLastSet,
  workoutItems,
} from '../domain/workout.js';
import { save, state } from '../state.js';
import { $, onClick } from '../ui/dom.js';
import { isWorkoutOnScreen, minimizeWorkout, render } from '../ui/router.js';
import { askSheet, closeSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { clockTime, countdown, shortDate, stopwatch } from '../utils/dates.js';
import { formatNumber } from '../utils/numbers.js';
import { lastItem } from '../utils/objects.js';
import { escapeHtml } from '../utils/text.js';
import { editLoad } from './load-editor.js';
import { editNote } from './note-editor.js';
import {
  askDistance,
  editSetsAndReps,
  openWorkoutMenu,
  openWorkoutOrder,
} from './workout-sheets.js';
import { openSummary } from './workout-summary.js';

const RING_RADIUS = 88;
const RING_LENGTH = 552.9;
const LAST_SECONDS_MS = 10 * SECOND_MS;
const ENTER_MS = 400;
const LEAVE_MS = 300;

/** Quello che era sullo schermo l'ultima volta, per animare solo ciò che cambia. */
const shown = { phase: '', index: -1, set: null, endTime: 0 };

const openScreen = () => $('#workout-root .workout:not(.is-leaving)');

function getOrCreateScreen() {
  const existing = openScreen();
  if (existing) return existing;
  $('#workout-root').innerHTML = '<div class="workout is-entering"></div>';
  const screen = openScreen();
  setTimeout(() => screen.classList.remove('is-entering'), ENTER_MS);
  return screen;
}

function closeScreen() {
  Object.assign(shown, { phase: '', index: -1, endTime: 0 });
  const screen = openScreen();
  if (!screen) return;
  screen.style.pointerEvents = 'none';
  screen.classList.add('is-leaving');
  setTimeout(() => screen.remove(), LEAVE_MS);
}

/* ---------- Parti della schermata ---------- */

const headerHtml = ({ plan, index, items }) => `
  <div class="workout-bar">
    <span class="bar-buttons">
      <button class="icon-button" id="workout-minimize" aria-label="Riduci allenamento">${ICONS.chevronDown}</button>
      <button class="icon-button" id="workout-menu" aria-label="Menu">${ICONS.more}</button>
    </span>
    <span class="workout-title"><i></i>${plan.name} · ${index + 1}/${items.length}</span>
    <span class="workout-clock numeric"><b id="elapsed-time"></b><small id="end-time"></small></span>
  </div>
  <div class="progress-bar"><i style="width:${(totalSetsDone() / totalSets()) * 100}%"></i></div>`;

function chipsHtml({ item, done, total }) {
  if (item.min) {
    const note = itemNote(item);
    return note ? `<span class="chip">${escapeHtml(note)}</span>` : '';
  }
  const load = currentLoad(item.id);
  const nextKg = formatNumber(currentKg(item.id, Math.min(done, total - 1)));
  const loadHtml = load.ps
    ? `<span style="opacity:.6;font-weight:600">Serie ${Math.min(done + 1, total)} ·</span> ${nextKg} kg`
    : loadText(item.id);
  return `
    <button class="chip is-editable numeric" id="edit-sets">${item.s} × ${item.r} ${ICONS.edit}</button>
    <button class="chip is-editable" id="edit-load">${loadHtml} ${ICONS.edit}</button>`;
}

function lastTimeHtml(item) {
  const last = item.min ? null : lastTimeOf(item.id, state.act.w);
  if (!last) return '';
  const { session, entry } = last;
  const detail = entry.d ? ` ${escapeHtml(entry.d)}` : '';
  const loadHtml = `${entryLoadText(entry)} kg${detail}`;
  const reps = entryRepsText(entry);
  let result = `${reps} a ${loadHtml}`;
  if (session.manual) result = loadHtml;
  else if (entry.kg == null) result = `${reps} ripetizioni`;
  return `<div class="last-time">Ultima volta (${shortDate(session.date)}): <b class="numeric">${result}</b></div>`;
}

function headingHtml({ item, index, items, done, total }) {
  const note = itemNote(item);
  const loadHint =
    !item.min && shouldIncreaseLoad(item.id)
      ? `<button class="load-hint" id="increase-load">${ICONS.arrowUp}3 volte a ${formatNumber(currentLoad(item.id).kg)} kg: aumenta il carico</button>`
      : '';
  const noteButton = `
    <button class="note-button${note ? '' : ' is-empty'}" id="edit-note">${ICONS.edit}<span>${note ? escapeHtml(note) : 'Aggiungi nota'}</span></button>`;
  return `
    <div class="label">Esercizio ${index + 1} di ${items.length}</div>
    <h2>${escapeHtml(itemName(item))}</h2>
    <div class="chips">${chipsHtml({ item, done, total })}</div>
    ${lastTimeHtml(item)}${loadHint}${item.min ? '' : noteButton}`;
}

function setStatusHtml({ item, index, phase, done, total }) {
  if (item.min) {
    return `
      <div>
        <div class="label">${phase === PHASE.REST ? 'Prossimo' : 'Durata'}</div>
        <div class="big-number numeric">${item.min}<small>min</small></div>
      </div>`;
  }
  const lastLogged = lastItem(state.act.log);
  const hasJustMoved = lastLogged !== undefined && lastLogged !== index && done === 0;
  let label = 'Serie';
  if (phase === PHASE.REST) label = hasJustMoved ? 'Prossimo esercizio' : 'Prossima serie';
  else if (isTimeOver(phase)) label = 'Ora tocca a';

  const set = Math.min(done + 1, total);
  const isNewSet = shown.set?.index === index && shown.set.number !== set;
  shown.set = { index, number: set };

  const dotClass = (position) => {
    if (position < done) return 'is-done';
    return position === done && phase !== PHASE.REST ? 'is-current' : '';
  };
  const dots = Array.from(
    { length: total },
    (_, position) => `<i class="${dotClass(position)}"></i>`,
  );
  return `
    <div>
      <div class="label">${label}</div>
      <div class="big-number numeric"><span class="${isNewSet ? 'digit-roll' : ''}">${set}</span><small>/${total}</small></div>
      <div class="set-dots">${dots.join('')}</div>
    </div>`;
}

const ringCircle = (className, attributes = '') =>
  `<circle class="${className}" cx="100" cy="100" r="${RING_RADIUS}" ${attributes}/>`;

function timerHtml(phase) {
  const isCardio = phase === PHASE.CARDIO;
  return `
    <div class="timer">
      <span>${isCardio ? '<button class="timer-button" id="cardio-stop">Stop</button>' : ''}</span>
      <div class="timer-ring">
        <svg viewBox="0 0 200 200">
          <defs>
            <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style="stop-color:color-mix(in srgb,var(--accent) 55%,#fff)"/>
              <stop offset="1" style="stop-color:var(--accent)"/>
            </linearGradient>
          </defs>
          ${ringCircle('ring-track')}
          ${ringCircle('ring-glow', `stroke-dasharray="${RING_LENGTH}" stroke-width="14"`)}
          ${ringCircle('ring-progress', `stroke-dasharray="${RING_LENGTH}" style="stroke:url(#ring-gradient)"`)}
        </svg>
        <div>
          <span class="timer-digits numeric"></span>
          <span class="timer-caption">${isCardio ? 'cardio' : 'recupero'}</span>
        </div>
      </div>
      ${
        isCardio
          ? '<button class="timer-button" id="cardio-finish">Fatto</button>'
          : '<button class="timer-button" id="rest-skip">Salta</button>'
      }
    </div>`;
}

function mainButton({ item, phase, done, total }) {
  if (done >= total) {
    return isWorkoutComplete()
      ? { label: 'Vai al riepilogo', icon: ICONS.check }
      : { label: 'Prossimo esercizio', icon: ICONS.chevronRight, style: 'is-secondary' };
  }
  if (!item.min) return { label: 'Serie fatta', icon: ICONS.check };
  if (phase === PHASE.CARDIO_OVER) return { label: 'Cardio fatto', icon: ICONS.check };
  return { label: `Avvia ${item.min} min`, icon: ICONS.play };
}

function actionHtml(view) {
  if (runningTimer(view.phase)) return timerHtml(view.phase);
  const { label, icon, style = '' } = mainButton(view);
  return `<button class="main-action ${style}" id="main-action">${icon}${label}</button>`;
}

/** Dopo ogni serie si possono correggere le ripetizioni fatte davvero. */
function repsAdjustHtml({ item, index, phase }) {
  const isResting = phase === PHASE.REST || phase === PHASE.REST_OVER;
  const last = isResting && lastLoggedSet();
  if (!last) return '';
  const isSameExercise = last.index === index && last.item.id === item.id;
  const caption = isSameExercise
    ? `serie ${last.setNumber} appena fatta`
    : `${escapeHtml(itemName(last.item))} · serie ${last.setNumber}`;
  return `
    <div class="reps-adjust${last.reps < last.target ? ' is-below-target' : ''}">
      <button id="reps-less" aria-label="Una ripetizione in meno">−</button>
      <span><b class="numeric" id="reps-value">${last.reps}</b> ripetizioni<small>${caption}</small></span>
      <button id="reps-more" aria-label="Una ripetizione in più">+</button>
    </div>`;
}

function exerciseRowHtml(item, index) {
  const done = setsDone(index);
  const total = itemSets(item);
  const isDone = done >= total;
  const classes = ['exercise-row'];
  if (index === state.act.cur) classes.push('is-current');
  if (isDone) classes.push('is-done');

  const note = itemNote(item);
  const summary = item.min
    ? `${item.min} min${note ? ` · ${escapeHtml(note)}` : ''}`
    : `${item.s} × ${item.r} · ${loadText(item.id)}`;
  const hint = !item.min && !isDone && shouldIncreaseLoad(item.id) ? ' <em>↑ aumenta</em>' : '';
  const pips = Array.from(
    { length: total },
    (_, set) => `<i class="${set < done ? 'is-done' : ''}"></i>`,
  );
  return `
    <button class="${classes.join(' ')}" data-exercise-index="${index}">
      <span class="position numeric">${isDone ? ICONS.check : index + 1}</span>
      <span class="text"><b>${escapeHtml(itemName(item))}</b><span>${summary}${hint}</span></span>
      ${item.min ? '' : `<span class="set-pips">${pips.join('')}</span>`}
    </button>`;
}

const exerciseListHtml = (items) => `
  <div class="exercise-list">
    <div class="exercise-list-header"><span>Esercizi</span><button id="workout-order">${ICONS.sort}Ordine</button></div>
    ${items.map(exerciseRowHtml).join('')}
  </div>`;

/* ---------- Disegno ---------- */

function readView() {
  const items = workoutItems();
  const index = state.act.cur;
  const item = items[index];
  return {
    items,
    index,
    item,
    plan: plans()[state.act.w],
    phase: currentPhase(),
    done: setsDone(index),
    total: itemSets(item),
  };
}

function renderWorkout() {
  const view = readView();
  const { plan, phase, index } = view;
  const hasChangedExercise = shown.index !== -1 && shown.index !== index;
  const fade = hasChangedExercise ? ' fade-in' : '';
  Object.assign(shown, { phase, index });

  const screen = getOrCreateScreen();
  screen.classList.toggle('is-ready', isTimeOver(phase));
  screen.style.setProperty('--tint', plan.c);
  document.documentElement.style.setProperty('--accent', plan.c);
  screen.innerHTML = `
    ${headerHtml(view)}
    <div class="exercise-heading${fade}">${headingHtml(view)}</div>
    <div class="set-status${fade}">
      ${setStatusHtml(view)}
      ${state.act.log.length ? `<button class="undo-button" id="undo-set">${ICONS.undo}Annulla</button>` : ''}
    </div>
    <div class="workout-action">${actionHtml(view)}</div>
    ${repsAdjustHtml(view)}
    ${exerciseListHtml(view.items)}`;
  bindWorkout(screen, view);
  updateClock();
  $('.exercise-row.is-current', screen)?.scrollIntoView({
    block: 'nearest',
    behavior: hasChangedExercise ? 'smooth' : 'auto',
  });
  keepScreenOn();
}

function bindWorkout(screen, view) {
  const { item, index, total } = view;
  const bind = (selector, handler) => onClick(selector, handler, screen);

  bind('#main-action', () => runMainAction(view));
  bind('#rest-skip', () => {
    skipRest();
    save();
    render();
  });
  bind('#cardio-stop', () => askToResetCardio(item.min));
  bind('#cardio-finish', () => {
    recordCardioMinutes(item.min);
    askDistance(finishSet);
  });
  bind('#undo-set', undo);
  bind('#reps-less', () => changeReps(-1));
  bind('#reps-more', () => changeReps(1));
  bind('#edit-sets', () => editSetsAndReps(index));
  bind('#edit-load', () => editLoad(item.id, total));
  bind('#increase-load', () => editLoad(item.id));
  bind('#edit-note', () => editNote(item));
  bind('#workout-menu', openWorkoutMenu);
  bind('#workout-order', openWorkoutOrder);
  bind('#workout-minimize', minimizeWorkout);
  bind('[data-exercise-index]', ({ dataset }) => selectExercise(Number(dataset.exerciseIndex)));
}

/* ---------- Azioni ---------- */

function runMainAction({ item, index, phase, done, total }) {
  unlockAudio();
  if (done >= total) {
    if (isWorkoutComplete()) {
      openSummary();
      return;
    }
    goToExercise(nextUnfinished(index));
    save();
    render();
  } else if (!item.min) {
    finishSet();
  } else if (phase === PHASE.CARDIO_OVER) {
    clearCardioMinutes();
    askDistance(finishSet);
  } else {
    startCardio(item.min);
    save();
    render();
  }
}

function finishSet() {
  const isLastSet = completeSet();
  save();
  if (isLastSet) openSummary();
  render();
}

function undo() {
  if (state.act.cardio) {
    toast('Prima ferma la cyclette');
    return;
  }
  undoLastSet();
  save();
  render();
  toast('Serie annullata');
}

function changeReps(change) {
  const { target } = lastLoggedSet();
  const reps = correctLastReps(change);
  save();
  $('#reps-value').textContent = reps;
  $('.reps-adjust').classList.toggle('is-below-target', reps < target);
}

function selectExercise(index) {
  if (index === state.act.cur) return;
  if (state.act.cardio) {
    toast('Prima ferma la cyclette');
    return;
  }
  goToExercise(index);
  save();
  render();
}

function askToResetCardio(minutes) {
  askSheet({
    title: 'Azzerare la cyclette?',
    text: `Il timer riparte da ${minutes} minuti. Se hai finito prima, tocca Fatto.`,
    actions: [
      { label: 'Continua', style: 'is-primary' },
      {
        label: 'Azzera il timer',
        style: 'is-danger',
        onClick: () => {
          resetCardio();
          save();
          closeSheet();
          render();
        },
      },
    ],
  });
}

/* ---------- Orologio ---------- */

/** Il suono parte solo quando il tempo scade da solo, non quando si tocca Salta. */
export const hasJustEnded = (before, now) =>
  (before === PHASE.REST && now === PHASE.REST_OVER) ||
  (before === PHASE.CARDIO && now === PHASE.CARDIO_OVER);

/** Riscrive solo le cifre cambiate, facendole scorrere. */
function rollDigits(element, text) {
  const previous = element.dataset.text || '';
  if (previous === text) return;
  element.dataset.text = text;
  element.innerHTML = [...text]
    .map((char, position) => {
      const isChanged = previous && previous[position] !== char;
      return `<span${isChanged ? ' class="digit-roll"' : ''}>${char}</span>`;
    })
    .join('');
}

/** L'ora di fine cambia solo se si sposta di almeno un minuto, altrimenti ballerebbe. */
function updateEndTime(phase) {
  const estimate = Date.now() + remainingMs(phase);
  if (Math.abs(estimate - shown.endTime) >= MINUTE_MS) shown.endTime = estimate;
  $('#end-time').textContent = `fine ${clockTime(shown.endTime)}`;
}

function updateTimer({ end, len }) {
  const left = end - Date.now();
  const text = countdown(left);
  const digits = $('.timer-digits');
  digits.style.fontSize = text.length > 4 ? '44px' : '';
  rollDigits(digits, text);
  const offset = RING_LENGTH * (1 - Math.max(0, left) / len);
  $('.ring-progress').style.strokeDashoffset = offset;
  $('.ring-glow').style.strokeDashoffset = offset;
  $('.timer-ring').classList.toggle('is-ending', left <= LAST_SECONDS_MS);
}

function updateClock() {
  if (!isWorkoutOnScreen() || !openScreen()) return;
  const phase = currentPhase();
  if (phase !== shown.phase) {
    if (hasJustEnded(shown.phase, phase)) beep();
    renderWorkout();
    return;
  }
  $('#elapsed-time').textContent = stopwatch(Date.now() - state.act.start);
  updateEndTime(phase);
  const timer = runningTimer(phase);
  if (timer) updateTimer(timer);
}

export const workoutView = { render: renderWorkout, close: closeScreen, tick: updateClock };
