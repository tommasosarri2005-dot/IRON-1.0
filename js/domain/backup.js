/** Esportazione, importazione e cancellazione dei dati. */
import { DAY_MS, PRE_PLANS_COPY_KEY } from '../config.js';
import { createEmptyState, replaceState, save, state } from '../state.js';
import { clone } from '../utils/objects.js';
import { createDefaultPlans, rebuildPlans } from './plans.js';
import { applyPastLoads, byDate, recalculateVolumes, totalLiftedKg } from './sessions.js';

const REMIND_AFTER_MS = 30 * DAY_MS;
const SNOOZE_MS = 7 * DAY_MS;

/** Controlla i dati appena aperti e applica gli aggiornamenti delle versioni precedenti. */
export function prepareData() {
  rebuildPlans();
  if (!state.set.mig1) {
    state.sessions
      .filter((session) => session.manual)
      .sort(byDate)
      .forEach(applyPastLoads);
    state.set.mig1 = 1;
  }
  recalculateVolumes();
  save();
}

export function isBackupDue() {
  if (!state.sessions.length && !state.weights.length) return false;
  const now = Date.now();
  const { bkSnooze, lastBk, since } = state.set;
  if (bkSnooze && now - bkSnooze < SNOOZE_MS) return false;
  return now - (lastBk || since) > REMIND_AFTER_MS;
}

export function snoozeBackup() {
  state.set.bkSnooze = Date.now();
  save();
}

export function markBackupDone(time) {
  Object.assign(state.set, { lastBk: time, bkSnooze: 0 });
  save();
}

/** Tutto tranne l'allenamento in corso. */
export function createBackup(time) {
  const { act, set, ...data } = state;
  return JSON.stringify({
    v: 2,
    app: 'IRON',
    at: new Date(time).toISOString(),
    ...data,
    set: { ...set, lastBk: time, bkSnooze: 0 },
  });
}

const isValidSession = (session) =>
  session && /^[A-Z]$/.test(session.w) && session.date && Array.isArray(session.ex);

/** I campi che mancano nei backup vecchi restano vuoti o come sono adesso. */
const readBackup = (data) => ({
  loads: data.loads || {},
  lib: data.lib || {},
  cfg: data.cfg || {},
  plan: data.plan?.w ? data.plan : createDefaultPlans(data.cfg || {}),
  plan0: data.plan0 || null,
  sessions: data.sessions.filter(isValidSession),
  weights: Array.isArray(data.weights) ? data.weights : state.weights,
  wgoal: data.wgoal ?? state.wgoal,
  notes: data.notes || state.notes,
  pace: data.pace || state.pace,
  kind: data.kind || {},
  goals: data.goals || {},
  pull: Array.isArray(data.pull) ? data.pull : [],
  acts: Array.isArray(data.acts) ? data.acts : state.acts,
  set: { ...state.set, ...data.set },
});

/**
 * L'allenamento in corso non è nel backup e resta aperto: se usa un esercizio che il backup
 * non conosce (per esempio creato dopo), se ne tengono nome, carico, nota e tipo di peso.
 */
function keepWorkoutExercises(previous) {
  state.act?.ex?.forEach(({ id }) => {
    ['lib', 'loads', 'notes', 'kind'].forEach((table) => {
      const kept = previous[table]?.[id];
      if (kept != null && state[table][id] == null) state[table][id] = kept;
    });
  });
}

/**
 * Sostituisce i dati con quelli del backup, poi chiama `check` (di solito il ridisegno).
 * Se qualcosa va storto rimette tutto com'era e lancia l'errore.
 */
export function restoreBackup(text, check) {
  const previous = clone(state);
  try {
    const data = JSON.parse(text);
    if (!Array.isArray(data.sessions)) throw new Error('Non è un backup di IRON');
    Object.assign(state, readBackup(data));
    keepWorkoutExercises(previous);
    rebuildPlans();
    recalculateVolumes();
    if (!Number.isFinite(totalLiftedKg())) throw new Error('Volumi non validi');
    check();
    save();
  } catch (error) {
    replaceState(previous);
    rebuildPlans();
    recalculateVolumes();
    save();
    throw error;
  }
}

export function eraseEverything() {
  const empty = createEmptyState();
  Object.assign(empty.set, { hint: 1, mig1: 1 });
  replaceState(empty);
  try {
    localStorage.removeItem(PRE_PLANS_COPY_KEY);
  } catch {
    // Se la memoria non è accessibile non c'era nemmeno la copia.
  }
  rebuildPlans();
  save();
}
