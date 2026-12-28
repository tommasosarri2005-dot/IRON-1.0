/** Calendario: mese con il dettaglio del giorno, oppure anno intero. */
import { HOUR_MS } from '../config.js';
import { ICONS } from '../data/icons.js';
import { findSport, SPORTS } from '../data/sports.js';
import { allPlanKeys, plans, readyPlanKeys } from '../domain/plans.js';
import { addManualSession, entryResults, oldestFirst, timeRange } from '../domain/sessions.js';
import { activitiesByDay, longestActiveStreak } from '../domain/statistics.js';
import { save, state } from '../state.js';
import { $, onClick } from '../ui/dom.js';
import { glyph, planGlyph } from '../ui/exercise-labels.js';
import { inputValue, segmentedHtml } from '../ui/form.js';
import { render, showPage } from '../ui/router.js';
import { askSheet, closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import {
  dateKey,
  dayStart,
  durationText,
  mondayIndex,
  MONTHS,
  shortDate,
  SHORT_MONTHS,
  today,
  weekdayName,
} from '../utils/dates.js';
import { formatInteger, formatNumber } from '../utils/numbers.js';
import { lastItem } from '../utils/objects.js';
import { countText, escapeHtml, plural } from '../utils/text.js';
import { shareSessionImage } from './share-image.js';

const WEEKDAY_INITIALS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const MANUAL_SESSION_HOUR = 18;
const MAX_DAY_LETTERS = 3;
const QUICK_MINUTES = [30, 45, 60, 90];

const currentMonth = () => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
};

let mode = 'month'; // month | year
let shownMonth = currentMonth();
let shownYear = shownMonth.year;
let selectedDate = today();
let animation = '';

/** Se l'app resta aperta oltre mezzanotte, il giorno selezionato segue la data vera. */
export function followNewDay(previousDay) {
  if (selectedDate !== previousDay) return;
  selectedDate = today();
  shownMonth = currentMonth();
}

function renderCalendar() {
  const { html, title, bind } = mode === 'year' ? yearView() : monthView();
  const modeSwitch = `
    <div class="segmented is-calendar-mode">${segmentedHtml(
      'mode',
      [
        ['month', 'Mese'],
        ['year', 'Anno'],
      ],
      mode,
    )}</div>`;

  // Se il calendario è già aperto si cambia solo il contenuto, senza rifare la pagina.
  const openPage = $('#app .calendar');
  if (openPage) {
    $('.calendar-body', openPage).innerHTML = html;
    $('.calendar-mode', openPage).innerHTML = modeSwitch;
  } else {
    showPage(`
      <div class="view calendar">
        <div class="page-header"><div><h1>Calendario</h1><p id="calendar-title"></p></div></div>
        <div class="calendar-mode">${modeSwitch}</div>
        <div class="calendar-body">${html}</div>
      </div>`);
  }
  $('#calendar-title').textContent = title;
  animation = '';

  onClick('[data-mode]', ({ dataset }) => {
    if (mode === dataset.mode) return;
    mode = dataset.mode;
    if (mode === 'year') shownYear = shownMonth.year;
    animate(mode === 'year' ? 'zoom-out' : 'zoom-in');
  });
  bind();
}

export const calendarView = { render: renderCalendar };

function animate(name) {
  animation = name;
  render();
}

const dayColor = ({ sessions, sports }) =>
  sessions.length ? plans()[lastItem(sessions).w].c : findSport(sports[0].k).color;

const startsWith = (prefix) => (activity) => activity.date.startsWith(prefix);

function countTitle(prefix, period) {
  const sessions = state.sessions.filter(startsWith(prefix)).length;
  const sports = state.acts.filter(startsWith(prefix)).length;
  const sportsText = sports ? ` · ${sports} sport` : '';
  return `${countText(sessions, 'allenamento', 'allenamenti')}${sportsText} ${period}`;
}

/** Nel futuro non c'è niente da vedere né da segnare: si va avanti solo fino a oggi. */
const periodNavHtml = (title, unit, canGoForward) => `
  <div class="period-nav">
    <button class="icon-button" id="period-previous" aria-label="${unit} precedente">${ICONS.chevronLeft}</button>
    <b>${title}</b>
    <button class="icon-button" id="period-next" aria-label="${unit} successivo" ${canGoForward ? '' : 'disabled'}>${ICONS.chevronRight}</button>
  </div>`;

const isBeforeCurrentMonth = ({ year, month }) => {
  const now = currentMonth();
  return year < now.year || (year === now.year && month < now.month);
};

