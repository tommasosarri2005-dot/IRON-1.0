/** Libreria degli esercizi: per sceglierne uno, crearne di nuovi o modificarli. */
import { ICONS } from '../data/icons.js';
import { MUSCLES } from '../data/exercises.js';
import {
  canDeleteExercise,
  deleteExercise,
  exercises,
  isNameTaken,
  saveExercise,
  trainsMuscle,
} from '../domain/exercises.js';
import { activePlanKeys, plans, rebuildPlans } from '../domain/plans.js';
import { save, state } from '../state.js';
import { $, $$, activeClass, markActive, onClick } from '../ui/dom.js';
import { switchRowHtml } from '../ui/form.js';
import { render } from '../ui/router.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { createId } from '../utils/objects.js';
import { cleanText, escapeHtml, normalizeText } from '../utils/text.js';

const NAME_LENGTH = 40;

const muscleEntries = Object.entries(MUSCLES);

/** Esercizi presenti nelle schede attive o già fatti almeno una volta. */
function findFamiliarIds() {
  const fromPlans = activePlanKeys().flatMap((key) => plans()[key].ex);
  const fromSessions = state.sessions.flatMap((session) => session.ex);
  return new Set([...fromPlans, ...fromSessions].map((item) => item.id));
}

function searchExercises({ muscle, query, includeCardio, familiarIds }) {
  const words = normalizeText(query.trim()).split(/\s+/).filter(Boolean);
  const matches = ([, exercise]) =>
    (!muscle || trainsMuscle(exercise, muscle)) &&
    words.every((word) => normalizeText(exercise.name).includes(word)) &&
    (includeCardio || !exercise.cardio);
  const isPrimary = ([, exercise]) => Number(exercise.muscles?.primary === muscle);
  const isFamiliar = ([id]) => Number(familiarIds.has(id));
  return Object.entries(exercises)
    .filter(matches)
    .sort(
      (a, b) =>
        (muscle ? isPrimary(b) - isPrimary(a) : 0) ||
        isFamiliar(b) - isFamiliar(a) ||
        a[1].name.localeCompare(b[1].name, 'it'),
    );
}

function musclesText({ cardio, muscles }) {
  if (cardio) return 'Cyclette, a minuti';
  if (!muscles) return 'Muscolo da scegliere';
  const secondary = muscles.secondary.map((key) => MUSCLES[key].toLowerCase());
  return [MUSCLES[muscles.primary], ...secondary].join(', ');
}

/**
 * @param {object} [options] senza `onPick` toccare un esercizio lo modifica
 * @param {(id: string) => void} [options.onPick]
 * @param {string} [options.title]
 * @param {string[]} [options.usedIds] già nella scheda, quindi non selezionabili
 * @param {string} [options.currentId] quello che si sta sostituendo
 * @param {{muscle: string, query: string}} [filters] per tornare alla stessa ricerca
 */
export function openLibrary(options = {}, filters = { muscle: '', query: '' }) {
  const { onPick, title = 'Libreria esercizi', usedIds = [], currentId } = options;
  const familiarIds = findFamiliarIds();
  const reopen = () => openLibrary(options, filters);

  openSheet(`
    <h3>${title}</h3>
    <div class="sheet-subtitle" style="margin-bottom:12px">${onPick ? 'Scegline uno o creane uno tuo.' : 'Tocca un esercizio per cambiare nome o muscoli.'}</div>
    <input id="library-search" type="search" placeholder="Cerca" value="${escapeHtml(filters.query)}" autocomplete="off" autocorrect="off" enterkeyhint="search">
    <div class="filter-chips" id="library-filters"></div>
    <div id="library-results"></div>`);

  const statusText = (id) => {
    const isUsed = usedIds.includes(id);
    if (isUsed) return id === currentId ? 'È quello attuale' : 'Già in questa scheda';
    return musclesText(exercises[id]) + (familiarIds.has(id) ? ' · lo usi già' : '');
  };
  const rowHtml = ([id, { name }]) => {
    const isUsed = usedIds.includes(id);
    const icon = onPick ? ICONS.plus : ICONS.edit;
    return `
      <button class="library-row" data-exercise="${id}" ${isUsed ? 'disabled' : ''}>
        <span><b>${escapeHtml(name)}</b><span>${statusText(id)}</span></span>${isUsed ? '' : icon}
      </button>`;
  };

  const drawFilters = () => {
    $('#library-filters').innerHTML = [['', 'Tutti'], ...muscleEntries]
      .map(
        ([key, label]) =>
          `<button data-muscle="${key}" class="${activeClass(key === filters.muscle)}">${label}</button>`,
      )
      .join('');
    onClick('[data-muscle]', ({ dataset }) => {
      const scrollLeft = $('#library-filters').scrollLeft;
      filters.muscle = dataset.muscle;
      draw();
      $('#library-filters').scrollLeft = scrollLeft;
    });
  };
  const drawResults = () => {
    const query = filters.query.trim();
    const results = searchExercises({ ...filters, includeCardio: Boolean(onPick), familiarIds });
    $('#library-results').innerHTML = `
      <button class="library-row is-new" id="library-create">
        <span><b>${query ? `Crea «${escapeHtml(query)}»` : 'Crea un esercizio nuovo'}</b></span>${ICONS.plus}
      </button>
      ${results.map(rowHtml).join('')}`;
    onClick('[data-exercise]', ({ dataset: { exercise: id } }) => {
      if (onPick) onPick(id);
      else openExerciseForm({ id, onClose: reopen });
    });
    onClick('#library-create', () =>
      openExerciseForm({
        name: query,
        muscle: filters.muscle,
        onClose: (createdId) => (createdId && onPick ? onPick(createdId) : reopen()),
      }),
    );
  };
  const draw = () => {
    drawFilters();
    drawResults();
  };

  $('#library-search').oninput = (event) => {
    filters.query = event.target.value;
    draw();
  };
  draw();
}

