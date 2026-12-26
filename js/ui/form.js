/** Pezzi di modulo usati in più finestre. */
import { clamp, parseNumber } from '../utils/numbers.js';
import { $, $$, onClick } from './dom.js';

/* ---------- Contatore − / + ---------- */

export const stepperHtml = (key, label, unit = '') => `
  <div>
    <div class="field-label">${label}</div>
    <div class="stepper">
      <button data-step="-1" data-field="${key}" aria-label="Meno${unit}">−</button>
      <b class="numeric" data-value="${key}"></b>
      <button data-step="1" data-field="${key}" aria-label="Più${unit}">+</button>
    </div>
  </div>`;

/**
 * @param {Object<string, number>} values cambiati direttamente a ogni tocco
 * @param {Object<string, {min: number, max: number, step?: number, format?: Function}>} fields
 */
export function bindSteppers(values, fields) {
  const draw = () => {
    $$('[data-value]').forEach((element) => {
      const { format = String } = fields[element.dataset.value];
      element.textContent = format(values[element.dataset.value]);
    });
  };
  onClick('[data-step]', ({ dataset }) => {
    const { min, max, step = 1 } = fields[dataset.field];
    values[dataset.field] = clamp(values[dataset.field] + Number(dataset.step) * step, min, max);
    draw();
  });
  draw();
}

/* ---------- Numero grande con i pulsanti rapidi ---------- */

export const bigInputHtml = ({ id, value, unit, inputMode = 'decimal', label = '' }) => `
  <div class="big-input">
    <input class="numeric" id="${id}" inputmode="${inputMode}" value="${value}" placeholder="0"
      ${label ? `aria-label="${label}"` : ''}><span>${unit}</span>
  </div>`;

/** `steps` sono testi come "-2,5" o "+1". */
export const quickStepsHtml = (steps) => `
  <div class="quick-steps">
    ${steps.map((step) => `<button class="numeric" data-quick-step="${step}">${step}</button>`).join('')}
  </div>`;

/** Ogni tocco somma il passo al numero scritto, senza scendere sotto zero. */
export function bindQuickSteps(input, format, onChange = () => {}) {
  onClick('[data-quick-step]', ({ dataset }) => {
    const value = (parseNumber(input.value) || 0) + parseNumber(dataset.quickStep);
    input.value = format(Math.max(0, value));
    onChange();
  });
}

/* ---------- Interruttore ---------- */

export const switchHtml = (id, label, isOn) =>
  `<button class="switch${isOn ? ' is-active' : ''}" id="${id}" aria-label="${label}"></button>`;

export const switchRowHtml = (id, label, isOn, style = '') => `
  <div class="settings-list" ${style ? `style="${style}"` : ''}>
    <div class="settings-row"><span>${label}</span>${switchHtml(id, label, isOn)}</div>
  </div>`;

/** `options` è una lista di [valore, testo]. */
export const segmentedHtml = (name, options, active) =>
  options
    .map(
      ([value, label]) =>
        `<button data-${name}="${value}" class="${value === active ? 'is-active' : ''}">${label}</button>`,
    )
    .join('');

export const inputValue = (selector) => $(selector).value.trim();
