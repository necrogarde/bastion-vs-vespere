// Local two-player input: held directions and guards plus a lossless queue of button presses.
// A press between simulation frames is buffered by the fighter for ten frames, never dropped.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export const KEY_BINDINGS = {
  KeyA: [0, 'left'], KeyD: [0, 'right'], KeyW: [0, 'jump'], KeyS: [0, 'guard'],
  KeyF: [0, 'light'], KeyG: [0, 'heavy'], KeyH: [0, 'special'],
  ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], ArrowUp: [1, 'jump'], ArrowDown: [1, 'guard'],
  KeyK: [1, 'light'], KeyL: [1, 'heavy'], Semicolon: [1, 'special'],
  Numpad1: [1, 'light'], Numpad2: [1, 'heavy'], Numpad3: [1, 'special'],
};

const SPECIAL_KEYS = new Set(['Space', 'Enter', 'KeyP', 'Escape', 'KeyM']);

export function createInput(canvas, onInteract = () => {}) {
  const held = new Set();
  const mouse = new Set();
  let presses = [];
  let actions = 0;

  function isBound(code) {
    return KEY_BINDINGS[code] !== undefined || SPECIAL_KEYS.has(code);
  }

  window.addEventListener('keydown', (event) => {
    if (!isBound(event.code)) return;
    event.preventDefault();
    onInteract();
    held.add(event.code);
    if (event.repeat) return;
    const binding = KEY_BINDINGS[event.code];
    if (binding) presses.push({ player: binding[0], action: binding[1] });
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
  });

  window.addEventListener('keyup', (event) => {
    if (!isBound(event.code)) return;
    event.preventDefault();
    held.delete(event.code);
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    onInteract();
    actions |= ACTION_CONFIRM;
    if (event.button === 0) {
      mouse.add(0);
      presses.push({ player: 0, action: 'light' });
    } else if (event.button === 2) {
      mouse.add(2);
      presses.push({ player: 0, action: 'heavy' });
    } else if (event.button === 1) {
      mouse.add(1);
      presses.push({ player: 0, action: 'guard' });
    }
  });

  window.addEventListener('pointerup', (event) => mouse.delete(event.button));
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('blur', () => {
    held.clear();
    mouse.clear();
    presses.length = 0;
  });

  function sample() {
    const players = [
      { left: held.has('KeyA'), right: held.has('KeyD'), jump: held.has('KeyW'), guard: held.has('KeyS') },
      { left: held.has('ArrowLeft'), right: held.has('ArrowRight'), jump: held.has('ArrowUp'), guard: held.has('ArrowDown') },
    ];
    if (mouse.has(1)) players[0].guard = true;
    return players;
  }

  return {
    sample,
    takePresses() {
      const result = presses;
      presses = [];
      return result;
    },
    takeActions() {
      const result = actions;
      actions = 0;
      return result;
    },
    clearPresses() {
      presses.length = 0;
    },
    clear() {
      held.clear();
      mouse.clear();
      presses.length = 0;
      actions = 0;
    },
  };
}
