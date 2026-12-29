/**
 * I dati dell'app: un solo oggetto, salvato per intero nel localStorage.
 * I nomi corti dei campi (kg, d, ps…) sono quelli già presenti sui telefoni: vedi docs/dati.md.
 */
import { DEFAULT_WEIGHT_GOAL, PRE_PLANS_COPY_KEY, STORAGE_KEY } from './config.js';

const isObject = (value) => Boolean(value) && typeof value === 'object';

export function createEmptyState() {
  return {
    loads: {},
    sessions: [],
    weights: [],
    acts: [],
    notes: {},
    cfg: {},
    pace: {},
    kind: {},
    goals: {},
    pull: [],
    lib: {},
    wgoal: DEFAULT_WEIGHT_GOAL,
    set: { sound: false, since: Date.now() },
    act: null,
  };
}

/** Aggiunge i campi mancanti nei dati salvati da versioni più vecchie. */
function withDefaults(saved) {
  const state = isObject(saved) ? saved : {};
  for (const [key, fallback] of Object.entries(createEmptyState())) {
    const wrongType = Array.isArray(fallback) && !Array.isArray(state[key]);
    if (state[key] == null || wrongType) state[key] = fallback;
  }
  if (!state.set.since) state.set.since = Date.now();
  if (state.act) normalizeWorkout(state.act);
  return state;
}

function normalizeWorkout(workout) {
  workout.ov = workout.ov || {};
  workout.st = workout.st || {};
  // I numeri negativi erano le serie di riscaldamento, una funzione che non c'è più.
  workout.log = (workout.log || []).filter((index) => index >= 0);
}

function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function keepPrePlansCopy(saved) {
  try {
    if (saved?.sessions && !saved.plan && !localStorage.getItem(PRE_PLANS_COPY_KEY)) {
      localStorage.setItem(PRE_PLANS_COPY_KEY, JSON.stringify(saved));
    }
  } catch {
    // Senza spazio la copia si salta: i dati veri restano al loro posto.
  }
}

function load() {
  const saved = readStorage();
  keepPrePlansCopy(saved);
  return withDefaults(saved);
}

export let state = load();

export function replaceState(next) {
  state = withDefaults(next);
}

let saveFailed = false;
let handleSaveError = () => {};

/** Avvisa una volta sola quando la memoria è piena, finché un salvataggio non riesce di nuovo. */
export function onSaveError(handler) {
  handleSaveError = handler;
}

let handleSave = () => {};

/** Chiamato dopo ogni salvataggio: serve a chi tiene una copia dei dati altrove. */
export function onSave(handler) {
  handleSave = handler;
}

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveFailed = false;
  } catch {
    if (!saveFailed) handleSaveError();
    saveFailed = true;
  }
  handleSave();
}
