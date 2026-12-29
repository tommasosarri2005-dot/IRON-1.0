/** Mostrate nelle Impostazioni. Il numero deve essere lo stesso di `sw.js`. */
export const APP_VERSION = 40;
export const APP_DATE = '2026-12-29';

/** Chiave dei dati nel localStorage. Cambiarla vuol dire perdere gli allenamenti salvati. */
export const STORAGE_KEY = 'iron-v1';

/** Il collegamento con YOLK, tenuto fuori dai dati perché contiene una chiave. */
export const LINK_KEY = 'iron-link';

/** Copia dei dati fatta una sola volta, prima che le schede diventassero modificabili. */
export const PRE_PLANS_COPY_KEY = 'iron-save1';

export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

export const DEFAULT_REST_SECONDS = 90;

/** Durata presunta di una serie finché non si impara quella vera. */
export const DEFAULT_SET_MS = 45 * SECOND_MS;

export const DEFAULT_CARDIO = { min: 15, note: 'Cyclette' };
export const DEFAULT_WEIGHT_GOAL = 70;

export const LIME = '#C6F432';
