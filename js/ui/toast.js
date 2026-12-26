import { $ } from './dom.js';

const VISIBLE_MS = 1800;
let hideTimer;

/** Messaggio breve in basso, che sparisce da solo. */
export function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('is-active');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => element.classList.remove('is-active'), VISIBLE_MS);
}
