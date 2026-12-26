/**
 * Gli allenamenti già fatti. Ogni voce di `session.ex` è
 * { id, n, kg, d, ps, done, s, r, rp, min, km }: done = serie fatte, rp = ripetizioni di ogni serie.
 */
import { state } from '../state.js';
import { formatNumber, sum } from '../utils/numbers.js';
import { byKey } from '../utils/objects.js';
import { clockTime } from '../utils/dates.js';
import { currentKg, currentLoad, liftedKg, loadAtDate, writtenKg } from './loads.js';
import { copyItems, plans } from './plans.js';
import { itemName, itemSets } from './exercises.js';

export const newestFirst = (sessions) => sessions.slice().sort((a, b) => b.start - a.start);
export const oldestFirst = (sessions) => sessions.slice().sort((a, b) => a.start - b.start);
export const byDate = (a, b) => byKey('date')(a, b) || a.start - b.start;

/** Gli allenamenti aggiunti a mano dal calendario non hanno orari né ripetizioni vere. */
export const trackedSessions = () => state.sessions.filter((session) => !session.manual);

export const lastSession = () => newestFirst(state.sessions)[0];

export const lastSessionOf = (planKey) =>
  newestFirst(state.sessions.filter((session) => session.w === planKey))[0];

export const timeRange = (session) =>
  session.manual ? '' : `${clockTime(session.start)} – ${clockTime(session.end)}`;

/* ---------- Serie, volume e record ---------- */

const setIndexes = (entry) => Array.from({ length: entry.done }, (_, index) => index);

export const kgOfSet = (entry, index) => entry.ps?.[index] ?? entry.kg;
export const repsOfSet = (entry, index) => entry.rp?.[index] ?? entry.r;

/** Kg sollevati in tutto per un esercizio. */
export function entryVolume(entry) {
  if (entry.min) return 0;
  return sum(
    setIndexes(entry),
    (index) => liftedKg(entry.id, kgOfSet(entry, index), entry.d) * repsOfSet(entry, index),
  );
}

export const entriesVolume = (entries) => sum(entries, entryVolume);

/** Il volume dipende da come si legge il peso: va rifatto quando quella scelta cambia. */
export function recalculateVolumes() {
  state.sessions.forEach((session) => {
    if (session.ex?.length) session.vol = entriesVolume(session.ex);
  });
}

export const totalLiftedKg = () => sum(state.sessions, (session) => session.vol || 0);

/** Tutte le serie previste, con tutte le ripetizioni. */
export const isFullyDone = (entry) =>
  entry.done >= entry.s && (!entry.rp || entry.rp.every((reps) => reps >= entry.r));

/** Il carico più alto con almeno una serie completa. */
export function bestKg(entry) {
  if (entry.min || !entry.done) return null;
  const weights = setIndexes(entry)
    .filter((index) => kgOfSet(entry, index) != null && repsOfSet(entry, index) >= entry.r)
    .map((index) => writtenKg(kgOfSet(entry, index), entry.d));
  return weights.length ? Math.max(...weights) : null;
}

/** id esercizio -> { kg, date, previous } */
export function personalRecords() {
  const records = {};
  oldestFirst(trackedSessions()).forEach(({ date, ex }) => {
    ex.forEach((entry) => {
      const kg = bestKg(entry);
      const record = records[entry.id];
      if (kg == null || (record && kg <= record.kg)) return;
      records[entry.id] = { kg, date, previous: record ? record.kg : null };
    });
  });
  return records;
}

/** Vero se negli ultimi tre allenamenti l'esercizio è stato completato con il carico di adesso. */
export function shouldIncreaseLoad(id) {
  if (currentLoad(id).kg == null) return false;
  const recent = newestFirst(trackedSessions())
    .map((session) => session.ex.find((entry) => entry.id === id))
    .filter(Boolean)
    .slice(0, 3);
  const usedCurrentLoad = (entry) =>
    Array.from({ length: entry.s }).every(
      (_, index) => kgOfSet(entry, index) === currentKg(id, index),
    );
  return (
    recent.length === 3 && recent.every((entry) => usedCurrentLoad(entry) && isFullyDone(entry))
  );
}

