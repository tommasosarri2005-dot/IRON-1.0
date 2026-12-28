const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Da usare per ogni testo scritto dall'utente che finisce nell'HTML. */
export const escapeHtml = (text) =>
  String(text ?? '').replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);

/** Toglie i caratteri che potrebbero rompere l'HTML e accorcia. */
export const cleanText = (text, maxLength) =>
  String(text ?? '')
    .replace(/[<>&"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);

/** Per cercare e confrontare senza badare a maiuscole e accenti. */
export const normalizeText = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const plural = (count, one, many) => (count === 1 ? one : many);

/** "1 esercizio", "8 esercizi" */
export const countText = (count, one, many) => `${count} ${plural(count, one, many)}`;

export const exerciseCount = (count) => countText(count, 'esercizio', 'esercizi');