/** Le date di un mese e quante caselle vuote servono prima del primo giorno. */
function monthDays(year, month) {
  const count = new Date(year, month + 1, 0).getDate();
  return {
    blanks: mondayIndex(new Date(year, month, 1)),
    dates: Array.from({ length: count }, (_, index) => dateKey(year, month, index + 1)),
  };
}

/* ---------- Mese ---------- */

function moveMonth(step) {
  if (step > 0 && !isBeforeCurrentMonth(shownMonth)) return;
  const first = new Date(shownMonth.year, shownMonth.month + step, 1);
  shownMonth = { year: first.getFullYear(), month: first.getMonth() };
  animate(step > 0 ? 'slide-from-right' : 'slide-from-left');
}

function dayMarks({ sessions, sports }) {
  const letters = sessions
    .map((session) => session.w)
    .join('')
    .slice(0, MAX_DAY_LETTERS);
  const icons = sports
    .slice(0, sessions.length ? 2 : 3)
    .map((sport) => glyph(findSport(sport.k).icon, 'is-small'));
  return letters + icons.join('');
}

function dayCellHtml(date, day) {
  const classes = ['day-cell', 'numeric'];
  if (day) classes.push('has-activity');
  if (day && !day.sessions.length) classes.push('is-sport-only');
  if (date === today()) classes.push('is-today');
  if (date === selectedDate) classes.push('is-selected');
  if (date > today()) classes.push('is-future');
  const style = day ? `style="--tint:${dayColor(day)}"` : '';
  const marks = day ? `<small>${dayMarks(day)}</small>` : '';
  return `<button class="${classes.join(' ')}" data-date="${date}" ${style}>${Number(date.slice(8))}${marks}</button>`;
}

/** Sotto un mese si vede un suo giorno: oggi, altrimenti l'ultimo con attività, o il primo. */
function chooseDayIn({ year, month }, days) {
  const prefix = dateKey(year, month, 1).slice(0, 7);
  if (selectedDate.startsWith(prefix)) return;
  const active = Object.keys(days).filter((date) => date.startsWith(prefix) && date <= today());
  if (today().startsWith(prefix)) selectedDate = today();
  else selectedDate = active.sort().pop() || dateKey(year, month, 1);
}

function monthView() {
  const { year, month } = shownMonth;
  const days = activitiesByDay();
  chooseDayIn(shownMonth, days);
  const { blanks, dates } = monthDays(year, month);
  const cells = [
    ...Array(blanks).fill('<span class="day-cell is-blank"></span>'),
    ...dates.map((date) => dayCellHtml(date, days[date])),
  ];
  const isRefresh = Boolean($('#app .calendar')) && !animation;
  return {
    title: countTitle(dateKey(year, month, 1).slice(0, 7), `a ${MONTHS[month]}`),
    html: `
      ${periodNavHtml(`${MONTHS[month]} ${year}`, 'Mese', isBeforeCurrentMonth(shownMonth))}
      <div class="weekday-header">${WEEKDAY_INITIALS.map((initial) => `<span>${initial}</span>`).join('')}</div>
      <div class="month-grid ${animation}">${cells.join('')}</div>
      <div class="day-details${isRefresh ? ' fade-in' : ''}">${dayDetailsHtml(days[selectedDate])}</div>`,
    bind: bindMonth,
  };
}

const detailRow = (name, value) =>
  `<div class="session-exercise"><span>${name}</span><b>${value}</b></div>`;

function entryRowHtml(entry) {
  if (entry.min) {
    const km = entry.km ? ` · ${formatNumber(entry.km)} km` : '';
    return detailRow('Cyclette', `${entry.min} min${km}`);
  }
  const results = entryResults(entry).join(' · ') || `${entry.done}×${entry.r}`;
  return detailRow(`${escapeHtml(entry.n)} · ${entry.done}/${entry.s}`, results);
}

function sessionCardHtml(session) {
  const plan = plans()[session.w];
  const title = `${planGlyph(session.w)}${plan.name} <span style="color:var(--text-muted);font-weight:600;font-size:15px">· Scheda ${session.w}</span>`;
  const remove = `<button class="delete-button" data-delete-session="${session.id}">Elimina</button>`;
  if (session.manual) {
    return `
      <div class="session-card" style="--tint:${plan.c}">
        <div class="session-row"><span class="tag">${title}</span></div>
        <div class="session-meta">Aggiunto a mano</div>
        <div class="session-actions">${remove}</div>
      </div>`;
  }
  const entries = session.ex.filter((entry) => !entry.min || entry.done);
  return `
    <div class="session-card" style="--tint:${plan.c}">
      <div class="session-row"><span class="tag">${title}</span><span class="numeric" style="font-weight:700">${timeRange(session)}</span></div>
      <div class="session-meta"><b>${durationText(session.dur)}</b> · ${session.sets} serie · ${formatInteger(session.vol)} kg</div>
      <details><summary>Vedi esercizi</summary>${entries.map(entryRowHtml).join('')}</details>
      <div class="session-actions"><button class="share-button" data-share="${session.id}">Condividi</button>${remove}</div>
    </div>`;
}

