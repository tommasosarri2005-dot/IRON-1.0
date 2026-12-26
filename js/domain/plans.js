/**
 * Le schede. `state.plan` è { order, w }: w contiene le schede per lettera (A, B, C…),
 * ognuna { name, sub, ic, c, arc, ex } con icona, colore, archiviata sì/no ed esercizi.
 */
import { DEFAULT_REST_SECONDS, DEFAULT_SET_MS, LIME, MINUTE_MS, SECOND_MS } from '../config.js';
import { DEFAULT_PLANS, PLAN_COLORS } from '../data/default-plans.js';
import { state } from '../state.js';
import { clampInteger, sum } from '../utils/numbers.js';
import { clone, createId } from '../utils/objects.js';
import { cleanText, normalizeText } from '../utils/text.js';
import { exercises, rebuildExercises } from './exercises.js';

const PLAN_KEYS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const HISTORY_PLAN_COLOR = '#8FB8FF';
const SETUP_MINUTES = 5;

export const plans = () => state.plan.w;

/* ---------- Elenchi ---------- */

export const allPlanKeys = () => state.plan.order;
export const activePlanKeys = () => state.plan.order.filter((key) => !plans()[key].arc);
export const archivedPlanKeys = () => state.plan.order.filter((key) => plans()[key].arc);

/** Quelle con cui ci si può allenare: attive e non vuote. */
export const readyPlanKeys = () => activePlanKeys().filter((key) => plans()[key].ex.length);

export const nextFreeKey = () => PLAN_KEYS.find((key) => !plans()[key]);

/** Cambia l'ordine delle schede attive; le altre restano in coda. */
export function setPlanOrder(keys) {
  state.plan.order = [...keys, ...state.plan.order.filter((key) => !keys.includes(key))];
}

export const isLastReadyPlan = (planKey) => !readyPlanKeys().some((key) => key !== planKey);

export const isPlanNameTaken = (name, exceptKey) =>
  allPlanKeys().some(
    (key) => key !== exceptKey && normalizeText(plans()[key].name) === normalizeText(name),
  );

/** Una scheda mai usata e non originale si può eliminare senza perdere niente. */
export const canDeletePlan = (planKey) =>
  !state.sessions.some((session) => session.w === planKey) &&
  state.act?.w !== planKey &&
  !state.plan0.w[planKey];

/* ---------- Esercizi di una scheda ---------- */

export const createItem = (id, fields) => ({ u: createId(), id, ...fields });

export const copyItems = (items) => items.map((item) => ({ ...item }));

export const restMs = (item) => (item.rest || DEFAULT_REST_SECONDS) * SECOND_MS;

export const setDurationMs = (id) => state.pace[id] || DEFAULT_SET_MS;

export const countSets = (items) => sum(items, (item) => (item.min ? 0 : item.s));

/** Minuti previsti, arrotondati a 5. */
export function estimateMinutes({ ex }) {
  if (!ex.length) return 0;
  const total = sum(ex, (item) =>
    item.min ? item.min * MINUTE_MS : item.s * (setDurationMs(item.id) + restMs(item)),
  );
  return Math.max(SETUP_MINUTES, Math.round(total / MINUTE_MS / 5) * 5);
}

/** Quante serie prevede al massimo una scheda per questo esercizio. */
export const maxSetsOf = (id) =>
  Math.max(
    1,
    ...Object.values(plans())
      .flatMap((plan) => plan.ex)
      .filter((item) => item.id === id)
      .map((item) => item.s || 1),
  );

/**
 * Salva nella scheda l'ordine usato in allenamento (`itemKeys` sono i codici `u`).
 * Gli esercizi che oggi non c'erano restano dopo quello che li precedeva.
 */
export function saveItemOrder(planKey, itemKeys) {
  const plan = plans()[planKey];
  if (!plan) return;
  let anchor = -1;
  const ranked = plan.ex.map((item, index) => {
    const position = itemKeys.indexOf(item.u);
    if (position >= 0) anchor = position;
    return { item, rank: [anchor, position >= 0 ? 0 : 1, index] };
  });
  ranked.sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1] || a.rank[2] - b.rank[2]);
  plan.ex = ranked.map(({ item }) => item);
}

/* ---------- Creare, archiviare, ripristinare ---------- */

export const freeColors = (exceptKey) => {
  const used = activePlanKeys()
    .filter((key) => key !== exceptKey)
    .map((key) => plans()[key].c.toUpperCase());
  return PLAN_COLORS.filter((color) => !used.includes(color));
};

