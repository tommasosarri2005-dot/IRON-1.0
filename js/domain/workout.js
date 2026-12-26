/**
 * L'allenamento in corso (`state.act`). Qui ci sono solo le regole: nessun accesso alla pagina.
 *
 * Campi: w scheda, ex esercizi di oggi, ov cambi "solo oggi", cur esercizio attuale,
 * done serie fatte, log ordine in cui sono state fatte, rest e cardio timer { end, len },
 * ws inizio della serie, st durate delle serie, sk carichi usati, rp ripetizioni,
 * km e mn distanza e minuti di cyclette, last ora dell'ultima serie.
 * Le tabelle (done, rp, sk…) hanno come chiave la posizione dell'esercizio.
 */
import { HOUR_MS, MINUTE_MS, SECOND_MS } from '../config.js';
import { state } from '../state.js';
import { toDateKey } from '../utils/dates.js';
import { clamp, sum } from '../utils/numbers.js';
import { lastItem } from '../utils/objects.js';
import { itemName, itemSets } from './exercises.js';
import { currentKg, currentLoad, loadOfSet } from './loads.js';
import { copyItems, plans, restMs, setDurationMs } from './plans.js';
import { entriesVolume } from './sessions.js';

export const PHASE = {
  WORK: 'work',
  REST: 'rest',
  REST_OVER: 'go',
  CARDIO: 'cardio',
  CARDIO_OVER: 'cdone',
};

const TABLES_BY_POSITION = ['done', 'rp', 'sk', 'km', 'mn', 'ov'];
const MIN_SET_MS = 8 * SECOND_MS;
const MAX_SET_MS = 10 * MINUTE_MS;
const MIN_REMAINING_SET_MS = 5 * SECOND_MS;
const FORGOTTEN_AFTER_MS = HOUR_MS;

export const currentWorkout = () => state.act;

export function startWorkout(planKey, items = plans()[planKey].ex) {
  const now = Date.now();
  state.act = {
    w: planKey,
    ex: copyItems(items),
    start: now,
    cur: 0,
    done: {},
    log: [],
    rest: null,
    cardio: null,
    ws: now,
    ov: {},
    st: {},
  };
}

export function discardWorkout() {
  state.act = null;
}

/* ---------- Letture ---------- */

/** Gli esercizi di oggi, con le modifiche "solo oggi" già applicate. */
export function workoutItems() {
  const workout = state.act;
  workout.ex = workout.ex || copyItems(plans()[workout.w].ex);
  return workout.ex.map((item, index) => ({ ...item, ...workout.ov[index] }));
}

export const setsDone = (index) => state.act.done[index] || 0;

const isItemDone = (item, index) => setsDone(index) >= itemSets(item);

export const isWorkoutComplete = () => workoutItems().every(isItemDone);

export const totalSets = () => sum(workoutItems(), itemSets);

export const totalSetsDone = () =>
  workoutItems().reduce(
    (total, item, index) => total + Math.min(setsDone(index), itemSets(item)),
    0,
  );

/** Il prossimo esercizio da finire dopo `from`, ricominciando dall'inizio. -1 se sono finiti. */
export function nextUnfinished(from) {
  const items = workoutItems();
  for (let step = 1; step <= items.length; step++) {
    const index = (from + step) % items.length;
    if (!isItemDone(items[index], index)) return index;
  }
  return -1;
}

export function currentPhase() {
  const { cardio, rest } = state.act;
  const now = Date.now();
  if (cardio) return now < cardio.end ? PHASE.CARDIO : PHASE.CARDIO_OVER;
  if (rest) return now < rest.end ? PHASE.REST : PHASE.REST_OVER;
  return PHASE.WORK;
}

export const isTimeOver = (phase) => phase === PHASE.REST_OVER || phase === PHASE.CARDIO_OVER;

/** Il timer che sta correndo, se c'è. */
export function runningTimer(phase) {
  if (phase === PHASE.CARDIO) return state.act.cardio;
  return phase === PHASE.REST ? state.act.rest : null;
}

