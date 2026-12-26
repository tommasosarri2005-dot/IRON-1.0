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
    // Senza questo iOS scorre la pagina mentre si trascina.
    handle.addEventListener(
      'touchmove',
      (event) => {
        if (event.cancelable) event.preventDefault();
      },
      { passive: false },
    );
    handle.onkeydown = (event) => moveWithKeyboard(event, { handle, row, getRows, notify });
    handle.onpointerdown = (event) => startDrag(event, { list, handle, row, getRows, notify });
  });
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

function startDrag(event, { list, handle, row, getRows, notify }) {
  if (event.button) return;
  event.preventDefault();

  const rows = getRows();
  const from = rows.indexOf(row);
  const boxes = rows.map((item) => item.getBoundingClientRect());
  const box = boxes[from];
  const scroller = list.closest('.sheet') || $('#app');
  const startScroll = scroller.scrollTop;
  const startY = event.clientY;
  let pointerY = startY;
  let to = from;
  let isDragging = true;

  try {
    handle.setPointerCapture(event.pointerId);
  } catch {
    // Il puntatore può essere già stato rilasciato: il trascinamento funziona lo stesso.
  }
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
    handle.onpointermove = null;
    handle.onpointerup = null;
    handle.onpointercancel = null;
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

  handle.onpointermove = (move) => {
    pointerY = move.clientY;
    updatePositions();
  };
  handle.onpointerup = () => finish(true);
  handle.onpointercancel = () => finish(false);
  requestAnimationFrame(autoScroll);
}
