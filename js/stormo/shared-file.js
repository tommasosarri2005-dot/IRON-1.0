/**
 * Il file comune: `peso.json` in un repository privato di GitHub, l'unico posto che due app della
 * schermata Home possono leggere entrambe. Questa cartella è identica in IRON e YOLK.
 */
import { cleanWeights, NOTHING } from './weight-merge.js';

const API = 'https://api.github.com/repos';
const PATH = 'contents/peso.json';
const TIMEOUT_MS = 15000;

/** `reason`: offline, denied, missing, public, conflict, broken, failed. */
export class SharedFileError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

const REASONS = { 401: 'denied', 403: 'denied', 404: 'missing', 409: 'conflict', 422: 'conflict' };

async function request({ repo, token }, path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API}/${repo}${path && `/${path}`}`, {
      ...options,
      cache: 'no-store',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new SharedFileError(REASONS[response.status] || 'failed');
    return await response.json();
  } catch (error) {
    throw error instanceof SharedFileError ? error : new SharedFileError('offline');
  } finally {
    clearTimeout(timer);
  }
}

/** Controlla che il repository si possa usare e che sia privato. */
export async function checkRepository(link) {
  const repository = await request(link, '');
  if (!repository.private) throw new SharedFileError('public');
}

/** `count` cresce a ogni scrittura: serve a riconoscere una copia vecchia. */
export async function readShared(link) {
  try {
    const { content, sha } = await request(link, PATH);
    return { ...parseFile(content), sha };
  } catch (error) {
    if (error.reason !== 'missing') throw error;
    return { weights: NOTHING, count: 0, sha: null };
  }
}

function parseFile(content) {
  try {
    const { count, ...weights } = JSON.parse(atob(content.replace(/\s/g, '')));
    return { weights: cleanWeights(weights), count: Number(count) || 0 };
  } catch {
    throw new SharedFileError('broken');
  }
}

/** Con uno `sha` superato GitHub rifiuta: vuol dire che nel frattempo ha scritto l'altra app. */
export async function writeShared(link, weights, count, sha) {
  const text = JSON.stringify({ count, ...weights }, null, 1);
  await request(link, PATH, {
    method: 'PUT',
    body: JSON.stringify({ message: 'Peso', content: btoa(text), ...(sha && { sha }) }),
  });
}
