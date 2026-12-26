/** La mappa dei muscoli allenati negli ultimi 7 giorni, da toccare per vedere gli esercizi. */
import { BACK_MUSCLES, BODY_OUTLINE, FRONT_MUSCLES } from '../data/body-shapes.js';
import { MUSCLES } from '../data/exercises.js';
import { exercises } from '../domain/exercises.js';
import { weeklyMuscleSets } from '../domain/statistics.js';
import { onClick } from '../ui/dom.js';
import { formatNumber } from '../utils/numbers.js';
import { escapeHtml } from '../utils/text.js';

const NOTHING_DONE = 'Nessuna serie negli ultimi 7 giorni';
const LEGEND = ['0', 'meno di 5', '5–9', '10 o più serie'];

let selectedMuscle = null;

/** 0 = fermo, 3 = 10 serie o più. */
function intensity(sets) {
  if (sets <= 0) return 0;
  if (sets < 5) return 1;
  return sets < 10 ? 2 : 3;
}

const setsText = (sets) => `${formatNumber(sets)} serie`;

function bodySvg(shapes, label, muscles) {
  const muscleSvg = ([key, path]) => `
    <g class="muscle level-${intensity(muscles[key].sets)}${key === selectedMuscle ? ' is-selected' : ''}" data-muscle-key="${key}">
      <path d="${path}"/><path d="${path}" transform="translate(100 0) scale(-1 1)"/>
    </g>`;
  return `
    <svg viewBox="10 0 80 200" role="img" aria-label="${label}">
      <g class="body-base">${BODY_OUTLINE}</g>
      ${Object.entries(shapes).map(muscleSvg).join('')}
    </svg>`;
}

function selectedDetailsHtml({ sets, byExercise }) {
  const rows = Object.entries(byExercise)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([id, count]) =>
        `<span>${escapeHtml(exercises[id].name)}<i class="numeric">${formatNumber(count)}</i></span>`,
    );
  return `
    <b>${MUSCLES[selectedMuscle]} · ${setsText(sets)}</b>
    ${rows.join('') || `<span>${NOTHING_DONE}</span>`}`;
}

function overviewHtml(muscles) {
  const [topKey, top] = Object.entries(muscles).sort((a, b) => b[1].sets - a[1].sets)[0];
  if (!top.sets) return `<b>${NOTHING_DONE}</b>`;
  const idle = Object.keys(muscles)
    .filter((key) => !muscles[key].sets)
    .map((key) => MUSCLES[key]);
  return `
    <b>Più allenato: ${MUSCLES[topKey]}, ${setsText(top.sets)}</b>
    <span>${idle.length ? `Fermi: ${idle.join(', ')}` : 'Li hai toccati tutti'}</span>`;
}

export function muscleMapHtml() {
  const muscles = weeklyMuscleSets();
  const legend = LEGEND.map(
    (label, level) => `<span><i class="level-${level}"></i>${label}</span>`,
  );
  return `
    <div class="body-maps">
      ${bodySvg(FRONT_MUSCLES, 'Davanti', muscles)}
      ${bodySvg(BACK_MUSCLES, 'Schiena', muscles)}
    </div>
    <div class="muscle-legend">${legend.join('')}</div>
    <div class="muscle-details">${selectedMuscle ? selectedDetailsHtml(muscles[selectedMuscle]) : overviewHtml(muscles)}</div>`;
}

export function bindMuscleMap(container) {
  onClick(
    '[data-muscle-key]',
    ({ dataset }) => {
      const key = dataset.muscleKey;
      selectedMuscle = selectedMuscle === key ? null : key;
      container.innerHTML = muscleMapHtml();
      bindMuscleMap(container);
    },
    container,
  );
}
