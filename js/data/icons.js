import { outline, solid } from './icon-builders.js';

/** Icone dell'interfaccia. */
export const ICONS = {
  check: outline('<path d="M4 12.5l5 5L20 6.5"/>', { width: 3 }),
  undo: outline('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', { width: 2.4 }),
  edit: outline('<path d="M4 20h4L19 9l-4-4L4 16z"/>', { width: 2.4, join: false }),
  chevronDown: outline('<path d="M6 9l6 6 6-6"/>', { width: 2.6 }),
  more: solid(
    '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>',
  ),
  sort: outline('<path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4"/>', { width: 2.4 }),
  dragHandle: outline('<path d="M5 8h14M5 12h14M5 16h14"/>', { width: 2.4, join: false }),
  close: outline('<path d="M6 6l12 12M18 6L6 18"/>', { width: 2.4, join: false }),
  settings: outline(
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    { join: false },
  ),
  chevronLeft: outline('<path d="M15 5l-7 7 7 7"/>', { width: 2.4, join: false }),
  chevronRight: outline('<path d="M9 5l7 7-7 7"/>', { width: 2.4, join: false }),
  arrowRight: outline('<path d="M5 12h14M13 6l6 6-6 6"/>', { width: 2.6 }),
  play: solid('<path d="M7 4.5v15l13-7.5z"/>'),
  arrowUp: outline('<path d="M12 19V5M6 11l6-6 6 6"/>', { width: 2.6 }),
  plus: outline('<path d="M12 5v14M5 12h14"/>', { width: 2.8, join: false, size: 20 }),
};
