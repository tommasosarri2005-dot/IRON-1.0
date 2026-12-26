/**
 * Su iPhone, aperta dalla schermata Home, l'app a volte riceve un'altezza più corta dello schermo
 * e in basso resta una fascia nera. In quel caso si usa l'altezza vera dello schermo.
 */
const MAX_HEIGHT_ERROR_PX = 80;

export const isInstalled = () =>
  navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function visibleHeight() {
  if (!isInstalled()) return innerHeight;
  const isPortrait = innerHeight >= innerWidth;
  const sides = [screen.width, screen.height];
  const screenHeight = isPortrait ? Math.max(...sides) : Math.min(...sides);
  const error = screenHeight - innerHeight;
  return error >= 0 && error <= MAX_HEIGHT_ERROR_PX ? screenHeight : innerHeight;
}

function updateHeight() {
  document.documentElement.style.setProperty('--app-height', `${visibleHeight()}px`);
}

const isTyping = () => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);

export function watchViewport() {
  updateHeight();
  ['resize', 'load', 'pageshow'].forEach((type) => addEventListener(type, updateHeight));
  addEventListener('orientationchange', () => setTimeout(updateHeight, 300));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) setTimeout(updateHeight, 100);
  });
  // Chiusa la tastiera, iOS può lasciare la pagina spostata.
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!isTyping()) scrollTo(0, 0);
    }, 60);
  });
}
