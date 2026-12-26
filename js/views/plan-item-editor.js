/** Finestra per cambiare un esercizio dentro una scheda: serie, ripetizioni, recupero e nota. */
import { DEFAULT_CARDIO, DEFAULT_REST_SECONDS, SECOND_MS } from '../config.js';
import { MUSCLES } from '../data/exercises.js';
import { createItem, plans } from '../domain/plans.js';
import { exercises, itemName, itemNote } from '../domain/exercises.js';
import { currentLoad, loadText } from '../domain/loads.js';
import { save, state } from '../state.js';
import { onClick } from '../ui/dom.js';
import { bindSteppers, inputValue, stepperHtml } from '../ui/form.js';
import { render } from '../ui/router.js';
import { askSheet, closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { countdown } from '../utils/dates.js';
import { escapeHtml } from '../utils/text.js';
import { openLibrary } from './exercise-library.js';
import { editLoad } from './load-editor.js';

const FIELDS = {
  sets: { min: 1, max: 10 },
  reps: { min: 1, max: 50 },
  rest: { min: 15, max: 300, step: 15, format: (seconds) => countdown(seconds * SECOND_MS) },
  minutes: { min: 5, max: 120, step: 5 },
};

function kindText({ id, min }) {
  if (min) return 'Cardio';
  const { muscles } = exercises[id];
  return muscles ? MUSCLES[muscles.primary] : 'Esercizio';
}

const steppersHtml = (item) =>
  item.min
    ? `<div class="stepper-grid is-single">${stepperHtml('minutes', 'Minuti')}</div>`
    : `
      <div class="stepper-grid" style="margin-bottom:12px">${stepperHtml('sets', 'Serie')}${stepperHtml('reps', 'Ripetizioni')}</div>
      <div class="stepper-grid is-single">${stepperHtml('rest', 'Recupero')}</div>`;

function loadRowHtml({ id, min }) {
  if (min) return '';
  const isMissing = currentLoad(id).kg == null && !exercises[id].bodyweight;
  return `<button class="link-row" id="item-load" style="background:var(--surface-raised)">Carico<span>${isMissing ? 'Da impostare' : loadText(id)}</span></button>`;
}

export function editPlanItem(planKey, index, { isNew = false } = {}) {
  const plan = plans()[planKey];
  const item = plan.ex[index];
  if (!item) return;
  const values = {
    sets: item.s,
    reps: item.r,
    rest: item.rest || DEFAULT_REST_SECONDS,
    minutes: item.min,
  };

  openSheet(`
    <h3>${escapeHtml(itemName(item))}</h3>
    <div class="sheet-subtitle">${kindText(item)} · ${plan.name}</div>
    ${steppersHtml(item)}
    <div class="field-label">Nota${item.min ? '' : ' (vale in tutte le schede)'}</div>
    <textarea id="item-note" rows="2" maxlength="140" placeholder="Es. seggiolino 3">${escapeHtml(itemNote(item))}</textarea>
    ${loadRowHtml(item)}
    ${
      isNew
        ? ''
        : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
            <button class="button" id="item-replace">Sostituisci</button>
            <button class="button is-danger" id="item-remove" style="margin:0">Togli</button>
          </div>`
    }
    <div class="sticky-actions"><button class="button is-primary" id="item-save">${isNew ? 'Fatto' : 'Salva'}</button></div>`);
  bindSteppers(values, FIELDS);

  const saveItem = () => {
    if (item.min) {
      item.min = values.minutes;
    } else {
      item.s = values.sets;
      item.r = values.reps;
      if (values.rest === DEFAULT_REST_SECONDS) delete item.rest;
      else item.rest = values.rest;
    }
    const note = inputValue('#item-note');
    if (note !== itemNote(item)) {
      if (item.min) item.note = note;
      else state.notes[item.id] = note;
    }
    save();
  };

  onClick('#item-save', () => {
    saveItem();
    closeSheet();
    render();
    toast(isNew ? 'Esercizio aggiunto' : 'Scheda salvata');
  });
  onClick('#item-load', () => {
    saveItem();
    render();
    editLoad(item.id, item.s);
  });
  onClick('#item-replace', () => replaceItem(planKey, index));
  onClick('#item-remove', () => askToRemove(planKey, index));
}

function replaceItem(planKey, index) {
  const plan = plans()[planKey];
  const item = plan.ex[index];
  openLibrary({
    usedIds: plan.ex.map((other) => other.id),
    currentId: item.id,
    title: 'Sostituisci con',
    onPick: (id) => {
      // Creare un esercizio nuovo ricostruisce le schede: la voce si ritrova dal suo codice.
      const position = plan.ex.findIndex((other) => other.u === item.u);
      if (position < 0 || plan.ex.some((other) => other.id === id)) return;
      const fields = { s: item.s || 3, r: item.r || 10, ...(item.rest && { rest: item.rest }) };
      plan.ex[position] = createItem(id, exercises[id].cardio ? DEFAULT_CARDIO : fields);
      save();
      render();
      closeSheet();
      toast('Esercizio sostituito');
    },
  });
}

function askToRemove(planKey, index) {
  const plan = plans()[planKey];
  const item = plan.ex[index];
  if (plan.ex.length < 2) {
    toast('Serve almeno un esercizio');
    return;
  }
  askSheet({
    title: `Togliere ${escapeHtml(itemName(item))}?`,
    text: `Sparisce solo da ${plan.name}. Carico, record e allenamenti già fatti restano.`,
    actions: [
      {
        label: 'Togli',
        style: 'is-danger',
        onClick: () => {
          plan.ex = plan.ex.filter((other) => other !== item);
          save();
          closeSheet();
          render();
          toast('Tolto dalla scheda');
        },
      },
      { label: 'Annulla', onClick: () => editPlanItem(planKey, index) },
    ],
  });
}
