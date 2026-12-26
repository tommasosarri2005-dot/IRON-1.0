import { outline } from './icon-builders.js';

/** Icone tra cui scegliere per una scheda: la chiave è salvata in `plan.ic`. */
export const PLAN_ICONS = {
  A: outline(
    '<path d="M4 6h12"/><path d="M5 4v4M15 4v4" stroke-width="2.6"/><path d="M8 6.5l1 6.5M12 6.5l-1 6.5"/><circle cx="4.5" cy="15" r="1.9" fill="currentColor" stroke="none"/><path d="M7 15h10"/><path d="M3 18.5h15M17 15l2 3.5v2.5M5 18.5v2.5"/>',
  ),
  B: outline(
    '<path d="M3 3h18"/><path d="M7.5 3l1.5 5.5h6L16.5 3"/><circle cx="12" cy="6.3" r="1.9" fill="currentColor" stroke="none"/><path d="M12 9v6.5"/><path d="M12 15.5l-2.5 5.5M12 15.5l2.5 5.5"/>',
  ),
  C: outline(
    '<circle cx="12" cy="3.6" r="1.9" fill="currentColor" stroke="none"/><path d="M3 7h18"/><path d="M4 5v4M20 5v4" stroke-width="2.6"/><path d="M8 7l3 1M16 7l-3 1"/><path d="M12 8v5"/><path d="M12 13l-5 2.5 1 5.5M12 13l5 2.5-1 5.5"/>',
  ),
  D: outline(
    '<path d="M8 12h8"/><path d="M6.5 7.5v9M17.5 7.5v9" stroke-width="3.2"/><path d="M3 9.5v5M21 9.5v5" stroke-width="2.6"/>',
  ),
  E: outline(
    '<circle cx="10" cy="4" r="2" fill="currentColor" stroke="none"/><path d="M10 7.5v7"/><path d="M10 14.5L8 21M10 14.5l2.5 6.5"/><path d="M10 8.5l2.5 4 4.5-3"/><path d="M15.5 6.5l3.5 5" stroke-width="2.8"/>',
  ),
  F: outline(
    '<circle cx="20" cy="9" r="2" fill="currentColor" stroke="none"/><path d="M17 12L3 17.5"/><path d="M16.5 12.5L16 18h4"/><path d="M2 20.5h20"/>',
  ),
  G: outline(
    '<circle cx="12" cy="8" r="2" fill="currentColor" stroke="none"/><path d="M3 3.5h18"/><path d="M4 1.8v3.4M20 1.8v3.4" stroke-width="2.6"/><path d="M7.5 3.5l1 6 3.5 2 3.5-2 1-6"/><path d="M12 11.5v4M12 15.5L9 21.5M12 15.5l3 6"/>',
  ),
  H: outline('<path d="M13 2L5 13.5h6L10 22l9-12h-6.5z" fill="currentColor"/>'),
};
