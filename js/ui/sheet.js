/** La finestra che sale dal basso. Ce n'è una sola: aprirne un'altra sostituisce il contenuto. */
import { ICONS } from '../data/icons.js';
import { $, onClick } from './dom.js';

const sheet = $('#sheet');
const backdrop = $('#sheet-backdrop');
const SCROLLED_PX = 16;

sheet.addEventListener(
  'scroll',
  () => sheet.classList.toggle('is-scrolled', sheet.scrollTop > SCROLLED_PX),
  { passive: true },
);

export const isSheetOpen = () => sheet.classList.contains('is-active');

function clearDragStyles() {
  sheet.style.transition = '';
  sheet.style.transform = '';
  backdrop.style.opacity = '';
}

export function openSheet(html) {
  clearDragStyles();
  sheet.innerHTML = `
    <div class="sheet-close"><button aria-label="Chiudi">${ICONS.close}</button></div>
    <div class="sheet-handle"></div>
    ${html}`;
  onClick('.sheet-close button', closeSheet, sheet);
  sheet.scrollTop = 0;
  sheet.classList.remove('is-scrolled');
  sheet.classList.add('is-active');
  backdrop.classList.add('is-active');
}

export function closeSheet() {
  const focused = document.activeElement;
  if (focused && sheet.contains(focused)) focused.blur();
  clearDragStyles();
  sheet.classList.remove('is-active');
  backdrop.classList.remove('is-active');
}

export function scrollSheetToTop() {
  sheet.scrollTop = 0;
}

/**
 * Una domanda con due o più risposte.
 * @param {{title: string, text: string, actions: Array<{label: string, style?: string, onClick?: Function}>}} options
 *   Senza `onClick` la risposta chiude soltanto. Titolo e testo sono HTML già sicuro.
 */
export function askSheet({ title, text, actions }) {
  const buttons = actions.map(
    ({ label, style = '' }, index) =>
      `<button class="button ${style}" data-answer="${index}">${label}</button>`,
  );
  openSheet(`<h3>${title}</h3><div class="sheet-subtitle">${text}</div>${buttons.join('')}`);
  onClick(
    '[data-answer]',
    ({ dataset }) => (actions[dataset.answer].onClick || closeSheet)(),
    sheet,
  );
}

/* ---------- Trascinare verso il basso per chiudere ---------- */

const START_THRESHOLD_PX = 3;
const CLOSE_DISTANCE_PX = 140;
const CLOSE_HEIGHT_RATIO = 0.35;
const FLICK_DISTANCE_PX = 30;
const FLICK_SPEED = 0.6; // pixel al millisecondo

function enableDragToClose() {
  let phase = 'ignored'; // ignored | waiting | dragging
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let distance = 0;

  sheet.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.touches[0];
      const isBusy =
        event.touches.length > 1 ||
        !isSheetOpen() ||
        event.target.closest('.drag-handle, textarea') ||
        sheet.scrollTop > 0;
      phase = isBusy ? 'ignored' : 'waiting';
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = Date.now();
      distance = 0;
    },
    { passive: true },
  );

  sheet.addEventListener(
    'touchmove',
    (event) => {
      if (phase === 'ignored') return;
      const touch = event.touches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;
      if (phase === 'waiting') {
        if (Math.abs(deltaX) < START_THRESHOLD_PX && Math.abs(deltaY) < START_THRESHOLD_PX) return;
        if (deltaY <= 0 || Math.abs(deltaX) > deltaY || sheet.scrollTop > 0) {
          phase = 'ignored';
          return;
        }
        phase = 'dragging';
        startTime = Date.now();
        sheet.style.transition = 'none';
      }
      if (event.cancelable) event.preventDefault();
      distance = Math.max(0, deltaY);
      sheet.style.transform = `translateY(calc(-100% + ${distance}px))`;
      backdrop.style.opacity = Math.max(0, 1 - distance / sheet.offsetHeight);
    },
    { passive: false },
  );

  const finishDrag = (canClose) => {
    if (phase !== 'dragging') return;
    phase = 'ignored';
    const speed = distance / Math.max(1, Date.now() - startTime);
    const isFar = distance > Math.min(CLOSE_DISTANCE_PX, sheet.offsetHeight * CLOSE_HEIGHT_RATIO);
    const isFlick = distance > FLICK_DISTANCE_PX && speed > FLICK_SPEED;
    if (canClose && (isFar || isFlick)) closeSheet();
    else clearDragStyles();
  };
  sheet.addEventListener('touchend', () => finishDrag(true));
  sheet.addEventListener('touchcancel', () => finishDrag(false));
}

enableDragToClose();
backdrop.onclick = closeSheet;
