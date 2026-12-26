/** Tiene acceso lo schermo durante l'allenamento. */
import { state } from '../state.js';

let lock = null;

export async function keepScreenOn() {
  const isVisible = document.visibilityState === 'visible';
  if (!state.act || lock || !isVisible || !('wakeLock' in navigator)) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => {
      lock = null;
    });
  } catch {
    // Succede con la batteria scarica: lo schermo si spegnerà come al solito.
  }
}

export function letScreenSleep() {
  lock?.release().catch(() => {});
  lock = null;
}

/** Il sistema toglie il blocco quando l'app va in background: al ritorno va richiesto. */
export function renewScreenLock() {
  lock = null;
  keepScreenOn();
}
