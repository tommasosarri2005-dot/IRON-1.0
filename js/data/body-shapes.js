/**
 * Il disegno del corpo per la mappa dei muscoli, su un'area 100x200.
 * Di ogni muscolo c'è solo la metà sinistra: l'altra si ottiene specchiandola.
 */
const UPPER_ARM = 'M24.5 56Q29.5 53.5 31.5 49Q33 58 30 68Q27 72 23.5 70Q22 62 24.5 56Z';
const SHOULDER = 'M33.5 36.5Q25 37 23.5 46Q23 52 25 55Q30 52 33 44Z';
const FOREARM = 'M23 72Q27 74 29.5 70.5Q29.5 80 25 94Q22.5 96 20.5 94Q19.5 82 23 72Z';
const ABS =
  'M43 60.5q0-1.5 1.5-1.5h4.7v8.3h-4.7q-1.5 0-1.5-1.5zM43 70q0-1.5 1.5-1.5h4.7v8.3h-4.7q-1.5 0-1.5-1.5zM43 79.5q0-1.5 1.5-1.5h4.7v8.3h-4.7q-1.5 0-1.5-1.5zM43 87.5h6.2v15q-5-1-6.2-9z';

export const BODY_OUTLINE = `<ellipse cx="50" cy="13.5" rx="8" ry="10"/><path d="M45.5 21h9v10h-9z"/><path d="M34 36Q50 30 66 36L65.5 60Q62 75 62 88L65 102Q50 110 35 102L38 88Q38 75 34.5 60Z"/><ellipse cx="21.5" cy="99" rx="3" ry="4.5"/><ellipse cx="78.5" cy="99" rx="3" ry="4.5"/><ellipse cx="42.5" cy="150" rx="4" ry="4"/><ellipse cx="57.5" cy="150" rx="4" ry="4"/><ellipse cx="41" cy="194" rx="5" ry="3.5"/><ellipse cx="59" cy="194" rx="5" ry="3.5"/>`;

export const FRONT_MUSCLES = {
  trapezi: 'M45 27L45 33L35 36Q41 33 45 27Z',
  spalle: SHOULDER,
  petto: 'M49.3 40Q40 36 34.5 40Q32 47 33.5 53Q41 59 49.3 55Z',
  bicipiti: UPPER_ARM,
  avambracci: FOREARM,
  addome: ABS,
  quadricipiti: 'M37 105Q43 109 49 109Q49.5 126 46.5 145Q42 148 38.5 145Q33.5 126 37 105Z',
  polpacci: 'M39 155Q36 168 39.5 190L44 190Q47.5 170 46 155Q42 152.5 39 155Z',
};

export const BACK_MUSCLES = {
  trapezi: 'M49.3 25L45 28L44 32L35 36Q44 42 49.3 62Z',
  spalle: SHOULDER,
  dorso: 'M34 42Q43 45 49 65L49 84Q42 82 39 74Q33 60 34 42Z',
  tricipiti: UPPER_ARM,
  avambracci: FOREARM,
  glutei: 'M37.5 92Q44 88 49.3 93L49.3 108Q41 113 35.5 107Q34.5 99 37.5 92Z',
  femorali: 'M36 111Q42 114 49 111Q49.5 128 46.5 145Q42 148 38.5 145Q33.5 128 36 111Z',
  polpacci: 'M39 154Q34.5 165 39 178L40 190L44 190Q48 170 46.5 154Q42.5 151.5 39 154Z',
};
