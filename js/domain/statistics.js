/** Calcoli per Home, Calendario e Statistiche. */
import { DAY_MS } from '../config.js';
import { LANDMARKS } from '../data/landmarks.js';
import { MUSCLES } from '../data/exercises.js';
import { state } from '../state.js';
import {
  dayStart,
  fullDate,
  MONTHS,
  previousWeek,
  today,
  toDateKey,
  weekStart,
} from '../utils/dates.js';
import { sum } from '../utils/numbers.js';
import { lastItem } from '../utils/objects.js';
import { exercises } from './exercises.js';
import { writtenKg } from './loads.js';
import { readyPlanKeys } from './plans.js';
import { byDate, oldestFirst, trackedSessions } from './sessions.js';

const WEEKLY_TARGET = 3;

const weekOf = (item) => weekStart(dayStart(item.date));

/** La scheda da proporre: la prima non ancora fatta questa settimana. */
export function suggestPlan() {
  const thisWeek = weekStart(Date.now());
  const done = new Set(
    state.sessions.filter((session) => weekOf(session) === thisWeek).map((session) => session.w),
  );
  const next = readyPlanKeys().find((key) => !done.has(key));
  return { key: next || readyPlanKeys()[0], isWeekComplete: !next };
}

/** Settimane di fila con almeno 3 allenamenti. Quella in corso conta solo se è già a posto. */
export function weekStreak() {
  const perWeek = {};
  state.sessions.forEach((session) => {
    const week = weekOf(session);
    perWeek[week] = (perWeek[week] || 0) + 1;
  });
  const isGood = (week) => (perWeek[week] || 0) >= WEEKLY_TARGET;
  let week = weekStart(Date.now());
  if (!isGood(week)) week = previousWeek(week);
  let streak = 0;
  for (; isGood(week); week = previousWeek(week)) streak++;
  return streak;
}

/**
 * Giorni su cui fare la media: il periodo scelto (0 = tutto),
 * ma mai prima della prima attività registrata e mai meno di una settimana.
 */
export function daysForAverage(activities, period) {
  let days = 7;
  if (activities.length) {
    const first = activities.map((activity) => activity.date).sort()[0];
    days = Math.max(7, Math.round((dayStart(today()) - dayStart(first)) / DAY_MS) + 1);
  }
  return period ? Math.min(period, days) : days;
}

/* ---------- Calendario ---------- */

/** data -> { sessions, sports } */
export function activitiesByDay() {
  const days = {};
  const dayOf = (date) => (days[date] = days[date] || { sessions: [], sports: [] });
  state.sessions.forEach((session) => dayOf(session.date).sessions.push(session));
  state.acts.forEach((sport) => dayOf(sport.date).sports.push(sport));
  return days;
}

/** Il numero massimo di settimane di fila con almeno un'attività. */
export function longestActiveStreak(dates) {
  const weeks = [...new Set(dates.map((date) => weekStart(dayStart(date))))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  weeks.forEach((week, index) => {
    run = index && previousWeek(week) === weeks[index - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/* ---------- Muscoli ---------- */

/** Serie degli ultimi 7 giorni per muscolo; i muscoli che aiutano contano metà. */
export function weeklyMuscleSets() {
  const since = toDateKey(Date.now() - 7 * DAY_MS);
  const muscles = Object.fromEntries(
    Object.keys(MUSCLES).map((key) => [key, { sets: 0, byExercise: {} }]),
  );
  const addSets = (key, id, sets) => {
    muscles[key].sets += sets;
    muscles[key].byExercise[id] = (muscles[key].byExercise[id] || 0) + sets;
  };
  state.sessions
    .filter((session) => session.date > since)
    .flatMap((session) => session.ex)
    .forEach(({ id, done, min }) => {
      const trained = exercises[id]?.muscles;
      if (!trained || min || !done) return;
      addSets(trained.primary, id, done);
      trained.secondary.forEach((key) => addSets(key, id, done / 2));
    });
  return muscles;
}

/* ---------- Progressi ---------- */

/** Un punto al giorno: vale l'ultimo allenamento di quella data. */
function addPoint(points, date, value) {
  const point = { date, time: dayStart(date), value };
  if (lastItem(points)?.date === date) points[points.length - 1] = point;
  else points.push(point);
}

/** Progressione di ogni esercizio negli allenamenti dati, dalla crescita maggiore. */
export function loadProgress(sessions) {
  const pointsById = {};
  sessions.forEach(({ date, ex }) => {
    ex.forEach(({ id, min, kg, d, done }) => {
      if (min || kg == null || !done) return;
      pointsById[id] = pointsById[id] || [];
      addPoint(pointsById[id], date, writtenKg(kg, d));
    });
  });
  return Object.entries(pointsById)
    .map(([id, points]) => {
      const first = points[0].value;
      const last = lastItem(points).value;
      return { id, points, first, last, percent: first ? ((last - first) / first) * 100 : 0 };
    })
    .sort((a, b) => b.percent - a.percent);
}

/** Tutta la storia dei carichi di un esercizio, senza gli allenamenti aggiunti a mano. */
export const loadHistory = (id) =>
  loadProgress(oldestFirst(trackedSessions())).find((progress) => progress.id === id)?.points || [];

/* ---------- Stima di quando si raggiunge un obiettivo ---------- */

const FORECAST_WINDOW_MS = 120 * DAY_MS;
const FORECAST_MIN_POINTS = 4;
const FORECAST_MIN_SPAN_MS = 21 * DAY_MS;
const FORECAST_LIMIT_MS = 730 * DAY_MS;
const NOT_ENOUGH_DATA = 'Servono almeno 4 registrazioni in 3 settimane per stimare una data';

/** Pendenza della retta di regressione, in unità al millisecondo. */
function trendSlope(points) {
  const meanTime = sum(points, (point) => point.time) / points.length;
  const meanValue = sum(points, (point) => point.value) / points.length;
  const covariance = sum(points, ({ time, value }) => (time - meanTime) * (value - meanValue));
  return covariance / sum(points, ({ time }) => (time - meanTime) ** 2);
}

function partOfMonth(day) {
  if (day <= 10) return 'inizio';
  return day <= 20 ? 'metà' : 'fine';
}

export function forecastText(points, goal) {
  const reached = points.find((point) => point.value >= goal);
  if (reached) return `Raggiunto il ${fullDate(reached.date)}`;

  const recent = points.filter((point) => point.time >= Date.now() - FORECAST_WINDOW_MS);
  if (recent.length < FORECAST_MIN_POINTS) return NOT_ENOUGH_DATA;
  if (lastItem(recent).time - recent[0].time < FORECAST_MIN_SPAN_MS) return NOT_ENOUGH_DATA;

  const slope = trendSlope(recent);
  if (!(slope > 0)) return 'Per ora non stai salendo: nessuna data da stimare';
  const wait = (goal - lastItem(recent).value) / slope;
  if (wait > FORECAST_LIMIT_MS) return 'A questo ritmo servono più di 2 anni';
  const date = new Date(Date.now() + wait);
  return `Stima: ${partOfMonth(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/* ---------- Hangar ---------- */

/** nome del traguardo -> data in cui i kg sollevati in tutto lo hanno raggiunto */
export function landmarkDates() {
  const dates = {};
  let tons = 0;
  let next = 0;
  state.sessions
    .slice()
    .sort(byDate)
    .forEach((session) => {
      tons += (session.vol || 0) / 1000;
      for (; next < LANDMARKS.length && tons >= LANDMARKS[next].tons; next++) {
        dates[LANDMARKS[next].name] = session.date;
      }
    });
  return dates;
}
