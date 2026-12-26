import { formatInteger } from '../utils/numbers.js';
import { $$, prefersReducedMotion } from './dom.js';

const DURATION_MS = 650;

/** Un numero che sale da zero quando appare. */
export const countUpAttributes = (value, decimals = 0) =>
  `data-count="${value}"${decimals ? ` data-decimals="${decimals}"` : ''}`;

export function animateNumbers(root) {
  $$('[data-count]', root).forEach((element) => {
    const target = Number(element.dataset.count);
    const decimals = Number(element.dataset.decimals || 0);
    const format = (value) =>
      decimals ? value.toFixed(decimals).replace('.', ',') : formatInteger(value);
    if (prefersReducedMotion()) {
      element.textContent = format(target);
      return;
    }
    const startTime = performance.now();
    const drawFrame = (now) => {
      const progress = Math.min(1, (now - startTime) / DURATION_MS);
      element.textContent = format(target * (1 - (1 - progress) ** 3));
      if (progress < 1) requestAnimationFrame(drawFrame);
    };
    requestAnimationFrame(drawFrame);
  });
}
