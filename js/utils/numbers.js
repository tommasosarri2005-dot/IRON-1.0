export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export const roundTo = (value, step) => Math.round(value / step) * step;

const round2 = (value) => Math.round(value * 100) / 100;

/** Intero tra min e max; `fallback` se il valore salvato non è un numero. */
export function clampInteger(value, min, max, fallback) {
  const number = Math.round(Number(value));
  return Number.isFinite(number) ? clamp(number, min, max) : fallback;
}

/** Numero scritto a mano, con virgola o punto. `null` se non è un numero. */
export function parseNumber(text) {
  const number = parseFloat(String(text).trim().replace(',', '.'));
  return Number.isNaN(number) ? null : number;
}

/** 11.25 -> "11,25"; senza valore -> "—" */
export function formatNumber(value) {
  if (value == null || value === '') return '—';
  return String(round2(value)).replace('.', ',');
}

/** Sempre con un decimale: 70 -> "70,0" */
export const formatDecimal = (value) => (Math.round(value * 10) / 10).toFixed(1).replace('.', ',');

/** Con i punti delle migliaia: 12500 -> "12.500" */
export const formatInteger = (value) => Math.round(value).toLocaleString('it-IT');

export { round2 };
export const sum = (list, pick = (item) => item) =>
  list.reduce((total, item) => total + pick(item), 0);
