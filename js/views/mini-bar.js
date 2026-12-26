/** L'allenamento ridotto a una barra, per guardare il resto dell'app tra una serie e l'altra. */
import { beep } from '../device/sound.js';
import { PLAN_ICONS } from '../data/plan-icons.js';
import { itemName, itemSets } from '../domain/exercises.js';
import { plans } from '../domain/plans.js';
import {
  currentPhase,
  isTimeOver,
  PHASE,
  runningTimer,
  setsDone,
  workoutItems,
} from '../domain/workout.js';
import { state } from '../state.js';
import { $ } from '../ui/dom.js';
import { isWorkoutOnScreen, reopenWorkout } from '../ui/router.js';
import { countdown, stopwatch } from '../utils/dates.js';
import { escapeHtml } from '../utils/text.js';
import { hasJustEnded } from './workout.js';

const GAP_PX = 10;
let shownPhase = '';

const getBar = () => $('#mini-bar');

function removeBar() {
  getBar()?.remove();
  document.body.classList.remove('has-mini-bar');
}

function createBar() {
  const bar = document.createElement('button');
  bar.id = 'mini-bar';
  bar.setAttribute('aria-label', "Torna all'allenamento");
  bar.onclick = reopenWorkout;
  document.body.appendChild(bar);
  document.body.classList.add('has-mini-bar');
  // L'altezza può cambiare dopo il primo disegno, quando arriva il font delle cifre.
  new ResizeObserver(placeBar).observe(bar);
  return bar;
}

/** Appena sopra la barra delle schermate. */
function placeBar() {
  const bar = getBar();
  if (!bar) return;
  const { top } = $('#tabs').getBoundingClientRect();
  bar.style.top = `${top - bar.offsetHeight - GAP_PX}px`;
}

function statusText(phase) {
  if (phase === PHASE.REST_OVER) return 'Recupero finito · tocca per tornare';
  if (phase === PHASE.CARDIO_OVER) return 'Cardio finito · tocca per tornare';
  const index = state.act.cur;
  const item = workoutItems()[index];
  if (item.min) return 'Cardio';
  const total = itemSets(item);
  const set = Math.min(setsDone(index) + 1, total);
  return `${escapeHtml(itemName(item))} · serie ${set}/${total}`;
}

function updateBar() {
  if (!state.act) {
    removeBar();
    return;
  }
  const bar = getBar() || createBar();
  const plan = plans()[state.act.w];
  const phase = currentPhase();
  shownPhase = phase;
  bar.style.setProperty('--tint', plan.c);
  bar.classList.toggle('is-ready', isTimeOver(phase));
  bar.innerHTML = `
    <span class="mini-icon">${PLAN_ICONS[plan.ic]}</span>
    <span class="mini-text"><b>${plan.name}</b><span>${statusText(phase)}</span></span>
    <span class="mini-timer"></span>`;
  updateClock();
  placeBar();
}

function updateClock() {
  if (!state.act || isWorkoutOnScreen() || !getBar()) return;
  const phase = currentPhase();
  if (phase !== shownPhase) {
    if (hasJustEnded(shownPhase, phase)) beep();
    updateBar();
    return;
  }
  const timer = runningTimer(phase);
  const now = Date.now();
  $('#mini-bar .mini-timer').textContent = timer
    ? countdown(timer.end - now)
    : stopwatch(now - state.act.start);
}

addEventListener('resize', placeBar);

export const miniBar = { update: updateBar, remove: removeBar, tick: updateClock };
