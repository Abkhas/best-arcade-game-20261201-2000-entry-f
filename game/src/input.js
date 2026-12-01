// CLOCKWORK DASH — input.js
// Keyboard + mouse, read every frame. Hold-and-release is the whole
// control scheme (W to wind, release to dash), so the state tracks
// "held" separately from "pressed this frame".

export function createInput() {
  return {
    left: false, right: false, up: false, down: false,
    wind: false, oil: false, overwind: false,
    restart: false, pause: false,
    mouseX: 0, mouseY: 0, mouseDown: false,
    _pressed: new Set(),
  };
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW2: 'up',
  ArrowDown: 'down', KeyS: 'down',
  KeyW: 'wind',
  KeyO: 'oil',
  KeyX: 'overwind',
  KeyR: 'restart',
  KeyP: 'pause',
  Space: 'wind',
};

export function attachInput(input, el) {
  const down = (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    if (name === 'restart' || name === 'pause' || name === 'oil' || name === 'overwind') {
      if (!e.repeat) input._pressed.add(name);
    }
    input[name] = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  };
  const up = (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    input[name] = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => {
    for (const k of ['left', 'right', 'up', 'down', 'wind']) input[k] = false;
  });
  el.addEventListener('mousemove', (e) => {
    const r = el.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (el.width / r.width);
    input.mouseY = (e.clientY - r.top) * (el.height / r.height);
  });
  el.addEventListener('mousedown', () => { input.mouseDown = true; input.wind = true; });
  el.addEventListener('mouseup', () => { input.mouseDown = false; input.wind = false; });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

// Edge-triggered keys: true once per press, then consumed.
export function pressed(input, name) {
  if (input._pressed.has(name)) { input._pressed.delete(name); return true; }
  return false;
}
