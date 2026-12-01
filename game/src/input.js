// Nova Harvest — keyboard + mouse input. One object, read by the world update:
// which thrust keys are held, where the pointer is (canvas space), and edge
// events for clicks and fresh key presses.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pointerX: 480,
    pointerY: 320,
    pointerInside: false,
    pointerMovedAt: 0,
    clicked: false,
    pressed: new Set(),
  };

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    input.keys.delete(k);
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPos(e);
    input.pointerX = p.x;
    input.pointerY = p.y;
    input.pointerInside = true;
    input.pointerMovedAt = performance.now();
  });
  canvas.addEventListener('pointerleave', () => {
    input.pointerInside = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPos(e);
    input.pointerX = p.x;
    input.pointerY = p.y;
    input.pointerInside = true;
    input.pointerMovedAt = performance.now();
    input.clicked = true;
  });

  /** Keys pressed since the last call (edge-triggered). */
  input.consumePressed = function consumePressed() {
    const out = new Set(input.pressed);
    input.pressed.clear();
    return out;
  };

  /** Clicks since the last call (edge-triggered). */
  input.consumeClick = function consumeClick() {
    const c = input.clicked;
    input.clicked = false;
    return c;
  };

  input.has = (k) => input.keys.has(k);
  return input;
}
