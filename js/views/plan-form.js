/** Finestra per creare una scheda o cambiarne nome, colore e icona. */
import { PLAN_COLORS } from '../data/default-plans.js';
import { ICONS } from '../data/icons.js';
import { PLAN_ICONS } from '../data/plan-icons.js';
import {
  addPlan,
  allPlanKeys,
  freeColors,
  isPlanNameTaken,
  nextFreeKey,
  plans,
} from '../domain/plans.js';
import { save } from '../state.js';
import { $, $$, markActive, onClick } from '../ui/dom.js';
import { render } from '../ui/router.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { cleanText, escapeHtml } from '../utils/text.js';

const DEFAULT_ICON = 'D';
const NAME_LENGTH = 18;
const SUBTITLE_LENGTH = 40;

function initialValues(plan, source) {
  if (plan) return { name: plan.name, sub: plan.sub, c: plan.c, ic: plan.ic };
  return {
    name: source ? `${cleanText(source.name, NAME_LENGTH - 2)} 2` : '',
    sub: source ? source.sub : '',
    c: freeColors()[0] || PLAN_COLORS[0],
    ic: source ? source.ic : DEFAULT_ICON,
  };
}

function sourceChoicesHtml() {
  const sources = allPlanKeys().filter((key) => plans()[key].ex.length);
  const choices = [['', 'Vuota'], ...sources.map((key) => [key, `Copia di ${plans()[key].name}`])];
  return `
    <div class="field-label" style="margin-top:14px">Parti da</div>
    <div class="filter-chips is-wrapped" style="margin-bottom:0">
      ${choices.map(([key, label]) => `<button data-source="${key}">${label}</button>`).join('')}
    </div>`;
}

function colorChoicesHtml(planKey) {
  const free = freeColors(planKey);
  const isLocked = (color) => free.length > 0 && !free.includes(color);
  const buttons = PLAN_COLORS.map(
    (color) =>
      `<button data-color="${color}" style="--tint:${color}" aria-label="Colore ${color}" ${isLocked(color) ? 'disabled' : ''}>${ICONS.check}</button>`,
  );
  return `<div class="color-swatches">${buttons.join('')}</div>`;
}

const iconChoicesHtml = () => `
  <div class="icon-picker">
    ${Object.entries(PLAN_ICONS)
      .map(([key, icon]) => `<button data-icon="${key}" aria-label="Icona ${key}">${icon}</button>`)
      .join('')}
  </div>`;

/**
 * @param {object} options
 * @param {string} [options.planKey] scheda da modificare; senza, se ne crea una nuova
 * @param {string} [options.sourceKey] scheda da cui copiare gli esercizi
 * @param {(planKey: string) => void} [options.onCreated]
 */
export function openPlanForm({ planKey, sourceKey = '', onCreated }) {
  const plan = planKey ? plans()[planKey] : null;
  const key = planKey || nextFreeKey();
  if (!key) {
    toast('Hai già 26 schede');
    return;
  }
  const values = initialValues(plan, plans()[sourceKey]);
  let source = sourceKey;
  let isIconChosen = false;

  openSheet(`
    <h3>${plan ? 'Scheda' : 'Nuova scheda'} ${key}</h3>
    <div class="sheet-subtitle">${plan ? 'Nome, colore e icona cambiano anche per gli allenamenti già fatti.' : 'Potrai cambiare tutto anche dopo.'}</div>
    <div class="field-label">Nome</div>
    <input id="plan-name" maxlength="${NAME_LENGTH}" value="${escapeHtml(values.name)}" placeholder="Es. Full body">
    <div class="field-label" style="margin-top:14px">Descrizione (facoltativa)</div>
    <input id="plan-subtitle" maxlength="${SUBTITLE_LENGTH}" value="${escapeHtml(values.sub)}" placeholder="Es. Petto · Spalle · Tricipiti">
    ${plan ? '' : sourceChoicesHtml()}
    <div class="field-label" style="margin-top:14px">Colore</div>
    ${colorChoicesHtml(planKey)}
    <div class="field-label">Icona</div>
    ${iconChoicesHtml()}
    <div class="sticky-actions"><button class="button is-primary" id="plan-save">${plan ? 'Salva' : 'Crea scheda'}</button></div>`);

  const draw = () => {
    markActive('[data-color]', (data) => data.color === values.c);
    markActive('[data-icon]', (data) => data.icon === values.ic);
    markActive('[data-source]', (data) => data.source === source);
    $$('[data-icon]').forEach((button) => button.style.setProperty('--tint', values.c));
  };
  draw();

  onClick('[data-color]', ({ dataset }) => {
    values.c = dataset.color;
    draw();
  });
  onClick('[data-icon]', ({ dataset }) => {
    isIconChosen = true;
    values.ic = dataset.icon;
    draw();
  });
  onClick('[data-source]', ({ dataset }) => {
    source = dataset.source;
    if (!isIconChosen) values.ic = source ? plans()[source].ic : DEFAULT_ICON;
    draw();
  });

  onClick('#plan-save', () => {
    values.name = cleanText($('#plan-name').value, NAME_LENGTH);
    values.sub = cleanText($('#plan-subtitle').value, SUBTITLE_LENGTH);
    if (!values.name) {
      toast('Scrivi un nome');
      return;
    }
    if (isPlanNameTaken(values.name, planKey)) {
      toast('Hai già una scheda con questo nome');
      return;
    }
    if (plan) Object.assign(plan, values);
    else addPlan(key, values, source);
    save();
    closeSheet();
    if (plan) render();
    else onCreated(key);
    toast(plan ? 'Scheda salvata' : 'Scheda creata');
  });
}