/** L'ultima serie fatta, per poterne correggere le ripetizioni. */
export function lastLoggedSet() {
  const { log, rp } = state.act;
  if (!log.length) return null;
  const index = lastItem(log);
  const item = workoutItems()[index];
  const reps = rp?.[index];
  if (!item || item.min || !reps?.length) return null;
  return { index, item, setNumber: reps.length, reps: lastItem(reps), target: item.r || 0 };
}

export function correctLastReps(change) {
  const { index, reps } = lastLoggedSet();
  const list = state.act.rp[index];
  list[list.length - 1] = clamp(reps + change, 0, 99);
  return lastItem(list);
}

/* ---------- Avanzamento ---------- */

export function goToExercise(index) {
  const workout = state.act;
  workout.cur = index;
  workout.cardio = null;
  if (!workout.rest) workout.ws = Date.now();
}

function moveOnIfDone() {
  const workout = state.act;
  if (!isItemDone(workoutItems()[workout.cur], workout.cur)) return;
  const next = nextUnfinished(workout.cur);
  if (next >= 0) workout.cur = next;
}

/** I carichi restano quelli usati al momento della serie, anche se poi cambiano. */
function fillUsedLoads(index, id, load) {
  const workout = state.act;
  workout.sk = workout.sk || {};
  const used = (workout.sk[index] = workout.sk[index] || []);
  while (used.length < setsDone(index)) {
    used.push({ kg: loadOfSet(load, used.length), d: load.d || '' });
  }
  return used;
}

function recordSetDuration(id, now) {
  const { st, ws } = state.act;
  const elapsed = now - ws;
  if (!ws || elapsed <= MIN_SET_MS || elapsed >= MAX_SET_MS) return;
  st[id] = st[id] || [];
  st[id].push(elapsed);
}

/** Segna una serie. Restituisce vero se era l'ultima dell'allenamento. */
export function completeSet() {
  const workout = state.act;
  const index = workout.cur;
  const item = workoutItems()[index];
  if (isItemDone(item, index)) return false;

  const now = Date.now();
  if (!item.min) recordSetDuration(item.id, now);
  workout.done[index] = setsDone(index) + 1;
  workout.log.push(index);
  workout.rest = null;
  workout.cardio = null;
  workout.last = now;
  if (!item.min) {
    fillUsedLoads(index, item.id, currentLoad(item.id));
    workout.rp = workout.rp || {};
    workout.rp[index] = workout.rp[index] || [];
    workout.rp[index].push(item.r || 0);
  }
  if (isWorkoutComplete()) return true;

  moveOnIfDone();
  if (item.min) {
    workout.ws = now;
  } else {
    const length = restMs(item);
    workout.rest = { end: now + length, len: length };
    workout.ws = now + length;
  }
  return false;
}

export function undoLastSet() {
  const workout = state.act;
  const index = workout.log.pop();
  const { id } = workoutItems()[index];
  workout.done[index] = Math.max(0, setsDone(index) - 1);
  workout.cur = index;
  workout.rp?.[index]?.pop();
  workout.sk?.[index]?.pop();
  workout.st[id]?.pop();
  if (workout.km) delete workout.km[index];
  if (workout.mn) delete workout.mn[index];
  workout.rest = null;
  workout.cardio = null;
  workout.ws = Date.now();
}

export function skipRest() {
  const now = Date.now();
  state.act.rest.end = now;
  state.act.ws = now;
}

/* ---------- Cyclette ---------- */

export function startCardio(minutes) {
  const workout = state.act;
  const length = minutes * MINUTE_MS;
  if (workout.mn) delete workout.mn[workout.cur];
  workout.rest = null;
  workout.cardio = { end: Date.now() + length, len: length };
}

export function resetCardio() {
  state.act.cardio = null;
}

/** Finita al tempo previsto: non serve segnare quanti minuti. */
export function clearCardioMinutes() {
  if (state.act.mn) delete state.act.mn[state.act.cur];
}

