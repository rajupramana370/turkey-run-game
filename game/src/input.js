// Turkey Run — keyboard + touch input. Jump is an edge (one press, one jump);
// duck is a hold. The game reads these every frame, so a held key never
// re-triggers a jump and a tap on a phone is exactly one hop.
export function makeInput() {
  const keys = new Set();
  const pressed = new Set(); // edges consumed by the game each frame
  let jumpQueued = false;
  let duckHeld = false;

  function down(code) {
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!keys.has(code)) jumpQueued = true;
      keys.add(code);
      pressed.add(code);
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      keys.add(code);
      duckHeld = true;
    } else if (code === 'Enter' || code === 'Space') {
      pressed.add(code);
    }
  }
  function up(code) {
    keys.delete(code);
    if (code === 'ArrowDown' || code === 'KeyS') {
      duckHeld = keys.has('ArrowDown') || keys.has('KeyS');
    }
  }

  const onKeyDown = (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) e.preventDefault();
    down(e.code);
  };
  const onKeyUp = (e) => up(e.code);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Touch / mouse: tap the top two thirds to jump, hold the bottom third to duck.
  let touchDuck = false;
  const onPointerDown = (e) => {
    const r = e.target.getBoundingClientRect();
    if (e.clientY - r.top > r.height * 0.66) { touchDuck = true; duckHeld = true; }
    else jumpQueued = true;
  };
  const onPointerUp = () => { touchDuck = false; duckHeld = keys.has('ArrowDown') || keys.has('KeyS'); };
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  return {
    get jumpQueued() { return jumpQueued; },
    get duckHeld() { return duckHeld; },
    consumeJump() { const q = jumpQueued; jumpQueued = false; return q; },
    consumePressed(code) { const p = pressed.has(code); pressed.delete(code); return p; },
    get anyKey() { return pressed.size > 0 || jumpQueued; },
    clearEdges() { pressed.clear(); jumpQueued = false; },
  };
}