function sportCardHtml({ id, k, min }) {
  const sport = findSport(k);
  return `
    <div class="session-card" style="--tint:${sport.color}">
      <div class="session-row">
        <span class="tag">${glyph(sport.icon)}${escapeHtml(sport.name)}</span>
        <span class="numeric" style="font-weight:700">${min ? `${min} min` : ''}</span>
      </div>
      <div class="session-actions">
        <button data-sport-duration="${id}">${min ? 'Cambia durata' : 'Aggiungi durata'}</button>
        <button class="delete-button" data-delete-sport="${id}">Elimina</button>
      </div>
    </div>`;
}

function addButtonsHtml(hasActivities) {
  if (selectedDate > today()) {
    return '<div style="color:var(--text-muted);font-size:15px">Giorno futuro.</div>';
  }
  const planButtons = readyPlanKeys().map(
    (key) =>
      `<button data-add-plan="${key}" style="--tint:${plans()[key].c}">${planGlyph(key)}${plans()[key].name}</button>`,
  );
  const sportButtons = SPORTS.map(
    ({ key, name, color, icon }) =>
      `<button data-add-sport="${key}" style="--tint:${color}">${glyph(icon)}${name}</button>`,
  );
  return `
    <div class="field-label" style="margin:${hasActivities ? 14 : 0}px 0 6px 4px">Palestra</div>
    <div class="add-grid">${planButtons.join('')}</div>
    <div class="field-label" style="margin:14px 0 6px 4px">Sport</div>
    <div class="add-grid is-sports">${sportButtons.join('')}</div>`;
}

function dayDetailsHtml({ sessions, sports } = { sessions: [], sports: [] }) {
  return `
    <div class="section-title" style="margin-top:0">${weekdayName(selectedDate)} ${shortDate(selectedDate)}</div>
    ${oldestFirst(sessions).map(sessionCardHtml).join('')}
    ${sports.map(sportCardHtml).join('')}
    ${addButtonsHtml(sessions.length > 0 || sports.length > 0)}`;
}

function bindMonth() {
  onClick('#period-previous', () => moveMonth(-1));
  onClick('#period-next', () => moveMonth(1));
  onClick('[data-date]', ({ dataset }) => {
    selectedDate = dataset.date;
    render();
  });
  onClick('[data-add-plan]', ({ dataset }) => {
    const time = dayStart(selectedDate) + MANUAL_SESSION_HOUR * HOUR_MS;
    addManualSession(dataset.addPlan, selectedDate, time);
    save();
    render();
    toast(`${plans()[dataset.addPlan].name} aggiunto`);
  });
  onClick('[data-add-sport]', ({ dataset }) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    state.acts.push({ id, k: dataset.addSport, date: selectedDate, min: 0 });
    save();
    render();
    toast(`${findSport(dataset.addSport).name} segnato`);
  });
  onClick('[data-sport-duration]', ({ dataset }) =>
    editSportDuration(state.acts.find((sport) => sport.id === Number(dataset.sportDuration))),
  );
  onClick('[data-delete-sport]', ({ dataset }) => {
    state.acts = state.acts.filter((sport) => sport.id !== Number(dataset.deleteSport));
    save();
    render();
    toast('Eliminato');
  });
  onClick('[data-share]', ({ dataset }) =>
    shareSessionImage(state.sessions.find((session) => session.id === Number(dataset.share))),
  );
  onClick('[data-delete-session]', ({ dataset }) =>
    askToDeleteSession(Number(dataset.deleteSession)),
  );
}

function editSportDuration(sport) {
  const setMinutes = (minutes) => {
    sport.min = minutes;
    save();
    closeSheet();
    render();
  };
  openSheet(`
    <h3>${escapeHtml(findSport(sport.k).name)} · durata</h3>
    <div class="sheet-subtitle">Facoltativa: scegli o scrivi i minuti.</div>
    <div class="quick-steps">
      ${QUICK_MINUTES.map((minutes) => `<button data-minutes="${minutes}" class="numeric">${minutes}′</button>`).join('')}
    </div>
    <div class="field-label">Minuti</div>
    <input id="sport-minutes" inputmode="numeric" value="${sport.min || ''}" placeholder="es. 75">
    <div style="height:16px"></div>
    <button class="button is-primary" id="sport-minutes-save">Salva</button>
    ${sport.min ? '<button class="button" id="sport-minutes-remove">Togli durata</button>' : ''}`);
  onClick('[data-minutes]', ({ dataset }) => {
    $('#sport-minutes').value = dataset.minutes;
  });
  onClick('#sport-minutes-save', () => {
    const minutes = parseInt(inputValue('#sport-minutes'), 10);
    setMinutes(minutes > 0 && minutes < 1000 ? minutes : 0);
  });
  onClick('#sport-minutes-remove', () => setMinutes(0));
}

