// Keyboard and mouse: WASD/arrows move, mouse aims, tap passes, hold
// charges a shot, Shift sprints, Q/E/Tab switches, F tackles, R restarts.
export function makeInput(canvas) {
  const input = {
    keys: new Set(), mouseX: 900, mouseY: 374, holding: false,
    holdTime: 0, passQueued: false, shotQueued: 0, switchQueued: 0,
    tackleQueued: false, restartQueued: false, anyInput: false,
  };
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  };
  canvas.addEventListener('mousemove', toGame);
  canvas.addEventListener('mousedown', (event) => {
    toGame(event);
    input.anyInput = true;
    input.holding = true;
    input.holdTime = 0;
  });
  window.addEventListener('mouseup', () => releaseHold(input));
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    input.anyInput = true;
    input.keys.add(key);
    if (key === ' ') { input.holding = true; input.holdTime = 0; }
    if (key === 'q') input.switchQueued -= 1;
    if (key === 'e' || key === 'tab') input.switchQueued += 1;
    if (key === 'f') input.tackleQueued = true;
    if (key === 'r') input.restartQueued = true;
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    input.keys.delete(key);
    if (key === ' ') releaseHold(input);
  });
  return input;
}

function releaseHold(input) {
  if (!input.holding) return;
  input.holding = false;
  if (input.holdTime < 0.18) input.passQueued = true;
  else input.shotQueued = Math.min(1, input.holdTime / 0.85);
  input.holdTime = 0;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

export function sprintHeld(input) {
  return input.keys.has('shift');
}
