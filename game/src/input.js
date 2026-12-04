// Jelajah Bintang — keyboard, mouse, dan sentuh.
// Satu objek Input: main.js membacanya tiap frame, render.js
// menggambar joystick & tombol AKSI dari keadaannya.

export function createInput(canvas) {
  const input = {
    keys: new Set(), // kode tombol keyboard yang sedang ditekan
    joy: { x: 0, y: 0, active: false, id: null }, // joystick virtual
    actionHeld: false, // tombol AKSI sentuh / tombol E
    touchMode: false, // true setelah sentuhan pertama
    clicks: [], // klik/tap {x, y} dalam koordinat logis 1280x720
    pressed: new Set(), // tombol yang baru ditekan frame ini
  };

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (1280 / rect.width),
      y: (clientY - rect.top) * (720 / rect.height),
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.joy.active = false;
    input.joy.x = 0; input.joy.y = 0;
    input.actionHeld = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e.clientX, e.clientY);
    input.clicks.push(p);
  });

  function touchPos(t) { return toLogical(t.clientX, t.clientY); }

  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    input.touchMode = true;
    for (const t of e.changedTouches) {
      const p = touchPos(t);
      // Setengah kiri layar = joystick, setengah kanan = tombol AKSI.
      if (p.x < 640 && input.joy.id === null) {
        input.joy.id = t.identifier;
        input.joy.active = true;
        input.joy.ox = p.x; input.joy.oy = p.y;
        input.joy.x = 0; input.joy.y = 0;
        // Catat titik awal: ketukan (tap) tanpa geser = klik tombol.
        input.joy.sx = p.x; input.joy.sy = p.y;
        input.joy.cx = p.x; input.joy.cy = p.y;
        input.joy.t0 = performance.now();
      } else {
        input.actionHeld = true;
        input.clicks.push(p);
      }
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === input.joy.id) {
        const p = touchPos(t);
        input.joy.cx = p.x; input.joy.cy = p.y;
        let dx = (p.x - input.joy.ox) / 60;
        let dy = (p.y - input.joy.oy) / 60;
        const len = Math.hypot(dx, dy);
        if (len > 1) { dx /= len; dy /= len; }
        input.joy.x = dx; input.joy.y = dy;
      }
    }
  }, { passive: false });

  function touchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === input.joy.id) {
        // Ketukan singkat tanpa geser = klik tombol (tanpa ini, tombol di
        // setengah kiri layar tidak bisa ditekan di HP karena tap hanya
        // mengaktifkan joystick dan tidak pernah jadi klik).
        const moved = Math.hypot(
          (input.joy.cx ?? input.joy.sx) - input.joy.sx,
          (input.joy.cy ?? input.joy.sy) - input.joy.sy,
        );
        if (moved < 14 && performance.now() - (input.joy.t0 ?? 0) < 500) {
          input.clicks.push({ x: input.joy.sx, y: input.joy.sy });
        }
        input.joy.id = null;
        input.joy.active = false;
        input.joy.x = 0; input.joy.y = 0;
      }
      input.actionHeld = false;
    }
  }
  canvas.addEventListener('touchend', touchEnd);
  canvas.addEventListener('touchcancel', touchEnd);

  // Arah gerak gabungan keyboard + joystick: {x, y} masing-masing -1..1.
  input.moveVector = function () {
    let x = 0;
    let y = 0;
    if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
    if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
    if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
    if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
    x += input.joy.x;
    y += input.joy.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  };

  input.actionDown = function () {
    return input.keys.has('KeyE') || input.actionHeld;
  };

  input.consumePressed = function (code) {
    if (input.pressed.has(code)) { input.pressed.delete(code); return true; }
    return false;
  };

  input.endFrame = function () {
    input.pressed.clear();
    input.clicks.length = 0;
  };

  return input;
}
