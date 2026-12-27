/** Liste da riordinare trascinando la maniglia, oppure con le frecce della tastiera. */
import { ICONS } from '../data/icons.js';
import { clamp } from '../utils/numbers.js';
import { $, $$ } from './dom.js';

const SCROLL_ZONE_TOP_PX = 80;
const SCROLL_ZONE_BOTTOM_PX = 110;
const MAX_SCROLL_STEP_PX = 12;

export const dragHandle = (name) =>
  `<button class="drag-handle" aria-label="Sposta ${name}">${ICONS.dragHandle}</button>`;

/**
 * Rende ordinabili le righe `.sortable-row` di `list`.
 * `onSort` riceve i valori `data-key` delle righe nel nuovo ordine.
 */
export function makeSortable(list, onSort) {
  const getRows = () => [...list.children].filter((row) => row.matches('.sortable-row'));
  const notify = () => onSort(getRows().map((row) => row.dataset.key));

  $$('.drag-handle', list).forEach((handle) => {
    const row = handle.closest('.sortable-row');
    handle.onkeydown = (event) => moveWithKeyboard(event, { handle, row, getRows, notify });
    bindMouse(handle, (startY) => startDrag(startY, { list, row, getRows, notify }));
    bindTouch(handle, (startY) => startDrag(startY, { list, row, getRows, notify }));
  });
}

/**
 * Col dito si usano gli eventi touch: fermando il primo, iOS non può scambiare il trascinamento
 * per uno scorrimento o per una pressione lunga e interromperlo.
 */
function bindTouch(handle, start) {
  let drag = null;
  const options = { passive: false };
  const end = (isConfirmed) => {
    drag?.finish(isConfirmed);
    drag = null;
  };
  handle.addEventListener(
    'touchstart',
    (event) => {
      event.preventDefault();
      if (event.touches.length > 1) end(false);
      else drag = start(event.touches[0].clientY);
    },
    options,
  );
  handle.addEventListener(
    'touchmove',
    (event) => {
      if (event.cancelable) event.preventDefault();
      drag?.move(event.touches[0].clientY);
    },
    options,
  );
  handle.addEventListener('touchend', () => end(true));
  handle.addEventListener('touchcancel', () => end(false));
}

function bindMouse(handle, start) {
  handle.onpointerdown = (event) => {
    if (event.button || event.pointerType === 'touch') return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    const drag = start(event.clientY);
    const end = (isConfirmed) => {
      handle.onpointermove = null;
      handle.onpointerup = null;
      handle.onpointercancel = null;
      drag.finish(isConfirmed);
    };
    handle.onpointermove = (move) => drag.move(move.clientY);
    handle.onpointerup = () => end(true);
    handle.onpointercancel = () => end(false);
  };
}

function moveWithKeyboard(event, { handle, row, getRows, notify }) {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const rows = getRows();
  const neighbor = rows[rows.indexOf(row) + step];
  if (!neighbor) return;
  if (step < 0) neighbor.before(row);
  else neighbor.after(row);
  handle.focus();
  notify();
}

/** Quanto scorrere quando il dito è vicino al bordo: negativo verso l'alto. */
function autoScrollStep(pointerY, { top, bottom }) {
  const lowerEdge = bottom - SCROLL_ZONE_BOTTOM_PX;
  const upperEdge = top + SCROLL_ZONE_TOP_PX;
  if (pointerY > lowerEdge) return Math.min(MAX_SCROLL_STEP_PX, (pointerY - lowerEdge) / 6);
  if (pointerY < upperEdge) return -Math.min(MAX_SCROLL_STEP_PX, (upperEdge - pointerY) / 6);
  return 0;
}

/** Solleva la riga. Restituisce `move`, da chiamare a ogni spostamento, e `finish`. */
function startDrag(startY, { list, row, getRows, notify }) {
  const rows = getRows();
  const from = rows.indexOf(row);
  const boxes = rows.map((item) => item.getBoundingClientRect());
  const box = boxes[from];
  const scroller = list.closest('.sheet') || $('#app');
  const startScroll = scroller.scrollTop;
  let pointerY = startY;
  let to = from;
  let isDragging = true;

  row.classList.add('is-dragging');
  list.classList.add('is-sorting');

  const findTarget = (top) => {
    let target = from;
    boxes.forEach((other, index) => {
      const middle = other.top + other.height / 2;
      if (index < from && top < middle) target = Math.min(target, index);
      if (index > from && top + box.height > middle) target = Math.max(target, index);
    });
    return target;
  };

  const updatePositions = () => {
    const offset = clamp(
      pointerY - startY + scroller.scrollTop - startScroll,
      boxes[0].top - box.top,
      boxes[boxes.length - 1].bottom - box.bottom,
    );
    row.style.transform = `translateY(${offset}px)`;
    to = findTarget(box.top + offset);
    rows.forEach((other, index) => {
      if (index === from) return;
      let shift = 0;
      if (index > from && index <= to) shift = -box.height;
      if (index < from && index >= to) shift = box.height;
      other.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  };

  const autoScroll = () => {
    if (!isDragging) return;
    const step = autoScrollStep(pointerY, scroller.getBoundingClientRect());
    if (step) {
      const before = scroller.scrollTop;
      scroller.scrollTop += step;
      if (scroller.scrollTop !== before) updatePositions();
    }
    requestAnimationFrame(autoScroll);
  };

  const finish = (isConfirmed) => {
    if (!isDragging) return;
    isDragging = false;
    list.classList.remove('is-sorting');
    row.classList.remove('is-dragging');
    rows.forEach((item) => {
      item.style.transform = '';
    });
    if (!isConfirmed || to === from) return;
    if (to < from) rows[to].before(row);
    else rows[to].after(row);
    notify();
  };

  requestAnimationFrame(autoScroll);
  return {
    move(y) {
      pointerY = y;
      updatePositions();
    },
    finish,
  };
}
