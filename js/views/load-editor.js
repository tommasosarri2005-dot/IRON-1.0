/** Finestra per cambiare il carico di un esercizio, uguale per tutte le serie o diverso per ognuna. */
import { exercises } from '../domain/exercises.js';
import {
  currentLoad,
  freeDetail,
  hasSetLoads,
  joinDetail,
  liftedKg,
  LOAD_KINDS,
  loadKind,
  loadOfSet,
  loadRange,
} from '../domain/loads.js';
import { maxSetsOf } from '../domain/plans.js';
import { newestFirst, recalculateVolumes, shouldIncreaseLoad } from '../domain/sessions.js';
import {
  lockUsedLoads,
  overwriteUsedLoads,
  setsDone,
  startedPositionsOf,
} from '../domain/workout.js';
import { save, state } from '../state.js';
import { $, $$, markActive, onClick } from '../ui/dom.js';
import {
  bigInputHtml,
  bindQuickSteps,
  inputValue,
  quickStepsHtml,
  switchHtml,
  switchRowHtml,
} from '../ui/form.js';
import { render } from '../ui/router.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { formatNumber, parseNumber, sum } from '../utils/numbers.js';
import { escapeHtml } from '../utils/text.js';

const MAX_KG = 999;

const inputText = (kg) => (kg == null ? '' : formatNumber(kg));

/** Vuoto va bene (= da impostare), altrimenti dev'essere un numero intero o decimale valido. */
function isValidWeightText(text) {
  if (!text.trim()) return true;
  const kg = Number(text.trim().replace(',', '.'));
  return kg >= 0 && kg <= MAX_KG;
}

function lastUsedKg(id) {
  const hasExercise = (session) => session.ex.some((entry) => entry.id === id && entry.kg != null);
  const session = newestFirst(state.sessions.filter(hasExercise))[0];
  return session?.ex.find((entry) => entry.id === id).kg;
}

function hintHtml(id, load) {
  if (shouldIncreaseLoad(id)) {
    return `<div class="previous-load is-suggestion">Ultimi 3 allenamenti completi a ${formatNumber(load.kg)} kg: sali di carico</div>`;
  }
  const kg = lastUsedKg(id);
  return kg == null ? '' : `<div class="previous-load">Ultima volta: ${formatNumber(kg)} kg</div>`;
}

/**
 * Una riga per serie. Quelle già fatte oggi mostrano il peso usato davvero:
 * se lo cambi, cambia anche quello che hai fatto oggi.
 */
const setRowsHtml = (load, count, usedToday) =>
  Array.from({ length: count }, (_, index) => {
    const isDone = index < usedToday.length;
    const value = inputText(isDone ? usedToday[index].kg : loadOfSet(load, index));
    return `
      <div class="load-row${isDone ? ' is-done' : ''}">
        <span>Serie ${index + 1}${isDone ? '<small>fatta oggi</small>' : ''}</span>
        <input class="numeric" data-set="${index}" inputmode="decimal" value="${value}" placeholder="0"><b>kg</b>
      </div>`;
  }).join('');

const doneSetsNoteHtml = (usedToday) =>
  usedToday.length
    ? `<div class="load-note">Le serie fatte oggi si salvano con il peso scritto qui. Gli allenamenti dei giorni passati non cambiano.</div>`
    : '';

function correctionSwitchHtml(doneToday) {
  if (!doneToday) return '';
  const sets = doneToday === 1 ? 'la serie già fatta' : `le ${doneToday} serie già fatte`;
  return `
    <div class="settings-list" id="load-fix-row" style="margin-top:14px">
      <div class="settings-row"><span>Correggi anche ${sets} oggi</span>${switchHtml('load-fix-done', 'Correggi anche le serie già fatte oggi', false)}</div>
    </div>`;
}

function formHtml({ id, load, setCount, doneToday, usedToday, bar }) {
  return `
    <h3>${escapeHtml(exercises[id].name)}</h3>
    <div class="sheet-subtitle">Il carico vale per tutte le schede dove c'è questo esercizio.</div>
    ${switchRowHtml('load-per-set', 'Carico diverso per serie', hasSetLoads(load), 'margin-bottom:12px')}
    <div id="single-load">
      ${bigInputHtml({ id: 'load-kg', value: inputText(load.kg), unit: 'kg' })}
      ${quickStepsHtml(['-2,5', '-1', '+1', '+2,5'])}
    </div>
    <div id="loads-per-set">${setRowsHtml(load, setCount, usedToday)}${doneSetsNoteHtml(usedToday)}</div>
    ${hintHtml(id, load)}
    <div class="field-label">Il peso che scrivi è</div>
    <div class="segmented" id="load-kind" style="margin-bottom:10px">
      ${Object.entries(LOAD_KINDS)
        .map(([key, { label }]) => `<button data-kind="${key}">${label}</button>`)
        .join('')}
    </div>
    <div class="load-row" id="bar-row">
      <span>Peso del bilanciere</span>
      <input class="numeric" id="bar-kg" inputmode="decimal" value="${bar ? formatNumber(bar) : ''}" placeholder="0"><b>kg</b>
    </div>
    <div class="load-total" id="load-total"></div>
    <div class="field-label">Altro dettaglio (facoltativo)</div>
    <input id="load-detail" value="${escapeHtml(freeDetail(load.d))}" maxlength="40" placeholder="Es. + 1,3">
    ${correctionSwitchHtml(doneToday)}
    <div class="sticky-actions"><button class="button is-primary" id="load-save">Salva</button></div>`;
}

