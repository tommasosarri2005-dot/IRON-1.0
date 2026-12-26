/** L'hangar: i kg sollevati in tutto, a confronto con aerei, navi e monumenti. */
import { LANDMARKS } from '../data/landmarks.js';
import { totalLiftedKg } from '../domain/sessions.js';
import { landmarkDates } from '../domain/statistics.js';
import { $, $$, markActive, onClick } from '../ui/dom.js';
import { openSheet, scrollSheetToTop } from '../ui/sheet.js';
import { fullDate } from '../utils/dates.js';
import { formatInteger, formatNumber } from '../utils/numbers.js';
import { countText } from '../utils/text.js';

const roundTo1 = (value) => Math.round(value * 10) / 10;

/** Meno decimali quando il numero è grande: "3,1 t", "42 t", "2.800 t" */
export function tonsText(tons) {
  if (tons >= 1000) return `${formatInteger(tons)} t`;
  return `${tons < 10 ? formatNumber(roundTo1(tons)) : Math.round(tons)} t`;
}

function percentText(tons, target) {
  const percent = (tons / target) * 100;
  if (percent >= 100) return '100%';
  if (percent >= 10) return `${Math.round(percent)}%`;
  if (percent >= 1) return `${formatNumber(roundTo1(percent))}%`;
  return percent >= 0.01 ? `${formatNumber(percent)}%` : '<0,01%';
}

const isUnlocked = (landmark, tons) => tons >= landmark.tons;
const unlockedClass = (landmark, tons) => (isUnlocked(landmark, tons) ? ' is-unlocked' : '');

const iconHtml = ({ icon }) => `<span class="landmark-icon">${icon}</span>`;

const barHtml = (landmark, tons, style = '') => `
  <div class="landmark-bar ${style}"><i data-width="${Math.min(100, (tons / landmark.tons) * 100)}"></i></div>`;

const totalHtml = (tons, text) => `
  <div class="lifted-total">
    <div class="lifted-value numeric">${roundTo1(tons).toLocaleString('it-IT')} <small>t</small></div>
    <div class="lifted-text">${text}</div>
  </div>`;

function nextLandmarkHtml(next, tons) {
  if (!next) return '';
  return `
    <div class="next-landmark">
      <div class="landmark-line">
        ${iconHtml(next)}
        <div class="landmark-text">
          <span class="landmark-kicker">Prossimo traguardo</span><b>${next.name}</b><span>${tonsText(next.tons)} · ${next.detail}</span>
        </div>
        <b class="landmark-value numeric">${percentText(tons, next.tons)}</b>
      </div>
      ${barHtml(next, tons)}
    </div>`;
}

/* ---------- Collezione ---------- */

