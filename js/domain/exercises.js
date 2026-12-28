/** Il catalogo degli esercizi: quelli di partenza più quelli creati o modificati dall'utente. */
import { BASE_EXERCISES, MUSCLES } from '../data/exercises.js';
import { state } from '../state.js';
import { cleanText, normalizeText } from '../utils/text.js';

const UNNAMED = 'Esercizio';

/** id -> { name, kg, detail, bodyweight, cardio, muscles, custom? } */
export const exercises = {};

const createExercise = (fields) => ({
  name: UNNAMED,
  kg: null,
  detail: '',
  bodyweight: false,
  cardio: false,
  muscles: null,
  ...fields,
});

function readMuscles(saved) {
  if (!MUSCLES[saved.p]) return null;
  const secondary = (saved.x || []).filter((key) => MUSCLES[key] && key !== saved.p);
  return { primary: saved.p, secondary };
}

function addFromLibrary(id, saved) {
  if (!saved?.n) return;
  const base = BASE_EXERCISES[id] || { custom: true };
  exercises[id] = createExercise({
    ...base,
    name: cleanText(saved.n, 40) || UNNAMED,
    bodyweight: Boolean(saved.bw),
    muscles: readMuscles(saved) || base.muscles || null,
  });
}

/** Un esercizio eliminato dal catalogo resta leggibile negli allenamenti in cui compare. */
function addFromHistory(entry) {
  if (exercises[entry.id]) return;
  exercises[entry.id] = createExercise({ name: entry.n || UNNAMED, custom: true });
}

/** Ricostruisce il catalogo dai dati salvati. Va richiamata quando cambia `state.lib`. */
export function rebuildExercises() {
  Object.keys(exercises).forEach((id) => delete exercises[id]);
  Object.assign(exercises, BASE_EXERCISES);
  Object.entries(state.lib).forEach(([id, saved]) => addFromLibrary(id, saved));
  state.sessions.forEach((session) => session.ex?.forEach(addFromHistory));
  // Anche l'allenamento in corso deve poter mostrare ogni suo esercizio.
  state.act?.ex?.forEach(({ id, n }) => addFromHistory({ id, n }));
}

export const trainsMuscle = ({ muscles }, key) =>
  Boolean(muscles) && (muscles.primary === key || muscles.secondary.includes(key));

export function isNameTaken(name, exceptId) {
  const wanted = normalizeText(name);
  return Object.entries(exercises).some(
    ([id, exercise]) => id !== exceptId && normalizeText(exercise.name) === wanted,
  );
}

/* ---------- Voci di una scheda: { id, s, r, min, n, note, rest, u } ---------- */

export const itemName = (item) => item.n || exercises[item.id].name;

export const itemNote = (item) => state.notes[item.id] ?? item.note ?? '';

/** Il cardio conta come una serie sola. */
export const itemSets = (item) => (item.min ? 1 : item.s);

/* ---------- Creare, modificare, eliminare ---------- */

/** Si può eliminare solo un esercizio creato dall'utente e mai usato da nessuna parte. */
export function canDeleteExercise(id) {
  const isIn = (items) => items.some((item) => item.id === id);
  const savedPlans = [...Object.values(state.plan.w), ...Object.values(state.plan0.w)];
  return (
    Boolean(exercises[id]?.custom) &&
    !state.sessions.some((session) => isIn(session.ex)) &&
    !savedPlans.some((plan) => isIn(plan.ex)) &&
    !isIn(state.act?.ex || [])
  );
}

/** Con un nome nuovo spariscono anche i nomi speciali che aveva nelle singole schede. */
export function saveExercise(id, { name, primary, secondary, bodyweight }) {
  if (exercises[id] && exercises[id].name !== name) {
    const lists = Object.values(state.plan.w).map((plan) => plan.ex);
    [...lists, state.act?.ex || []].flat().forEach((item) => {
      if (item.id === id) delete item.n;
    });
  }
  state.lib[id] = { n: name, p: primary, x: secondary, bw: bodyweight ? 1 : 0 };
}

export function deleteExercise(id) {
  [state.lib, state.loads, state.notes, state.kind, state.goals].forEach((table) => {
    delete table[id];
  });
}
