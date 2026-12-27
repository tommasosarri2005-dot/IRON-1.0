/**
 * Decide se mostrare l'animazione di apertura. Sta fuori dai moduli perché deve girare
 * prima che la pagina si disegni: altrimenti si vedrebbe per un attimo la Home.
 */
(function () {
  function hasWorkoutRunning() {
    try {
      return Boolean(JSON.parse(localStorage.getItem('iron-v1')).act);
    } catch {
      return false;
    }
  }
  const [navigation] = performance.getEntriesByType('navigation');
  // "reload" è l'app che si ricarica da sola dopo un aggiornamento.
  const isOpening = !navigation || navigation.type === 'navigate';
  const isPhoneShaped = matchMedia('(max-aspect-ratio: 3/4)').matches;
  const wantsMotion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isOpening && isPhoneShaped && wantsMotion && !hasWorkoutRunning()) {
    document.documentElement.classList.add('is-opening');
  }
})();
