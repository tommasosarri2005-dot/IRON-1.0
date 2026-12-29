/**
 * Tiene uguali le pesate di IRON e YOLK. Questa cartella è identica nelle due app.
 *
 * Il collegamento sta fuori dai dati dell'app, perché la chiave non deve finire nei backup.
 */
import { checkRepository, readShared, writeShared } from './shared-file.js';
import { areSameWeights, cleanWeights, mergeWeights, NOTHING } from './weight-merge.js';

const CODE_PREFIX = 'STORMO1.';
const SYNC_DELAY_MS = 300;
const RETRY_DELAY_MS = 400;
const MAX_CONFLICTS = 5;

/** @type {{storageKey: string, read: Function, write: Function, onStatus: Function}} */
let app;
/** `base` e `count` sono l'ultima versione comune vista da questa app. */
let link = null;
let status = 'ready';
let isRunning = false;
let isPending = false;
let timer;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const readLocal = () => cleanWeights(app.read());

function setStatus(next) {
  status = next;
  app.onStatus();
}

/* ---------- Il collegamento salvato ---------- */

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(app.storageKey));
    return saved?.repo && saved.token ? { ...saved, base: cleanWeights(saved.base) } : null;
  } catch {
    return null;
  }
}

function store() {
  try {
    if (link) localStorage.setItem(app.storageKey, JSON.stringify(link));
    else localStorage.removeItem(app.storageKey);
  } catch {
    // Con la memoria piena si riparte da una versione comune più vecchia: non si perde niente.
  }
}

export const linkInfo = () => (link ? { repo: link.repo, status, syncedAt: link.syncedAt } : null);

/* ---------- Scambio ---------- */

/** Unisce le due copie, scrive quello che manca di là e poi quello che manca di qua. */
async function exchange(session) {
  const remote = await readShared(session);
  const local = readLocal();
  // Un file sparito o tornato indietro non è una cancellazione: si uniscono le due copie.
  const isReliable = remote.sha && remote.count >= session.count;
  const merged = mergeWeights(isReliable ? session.base : NOTHING, local, remote.weights);
  let { count } = remote;
  if (!areSameWeights(merged, remote.weights)) {
    count = Math.max(count, session.count) + 1;
    await writeShared(session, merged, count, remote.sha);
  }
  if (link !== session) return;
  // Durante l'attesa può essere arrivata un'altra pesata.
  const current = readLocal();
  const next = mergeWeights(local, current, merged);
  Object.assign(session, { base: merged, count: Math.max(count, session.count) });
  store();
  if (!areSameWeights(next, current)) app.write(next);
  if (!areSameWeights(next, merged)) isPending = true;
}

/** Se nel frattempo ha scritto l'altra app si rilegge e si riprova. */
async function exchangeWithRetries(session) {
  for (let conflicts = 1; ; conflicts++) {
    try {
      await exchange(session);
      return;
    } catch (error) {
      if (error.reason !== 'conflict' || conflicts >= MAX_CONFLICTS) throw error;
      await wait(RETRY_DELAY_MS * conflicts);
    }
  }
}

export async function syncWeights() {
  if (!link) return;
  if (isRunning) {
    isPending = true;
    return;
  }
  isRunning = true;
  setStatus('syncing');
  let result = 'ready';
  try {
    do {
      isPending = false;
      const session = link;
      await exchangeWithRetries(session);
      session.syncedAt = Date.now();
      store();
    } while (isPending && link);
  } catch (error) {
    result = error.reason || 'failed';
  }
  isRunning = false;
  setStatus(result);
}

/** Da chiamare a ogni salvataggio: parte solo se le pesate sono cambiate. */
export function noticeWeights() {
  if (!link || areSameWeights(readLocal(), link.base)) return;
  clearTimeout(timer);
  timer = setTimeout(syncWeights, SYNC_DELAY_MS);
}

/**
 * @param {string} options.storageKey diversa in ogni app: in Safari condividono la memoria
 * @param {() => Weights} options.read le pesate di questa app
 * @param {(weights: Weights) => void} options.write le salva e ridisegna
 * @param {() => void} options.onStatus avvisa che lo stato è cambiato
 */
export function startWeightLink(options) {
  app = options;
  link = load();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncWeights();
  });
  addEventListener('online', syncWeights);
  syncWeights();
}

/* ---------- Collegare e scollegare ---------- */

/** Lancia un `SharedFileError` se il repository non va bene. */
export async function connect({ repo, token }) {
  await checkRepository({ repo, token });
  link = { repo, token, base: NOTHING, count: 0, syncedAt: null };
  store();
  await syncWeights();
}

export function disconnect() {
  clearTimeout(timer);
  link = null;
  store();
  app.onStatus();
}

/** Dopo un ripristino i dati vecchi si uniscono a quelli comuni, senza cancellare i più recenti. */
export function forgetAgreement() {
  if (!link) return;
  link = { ...link, base: NOTHING };
  store();
  syncWeights();
}

/** Il codice da incollare nell'altra app: contiene repository e chiave. */
export const createLinkCode = () =>
  CODE_PREFIX + btoa(JSON.stringify({ repo: link.repo, token: link.token }));

const readRepository = (text) =>
  text
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
    .replace(/(\.git)?\/*$/, '');

/** @returns `{ repo, token }` oppure `null` se manca qualcosa */
export function readLinkCode(text) {
  try {
    const [, code] = text.replace(/\s/g, '').split(CODE_PREFIX);
    const { repo, token } = JSON.parse(atob(code));
    return readCredentials(repo, token);
  } catch {
    return null;
  }
}

export function readCredentials(repoText, tokenText) {
  const repo = readRepository(repoText);
  const token = tokenText.replace(/\s/g, '');
  return /^[\w.-]+\/[\w.-]+$/.test(repo) && /^\w{20,}$/.test(token) ? { repo, token } : null;
}
