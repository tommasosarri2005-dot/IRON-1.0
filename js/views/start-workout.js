/** Dalla Home all'allenamento: anteprima della scheda, ordine degli esercizi e delle schede. */
import { unlockAudio } from '../device/sound.js';
import { ICONS } from '../data/icons.js';
import { PLAN_ICONS } from '../data/plan-icons.js';
import {
  activePlanKeys,
  copyItems,
  countSets,
  estimateMinutes,
  plans,
  saveItemOrder,
  setPlanOrder,
} from '../domain/plans.js';
import { lastSessionOf } from '../domain/sessions.js';
import { startWorkout } from '../domain/workout.js';
import { save, state } from '../state.js';
import { $, onClick } from '../ui/dom.js';
import { numberedRows, renumberRows } from '../ui/exercise-labels.js';
import { render, reopenWorkout } from '../ui/router.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { dragHandle, makeSortable } from '../ui/sortable.js';
import { toast } from '../ui/toast.js';
import { shortDate } from '../utils/dates.js';
import { exerciseCount } from '../utils/text.js';
import { openPlan } from './plan-editor.js';

/** Un allenamento già aperto non si perde mai: si torna a quello. */
function resumeIfRunning() {
  if (!state.act) return false;
  reopenWorkout();
  toast('Hai già un allenamento in corso');
  return true;
}

export function startPlan(planKey, items) {
  if (resumeIfRunning()) return;
  if (!plans()[planKey].ex.length) {
    openPlan(planKey);
    return;
  }
  unlockAudio();
  startWorkout(planKey, items);
  save();
  render();
}

export function previewPlan(planKey) {
  if (resumeIfRunning()) return;
  const plan = plans()[planKey];
  const items = copyItems(plan.ex);
  let orderedItems = items;

  openSheet(`
    <h3>${plan.name}</h3>
    <div class="sheet-subtitle" style="margin-bottom:8px">${exerciseCount(items.length)} · ${countSets(items)} serie · ~${estimateMinutes(plan)} min. Trascina ≡ per cambiare ordine.</div>
    <div id="preview-list">${numberedRows(items)}</div>
    <button class="link-row" id="preview-edit" style="background:var(--surface-raised)">Modifica scheda${ICONS.chevronRight}</button>
    <div class="sticky-actions" id="preview-actions"></div>`);

  const start = () => {
    closeSheet();
    startPlan(planKey, orderedItems);
  };
  const drawActions = (hasNewOrder) => {
    const label = hasNewOrder ? 'Inizia, solo oggi così' : 'Inizia';
    $('#preview-actions').innerHTML = `
      <button class="button is-primary" id="preview-start" style="background:${plan.c}">${label}</button>
      ${hasNewOrder ? `<button class="button" id="preview-save-order">Inizia e salva l'ordine</button>` : ''}`;
    onClick('#preview-start', start);
    onClick('#preview-save-order', () => {
      saveItemOrder(
        planKey,
        orderedItems.map((item) => item.u),
      );
      save();
      start();
    });
  };

  drawActions(false);
  makeSortable($('#preview-list'), (indexes) => {
    orderedItems = indexes.map((index) => items[index]);
    renumberRows($('#preview-list'));
    drawActions(orderedItems.some((item, index) => item !== items[index]));
  });
  onClick('#preview-edit', () => {
    closeSheet();
    openPlan(planKey);
  });
}

function planOrderRow(key) {
  const plan = plans()[key];
  const last = lastSessionOf(key);
  return `
    <div class="sortable-row" data-key="${key}" style="--tint:${plan.c}">
      <span class="plan-icon">${PLAN_ICONS[plan.ic]}</span>
      <span class="text"><b>${plan.name}</b><span>Ultima: ${last ? shortDate(last.date) : 'mai'}</span></span>
      ${dragHandle(plan.name)}
    </div>`;
}

export function openPlanOrder() {
  openSheet(`
    <h3>Ordine delle schede</h3>
    <div class="sheet-subtitle">Trascina ≡. La Home propone la prima che ti manca in settimana.</div>
    <div id="plan-order">${activePlanKeys().map(planOrderRow).join('')}</div>
    <button class="button is-primary" id="plan-order-done" style="margin-top:14px">Fatto</button>`);
  makeSortable($('#plan-order'), (keys) => {
    setPlanOrder(keys);
    save();
    render();
  });
  onClick('#plan-order-done', closeSheet);
}
