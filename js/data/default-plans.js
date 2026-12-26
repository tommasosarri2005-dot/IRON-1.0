/**
 * Schede proposte al primo avvio, già nel formato in cui vengono salvate:
 * id = esercizio, s = serie, r = ripetizioni, min = minuti (cardio), n = nome solo in questa scheda.
 */
export const DEFAULT_PLANS = {
  A: {
    name: 'Push',
    ic: 'A',
    sub: 'Petto · Spalle · Tricipiti',
    c: '#C6F432',
    ex: [
      { id: 'panca-piana', s: 3, r: 8, note: 'Manubrio 20 kg' },
      { id: 'chest-press', s: 4, r: 10, note: 'Seggiolino 3' },
      { id: 'pectoral-fly', s: 4, r: 10, note: '1-1 · seggiolino 3' },
      { id: 'shoulder-press', s: 4, r: 10, note: 'Seggiolino 3' },
      { id: 'alzate-laterali', s: 3, r: 12 },
      { id: 'push-down', s: 4, r: 12, note: 'Schiena al macchinario' },
      { id: 'bicio-bicio', s: 3, r: 7, note: 'In piedi' },
      { id: 'cardio', min: 15, note: 'Cyclette · sforzo 8/9' },
    ],
  },
  B: {
    name: 'Pull',
    ic: 'B',
    sub: 'Dorso · Bicipiti · Core',
    c: '#38D4FF',
    ex: [
      { id: 'lat-machine', n: 'Lat machine avanti', s: 3, r: 8 },
      { id: 'seated-row', s: 3, r: 10 },
      { id: 'pulley-basso', s: 4, r: 10 },
      { id: 'panca-storto', s: 4, r: 12 },
      { id: 'curl-cavi', s: 3, r: 12 },
      { id: 'pec-fly-rev', s: 3, r: 10 },
      { id: 'leg-curl', s: 3, r: 12 },
      { id: 'cardio', min: 15, note: 'Cyclette · sforzo 8/9' },
    ],
  },
  C: {
    name: 'Legs',
    ic: 'C',
    sub: 'Gambe + richiamo upper',
    c: '#FF8A3D',
    ex: [
      { id: 'leg-press', s: 4, r: 10 },
      {
        id: 'leg-ext',
        s: 3,
        r: 12,
        note: '4 schiena · 4 stinchi · 12 centrale · schiaccia le cosce',
      },
      { id: 'leg-curl', s: 3, r: 12, note: 'Come la leg extension, 1 centrale' },
      { id: 'chest-press', s: 3, r: 12, note: 'Seggiolino 3' },
      { id: 'lat-machine', s: 3, r: 12 },
      { id: 'hammer-curl', s: 3, r: 10 },
      { id: 'alzate-laterali', s: 3, r: 12 },
      { id: 'push-down', s: 4, r: 12 },
    ],
  },
};

/** Colori tra cui scegliere per una scheda. */
export const PLAN_COLORS = [
  '#C6F432',
  '#38D4FF',
  '#FF8A3D',
  '#FF9EC7',
  '#D6B98C',
  '#8FB8FF',
  '#F2F08A',
  '#7FD6A4',
];
