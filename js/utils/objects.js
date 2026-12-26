export const clone = (value) => JSON.parse(JSON.stringify(value));

export const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let created = 0;

/** Identificativo unico, corto e senza dipendenze. */
export function createId() {
  const random = Math.floor(Math.random() * 1296);
  return Date.now().toString(36) + (created++).toString(36) + random.toString(36);
}

export const lastItem = (list) => list[list.length - 1];

export const byKey = (key) => (a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0);