/** L'ultima distanza segnata sulla cyclette: { km, date } oppure `null`. */
export function lastCyclingDistance() {
  for (const { date, ex } of newestFirst(state.sessions)) {
    const entry = ex.find((candidate) => candidate.min && candidate.km);
    if (entry) return { km: entry.km, date };
  }
  return null;
}

/** L'ultima volta che si è fatto un esercizio, di preferenza con la stessa scheda. */
export function lastTimeOf(id, planKey) {
  const findEntry = (session) =>
    session.ex.find((entry) => entry.id === id && !entry.min && entry.done > 0);
  const candidates = newestFirst(state.sessions).filter((session) => {
    const entry = findEntry(session);
    return entry && (entry.kg != null || !session.manual);
  });
  const session =
    candidates.find((candidate) => !candidate.manual && candidate.w === planKey) ||
    candidates.find((candidate) => !candidate.manual) ||
    candidates[0];
  return session ? { session, entry: findEntry(session) } : null;
}

/* ---------- Testi ---------- */

export const hasDifferentLoads = (entry) =>
  Boolean(entry.ps) &&
  entry.ps.slice(0, entry.done || entry.ps.length).some((kg, _, all) => kg !== all[0]);

export const doneLoads = (entry) => entry.ps.slice(0, entry.done || entry.ps.length);

/** "39" oppure "39·39·45" */
export function entryLoadText(entry) {
  if (hasDifferentLoads(entry)) return doneLoads(entry).map(formatNumber).join('·');
  return formatNumber(entry.ps?.length ? entry.ps[0] : entry.kg);
}

export const entryRepsText = (entry) =>
  setIndexes(entry)
    .map((index) => repsOfSet(entry, index))
    .join('·');

/** Le parti da mostrare accanto a un esercizio: ["39 kg", "8·8·7 rip"] */
export function entryResults(entry) {
  const results = [];
  if (entry.kg != null) results.push(`${entryLoadText(entry)} kg`);
  if (entry.rp?.some((reps) => reps !== entry.r)) results.push(`${entry.rp.join('·')} rip`);
  return results;
}

/* ---------- Allenamenti aggiunti a mano ---------- */

/** Usa i carichi che si avevano in quella data, non quelli di oggi. */
export function applyPastLoads(session) {
  session.ex.forEach((entry) => {
    if (entry.min) return;
    const load = loadAtDate(entry.id, session.date, session);
    if (!load) return;
    entry.kg = load.kg;
    entry.d = load.d;
    if (load.ps) entry.ps = load.ps.slice(0, entry.s);
    else delete entry.ps;
  });
  session.vol = entriesVolume(session.ex);
}

function createManualEntry(item) {
  const { d, kg, ps } = currentLoad(item.id);
  const sets = itemSets(item);
  const entry = {
    id: item.id,
    n: itemName(item),
    kg: item.min ? null : kg,
    d,
    done: sets,
    s: sets,
    r: item.r || 0,
    min: item.min || 0,
  };
  if (!item.min && ps) {
    entry.ps = ps.slice(0, sets);
    entry.kg = Math.max(...entry.ps);
  }
  return entry;
}

/** Segna una scheda come fatta nel giorno indicato. `time` serve solo per l'ordine. */
export function addManualSession(planKey, date, time) {
  const ex = copyItems(plans()[planKey].ex).map(createManualEntry);
  const session = {
    id: time + Math.floor(Math.random() * 1000),
    w: planKey,
    date,
    start: time,
    end: time,
    dur: 0,
    manual: 1,
    sets: sum(ex, (entry) => (entry.min ? 0 : entry.done)),
    vol: 0,
    ex,
  };
  applyPastLoads(session);
  state.sessions.push(session);
}
