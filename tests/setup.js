/** Un localStorage finto, perché i dati dell'app si possano usare anche fuori dal browser. */
const storage = new Map();

globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};

const { createEmptyState, replaceState } = await import('../js/state.js');
const { rebuildPlans } = await import('../js/domain/plans.js');

/** Riparte da dati vuoti con le schede originali. */
export function resetState(fields = {}) {
  replaceState({ ...createEmptyState(), ...fields });
  rebuildPlans();
}

let nextStart = 1;

export function createEntry(id, fields = {}) {
  return { id, n: id, kg: 20, d: '', done: 3, s: 3, r: 10, min: 0, ...fields };
}

export function createSession(date, ex, fields = {}) {
  const start = new Date(`${date}T18:00:00`).getTime() + nextStart++;
  return { id: start, w: 'A', date, start, end: start, dur: 0, sets: 3, vol: 0, ex, ...fields };
}
