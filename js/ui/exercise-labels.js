/** Testi e righe che descrivono schede ed esercizi, usati in più schermate. */
import { PLAN_ICONS } from '../data/plan-icons.js';
import { DEFAULT_REST_SECONDS, SECOND_MS } from '../config.js';
import { exercises, itemName, itemSets } from '../domain/exercises.js';
import { currentLoad, loadText } from '../domain/loads.js';
import { plans } from '../domain/plans.js';
import { countdown } from '../utils/dates.js';
import { escapeHtml } from '../utils/text.js';
import { $ } from './dom.js';
import { dragHandle } from './sortable.js';

export const glyph = (icon, style = '') => `<span class="glyph ${style}">${icon}</span>`;

export const planGlyph = (planKey) => glyph(PLAN_ICONS[plans()[planKey].ic]);

function itemLoadText({ id }) {
  if (currentLoad(id).kg != null) return loadText(id);
  return exercises[id].bodyweight ? 'corpo libero' : 'carico da impostare';
}

/** "4 × 10 · 29 kg · rec. 2:00" */
export function itemSummary(item) {
  if (item.min) return `${item.min} min`;
  const hasOwnRest = item.rest && item.rest !== DEFAULT_REST_SECONDS;
  const rest = hasOwnRest ? ` · rec. ${countdown(item.rest * SECOND_MS)}` : '';
  return `${item.s} × ${item.r} · ${itemLoadText(item)}${rest}`;
}

/* ---------- Lista numerata da riordinare, prima e durante l'allenamento ---------- */

const notStarted = () => 0;

export const numberedRows = (items, getSetsDone = notStarted) =>
  items
    .map((item, index) => {
      const done = getSetsDone(index);
      const total = itemSets(item);
      const isComplete = done >= total;
      const name = escapeHtml(itemName(item));
      const status = done && !isComplete ? `${done} di ${total} serie fatte` : itemSummary(item);
      return `
        <div class="sortable-row${isComplete ? ' is-complete' : ''}" data-key="${index}">
          <span class="order-number numeric">${isComplete ? '✓' : index + 1}</span>
          <span class="text"><b>${name}</b><span>${status}</span></span>
          ${dragHandle(name)}
        </div>`;
    })
    .join('');

/** Rimette i numeri in fila dopo uno spostamento; gli esercizi finiti tengono la spunta. */
export function renumberRows(list) {
  [...list.children].forEach((row, position) => {
    if (!row.classList.contains('is-complete')) $('.order-number', row).textContent = position + 1;
  });
}