/** Finita prima: segna i minuti fatti davvero. */
export function recordCardioMinutes(plannedMinutes) {
  const workout = state.act;
  workout.mn = workout.mn || {};
  if (!workout.cardio) return;
  const startedAt = workout.cardio.end - workout.cardio.len;
  const minutes = Math.round((Date.now() - startedAt) / MINUTE_MS);
  workout.mn[workout.cur] = clamp(minutes, 1, plannedMinutes);
}

export const isValidDistance = (km) => km != null && km > 0 && km < 200;

export function setDistance(index, km) {
  const workout = state.act;
  workout.km = workout.km || {};
  if (km == null) delete workout.km[index];
  else workout.km[index] = Math.round(km * 100) / 100;
}

export const finishedCardioIndex = () =>
  workoutItems().findIndex((item, index) => item.min && setsDone(index));

/* ---------- Modifiche durante l'allenamento ---------- */

/** La voce della scheda da cui viene l'esercizio, se c'è ancora. */
export const planItemOf = (index) =>
  plans()[state.act.w].ex.find((item) => item.u === state.act.ex[index].u);

export function changeSetsAndReps(index, { s, r }, { permanent }) {
  const workout = state.act;
  if (permanent) {
    const planItem = planItemOf(index);
    if (planItem) Object.assign(planItem, { s, r });
    Object.assign(workout.ex[index], { s, r });
    delete workout.ov[index];
  } else {
    workout.ov[index] = { s, r };
  }
  if (!isWorkoutComplete()) moveOnIfDone();
}

/** Riordina gli esercizi: `order[nuova posizione] = vecchia posizione`. */
export function reorderWorkout(order) {
  const workout = state.act;
  workoutItems();
  const newIndexOf = [];
  order.forEach((oldIndex, newIndex) => {
    newIndexOf[oldIndex] = newIndex;
  });
  TABLES_BY_POSITION.filter((name) => workout[name]).forEach((name) => {
    workout[name] = Object.fromEntries(
      Object.entries(workout[name]).map(([oldIndex, value]) => [newIndexOf[oldIndex], value]),
    );
  });
  workout.log = workout.log.map((oldIndex) => newIndexOf[oldIndex]);
  workout.cur = newIndexOf[workout.cur];
  workout.ex = order.map((oldIndex) => workout.ex[oldIndex]);

  if (!workout.cardio && !setsDone(workout.cur)) {
    const firstUnfinished = workoutItems().findIndex((item, index) => !isItemDone(item, index));
    if (firstUnfinished >= 0) workout.cur = firstUnfinished;
  }
}

/** Posizioni in cui l'esercizio ha già serie fatte oggi. */
export function startedPositionsOf(id) {
  if (!state.act) return [];
  return workoutItems()
    .map((item, index) => (item.id === id && !item.min && setsDone(index) > 0 ? index : -1))
    .filter((index) => index >= 0);
}

/** Da chiamare prima di cambiare un carico: blocca quello vecchio sulle serie già fatte. */
export function lockUsedLoads(id, previousLoad) {
  startedPositionsOf(id).forEach((index) => fillUsedLoads(index, id, previousLoad));
}

/** Corregge anche le serie già fatte con il carico attuale. */
export function overwriteUsedLoads(id) {
  const detail = currentLoad(id).d;
  startedPositionsOf(id).forEach((index) => {
    state.act.sk[index] = state.act.sk[index].map((_, set) => ({
      kg: currentKg(id, set),
      d: detail,
    }));
  });
}

/* ---------- Fine prevista ---------- */

