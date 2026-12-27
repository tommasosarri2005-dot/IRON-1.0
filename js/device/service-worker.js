/** Installa il service worker (sw.js), che fa funzionare l'app senza rete e la aggiorna. */

/**
 * @param {() => boolean} canReload falso quando ricaricare darebbe fastidio
 * @param {Promise<void>} introEnd la versione nuova aspetta la fine dell'animazione di apertura
 */
export function registerServiceWorker(canReload, introEnd) {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
  const wasInstalled = Boolean(navigator.serviceWorker.controller);
  let isReloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    await introEnd;
    if (!wasInstalled || isReloading || !canReload()) return;
    isReloading = true;
    location.reload();
  });
  navigator.serviceWorker
    .register('sw.js', { updateViaCache: 'none' })
    .then((registration) => {
      const checkForUpdate = () => registration.update().catch(() => {});
      checkForUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate();
      });
    })
    .catch(() => {});
}
