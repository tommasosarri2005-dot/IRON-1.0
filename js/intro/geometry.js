/** Punti, curve di movimento e articolazioni per l'animazione di apertura. */
import { clamp } from '../utils/numbers.js';

export const mix = (from, to, progress) => from + (to - from) * progress;
export const mixPoint = (a, b, progress) => ({
  x: mix(a.x, b.x, progress),
  y: mix(a.y, b.y, progress),
});
export const add = (point, x, y) => ({ x: point.x + x, y: point.y + y });

/** Parte e si ferma con dolcezza. */
export const smooth = (progress) =>
  progress * progress * progress * (progress * (progress * 6 - 15) + 10);

/** 0 prima di `start`, 1 dopo `end`, e in mezzo un passaggio morbido. */
export const phase = (time, start, end) => smooth(clamp((time - start) / (end - start), 0, 1));

/** Il punto a `distance` da `origin`; 0 gradi = in alto, positivo = in avanti (destra). */
export function pointAt(origin, degrees, distance) {
  const angle = (degrees * Math.PI) / 180;
  return { x: origin.x + Math.sin(angle) * distance, y: origin.y - Math.cos(angle) * distance };
}

/**
 * L'articolazione in mezzo tra due punti (ginocchio, gomito) date le lunghezze dei due segmenti.
 * `side` sceglie da che parte si piega: 1 oppure -1.
 */
export function joint(start, end, firstLength, secondLength, side) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const reach = Math.hypot(dx, dy) || 0.001;
  const distance = clamp(
    reach,
    Math.abs(firstLength - secondLength) + 0.5,
    firstLength + secondLength - 0.05,
  );
  const along = (firstLength ** 2 - secondLength ** 2 + distance ** 2) / (2 * distance);
  const across = Math.sqrt(Math.max(0, firstLength ** 2 - along ** 2)) * side;
  return {
    x: start.x + (dx * along - dy * across) / reach,
    y: start.y + (dy * along + dx * across) / reach,
  };
}
