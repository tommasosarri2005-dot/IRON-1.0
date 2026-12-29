/**
 * Service worker: fa funzionare l'app senza rete e la tiene aggiornata.
 *
 * Ogni versione scarica tutti i suoi file in una cache propria e li usa solo quando ci sono tutti:
 * così non si mescolano mai file di versioni diverse. Al momento del cambio la pagina si ricarica.
 *
 * A ogni pubblicazione va aumentato VERSION, qui e in js/config.js. Se si aggiunge un file va messo nell'elenco
 * (lo controlla `npm test`).
 */
const VERSION = 40;
const CACHE_NAME = `iron-v${VERSION}`;
const PAGE = './index.html';

const FILES = [
  './index.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './barlow-700.woff2',
  './barlow-800.woff2',
  './intro/intro.mp4',
  './intro/poster.jpg',
  './css/base.css',
  './css/calendar.css',
  './css/components.css',
  './css/hangar.css',
  './css/home.css',
  './css/intro.css',
  './css/layout.css',
  './css/plans.css',
  './css/stats.css',
  './css/summary.css',
  './css/weight.css',
  './css/workout.css',
  './js/config.js',
  './js/data/body-shapes.js',
  './js/data/default-plans.js',
  './js/data/exercises.js',
  './js/data/group.js',
  './js/data/icon-builders.js',
  './js/data/icons.js',
  './js/data/landmarks.js',
  './js/data/plan-icons.js',
  './js/data/sports.js',
  './js/device/service-worker.js',
  './js/device/share-file.js',
  './js/device/sound.js',
  './js/device/wake-lock.js',
  './js/domain/backup.js',
  './js/domain/exercises.js',
  './js/domain/loads.js',
  './js/domain/plans.js',
  './js/domain/pull-ups.js',
  './js/domain/sessions.js',
  './js/domain/statistics.js',
  './js/domain/weights.js',
  './js/domain/workout.js',
  './js/main.js',
  './js/opening-check.js',
  './js/state.js',
  './js/stormo/link-sheet.js',
  './js/stormo/shared-file.js',
  './js/stormo/weight-link.js',
  './js/stormo/weight-merge.js',
  './js/ui/confetti.js',
  './js/ui/count-up.js',
  './js/ui/dom.js',
  './js/ui/exercise-labels.js',
  './js/ui/form.js',
  './js/ui/intro.js',
  './js/ui/line-chart.js',
  './js/ui/press-and-hold.js',
  './js/ui/router.js',
  './js/ui/sheet.js',
  './js/ui/smooth-path.js',
  './js/ui/sortable.js',
  './js/ui/toast.js',
  './js/ui/viewport.js',
  './js/utils/dates.js',
  './js/utils/numbers.js',
  './js/utils/objects.js',
  './js/utils/text.js',
  './js/views/calendar.js',
  './js/views/exercise-library.js',
  './js/views/goals.js',
  './js/views/hangar.js',
  './js/views/home.js',
  './js/views/load-editor.js',
  './js/views/mini-bar.js',
  './js/views/muscle-map.js',
  './js/views/note-editor.js',
  './js/views/plan-editor.js',
  './js/views/plan-form.js',
  './js/views/plan-item-editor.js',
  './js/views/settings.js',
  './js/views/share-image.js',
  './js/views/start-workout.js',
  './js/views/statistics.js',
  './js/views/weight.js',
  './js/views/workout-sheets.js',
  './js/views/workout-summary.js',
  './js/views/workout.js',
];

async function install() {
  const cache = await caches.open(CACHE_NAME);
  // "reload" salta la cache del browser: servono i file appena pubblicati.
  await cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })));
  await self.skipWaiting();
}

async function activate() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)));
  await self.clients.claim();
}

/** Safari chiede i video a pezzi ("Range") e vuole indietro proprio quel pezzo. */
async function cutRange(response, range) {
  const file = await response.blob();
  const [, from, to] = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const start = from ? Number(from) : Math.max(0, file.size - Number(to));
  const end = from && to ? Math.min(Number(to), file.size - 1) : file.size - 1;
  return new Response(file.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${file.size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function respond(request) {
  const cache = await caches.open(CACHE_NAME);
  const isPage = request.mode === 'navigate';
  const saved = await cache.match(isPage ? PAGE : request, { ignoreSearch: true });
  const range = request.headers.get('Range');
  if (saved && range) return cutRange(saved, range);
  return saved || fetch(request);
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));
self.addEventListener('fetch', (event) => {
  const isOwnFile = new URL(event.request.url).origin === self.location.origin;
  if (event.request.method === 'GET' && isOwnFile) event.respondWith(respond(event.request));
});
