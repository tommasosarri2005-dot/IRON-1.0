/** Gruppi muscolari: chiave salvata nei dati -> nome mostrato. */
export const MUSCLES = {
  petto: 'Petto',
  spalle: 'Spalle',
  tricipiti: 'Tricipiti',
  bicipiti: 'Bicipiti',
  avambracci: 'Avambracci',
  dorso: 'Dorso',
  trapezi: 'Trapezi',
  addome: 'Addominali',
  quadricipiti: 'Quadricipiti',
  femorali: 'Femorali',
  glutei: 'Glutei',
  polpacci: 'Polpacci',
};

/**
 * @param {string} name
 * @param {string} primary muscolo principale
 * @param {string[]} secondary muscoli che aiutano
 * @param {{kg?: number, detail?: string, bodyweight?: boolean}} [options] carico di partenza
 */
const exercise = (
  name,
  primary,
  secondary = [],
  { kg = null, detail = '', bodyweight = false } = {},
) => ({
  name,
  kg,
  detail,
  bodyweight,
  cardio: false,
  muscles: { primary, secondary },
});

/** Catalogo di partenza. Quelli creati dall'utente stanno in `state.lib`. */
export const BASE_EXERCISES = {
  'panca-piana': exercise('Panca piana', 'petto', ['tricipiti', 'spalle'], {
    kg: 5,
    detail: 'a lato',
  }),
  'chest-press': exercise('Chest press', 'petto', ['tricipiti', 'spalle'], { kg: 29 }),
  'pectoral-fly': exercise('Pectoral fly', 'petto', ['spalle'], { kg: 39 }),
  'shoulder-press': exercise('Shoulder press', 'spalle', ['tricipiti'], { kg: 18 }),
  'alzate-laterali': exercise('Alzate laterali ai cavi', 'spalle', [], {
    kg: 2.3,
    detail: '+ 1,3',
  }),
  'push-down': exercise('Push down tricipiti al cavo', 'tricipiti', [], {
    kg: 4.5,
    detail: 'a braccio',
  }),
  'bicio-bicio': exercise('Bicio bicio', 'bicipiti', ['avambracci'], {
    kg: 8,
    detail: 'a braccio',
  }),
  'lat-machine': exercise('Lat machine', 'dorso', ['bicipiti'], { kg: 39, detail: 'ultima a 45' }),
  'seated-row': exercise('Seated row', 'dorso', ['bicipiti', 'trapezi'], {
    kg: 10,
    detail: 'a lato',
  }),
  'pulley-basso': exercise('Pulley basso', 'dorso', ['bicipiti', 'trapezi'], { kg: 32 }),
  'panca-storto': exercise('Panca manubrio storto', 'bicipiti', ['avambracci'], {
    kg: 2.5,
    detail: 'a lato',
  }),
  'curl-cavi': exercise('Curl bicipiti ai cavi', 'bicipiti', ['avambracci'], { kg: 11.3 }),
  'pec-fly-rev': exercise('Pec fly al contrario', 'spalle', ['trapezi'], { kg: 32 }),
  'leg-curl': exercise('Leg curl', 'femorali', [], { kg: 63 }),
  'leg-press': exercise('Leg press 45°', 'quadricipiti', ['glutei', 'femorali'], { kg: 120 }),
  'leg-ext': exercise('Leg extension', 'quadricipiti', [], { kg: 45 }),
  'hammer-curl': exercise('Hammer curl', 'bicipiti', ['avambracci']),
  cardio: { name: 'Cardio', kg: null, detail: '', bodyweight: false, cardio: true, muscles: null },
  'panca-inclinata': exercise('Panca inclinata', 'petto', ['spalle', 'tricipiti']),
  'panca-manubri': exercise('Panca piana con manubri', 'petto', ['spalle', 'tricipiti']),
  'croci-cavi': exercise('Croci ai cavi', 'petto', ['spalle']),
  dip: exercise('Dip alle parallele', 'petto', ['tricipiti', 'spalle'], { bodyweight: true }),
  piegamenti: exercise('Piegamenti', 'petto', ['tricipiti', 'spalle'], { bodyweight: true }),
  'lento-bilanciere': exercise('Lento avanti con bilanciere', 'spalle', ['tricipiti']),
  'lento-manubri': exercise('Lento con manubri', 'spalle', ['tricipiti']),
  'alzate-manubri': exercise('Alzate laterali con manubri', 'spalle', []),
  'alzate-frontali': exercise('Alzate frontali', 'spalle', []),
  'face-pull': exercise('Face pull', 'spalle', ['trapezi']),
  'tirate-mento': exercise('Tirate al mento', 'spalle', ['trapezi']),
  'french-press': exercise('French press', 'tricipiti', []),
  'push-corda': exercise('Push down con corda', 'tricipiti', []),
  'tric-testa': exercise('Estensioni sopra la testa', 'tricipiti', []),
  'panca-stretta': exercise('Panca presa stretta', 'tricipiti', ['petto', 'spalle']),
  'curl-bilanciere': exercise('Curl con bilanciere', 'bicipiti', ['avambracci']),
  'curl-manubri': exercise('Curl con manubri', 'bicipiti', ['avambracci']),
  'curl-inclinata': exercise('Curl su panca inclinata', 'bicipiti', ['avambracci']),
  'curl-concentrato': exercise('Curl concentrato', 'bicipiti', []),
  'curl-polsi': exercise('Curl dei polsi', 'avambracci', []),
  'trazioni-sbarra': exercise('Trazioni alla sbarra', 'dorso', ['bicipiti'], { bodyweight: true }),
  'rem-bilanciere': exercise('Rematore con bilanciere', 'dorso', ['bicipiti', 'trapezi']),
  'rem-manubrio': exercise('Rematore con manubrio', 'dorso', ['bicipiti']),
  'pulldown-tese': exercise('Pull down a braccia tese', 'dorso', []),
  hyperextension: exercise('Hyperextension', 'dorso', ['glutei', 'femorali'], { bodyweight: true }),
  scrollate: exercise('Scrollate', 'trapezi', ['avambracci']),
  crunch: exercise('Crunch', 'addome', [], { bodyweight: true }),
  'crunch-cavi': exercise('Crunch ai cavi', 'addome', []),
  'gambe-tese': exercise('Sollevamento gambe', 'addome', [], { bodyweight: true }),
  'russian-twist': exercise('Russian twist', 'addome', [], { bodyweight: true }),
  squat: exercise('Squat', 'quadricipiti', ['glutei', 'femorali']),
  'hack-squat': exercise('Hack squat', 'quadricipiti', ['glutei']),
  affondi: exercise('Affondi', 'quadricipiti', ['glutei', 'femorali']),
  bulgarian: exercise('Bulgarian split squat', 'quadricipiti', ['glutei']),
  goblet: exercise('Goblet squat', 'quadricipiti', ['glutei']),
  'stacco-rumeno': exercise('Stacco rumeno', 'femorali', ['glutei', 'dorso']),
  stacco: exercise('Stacco da terra', 'femorali', ['glutei', 'dorso', 'trapezi']),
  'leg-curl-seduto': exercise('Leg curl seduto', 'femorali', []),
  'hip-thrust': exercise('Hip thrust', 'glutei', ['femorali']),
  abduttori: exercise('Abduttori', 'glutei', []),
  'calf-piedi': exercise('Calf in piedi', 'polpacci', []),
  'calf-seduto': exercise('Calf seduto', 'polpacci', []),
};
