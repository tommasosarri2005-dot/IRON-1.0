/** Schermata Schede: elenco delle schede e dettaglio di una. */
import { ICONS } from '../data/icons.js';
import { PLAN_ICONS } from '../data/plan-icons.js';
import { exercises, itemName } from '../domain/exercises.js';
import {
  activePlanKeys,
  archivedPlanKeys,
  archivePlan,
  areOriginalPlansUnchanged,
  canDeletePlan,
  countSets,
  createItem,
  deletePlan,
  estimateMinutes,
  isLastReadyPlan,
  plans,
  reactivatePlan,
  restoreOriginalPlans,
  setPlanOrder,
} from '../domain/plans.js';
import { DEFAULT_CARDIO } from '../config.js';
import { save, state } from '../state.js';
import { $, onClick } from '../ui/dom.js';
import { itemSummary } from '../ui/exercise-labels.js';
import { render, renderSliding, scrollToTop, selectTab, showPage } from '../ui/router.js';
import { askSheet, closeSheet } from '../ui/sheet.js';
import { dragHandle, makeSortable } from '../ui/sortable.js';
import { toast } from '../ui/toast.js';
import { countText, escapeHtml, exerciseCount, plural } from '../utils/text.js';
import { openLibrary } from './exercise-library.js';
import { editPlanItem } from './plan-item-editor.js';
import { openPlanForm } from './plan-form.js';

let openPlanKey = null;

export function openPlan(planKey) {
  selectTab('plans');
  openPlanKey = planKey;
  scrollToTop();
  renderSliding('right');
}

function closePlan() {
  openPlanKey = null;
  renderSliding('left');
}

function renderPlans() {
  if (openPlanKey && plans()[openPlanKey]) {
    renderPlan(openPlanKey);
    return;
  }
  openPlanKey = null;
  renderPlanList();
}

export const plansView = {
  render: renderPlans,
  reset() {
    openPlanKey = null;
  },
  goBack() {
    if (!openPlanKey) return false;
    closePlan();
    return true;
  },
};

/* ---------- Elenco ---------- */

function planSummary(plan) {
  if (!plan.ex.length) return 'Vuota: aggiungi un esercizio';
  return `${exerciseCount(plan.ex.length)} · ${countSets(plan.ex)} serie · ~${estimateMinutes(plan)} min`;
}

function activeRowHtml(key) {
  const plan = plans()[key];
  return `
    <div class="sortable-row" data-key="${key}" style="--tint:${plan.c}">
      <span class="plan-icon">${PLAN_ICONS[plan.ic]}</span>
      <button class="text" data-open-plan="${key}"><b>${key} · ${plan.name}</b><span>${planSummary(plan)}</span></button>
      ${dragHandle(plan.name)}
    </div>`;
}

function archivedRowHtml(key) {
  const plan = plans()[key];
  const uses = state.sessions.filter((session) => session.w === key).length;
  const usesText = uses ? countText(uses, 'allenamento fatto', 'allenamenti fatti') : 'Mai usata';
  return `
    <div class="sortable-row" style="--tint:${plan.c}">
      <span class="plan-icon" style="opacity:.45">${PLAN_ICONS[plan.ic]}</span>
      <button class="text" data-open-plan="${key}"><b>${key} · ${plan.name}</b><span>${usesText}</span></button>
      <button class="small-button" data-reactivate="${key}">Riattiva</button>
    </div>`;
}

function archivedListHtml() {
  const keys = archivedPlanKeys();
  if (!keys.length) return '';
  return `
    <div class="section-title">Archiviate</div>
    <div class="card" style="padding:4px 18px">${keys.map(archivedRowHtml).join('')}</div>`;
}

function renderPlanList() {
  showPage(`
    <div class="view">
      <div class="page-header"><div><h1>Schede</h1><p>Toccane una per modificarla</p></div></div>
      <div class="card" style="padding:4px 18px" id="plan-list">${activePlanKeys().map(activeRowHtml).join('')}</div>
      <button class="button is-primary" id="new-plan" style="margin-top:12px">${ICONS.plus}Nuova scheda</button>
      <div class="field-label" style="margin:12px 4px 0">Trascina ≡ per scegliere in che ordine allenarti. La Home propone la prima che ti manca in settimana.</div>
      ${archivedListHtml()}
      <button class="link-row" id="open-library" style="margin-top:22px">Libreria esercizi<span>${Object.keys(exercises).length}</span></button>
      ${areOriginalPlansUnchanged() ? '' : `<button class="link-row" id="restore-plans">Torna alle schede originali${ICONS.undo}</button>`}
    </div>`);

  makeSortable($('#plan-list'), (keys) => {
    setPlanOrder(keys);
    save();
    render();
    toast('Ordine salvato');
  });
  onClick('#new-plan', () => openPlanForm({ onCreated: openPlan }));
  onClick('[data-open-plan]', ({ dataset }) => openPlan(dataset.openPlan));
  onClick('[data-reactivate]', ({ dataset }) => reactivate(dataset.reactivate));
  onClick('#open-library', () => openLibrary());
  onClick('#restore-plans', askToRestorePlans);
}

function askToRestorePlans() {
  askSheet({
    title: 'Tornare alle schede originali?',
    text: "Push, Pull e Legs tornano com'erano prima delle tue modifiche. Le schede nuove restano. Allenamenti, carichi e statistiche non cambiano.",
    actions: [
      {
        label: 'Sì, ripristina',
        style: 'is-primary',
        onClick: () => {
          restoreOriginalPlans();
          save();
          closeSheet();
          render();
          toast('Schede ripristinate');
        },
      },
      { label: 'Annulla' },
    ],
  });
}

