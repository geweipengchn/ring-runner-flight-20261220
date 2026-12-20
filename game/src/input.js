// Pilot input for Ring Runner.
//
// Keyboard and mouse are fused into a single intent object each frame:
// pitch and roll in -1..1, a throttle delta, and a boost flag. The flight
// model consumes intent only, so it never cares which device produced it
// and a scripted pose can drive the exact same code path as a player.

export function createInput(canvas) {
  const down = new Set();
  const mouse = { x: 0.5, y: 0.5, seen: false, pressed: false };
  let restart = false;
  let start = false;

  const swallow = new Set([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (swallow.has(key)) event.preventDefault();
    down.add(key);
    if (key === 'r') restart = true;
    if (key === 'enter' || key === ' ') start = true;
  });
  addEventListener('keyup', (event) => down.delete(event.key.toLowerCase()));
  addEventListener('blur', () => { down.clear(); mouse.pressed = false; });

  canvas.addEventListener('mousemove', (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - box.left) / box.width;
    mouse.y = (event.clientY - box.top) / box.height;
    mouse.seen = true;
  });
  canvas.addEventListener('mousedown', () => { mouse.pressed = true; start = true; });
  addEventListener('mouseup', () => { mouse.pressed = false; });
  canvas.addEventListener('mouseleave', () => { mouse.seen = false; });

  const any = (...names) => names.some((name) => down.has(name));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const dead = (v, zone) => (Math.abs(v) < zone ? 0 : v);

  return {
    intent() {
      let pitch = (any('w', 'arrowup') ? 1 : 0) - (any('s', 'arrowdown') ? 1 : 0);
      let roll = (any('d', 'arrowright') ? 1 : 0) - (any('a', 'arrowleft') ? 1 : 0);
      if (mouse.seen && pitch === 0 && roll === 0) {
        // The mouse is a stick: push up-screen to climb, sideways to bank.
        pitch = dead((0.5 - mouse.y) * 2.2, 0.08);
        roll = dead((mouse.x - 0.5) * 2.4, 0.08);
      }
      const throttleDelta = (any('shift') ? 0.55 : 0) - (any('control') ? 0.55 : 0);
      return {
        pitch: clamp(pitch, -1, 1),
        roll: clamp(roll, -1, 1),
        throttleDelta,
        boost: any(' ') || mouse.pressed,
      };
    },
    takeRestart() { const v = restart; restart = false; return v; },
    takeStart() { const v = start; start = false; return v; },
  };
}
