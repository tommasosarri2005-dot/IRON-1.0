export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Collega il tocco a tutti gli elementi trovati; se non ce n'è nessuno non fa niente. */
export function onClick(selector, handler, root = document) {
  $$(selector, root).forEach((element) => {
    element.onclick = (event) => handler(element, event);
  });
}

/** Accende l'elemento la cui chiave (`data-…`) soddisfa la condizione e spegne gli altri. */
export function markActive(selector, isActive, root = document) {
  $$(selector, root).forEach((element) => {
    element.classList.toggle('is-active', Boolean(isActive(element.dataset)));
  });
}

export const activeClass = (condition) => (condition ? 'is-active' : '');

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
