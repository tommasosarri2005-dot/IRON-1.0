/**
 * Mette d'accordo le pesate di due app. Questa cartella è identica in IRON e YOLK.
 *
 * Si confrontano tre versioni: quella di questa app, quella comune e l'ultima su cui le app erano
 * d'accordo (`base`). Quello che è cambiato da una parte sola passa all'altra, cancellazioni
 * comprese; se lo stesso giorno è cambiato da tutte e due, vale quello di questa app.
 *
 * @typedef {{days: Object<string, number>, goal: number | null}} Weights
 */
const MIN_KG = 20;
const MAX_KG = 400;

export const NOTHING = { days: {}, goal: null };

const isWeight = (kg) => Number.isFinite(kg) && kg >= MIN_KG && kg <= MAX_KG;
const isDay = (key) => /^\d{4}-\d{2}-\d{2}$/.test(key);
const isRecord = (value) => Boolean(value) && typeof value === 'object';

/** Solo i valori fatti bene, con i giorni in ordine: così due copie uguali sono identiche. */
export function cleanWeights(value) {
  const { days, goal } = isRecord(value) ? value : NOTHING;
  const entries = Object.entries(isRecord(days) ? days : {})
    .filter(([day, kg]) => isDay(day) && isWeight(kg))
    .sort(([a], [b]) => (a < b ? -1 : 1));
  return { days: Object.fromEntries(entries), goal: isWeight(goal) ? goal : null };
}

export const areSameWeights = (a, b) =>
  JSON.stringify(cleanWeights(a)) === JSON.stringify(cleanWeights(b));

/**
 * Un'app senza pesate non le ha cancellate una a una: ha perso i dati o è appena stata installata.
 * In quel caso si riparte da zero e le riprende tutte, invece di toglierle anche all'altra.
 */
const isWiped = (base, local) =>
  Object.keys(base.days).length > 1 && !Object.keys(local.days).length;

export function mergeWeights(base, local, remote) {
  const agreed = isWiped(base, local) ? NOTHING : base;
  const days = {};
  for (const day of Object.keys({ ...local.days, ...remote.days })) {
    const isUntouched = local.days[day] === agreed.days[day];
    const kg = isUntouched ? remote.days[day] : local.days[day];
    if (kg != null) days[day] = kg;
  }
  // La prima volta vale l'obiettivo già condiviso: quello di un'app nuova è solo di partenza.
  const keepsRemoteGoal =
    remote.goal != null && (agreed.goal == null || local.goal === agreed.goal);
  return cleanWeights({ days, goal: keepsRemoteGoal ? remote.goal : local.goal });
}
