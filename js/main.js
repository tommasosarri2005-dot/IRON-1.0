/** Punto di partenza: prepara i dati, collega le schermate e disegna. */
import { LINK_KEY } from './config.js';
import { registerServiceWorker } from './device/service-worker.js';
import { renewScreenLock, keepScreenOn } from './device/wake-lock.js';
import { prepareData } from './domain/backup.js';
import { applySharedWeights, sharedWeights } from './domain/weights.js';
import { onSave, onSaveError, save, state } from './state.js';
import { showLinkStatus } from './stormo/link-sheet.js';
import { noticeWeights, startWeightLink } from './stormo/weight-link.js';
import { playIntro } from './ui/intro.js';
import { isWorkoutOnScreen, registerViews, render } from './ui/router.js';
import { isSheetOpen } from './ui/sheet.js';
import { toast } from './ui/toast.js';
import { watchViewport } from './ui/viewport.js';
import { today } from './utils/dates.js';
import { calendarView, followNewDay } from './views/calendar.js';
import { homeView } from './views/home.js';
import { miniBar } from './views/mini-bar.js';
import { plansView } from './views/plan-editor.js';
import { statisticsView } from './views/statistics.js';
import { weightView } from './views/weight.js';
import { workoutView } from './views/workout.js';

const CLOCK_INTERVAL_MS = 250;

function startClock() {
  setInterval(() => {
    workoutView.tick();
    miniBar.tick();
  }, CLOCK_INTERVAL_MS);
}

/** Se l'app resta aperta oltre mezzanotte, al ritorno si aggiorna alla data nuova. */
function watchDayChange() {
  let shownDay = today();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || today() === shownDay) return;
    followNewDay(shownDay);
    shownDay = today();
    if (!isWorkoutOnScreen() && !isSheetOpen()) render();
  });
}

function watchScreenLock() {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) renewScreenLock();
  });
  // iOS può rifiutare la prima richiesta: si riprova a ogni tocco.
  document.addEventListener('click', keepScreenOn, true);
}

const RENDER_RETRY_MS = 1000;

/** Le pesate arrivate da YOLK si mostrano appena si può ridisegnare senza dare fastidio. */
function renderWhenFree() {
  if (isWorkoutOnScreen() || isSheetOpen()) setTimeout(renderWhenFree, RENDER_RETRY_MS);
  else render();
}

/** Il peso è lo stesso in IRON e in YOLK. */
function linkWeight() {
  onSave(noticeWeights);
  startWeightLink({
    storageKey: LINK_KEY,
    read: sharedWeights,
    write(weights) {
      applySharedWeights(weights);
      save();
      renderWhenFree();
    },
    onStatus: showLinkStatus,
  });
}

/** Chiede al browser di non cancellare i dati quando gli serve spazio. */
function protectStorage() {
  navigator.storage?.persist?.().catch(() => {});
}

watchViewport();
const introEnd = playIntro();
onSaveError(() => setTimeout(() => toast('Memoria piena: esporta un backup'), 50));
prepareData();
protectStorage();
registerViews(
  {
    home: homeView,
    calendar: calendarView,
    stats: statisticsView,
    weight: weightView,
    plans: plansView,
  },
  { workout: workoutView, mini: miniBar },
);
render();
startClock();
watchDayChange();
watchScreenLock();
linkWeight();
registerServiceWorker(() => !state.act && !isSheetOpen(), introEnd);