/* ---------- Dettaglio ---------- */

function planWarningsHtml({ key, plan }) {
  const archived = plan.arc
    ? '<div class="warning">Scheda archiviata: non compare nella Home. Gli allenamenti già fatti restano in calendario e statistiche.</div>'
    : '';
  const running =
    state.act?.w === key
      ? '<div class="warning">Hai un allenamento in corso: le modifiche alla scheda valgono dal prossimo.</div>'
      : '';
  return archived + running;
}

const planStatsHtml = (plan) => `
  <div class="plan-stats">
    <div><b class="numeric">${plan.ex.length}</b><span>${plural(plan.ex.length, 'esercizio', 'esercizi')}</span></div>
    <div><b class="numeric">${countSets(plan.ex)}</b><span>serie</span></div>
    <div><b class="numeric">${plan.ex.length ? `~${estimateMinutes(plan)}` : '—'}</b><span>minuti</span></div>
  </div>`;

function itemRowHtml(item, index) {
  const name = escapeHtml(itemName(item));
  return `
    <div class="sortable-row" data-key="${index}">
      <button class="text" data-edit-item="${index}"><b>${name}</b><span>${itemSummary(item)}</span></button>
      ${dragHandle(name)}
    </div>`;
}

function renderPlan(key) {
  const plan = plans()[key];
  showPage(`
    <div class="view" style="--tint:${plan.c}">
      <div class="plan-header">
        <button class="icon-button" id="plan-back" aria-label="Torna alle schede">${ICONS.chevronLeft}</button>
        <div class="plan-header-text"><h1>${plan.name}</h1><p>${plan.sub || `Scheda ${key}`}</p></div>
        <button class="icon-button" id="plan-edit" aria-label="Nome e colore">${ICONS.edit}</button>
      </div>
      ${planWarningsHtml({ key, plan })}
      ${planStatsHtml(plan)}
      <div class="card" style="padding:4px 18px${plan.ex.length ? '' : ';display:none'}" id="plan-items">${plan.ex.map(itemRowHtml).join('')}</div>
      <button class="button" id="plan-add-item" style="margin-top:12px;background:var(--tint);color:var(--on-tint)">${ICONS.plus}Aggiungi esercizio</button>
      <div class="button-pair">
        <button class="button" id="plan-duplicate">Duplica</button>
        <button class="button" id="plan-archive">${plan.arc ? 'Riattiva' : 'Archivia'}</button>
      </div>
      ${canDeletePlan(key) ? '<button class="button is-danger" id="plan-delete" style="margin-top:10px">Elimina scheda</button>' : ''}
    </div>`);

  onClick('#plan-back', closePlan);
  onClick('#plan-edit', () => openPlanForm({ planKey: key }));
  onClick('#plan-duplicate', () => openPlanForm({ sourceKey: key, onCreated: openPlan }));
  onClick('#plan-archive', () => (plan.arc ? reactivate(key) : askToArchive(key)));
  onClick('#plan-delete', () => askToDelete(key));
  onClick('#plan-add-item', () => addItem(key));
  onClick('[data-edit-item]', ({ dataset }) => editPlanItem(key, Number(dataset.editItem)));
  makeSortable($('#plan-items'), (indexes) => {
    plan.ex = indexes.map((index) => plan.ex[index]);
    save();
    render();
    toast('Ordine salvato');
  });
}

function addItem(planKey) {
  const plan = plans()[planKey];
  openLibrary({
    usedIds: plan.ex.map((item) => item.id),
    title: 'Aggiungi esercizio',
    onPick: (id) => {
      if (plan.ex.some((item) => item.id === id)) return;
      plan.ex.push(createItem(id, exercises[id].cardio ? DEFAULT_CARDIO : { s: 3, r: 10 }));
      save();
      render();
      editPlanItem(planKey, plan.ex.length - 1, { isNew: true });
    },
  });
}

/* ---------- Archiviare ed eliminare ---------- */

function reactivate(planKey) {
  reactivatePlan(planKey);
  openPlanKey = null;
  save();
  render();
  toast('Scheda riattivata');
}

function askToArchive(planKey) {
  if (isLastReadyPlan(planKey)) {
    toast('Serve almeno una scheda attiva');
    return;
  }
  askSheet({
    title: `Archiviare ${plans()[planKey].name}?`,
    text: 'Sparisce dalla Home. Gli allenamenti fatti restano e puoi riattivarla quando vuoi.',
    actions: [
      {
        label: 'Archivia',
        style: 'is-primary',
        onClick: () => {
          archivePlan(planKey);
          openPlanKey = null;
          save();
          closeSheet();
          render();
          toast('Scheda archiviata');
        },
      },
      { label: 'Annulla' },
    ],
  });
}

function askToDelete(planKey) {
  const plan = plans()[planKey];
  if (!plan.arc && isLastReadyPlan(planKey)) {
    toast('Serve almeno una scheda attiva');
    return;
  }
  askSheet({
    title: `Eliminare ${plan.name}?`,
    text: "Non l'hai mai usata, quindi non perdi nessun allenamento.",
    actions: [
      {
        label: 'Elimina',
        style: 'is-danger',
        onClick: () => {
          deletePlan(planKey);
          save();
          closeSheet();
          closePlan();
          toast('Scheda eliminata');
        },
      },
      { label: 'Annulla' },
    ],
  });
}