function collectionHtml(tons, next, unlockDates) {
  const unlocked = LANDMARKS.filter((landmark) => isUnlocked(landmark, tons)).length;
  const statusText = (landmark) => {
    if (!isUnlocked(landmark, tons)) return percentText(tons, landmark.tons);
    const date = unlockDates[landmark.name];
    return date ? fullDate(date) : 'Sbloccato';
  };
  const cards = LANDMARKS.map(
    (landmark, index) => `
      <button class="hangar-card${unlockedClass(landmark, tons)}" data-landmark="${index}">
        ${iconHtml(landmark)}<b>${landmark.name}</b><span class="numeric">${statusText(landmark)}</span>
      </button>`,
  );
  return `
    ${totalHtml(tons, `<b>${unlocked}</b> su ${LANDMARKS.length} nell'hangar`)}
    ${nextLandmarkHtml(next, tons)}
    <div class="hangar-grid">${cards.join('')}</div>
    <div class="landmark-note">Pesi indicativi: gli aerei sono a vuoto, le navi a pieno carico.</div>`;
}

/* ---------- Confronto con il periodo scelto nelle Statistiche ---------- */

function comparisonText(tons) {
  const heaviest = LANDMARKS.filter((landmark) => isUnlocked(landmark, tons)).pop();
  if (!heaviest) return "Ancora un po' per il primo traguardo";
  const times = Math.floor(tons / heaviest.tons);
  return `Hai sollevato <b>${times > 1 ? `${times} × ` : ''}${heaviest.name}</b>`;
}

function comparisonRowHtml(landmark, tons, next) {
  const times = Math.floor(tons / landmark.tons);
  const value = isUnlocked(landmark, tons)
    ? `✓${times >= 2 ? ` ×${times}` : ''}`
    : percentText(tons, landmark.tons);
  return `
    <div class="landmark-row${unlockedClass(landmark, tons)}${landmark === next ? ' is-next' : ''}">
      ${iconHtml(landmark)}
      <div class="landmark-text"><b>${landmark.name}</b><span>${tonsText(landmark.tons)}</span>${barHtml(landmark, tons, 'is-thin')}</div>
      <b class="landmark-value numeric">${value}</b>
    </div>`;
}

const comparisonHtml = (tons, next) => `
  ${totalHtml(tons, comparisonText(tons))}
  ${nextLandmarkHtml(next, tons)}
  <div>${LANDMARKS.map((landmark) => comparisonRowHtml(landmark, tons, next)).join('')}</div>`;

/* ---------- Dettaglio di un traguardo ---------- */

function detailHtml(landmark, tons, unlockDate) {
  const { name, detail, fact } = landmark;
  const rows = isUnlocked(landmark, tons)
    ? [
        ['Sollevato il', unlockDate ? fullDate(unlockDate) : '—'],
        ['Da allora in tutto', countText(Math.floor(tons / landmark.tons), 'volta', 'volte')],
      ]
    : [
        ['Ci sei al', percentText(tons, landmark.tons)],
        ['Ti mancano', tonsText(landmark.tons - tons)],
      ];
  const rowsHtml = rows.map(
    ([label, value]) =>
      `<div class="settings-row"><span>${label}</span><b class="numeric">${value}</b></div>`,
  );
  return `
    <div class="landmark-detail${unlockedClass(landmark, tons)}">
      ${iconHtml(landmark)}
      <h3>${name}</h3>
      <div class="landmark-weight numeric">${tonsText(landmark.tons)}</div>
      <div class="sheet-subtitle">${detail}</div>
    </div>
    <p class="landmark-fact">${fact}</p>
    <div class="settings-list">${rowsHtml.join('')}</div>
    <button class="button" id="hangar-back" style="margin-top:14px">Torna all'hangar</button>`;
}

/* ---------- Finestra ---------- */

/** Le barre partono da zero e si allungano appena la finestra è disegnata. */
function growBars() {
  requestAnimationFrame(() => {
    $$('#hangar-content [data-width]').forEach((bar) => {
      bar.style.width = `${bar.dataset.width}%`;
    });
  });
}

/** `periodLabel` è `null` quando il periodo scelto è "Tutto". */
export function openHangar(periodKg, periodLabel) {
  const unlockDates = landmarkDates();
  const totalTons = totalLiftedKg() / 1000;
  let mode = 'collection';

  openSheet(`
    <h3>Hangar</h3>
    <div class="segmented" id="hangar-mode" style="margin:8px 0 14px">
      <button data-hangar-mode="collection">Hangar</button>
      <button data-hangar-mode="comparison">${periodLabel ? `Ultimo periodo: ${periodLabel}` : 'Confronto'}</button>
    </div>
    <div id="hangar-content"></div>`);

  const draw = () => {
    const isCollection = mode === 'collection';
    const tons = isCollection ? totalTons : periodKg / 1000;
    const next = LANDMARKS.find((landmark) => !isUnlocked(landmark, tons));
    $('#hangar-content').innerHTML = isCollection
      ? collectionHtml(tons, next, unlockDates)
      : comparisonHtml(tons, next);
    markActive('[data-hangar-mode]', (data) => data.hangarMode === mode);
    onClick('[data-landmark]', ({ dataset }) => showDetail(LANDMARKS[dataset.landmark]));
    growBars();
  };
  const showDetail = (landmark) => {
    $('#hangar-content').innerHTML = detailHtml(landmark, totalTons, unlockDates[landmark.name]);
    scrollSheetToTop();
    onClick('#hangar-back', draw);
  };
  onClick('[data-hangar-mode]', ({ dataset }) => {
    mode = dataset.hangarMode;
    draw();
  });
  draw();
}