const muscleChipsHtml = (attribute) => `
  <div class="filter-chips is-wrapped">
    ${muscleEntries.map(([key, label]) => `<button data-${attribute}="${key}">${label}</button>`).join('')}
  </div>`;

/** `onClose` riceve il codice dell'esercizio solo se ne è stato creato uno nuovo. */
function openExerciseForm({ id, name = '', muscle = '', onClose }) {
  const exercise = id ? exercises[id] : { name, bodyweight: false, muscles: null };
  let primary = exercise.muscles?.primary || (id ? '' : muscle);
  let secondary = [...(exercise.muscles?.secondary || [])];
  let { bodyweight } = exercise;

  openSheet(`
    <h3>${id ? 'Modifica esercizio' : 'Nuovo esercizio'}</h3>
    <div class="sheet-subtitle">I muscoli servono alla mappa nelle Statistiche.</div>
    <div class="field-label">Nome</div>
    <input id="exercise-name" maxlength="${NAME_LENGTH}" value="${escapeHtml(exercise.name)}" placeholder="Es. Panca declinata">
    <div class="field-label" style="margin-top:14px">Muscolo principale</div>
    ${muscleChipsHtml('primary')}
    <div class="field-label">Muscoli che aiutano (facoltativo)</div>
    ${muscleChipsHtml('secondary')}
    ${switchRowHtml('exercise-bodyweight', 'A corpo libero', bodyweight, 'margin-bottom:6px')}
    <button class="button" id="exercise-back">Torna alla lista</button>
    ${id && canDeleteExercise(id) ? '<button class="button is-danger" id="exercise-delete">Elimina esercizio</button>' : ''}
    <div class="sticky-actions"><button class="button is-primary" id="exercise-save">${id ? 'Salva' : 'Crea esercizio'}</button></div>`);

  const draw = () => {
    markActive('[data-primary]', (data) => data.primary === primary);
    markActive('[data-secondary]', (data) => secondary.includes(data.secondary));
    $$('[data-secondary]').forEach((button) => {
      button.style.display = button.dataset.secondary === primary ? 'none' : '';
    });
  };
  draw();

  onClick('[data-primary]', ({ dataset }) => {
    primary = dataset.primary;
    secondary = secondary.filter((key) => key !== primary);
    draw();
  });
  onClick('[data-secondary]', ({ dataset: { secondary: key } }) => {
    secondary = secondary.includes(key)
      ? secondary.filter((other) => other !== key)
      : [...secondary, key];
    draw();
  });
  onClick('#exercise-bodyweight', (button) => {
    bodyweight = !bodyweight;
    button.classList.toggle('is-active', bodyweight);
  });
  onClick('#exercise-back', () => onClose());
  onClick('#exercise-delete', () => {
    deleteExercise(id);
    rebuildPlans();
    save();
    render();
    onClose();
    toast('Esercizio eliminato');
  });
  onClick('#exercise-save', () => {
    const newName = cleanText($('#exercise-name').value, NAME_LENGTH);
    if (!newName) return toast('Scrivi il nome');
    if (!primary) return toast('Scegli il muscolo principale');
    if (isNameTaken(newName, id)) return toast('Esiste già un esercizio con questo nome');

    const savedId = id || `u${createId()}`;
    saveExercise(savedId, { name: newName, primary, secondary, bodyweight });
    rebuildPlans();
    save();
    if (id) {
      render();
      onClose();
    } else {
      onClose(savedId);
    }
    return toast(id ? 'Esercizio salvato' : 'Esercizio creato');
  });
}