export function addPlan(planKey, fields, sourceKey) {
  const ex = sourceKey ? plans()[sourceKey].ex.map((item) => ({ ...item, u: createId() })) : [];
  plans()[planKey] = { ...fields, ex };
  state.plan.order = [
    ...activePlanKeys().filter((key) => key !== planKey),
    planKey,
    ...archivedPlanKeys(),
  ];
  rebuildPlans();
}

export function deletePlan(planKey) {
  delete plans()[planKey];
  rebuildPlans();
}

export function archivePlan(planKey) {
  plans()[planKey].arc = 1;
}

/** Torna in fondo a quelle attive, con un altro colore se il suo è già preso. */
export function reactivatePlan(planKey) {
  const plan = plans()[planKey];
  delete plan.arc;
  const others = activePlanKeys().filter((key) => key !== planKey);
  setPlanOrder([...others, planKey]);
  const isColorTaken = others.some((key) => plans()[key].c.toUpperCase() === plan.c.toUpperCase());
  if (isColorTaken) plan.c = freeColors(planKey)[0] || plan.c;
}

export const areOriginalPlansUnchanged = () =>
  Object.entries(state.plan0.w).every(
    ([key, original]) => JSON.stringify(plans()[key]) === JSON.stringify(original),
  );

export function restoreOriginalPlans() {
  Object.assign(plans(), clone(state.plan0.w));
  rebuildPlans();
}

/* ---------- Controllo dei dati salvati ---------- */

/** `overrides` sono le serie e ripetizioni cambiate a mano nelle prime versioni dell'app. */
export function createDefaultPlans(overrides = {}) {
  const w = clone(DEFAULT_PLANS);
  Object.entries(w).forEach(([key, plan]) => {
    plan.ex.forEach((item, index) => {
      item.u = createId();
      const override = overrides[`${key}:${index}`];
      if (!override || item.min) return;
      item.s = override.s || item.s;
      item.r = override.r || item.r;
    });
  });
  return { v: 1, order: Object.keys(w), w };
}

function normalizeItem(item) {
  const result = { ...item, u: item.u || createId() };
  if (exercises[item.id].cardio) {
    result.min = clampInteger(item.min, 1, 180, 15);
    delete result.s;
    delete result.r;
  } else {
    result.s = clampInteger(item.s, 1, 10, 3);
    result.r = clampInteger(item.r, 1, 50, 10);
    delete result.min;
  }
  if (item.rest != null) result.rest = clampInteger(item.rest, 15, 600, DEFAULT_REST_SECONDS);
  return result;
}

function normalizeItems(items) {
  const seen = new Set();
  return (Array.isArray(items) ? items : [])
    .filter((item) => {
      if (!item || !exercises[item.id] || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .map(normalizeItem);
}

function normalizePlan(key, plan) {
  plan.name = cleanText(plan.name, 18) || `Scheda ${key}`;
  plan.sub = cleanText(plan.sub, 40);
  if (!/^#[0-9a-f]{6}$/i.test(plan.c)) plan.c = LIME;
  if (!/^[A-H]$/.test(plan.ic)) plan.ic = 'A';
  if (plan.arc) plan.arc = 1;
  else delete plan.arc;
  plan.ex = normalizeItems(plan.ex);
}

/** Ogni allenamento fatto deve avere la sua scheda, anche se nel backup non c'era. */
function addMissingPlans() {
  [...state.sessions, state.act].forEach((session) => {
    if (!session || !PLAN_KEYS.includes(session.w) || plans()[session.w]) return;
    plans()[session.w] = {
      name: `Scheda ${session.w}`,
      sub: '',
      ic: 'A',
      c: HISTORY_PLAN_COLOR,
      arc: 1,
      ex: [],
    };
  });
}

function normalizeOrder() {
  const known = Object.keys(plans());
  const saved = (state.plan.order || []).filter((key) => plans()[key]);
  state.plan.order = [...new Set([...saved, ...known])];
}

/** La Home ha bisogno di almeno una scheda con cui allenarsi. */
function ensureReadyPlan() {
  if (readyPlanKeys().length) return;
  const archived = allPlanKeys().find((key) => plans()[key].ex.length);
  if (archived) {
    delete plans()[archived].arc;
    return;
  }
  Object.assign(plans(), createDefaultPlans().w);
  normalizeOrder();
}

/** Controlla e completa schede e catalogo. Va richiamata quando i dati arrivano da fuori. */
export function rebuildPlans() {
  rebuildExercises();
  if (!state.plan?.w || !Object.keys(state.plan.w).length) {
    state.plan = createDefaultPlans(state.cfg);
  }
  addMissingPlans();
  Object.entries(plans()).forEach(([key, plan]) => normalizePlan(key, plan));
  normalizeOrder();
  ensureReadyPlan();
  if (!state.plan0) state.plan0 = clone(state.plan);
}
