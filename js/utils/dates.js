/** Le date sono salvate come testo "AAAA-MM-GG", nel fuso orario del telefono. */
import { DAY_MS, HOUR_MS, MINUTE_MS, SECOND_MS } from '../config.js';

export const MONTHS = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];
export const SHORT_MONTHS = MONTHS.map((month) => month.slice(0, 3));
export const WEEKDAYS = [
  'Domenica',
  'Lunedì',
  'Martedì',
  'Mercoledì',
  'Giovedì',
  'Venerdì',
  'Sabato',
];

const pad = (number) => String(number).padStart(2, '0');

export const dateKey = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

export function toDateKey(time) {
  const date = new Date(time);
  return dateKey(date.getFullYear(), date.getMonth(), date.getDate());
}

export function parseDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const today = () => toDateKey(Date.now());
export const dayStart = (key) => parseDateKey(key).getTime();
export const isDateKey = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text);

/** Giorno della settimana con lunedì = 0. */
export const mondayIndex = (date) => (date.getDay() + 6) % 7;

/** Mezzanotte del lunedì della settimana che contiene `time`. */
export function weekStart(time) {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - mondayIndex(date));
  return date.getTime();
}

/** Tre giorni prima del lunedì si è sempre nella settimana prima, anche col cambio dell'ora. */
export const previousWeek = (monday) => weekStart(monday - 3 * DAY_MS);

export const daysSince = (key) => Math.round((dayStart(today()) - dayStart(key)) / DAY_MS);

/** "24 dic" */
export function shortDate(key) {
  const date = parseDateKey(key);
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

/** "24 dic 2026" */
export const fullDate = (key) => `${shortDate(key)} ${parseDateKey(key).getFullYear()}`;

export const weekdayName = (key) => WEEKDAYS[parseDateKey(key).getDay()];

/** "18:05" */
export function clockTime(time) {
  const date = new Date(time);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Conto alla rovescia, "1:30". */
export function countdown(ms) {
  const seconds = Math.ceil(Math.max(0, ms) / SECOND_MS);
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
}

/** Tempo trascorso, "42:10" oppure "1:02:10". */
export function stopwatch(ms) {
  const total = Math.floor(ms / SECOND_MS);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60);
  const seconds = pad(total % 60);
  return hours ? `${hours}:${pad(minutes % 60)}:${seconds}` : `${minutes}:${seconds}`;
}

/** Durata a parole, "52 min" oppure "1 h 05". */
export function durationText(ms) {
  const minutes = Math.round(ms / MINUTE_MS);
  const minutesPerHour = HOUR_MS / MINUTE_MS;
  if (minutes < minutesPerHour) return `${minutes} min`;
  return `${Math.floor(minutes / minutesPerHour)} h ${pad(minutes % minutesPerHour)}`;
}

export function daysAgoText(key) {
  const days = daysSince(key);
  if (days <= 0) return 'oggi';
  return days === 1 ? 'ieri' : `${days} giorni fa`;
}
