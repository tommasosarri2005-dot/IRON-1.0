/** Le finestre che si aprono durante l'allenamento. */
import { letScreenSleep } from '../device/wake-lock.js';
import { itemName } from '../domain/exercises.js';
import { saveItemOrder } from '../domain/plans.js';
import { lastCyclingDistance } from '../domain/sessions.js';
import {
  changeSetsAndReps,
  discardWorkout,
  isValidDistance,
  isWorkoutComplete,
  planItemOf,
  reorderWorkout,
  setDistance,
  setsDone,
  totalSets,
  totalSetsDone,
  workoutItems,
} from '../domain/workout.js';
import { save, state } from '../state.js';
import { $, onClick } from '../ui/dom.js';
import { numberedRows, renumberRows } from '../ui/exercise-labels.js';
import { bigInputHtml, bindSteppers, inputValue, stepperHtml } from '../ui/form.js';
import { render } from '../ui/router.js';
import { askSheet, closeSheet, openSheet } from '../ui/sheet.js';
import { makeSortable } from '../ui/sortable.js';
import { toast } from '../ui/toast.js';
import { clockTime, shortDate } from '../utils/dates.js';
import { formatNumber, parseNumber } from '../utils/numbers.js';
import { escapeHtml } from '../utils/text.js';
import { openSummary } from './workout-summary.js';

/* ---------- Km di cyclette ---------- */

export function askDistance(onDone) {
  const index = state.act.cur;
  const last = lastCyclingDistance();
  const lastText = last
    ? ` L'ultima volta: <b class="numeric">${formatNumber(last.km)} km</b> (${shortDate(last.date)}).`
    : '';
  openSheet(`
    <h3>Quanti km hai fatto?</h3>
    <div class="sheet-subtitle">Leggili sullo schermo della cyclette.${lastText}</div>
    ${bigInputHtml({ id: 'distance', value: '', unit: 'km', label: 'Chilometri' })}
    <button class="button is-primary" id="distance-save">Salva</button>
    <button class="button" id="distance-skip">Salta</button>`);

  const finish = (km) => {
    closeSheet();
    const isStillHere = state.act && state.act.cur === index && !setsDone(index);
    if (!isStillHere) return;
    setDistance(index, km);
    onDone();
  };
  onClick('#distance-save', () => {
    const km = parseNumber(inputValue('#distance'));
    if (isValidDistance(km)) finish(km);
    else toast('Scrivi i km, oppure tocca Salta');
  });
  onClick('#distance-skip', () => finish(null));
}

/* ---------- Serie e ripetizioni ---------- */

export function editSetsAndReps(index) {
  const item = workoutItems()[index];
  const base = planItemOf(index) || state.act.ex[index];
  const values = { s: item.s, r: item.r };
  const done = setsDone(index);

  openSheet(`
    <h3>${escapeHtml(itemName(item))}</h3>
    <div class="sheet-subtitle">Nella scheda: ${base.s} × ${base.r}${done ? ` · già fatte ${done} serie` : ''}</div>
    <div class="stepper-grid">${stepperHtml('s', 'Serie', ' serie')}${stepperHtml('r', 'Ripetizioni', ' ripetizioni')}</div>
    <button class="button is-primary" id="sets-always">Sempre</button>
    <button class="button" id="sets-today">Solo oggi</button>`);
  bindSteppers(values, { s: { min: 1, max: 10 }, r: { min: 1, max: 50 } });

  const apply = (permanent) => {
    closeSheet();
    if (!state.act) return;
    changeSetsAndReps(index, values, { permanent });
    save();
    render();
    toast(permanent ? 'Scheda aggiornata' : 'Cambiato solo per oggi');
    if (isWorkoutComplete()) setTimeout(openSummary, 350);
  };
  onClick('#sets-always', () => apply(true));
  onClick('#sets-today', () => apply(false));
}

/* ---------- Ordine di oggi ---------- */

export function openWorkoutOrder() {
  const items = workoutItems();
  let order = items.map((_, index) => index);

  openSheet(`
    <h3>Ordine di oggi</h3>
    <div class="sheet-subtitle" style="margin-bottom:8px">Le serie già fatte non si toccano.</div>
    <div id="workout-order-list">${numberedRows(items, setsDone)}</div>
    <div class="sticky-actions">
      <button class="button is-primary" id="order-today">Solo oggi</button>
      <button class="button" id="order-always">Salva nella scheda</button>
    </div>`);
  makeSortable($('#workout-order-list'), (indexes) => {
    order = indexes.map(Number);
    renumberRows($('#workout-order-list'));
  });

  const apply = (permanent) => {
    closeSheet();
    if (!state.act) return;
    if (order.some((oldIndex, newIndex) => oldIndex !== newIndex)) reorderWorkout(order);
    if (permanent) {
      saveItemOrder(
        state.act.w,
        state.act.ex.map((item) => item.u),
      );
    }
    save();
    render();
    toast(permanent ? 'Ordine salvato nella scheda' : 'Ordine cambiato solo per oggi');
  };
  onClick('#order-today', () => apply(false));
  onClick('#order-always', () => apply(true));
}

/* ---------- Menu ---------- */

function discard() {
  discardWorkout();
  save();
  closeSheet();
  letScreenSleep();
  render();
}

export function openWorkoutMenu() {
  askSheet({
    title: 'Allenamento in corso',
    text: `${totalSetsDone()} serie su ${totalSets()} · iniziato alle ${clockTime(state.act.start)}`,
    actions: [
      { label: 'Termina e salva', style: 'is-primary', onClick: finishEarly },
      { label: 'Continua' },
      { label: 'Scarta allenamento', style: 'is-danger', onClick: askToDiscard },
    ],
  });
}

function finishEarly() {
  if (totalSetsDone()) {
    closeSheet();
    setTimeout(openSummary, 200);
    return;
  }
  askSheet({
    title: 'Nessuna serie fatta',
    text: "Non c'è niente da salvare: puoi scartare l'allenamento o continuare.",
    actions: [
      { label: 'Continua ad allenarti', style: 'is-primary' },
      { label: 'Scarta', style: 'is-danger', onClick: discard },
    ],
  });
}

function askToDiscard() {
  askSheet({
    title: 'Scartare?',
    text: "L'allenamento non verrà salvato.",
    actions: [{ label: 'Sì, scarta', style: 'is-danger', onClick: discard }, { label: 'No' }],
  });
}