function askToDeleteSession(id) {
  askSheet({
    title: "Eliminare l'allenamento?",
    text: 'Sparirà anche dalle statistiche.',
    actions: [
      {
        label: 'Elimina',
        style: 'is-danger',
        onClick: () => {
          state.sessions = state.sessions.filter((session) => session.id !== id);
          save();
          closeSheet();
          render();
          toast('Eliminato');
        },
      },
      { label: 'Annulla' },
    ],
  });
}

/* ---------- Anno ---------- */

function moveYear(step) {
  if (step > 0 && shownYear >= currentMonth().year) return;
  shownYear += step;
  animate(step > 0 ? 'slide-from-right' : 'slide-from-left');
}

function yearDayHtml(date, day) {
  const classes = [];
  if (date === today()) classes.push('is-today');
  if (date > today()) classes.push('is-future');
  const style = day ? `style="background:${dayColor(day)}"` : '';
  return `<i class="${classes.join(' ')}" ${style}></i>`;
}

function yearMonthHtml(month, days, activeDays) {
  const { blanks, dates } = monthDays(shownYear, month);
  const isShownMonth = shownYear === shownMonth.year && month === shownMonth.month;
  return `
    <button class="year-month${isShownMonth ? ' is-current' : ''}" data-month="${month}">
      <span class="year-month-header"><b>${SHORT_MONTHS[month]}</b><em class="numeric">${activeDays || ''}</em></span>
      <div class="year-month-days">${'<i class="is-blank"></i>'.repeat(blanks)}${dates.map((date) => yearDayHtml(date, days[date])).join('')}</div>
    </button>`;
}

function bestMonthName(daysPerMonth) {
  const best = Math.max(...daysPerMonth);
  if (!best) return '—';
  const name = SHORT_MONTHS[daysPerMonth.indexOf(best)];
  return name[0].toUpperCase() + name.slice(1);
}

function yearLegendHtml(prefix) {
  const usedThisYear = (key) =>
    state.sessions.some((session) => session.w === key && startsWith(prefix)(session));
  const planItems = allPlanKeys()
    .filter((key) => !plans()[key].arc || usedThisYear(key))
    .map((key) => [plans()[key].c, `${key} · ${plans()[key].name}`]);
  const sportItems = SPORTS.map((sport) => [sport.color, sport.name]);
  return [...planItems, ...sportItems]
    .map(([color, label]) => `<span><i style="background:${color}"></i>${label}</span>`)
    .join('');
}

function yearView() {
  const prefix = `${shownYear}-`;
  const days = activitiesByDay();
  const activeDates = Object.keys(days).filter((date) => date.startsWith(prefix));
  const daysPerMonth = Array(12).fill(0);
  activeDates.forEach((date) => {
    daysPerMonth[Number(date.slice(5, 7)) - 1]++;
  });
  const streak = longestActiveStreak(activeDates);
  return {
    title: countTitle(prefix, `nel ${shownYear}`),
    html: `
      ${periodNavHtml(shownYear, 'Anno', shownYear < currentMonth().year)}
      <div class="year-stats ${animation}">
        <div><b class="numeric">${activeDates.length}</b><span>giorni attivi</span></div>
        <div><b class="numeric">${streak}</b><span>${plural(streak, 'settimana', 'settimane')} di fila</span></div>
        <div><b>${bestMonthName(daysPerMonth)}</b><span>mese migliore</span></div>
      </div>
      <div class="year-grid ${animation}">${daysPerMonth.map((count, month) => yearMonthHtml(month, days, count)).join('')}</div>
      <div class="year-legend">${yearLegendHtml(prefix)}</div>`,
    bind: bindYear,
  };
}

function bindYear() {
  onClick('#period-previous', () => moveYear(-1));
  onClick('#period-next', () => moveYear(1));
  onClick('[data-month]', ({ dataset }) => {
    shownMonth = { year: shownYear, month: Number(dataset.month) };
    mode = 'month';
    animate('zoom-in');
  });
}