/** I pesi delle serie già fatte oggi per questo esercizio, nell'ordine. */
function usedLoadsToday(id) {
  const load = currentLoad(id);
  return startedPositionsOf(id).flatMap((index) =>
    Array.from(
      { length: setsDone(index) },
      (_, set) => state.act.sk?.[index]?.[set] ?? { kg: loadOfSet(load, set) },
    ),
  );
}

/** @param {number} [setCount] quante serie mostrare; di solito quelle della scheda */
export function editLoad(id, setCount = maxSetsOf(id)) {
  const load = currentLoad(id);
  const initialKind = loadKind(id, load.d);
  const doneToday = sum(startedPositionsOf(id), setsDone);
  const usedToday = usedLoadsToday(id);
  let kind = initialKind.m;
  let isPerSet = hasSetLoads(load);
  let shouldFixDoneSets = false;

  openSheet(
    formHtml({
      id,
      load,
      setCount: Math.max(setCount, usedToday.length),
      doneToday,
      usedToday,
      bar: initialKind.bar,
    }),
  );

  const kgInput = $('#load-kg');
  const setInputs = $$('#loads-per-set input');
  const barInput = $('#bar-kg');
  const activeInputs = () => (isPerSet ? setInputs : [kgInput]);

  const drawTotal = () => {
    const chosenKind = { m: kind, bar: parseNumber(barInput.value) || 0 };
    const weights = activeInputs()
      .map((input) => parseNumber(input.value))
      .filter((kg) => kg != null)
      .map((kg) => liftedKg(id, kg, $('#load-detail').value, chosenKind));
    const kindNote =
      kind === initialKind.m
        ? ''
        : '. Il nuovo modo di contare vale anche per i kg degli allenamenti già fatti';
    $('#load-total').innerHTML = weights.length
      ? `Ogni ripetizione conta <b class="numeric">${loadRange(weights)} kg</b>${kindNote}`
      : '';
  };
  const draw = () => {
    $('#single-load').style.display = isPerSet ? 'none' : '';
    $('#loads-per-set').style.display = isPerSet ? '' : 'none';
    $('#load-per-set').classList.toggle('is-active', isPerSet);
    $('#bar-row').style.display = kind === 'lato' ? '' : 'none';
    const fixRow = $('#load-fix-row');
    if (fixRow) fixRow.style.display = isPerSet ? 'none' : '';
    markActive('[data-kind]', (data) => data.kind === kind);
    drawTotal();
  };
  draw();

  onClick('#load-per-set', () => {
    isPerSet = !isPerSet;
    if (isPerSet) {
      setInputs
        .filter((input) => !input.value)
        .forEach((input) => {
          input.value = kgInput.value;
        });
    }
    draw();
  });
  // Ogni serie è a sé: cambiare un peso non tocca le altre.
  [kgInput, barInput, $('#load-detail'), ...setInputs].forEach((input) =>
    input.addEventListener('input', drawTotal),
  );
  bindQuickSteps(kgInput, formatNumber, drawTotal);
  onClick('[data-kind]', ({ dataset }) => {
    kind = dataset.kind;
    draw();
  });
  onClick('#load-fix-done', (button) => {
    shouldFixDoneSets = !shouldFixDoneSets;
    button.classList.toggle('is-active', shouldFixDoneSets);
  });

  onClick('#load-save', () => {
    const inputs = kind === 'lato' ? [...activeInputs(), barInput] : activeInputs();
    if (!inputs.every((input) => isValidWeightText(input.value))) {
      toast(`Scrivi un peso tra 0 e ${MAX_KG} kg`);
      return;
    }
    const detail = joinDetail(kind, inputValue('#load-detail'));
    const newLoad = isPerSet
      ? readSetLoads(setInputs, load, detail)
      : { kg: parseNumber(kgInput.value), d: detail };
    if (!newLoad) {
      toast('Inserisci almeno un carico');
      return;
    }
    lockUsedLoads(id, load);
    state.loads[id] = newLoad;
    if (isPerSet || shouldFixDoneSets) overwriteUsedLoads(id);
    state.kind[id] = { m: kind, bar: kind === 'lato' ? parseNumber(barInput.value) || 0 : 0 };
    recalculateVolumes();
    save();
    closeSheet();
    render();
    toast('Carico aggiornato');
  });
}

/** Una casella vuota vale come quella prima; le prime vuote come la prima scritta. */
function readSetLoads(inputs, previousLoad, detail) {
  let last = null;
  const typed = inputs.map((input) => {
    last = parseNumber(input.value) ?? last;
    return last;
  });
  // Se la scheda di oggi ha meno serie, i pesi salvati per le altre non si perdono.
  const all = [...typed, ...(previousLoad.ps || []).slice(typed.length)];
  const firstKnown = all.find((kg) => kg != null);
  if (firstKnown == null) return null;
  const ps = all.map((kg) => kg ?? firstKnown);
  return { kg: Math.max(...ps), d: detail, ps };
}
