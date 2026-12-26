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

const setRowsHtml = (load, count) =>
  Array.from({ length: count }, (_, index) => {
    const value = inputText(loadOfSet(load, index));
    return `
      <div class="load-row">
        <span>Serie ${index + 1}</span>
        <input class="numeric" data-set="${index}" inputmode="decimal" value="${value}" placeholder="0"><b>kg</b>
      </div>`;
  }).join('');

function correctionSwitchHtml(doneToday) {
  if (!doneToday) return '';
  const sets = doneToday === 1 ? 'la serie già fatta' : `le ${doneToday} serie già fatte`;
  return `
    <div class="settings-list" style="margin-top:14px">
      <div class="settings-row"><span>Correggi anche ${sets} oggi</span>${switchHtml('load-fix-done', 'Correggi anche le serie già fatte oggi', false)}</div>
    </div>`;
}

function formHtml({ id, load, setCount, doneToday, bar }) {
  return `
    <h3>${escapeHtml(exercises[id].name)}</h3>
    <div class="sheet-subtitle">Il carico vale per tutte le schede dove c'è questo esercizio.</div>
    ${switchRowHtml('load-per-set', 'Carico diverso per serie', hasSetLoads(load), 'margin-bottom:12px')}
    <div id="single-load">
      ${bigInputHtml({ id: 'load-kg', value: inputText(load.kg), unit: 'kg' })}
      ${quickStepsHtml(['-2,5', '-1', '+1', '+2,5'])}
    </div>
    <div id="loads-per-set">${setRowsHtml(load, setCount)}</div>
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

/** @param {number} [setCount] quante serie mostrare; di solito quelle della scheda */
export function editLoad(id, setCount = maxSetsOf(id)) {
  const load = currentLoad(id);
  const initialKind = loadKind(id, load.d);
  const doneToday = sum(startedPositionsOf(id), setsDone);
  let kind = initialKind.m;
  let isPerSet = hasSetLoads(load);
  let shouldFixDoneSets = false;

  openSheet(formHtml({ id, load, setCount, doneToday, bar: initialKind.bar }));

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
    $('#load-total').innerHTML = weights.length
      ? `Ogni ripetizione conta <b class="numeric">${loadRange(weights)} kg</b>. Lo stesso calcolo vale per gli allenamenti già fatti, con i carichi di allora`
      : '';
  };
  const draw = () => {
    $('#single-load').style.display = isPerSet ? 'none' : '';
    $('#loads-per-set').style.display = isPerSet ? '' : 'none';
    $('#load-per-set').classList.toggle('is-active', isPerSet);
    $('#bar-row').style.display = kind === 'lato' ? '' : 'none';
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
  // Un peso cambiato vale anche per le serie dopo, finché non se ne tocca una.
  const editedInputs = new Set();
  setInputs.forEach((input, index) => {
    input.addEventListener('change', () => {
      setInputs
        .slice(index + 1)
        .filter((next) => !editedInputs.has(next))
        .forEach((next) => {
          next.value = input.value;
        });
      editedInputs.add(input);
      drawTotal();
    });
  });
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
    if (shouldFixDoneSets) overwriteUsedLoads(id);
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
