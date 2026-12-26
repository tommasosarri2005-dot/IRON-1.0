const HOLD_MS = 480;
const MOVE_TOLERANCE_PX = 10;

/** Distingue il tocco normale da quello lungo. */
export function onPressAndHold(element, { onTap, onHold }) {
  let timer = 0;
  let startX = 0;
  let startY = 0;
  let wasHeld = false;

  const cancel = () => {
    clearTimeout(timer);
    timer = 0;
  };
  element.addEventListener('pointerdown', (event) => {
    wasHeld = false;
    startX = event.clientX;
    startY = event.clientY;
    cancel();
    timer = setTimeout(() => {
      timer = 0;
      wasHeld = true;
      onHold();
    }, HOLD_MS);
  });
  element.addEventListener('pointermove', (event) => {
    const moved = Math.hypot(event.clientX - startX, event.clientY - startY);
    if (timer && moved > MOVE_TOLERANCE_PX) cancel();
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) =>
    element.addEventListener(type, cancel),
  );
  element.addEventListener('contextmenu', (event) => event.preventDefault());
  element.onclick = () => {
    if (wasHeld) wasHeld = false;
    else onTap();
  };
}