/** Millisecondi che mancano alla fine, usando i tempi imparati dagli allenamenti fatti. */
export function remainingMs(phase) {
  const workout = state.act;
  const now = Date.now();
  const isLifting = phase === PHASE.WORK || phase === PHASE.REST_OVER;
  let total = phase === PHASE.REST ? Math.max(0, workout.rest.end - now) : 0;
  let hasSetsLeft = false;
  let hasCardioLeft = false;
  let lastRest = 0;

  const items = workoutItems().map((item, index) => ({ item, index }));
  const currentFirst = [items[workout.cur], ...items.filter(({ index }) => index !== workout.cur)];
  currentFirst.forEach(({ item, index }) => {
    const isCurrent = index === workout.cur;
    const setsLeft = itemSets(item) - Math.min(setsDone(index), itemSets(item));
    if (!setsLeft) return;
    if (item.min) {
      hasCardioLeft = true;
      const isRunning = isCurrent && workout.cardio;
      total += isRunning ? Math.max(0, workout.cardio.end - now) : item.min * MINUTE_MS;
      return;
    }
    const setMs = setDurationMs(item.id);
    lastRest = restMs(item);
    hasSetsLeft = true;
    total += setsLeft * (setMs + lastRest);
    if (isCurrent && isLifting) {
      const elapsed = now - (workout.ws || now);
      total += Math.max(MIN_REMAINING_SET_MS, setMs - elapsed) - setMs;
    }
  });
  // Dopo l'ultima serie non si riposa.
  if (hasSetsLeft && !hasCardioLeft) total -= lastRest;
  return Math.max(0, total);
}

/* ---------- Salvataggio ---------- */

/** Se l'allenamento è rimasto aperto più di un'ora dopo l'ultima serie, finisce lì. */
function endTime() {
  const { cardio, last, log, rest, start } = state.act;
  const now = Date.now();
  let lastActivity = start;
  if (last) lastActivity = last;
  else if (rest) lastActivity = rest.end - rest.len;
  else if (log.length) lastActivity = now;
  if (cardio) lastActivity = Math.max(lastActivity, Math.min(now, cardio.end));
  return now - lastActivity > FORGOTTEN_AFTER_MS ? Math.max(start, lastActivity) : now;
}

function buildCardioEntry(entry, index) {
  const { km, mn } = state.act;
  if (!entry.done) return entry;
  if (mn?.[index]) entry.min = mn[index];
  if (km?.[index] != null) entry.km = km[index];
  return entry;
}

function buildEntry(item, index) {
  const target = itemSets(item);
  const done = Math.min(setsDone(index), target);
  const load = currentLoad(item.id);
  const entry = {
    id: item.id,
    n: itemName(item),
    kg: null,
    d: '',
    done,
    s: target,
    r: item.r || 0,
    min: item.min || 0,
  };
  if (item.min) return buildCardioEntry(entry, index);
  if (!done) return { ...entry, kg: load.kg, d: load.d || '' };

  const used = (state.act.sk?.[index] || []).slice(0, done);
  while (used.length < done) used.push({ kg: loadOfSet(load, used.length), d: load.d || '' });
  const weights = used.map(({ kg }) => kg);
  const known = weights.filter((kg) => kg != null);
  entry.kg = known.length ? Math.max(...known) : null;
  entry.d = lastItem(used).d;
  if (weights.some((kg) => kg !== weights[0])) entry.ps = weights.map((kg) => kg ?? 0);

  const reps = state.act.rp?.[index];
  if (reps?.some((count) => count !== entry.r)) entry.rp = reps.slice(0, done);
  return entry;
}

/** L'allenamento com'è adesso, nel formato dello storico. */
export function buildSession() {
  const { start, w } = state.act;
  const end = endTime();
  const ex = workoutItems().map(buildEntry);
  return {
    id: start,
    w,
    date: toDateKey(start),
    start,
    end,
    dur: end - start,
    sets: sum(ex, (entry) => (entry.min ? 0 : entry.done)),
    vol: entriesVolume(ex),
    ex,
  };
}

/** Aggiorna il tempo medio di una serie: 40% quello di prima, 60% la mediana di oggi. */
function learnSetDurations() {
  Object.entries(state.act.st).forEach(([id, durations]) => {
    if (!durations.length) return;
    const sorted = durations.slice().sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const previous = state.pace[id];
    state.pace[id] = Math.round(previous ? previous * 0.4 + median * 0.6 : median);
  });
}

export function finishWorkout() {
  state.sessions.push(buildSession());
  learnSetDurations();
  state.act = null;
}
