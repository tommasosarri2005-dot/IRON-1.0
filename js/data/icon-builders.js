/* Le icone sono SVG 24x24 scritti a mano: qui c'è la cornice comune, nei file dati solo il disegno. */

/** Icona a contorno. */
export function outline(shapes, { width = 2, join = true, size = null } = {}) {
  const lineJoin = join ? ' stroke-linejoin="round"' : '';
  const dimensions = size ? ` width="${size}" height="${size}"` : '';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round"${lineJoin}${dimensions}>${shapes}</svg>`;
}

/** Icona piena. */
export const solid = (shapes) => `<svg viewBox="0 0 24 24" fill="currentColor">${shapes}</svg>`;

/** Icona che definisce da sola i propri colori. */
export const plain = (shapes) => `<svg viewBox="0 0 24 24">${shapes}</svg>`;
