/**
 * L'animazione di apertura (intro/intro.mp4): dal disco dell'icona si entra nel telefono.
 * La Home vera è già pronta sotto e appare in dissolvenza. Un tocco salta l'animazione.
 */
const VIDEO_URL = 'intro/intro.mp4';
const LEAVE_AT_SECONDS = 5.4;
const FADE_MS = 320;
const MAX_WAIT_MS = 2500;
const MAX_TOTAL_MS = 9000;

/** Safari non riproduce i video serviti dal service worker, a meno di scaricarli per intero. */
async function loadVideo(video) {
  const response = await fetch(VIDEO_URL);
  if (!response.ok) throw new Error('Video non disponibile');
  const file = new Blob([await response.arrayBuffer()], { type: 'video/mp4' });
  video.src = URL.createObjectURL(file);
}

function createVideo() {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.disablePictureInPicture = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  return video;
}

/** @returns {Promise<void>} si risolve quando l'animazione è finita (subito, se non c'è) */
export function playIntro() {
  const root = document.documentElement;
  const intro = document.getElementById('intro');
  if (!root.classList.contains('is-opening')) {
    intro.remove();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const video = createVideo();
    let isLeaving = false;

    const remove = () => {
      clearTimeout(waitTimer);
      clearTimeout(totalTimer);
      document.removeEventListener('visibilitychange', onHidden);
      root.classList.remove('is-opening', 'is-entering');
      intro.remove();
      if (video.src) URL.revokeObjectURL(video.src);
      resolve();
    };
    const leave = () => {
      if (isLeaving) return;
      isLeaving = true;
      root.classList.add('is-entering');
      setTimeout(remove, FADE_MS);
    };
    // Se si esce a metà, al ritorno si trova direttamente l'app.
    const onHidden = () => document.hidden && remove();
    // Con il Risparmio energetico iOS può rifiutarsi di far partire il video.
    const waitTimer = setTimeout(leave, MAX_WAIT_MS);
    const totalTimer = setTimeout(leave, MAX_TOTAL_MS);

    video.addEventListener('timeupdate', () => {
      if (video.currentTime > 0) video.classList.add('is-visible');
    });
    video.addEventListener('playing', () => {
      clearTimeout(waitTimer);
      const watchEnd = () => {
        if (isLeaving) return;
        if (video.currentTime >= LEAVE_AT_SECONDS) leave();
        else requestAnimationFrame(watchEnd);
      };
      watchEnd();
    });
    video.addEventListener('ended', leave);
    video.addEventListener('error', leave);
    intro.addEventListener('click', leave);
    document.addEventListener('visibilitychange', onHidden);

    intro.append(video);
    loadVideo(video)
      .then(() => video.play())
      .catch(leave);
  });
}
