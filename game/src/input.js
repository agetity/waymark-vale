// Keyboard + mouse: WASD/arrows travel, Shift sprints, E interacts,
// click sets a waypoint, M map, J journal, H help, P pause, R respawn.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const state = { keys, waypoint: null, mouse: { x: 0, y: 0 } };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) {
      if (k === 'e') onAction('interact');
      if (k === 'm') onAction('map');
      if (k === 'j' || k === 'tab') { e.preventDefault(); onAction('journal'); }
      if (k === 'h') onAction('help');
      if (k === 'p' || k === 'escape') onAction('pause');
      if (k === 'r') onAction('respawn');
      if (k === 't') onAction('accept');
      if (k === 'n') onAction('mute');
    }
    keys.add(k);
  };
  const up = (e) => keys.delete(e.key.toLowerCase());
  const click = (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse = { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height };
    onAction('click', state.mouse);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('click', click);
  return state;
}

export function readMoveVector(keys) {
  let x = 0, y = 0;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y -= 1;
  if (keys.has('s') || keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len, moving: true } : { x: 0, y: 0, moving: false };
}
export const isSprinting = (keys) => keys.has('shift');
