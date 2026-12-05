// input.js — Keyboard + sentuh untuk Jelajah Bintang v3.
// Keyboard: WASD/panah gerak, E aksi, Esc keluar/kembali, M atlas.
// Sentuh: joystick virtual kiri bawah, tombol AKSI kanan bawah, tap langsung.
// Semua koordinat klik/tap dikonversi ke koordinat logis 1280x720.
// main.js membaca objek `input` tiap frame. Semua komentar Bahasa Indonesia.

import { VIEW_W, VIEW_H } from './config.js';

// Objek input yang dibaca main.js tiap frame:
// x, y = arah gerak -1..1 (keyboard atau joystick)
// action = true hanya pada frame tombol aksi ditekan (edge)
// actionHeld = true selama tombol aksi ditahan (untuk menambang)
// tapX, tapY, tapped = tap terakhir (koordinat logis) + flag sekali pakai
export const input = {
  x: 0,
  y: 0,
  action: false,
  actionHeld: false,
  tapX: 0,
  tapY: 0,
  tapped: false,
  escape: false,
  atlas: false,
};

// Tombol keyboard yang sedang ditekan.
const keys = new Set();

// Apakah perangkat ini layar sentuh?
export function isTouch() {
  return typeof window !== 'undefined' && 'ontouchstart' in window;
}

// Konversi koordinat layar (clientX/clientY) ke koordinat logis 1280x720
// berdasarkan ukuran canvas yang tampil di layar.
export function toLogical(clientX, clientY, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

// Ambil tap terakhir lalu bersihkan flag-nya (sekali pakai).
// Mengembalikan {x, y} atau null bila tidak ada tap baru.
export function consumeTap() {
  if (!input.tapped) return null;
  input.tapped = false;
  return { x: input.tapX, y: input.tapY };
}

// Perbarui arah gerak dari keyboard + joystick.
function refreshDirection(joystick) {
  let x = 0;
  let y = 0;
  if (keys.has('arrowleft') || keys.has('a')) x -= 1;
  if (keys.has('arrowright') || keys.has('d')) x += 1;
  if (keys.has('arrowup') || keys.has('w')) y -= 1;
  if (keys.has('arrowdown') || keys.has('s')) y += 1;
  if (joystick.active) {
    x += joystick.dx;
    y += joystick.dy;
  }
  // Normalisasi supaya gerak diagonal tidak lebih cepat.
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  input.x = x;
  input.y = y;
}

// Keadaan joystick virtual: posisi dasar + posisi tuas (offset -1..1).
const joystick = {
  active: false,
  id: null,
  baseX: 0, // koordinat logis pusat joystick
  baseY: 0,
  dx: 0,
  dy: 0,
};

// Jari-jari joystick (piksel logis): area sentuh 120px, tuas 48px.
export const JOYSTICK_RADIUS = 60;
export const JOYSTICK_KNOB = 48;
// Tombol AKSI: diameter 96px, pusat di kanan bawah (koordinat logis).
// Diselaraskan dengan gambarKontrolSentuh di render.js (1170, 600, r 48).
export const ACTION_BUTTON = { x: VIEW_W - 110, y: 600, r: 48 };

// Apakah sebuah titik logis berada di dalam joystick?
export function inJoystick(x, y) {
  const dx = x - joystick.baseX;
  const dy = y - joystick.baseY;
  return dx * dx + dy * dy <= JOYSTICK_RADIUS * JOYSTICK_RADIUS;
}

// Apakah sebuah titik logis berada di dalam tombol AKSI?
export function inActionButton(x, y) {
  const dx = x - ACTION_BUTTON.x;
  const dy = y - ACTION_BUTTON.y;
  return dx * dx + dy * dy <= ACTION_BUTTON.r * ACTION_BUTTON.r;
}

// Pasang semua listener ke canvas. Dipanggil sekali dari main.js.
// onAction = callback saat tombol aksi ditekan (edge), bila main.js butuh.
export function bindInput(canvas, onAction) {
  // Posisi awal joystick: kiri bawah layar (selaras render.js: 110, 600).
  joystick.baseX = 110;
  joystick.baseY = 600;

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (k === 'e' && !e.repeat) {
      input.action = true;
      input.actionHeld = true;
      if (typeof onAction === 'function') onAction();
    }
    if (k === 'escape') input.escape = true;
    if (k === 'm' && !e.repeat) input.atlas = true;
    keys.add(k);
    refreshDirection(joystick);
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k);
    if (k === 'e') input.actionHeld = false;
    refreshDirection(joystick);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    input.actionHeld = false;
    joystick.active = false;
    joystick.dx = 0;
    joystick.dy = 0;
    refreshDirection(joystick);
  });

  // Sentuh / mouse: pointer events menangani keduanya.
  canvas.addEventListener('pointerdown', (e) => {
    const p = toLogical(e.clientX, e.clientY, canvas);
    if (inJoystick(p.x, p.y) || (p.x < 260 && p.y > VIEW_H - 260)) {
      joystick.active = true;
      joystick.id = e.pointerId;
      joystick.baseX = p.x < 260 ? p.x : joystick.baseX;
      joystick.baseY = p.y > VIEW_H - 260 ? p.y : joystick.baseY;
    } else if (inActionButton(p.x, p.y)) {
      input.action = true;
      input.actionHeld = true;
      if (typeof onAction === 'function') onAction();
    } else {
      input.tapX = p.x;
      input.tapY = p.y;
      input.tapped = true;
    }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!joystick.active || e.pointerId !== joystick.id) return;
    const p = toLogical(e.clientX, e.clientY, canvas);
    let dx = (p.x - joystick.baseX) / JOYSTICK_RADIUS;
    let dy = (p.y - joystick.baseY) / JOYSTICK_RADIUS;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    joystick.dx = dx;
    joystick.dy = dy;
    refreshDirection(joystick);
  });
  const endPointer = (e) => {
    if (joystick.active && e.pointerId === joystick.id) {
      joystick.active = false;
      joystick.dx = 0;
      joystick.dy = 0;
      joystick.baseX = 110;
      joystick.baseY = 600;
      refreshDirection(joystick);
    }
    // Tombol aksi dilepas di mana saja: anggap aksi selesai ditahan.
    if (input.actionHeld) input.actionHeld = false;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  return input;
}

// Bersihkan flag sekali-pakai di akhir frame (dipanggil main.js tiap frame).
export function endFrame() {
  input.action = false;
  input.escape = false;
  input.atlas = false;
}

// Keadaan joystick saat ini (untuk digambar render.js).
export function joystickState() {
  return {
    active: joystick.active,
    baseX: joystick.baseX,
    baseY: joystick.baseY,
    knobX: joystick.baseX + joystick.dx * JOYSTICK_RADIUS,
    knobY: joystick.baseY + joystick.dy * JOYSTICK_RADIUS,
  };
}
