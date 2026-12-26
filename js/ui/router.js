/**
 * Decide cosa si vede: una delle cinque schermate oppure l'allenamento a schermo intero.
 * Le schermate si registrano qui, così nessuna deve conoscere le altre.
 */
import { state } from '../state.js';
import { $, $$, markActive } from './dom.js';

const TAB_ORDER = ['home', 'calendar', 'stats', 'weight', 'plans'];

/** @type {Object<string, {render: Function, reset?: Function, goBack?: () => boolean}>} */
const views = {};
let workoutView = { render() {}, close() {} };
let miniBar = { update() {}, remove() {} };

let currentTab = 'home';
let pageAnimation = '';
let isMinimized = false;

export function registerViews(tabs, { workout, mini }) {
  Object.assign(views, tabs);
  workoutView = workout;
  miniBar = mini;
  $$('#tabs [data-tab]').forEach((button) => {
    button.onclick = () => switchTab(button.dataset.tab);
  });
  addEventListener('resize', moveTabPill);
}

/** Vero quando l'allenamento copre le schermate. */
export const isWorkoutOnScreen = () => Boolean(state.act) && !isMinimized;
export const isTabOpen = (tab) => currentTab === tab;

export function render() {
  if (isWorkoutOnScreen()) {
    miniBar.remove();
    $('#tabs').style.display = 'none';
    workoutView.render();
    return;
  }
  $('#tabs').style.display = '';
  document.documentElement.style.removeProperty('--accent');
  if (!state.act) {
    isMinimized = false;
    workoutView.close();
  }
  views[currentTab].render();
  requestAnimationFrame(moveTabPill);
  miniBar.update();
}

/** Scrive la schermata, con l'animazione decisa da chi ha cambiato pagina. */
export function showPage(html) {
  $('#app').innerHTML = html;
  if (pageAnimation) $('#app .view')?.classList.add(pageAnimation);
  pageAnimation = '';
}

export function renderSliding(direction) {
  pageAnimation = `slide-from-${direction}`;
  render();
}

export const scrollToTop = () => {
  $('#app').scrollTop = 0;
};

/* ---------- Barra in basso ---------- */

/** Chiude eventuali pagine interne della schermata aperta. */
export const resetTab = () => views[currentTab].reset?.();

/** Cambia scheda della barra senza disegnarla: poi serve `render`. */
export function selectTab(tab) {
  resetTab();
  currentTab = tab;
  markActive('#tabs [data-tab]', (data) => data.tab === tab);
}

function switchTab(tab) {
  if (tab === currentTab) {
    if (!views[tab].goBack?.()) $('#app').scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const isForward = TAB_ORDER.indexOf(tab) > TAB_ORDER.indexOf(currentTab);
  selectTab(tab);
  scrollToTop();
  renderSliding(isForward ? 'right' : 'left');
}

/** L'evidenziatore che scorre dietro l'icona attiva. */
function moveTabPill() {
  const button = $('#tabs .is-active');
  const pill = $('#tabs .tab-pill');
  if (!button || !pill) return;
  pill.style.width = `${button.offsetWidth}px`;
  pill.style.transform = `translateX(${button.offsetLeft}px)`;
}

/* ---------- Allenamento ridotto a barra ---------- */

export function minimizeWorkout() {
  isMinimized = true;
  workoutView.close();
  render();
}

export function reopenWorkout() {
  isMinimized = false;
  render();
}
