/**
 * I carichi. Un carico salvato è { kg, d, ps }:
 * kg = peso scritto, d = dettaglio libero ("a lato · + 1,3"), ps = peso di ogni serie se diverso.
 */
import { state } from '../state.js';
import { byKey, lastItem } from '../utils/objects.js';
import { formatNumber, round2 } from '../utils/numbers.js';
import { escapeHtml } from '../utils/text.js';
import { exercises } from './exercises.js';

/** Come va letto il peso scritto: totale, per ogni lato del bilanciere o per ogni braccio. */
export const LOAD_KINDS = {
  tot: { label: 'Totale', detail: '' },
  lato: { label: 'A lato', detail: 'a lato' },
  br: { label: 'A braccio', detail: 'a braccio' },
};

const DEFAULT_BAR_KG = { 'panca-piana': 20 };

function guessKind(detail) {
  if (/\blato\b/i.test(detail)) return 'lato';
  return /\bbracci/i.test(detail) ? 'br' : 'tot';
}

/** { m: tipo di peso, bar: kg del bilanciere } */
export const loadKind = (id, detail) =>
  state.kind[id] || { m: guessKind(detail || ''), bar: DEFAULT_BAR_KG[id] || 0 };

/** Il peso in più scritto nel dettaglio: "+ 1,3" -> 1.3 */
function extraKg(detail) {
  const match = /(?:^|·)\s*\+\s*(\d+(?:[.,]\d+)?)/.exec(detail || '');
  return match ? parseFloat(match[1].replace(',', '.')) : 0;
}

/** Il peso scritto più l'eventuale aggiunta: serve a confrontare record e progressi. */
export const writtenKg = (kg, detail) => round2(kg + extraKg(detail));

/** Il peso che si solleva davvero a ogni ripetizione, contando i due lati e il bilanciere. */
export function liftedKg(id, kg, detail, kind = loadKind(id, detail)) {
  if (kg == null) return 0;
  const perSide = kg + extraKg(detail);
  if (kind.m === 'lato') return perSide * 2 + (kind.bar || 0);
  return kind.m === 'br' ? perSide * 2 : perSide;
}

/** Il dettaglio senza "a lato" o "a braccio", che hanno i loro pulsanti. */
export const freeDetail = (detail) =>
  (detail || '').replace(/\b(a|per)\s+(lato|braccio)\b/gi, '').replace(/^[\s·,]+|[\s·,]+$/g, '');

export const joinDetail = (kind, text) =>
  [LOAD_KINDS[kind].detail, freeDetail(text)].filter(Boolean).join(' · ');

/* ---------- Carico attuale ---------- */

export const currentLoad = (id) =>
  state.loads[id] || { kg: exercises[id].kg, d: exercises[id].detail };

export const hasSetLoads = (load) => Boolean(load.ps?.length);

/** Il peso della serie numero `index`; oltre l'ultima vale il peso dell'ultima. */
export const loadOfSet = (load, index) =>
  hasSetLoads(load) ? (load.ps[index] ?? lastItem(load.ps)) : load.kg;

export const currentKg = (id, index) => loadOfSet(currentLoad(id), index);

export function loadRange(weights) {
  const min = Math.min(...weights);
  const max = Math.max(...weights);
  return min === max ? formatNumber(max) : `${formatNumber(min)}–${formatNumber(max)}`;
}

/** Testo già pronto per l'HTML: "39 kg ultima a 45" */
export function loadText(id) {
  const load = currentLoad(id);
  const detail = load.d ? ` ${escapeHtml(load.d)}` : '';
  if (hasSetLoads(load)) return `${loadRange(load.ps)} kg${detail}`;
  if (load.kg != null) return `${formatNumber(load.kg)} kg${detail}`;
  return exercises[id].bodyweight ? 'Corpo libero' : 'Imposta carico';
}

/* ---------- Carico in una data passata ---------- */

/**
 * Il carico usato in quel giorno: l'ultimo registrato fino ad allora,
 * oppure il primo registrato dopo. `null` se non ce n'è nessuno.
 */
export function loadAtDate(id, date, ignoredSession) {
  const history = state.sessions
    .filter((session) => session !== ignoredSession)
    .map((session) => ({
      date: session.date,
      start: session.start,
      entry: session.ex.find((entry) => entry.id === id && !entry.min),
    }))
    .filter(({ entry }) => entry && entry.kg != null)
    .sort((a, b) => byKey('date')(a, b) || a.start - b.start);
  const found =
    lastItem(history.filter((item) => item.date <= date)) ||
    history.find((item) => item.date > date);
  if (!found) return null;
  const { kg, d, ps } = found.entry;
  return { kg, d: d || '', ps };
}
