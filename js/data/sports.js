import { outline, plain } from './icon-builders.js';

/** Attività extra da segnare nel calendario: la chiave è salvata in `state.acts`. */
export const SPORTS = [
  {
    key: 'padel',
    name: 'Padel',
    color: '#F5F5F6',
    icon: plain(
      '<g transform="rotate(-40 12 12)"><rect x="6.5" y="1.5" width="11" height="13" rx="5.5" fill="currentColor"/><rect x="10.6" y="14" width="2.8" height="7.5" rx="1.4" fill="currentColor"/><g fill="#141417"><circle cx="10" cy="5.5" r=".95"/><circle cx="14" cy="5.5" r=".95"/><circle cx="12" cy="8" r=".95"/><circle cx="10" cy="10.5" r=".95"/><circle cx="14" cy="10.5" r=".95"/></g></g><circle cx="19.6" cy="17.4" r="2.1" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    ),
  },
  {
    key: 'corsa',
    name: 'Corsa',
    color: '#FF4D6D',
    icon: outline(
      '<circle cx="15" cy="4" r="2" fill="currentColor" stroke="none"/><path d="M8 9.5l3.5-2.5 3 1.5 2 3.5h3"/><path d="M11.5 7l-1.5 6 4 3-1 5"/><path d="M10 13l-3 3H4"/>',
    ),
  },
  {
    key: 'corpo',
    name: 'Corpo libero',
    color: '#E040FB',
    icon: outline(
      '<circle cx="12" cy="4" r="2" fill="currentColor" stroke="none"/><path d="M4 7l8 2 8-2"/><path d="M12 9v5"/><path d="M12 14l-4 7M12 14l4 7"/>',
    ),
  },
  {
    key: 'nuoto',
    name: 'Nuoto',
    color: '#3D5AFE',
    icon: outline(
      '<circle cx="17" cy="7" r="2" fill="currentColor" stroke="none"/><path d="M4 12l5-4 4 2.5 3 2"/><path d="M2 17c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M2 21c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/>',
    ),
  },
  {
    key: 'calcetto',
    name: 'Calcetto',
    color: '#1DE9B6',
    icon: outline(
      '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.3 2.4-1.3 3.8h-4l-1.3-3.8z" fill="currentColor"/><path d="M12 3v4.5M15.3 9.9l4.6-1.6M14 13.7l2.6 4.3M10 13.7l-2.6 4.3M8.7 9.9L4.1 8.3"/>',
    ),
  },
  {
    key: 'rifinitura',
    name: 'Rifinitura',
    color: '#FFC400',
    icon: outline(
      '<path d="M10.5 3h3l5 15h-13z"/><path d="M8.2 10h7.6M7 14h10"/><path d="M3 21h18"/>',
    ),
  },
  {
    key: 'ibrido',
    name: 'Ibrido',
    color: '#B39DFF',
    icon: outline(
      '<path d="M8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5"/><path d="M6 15a6 6 0 0 1 12 0c0 2.6-1.2 4.4-2 5.5H8C7.2 19.4 6 17.6 6 15z" fill="currentColor"/>',
    ),
  },
];

const UNKNOWN_COLOR = '#8C8C96';

/** Sport per chiave; una chiave sconosciuta (es. da un backup più recente) non fa cadere l'app. */
export const findSport = (key) =>
  SPORTS.find((sport) => sport.key === key) || {
    key,
    name: String(key),
    color: UNKNOWN_COLOR,
    icon: '',
  };
