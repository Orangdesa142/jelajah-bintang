// input.js — Keyboard, mouse, dan sentuh.
// Satu objek input mengumpulkan semua masukan: tombol keyboard yang
// ditekan, klik mouse, joystick virtual di layar sentuh, dan tombol
// aksi. Koordinat klik selalu dikonversi ke koordinat logis 1280x720.

import { VIEW_W, VIEW_H } from './config.js';

// Buat objek input baru dan pasang semua listener ke canvas.
export function createInput(canvas) {
  const input = {
    keys: new Set(),      // kode tombol yang sedang ditekan
    joy: { x: 0, y: 0, active: false, id: null, sx: 0, sy: 0, ox: 0, oy: 0, t0: 0 },
    actionHeld: false,    // tombol aksi (sentuh) sedang ditahan
    touchMode: false,     // true setelah sentuhan pertama
    clicks: [],           // klik/ketukan frame ini {x, y} (koordinat logis)
    pressed: new Set(),   // tombol yang baru ditekan frame ini
  };

  // Konversi clientX/clientY ke koordinat logis kanvas.
  function keLogis(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  // --- Keyboard ---
  const tombolDicegah = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  window.addEventListener('keydown', (e) => {
    if (tombolDicegah.includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
  });
  // Bila jendela kehilangan fokus, bersihkan semua masukan.
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.pressed.clear();
    input.joy.active = false;
    input.joy.id = null;
    input.joy.x = 0;
    input.joy.y = 0;
    input.actionHeld = false;
  });

  // --- Mouse ---
  canvas.addEventListener('mousedown', (e) => {
    const p = keLogis(e.clientX, e.clientY);
    input.clicks.push(p);
  });

  // --- Sentuh ---
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    input.touchMode = true;
    for (const t of e.changedTouches) {
      const p = keLogis(t.clientX, t.clientY);
      // Sentuhan di SETENGAH KIRI dan belum ada joystick aktif:
      // mulai joystick virtual di titik itu.
      if (p.x < 640 && !input.joy.active) {
        input.joy.active = true;
        input.joy.id = t.identifier;
        input.joy.sx = p.x;
        input.joy.sy = p.y;
        input.joy.ox = p.x;
        input.joy.oy = p.y;
        input.joy.x = 0;
        input.joy.y = 0;
        input.joy.t0 = Date.now();
      } else {
        // Sentuhan lain: tahan aksi + catat klik.
        input.actionHeld = true;
        input.clicks.push(p);
      }
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (input.joy.active && t.identifier === input.joy.id) {
        const p = keLogis(t.clientX, t.clientY);
        // Simpan posisi terakhir untuk membedakan ketukan vs geseran.
        input.joy.ox = p.x;
        input.joy.oy = p.y;
        // Arah = selisih dari titik awal / 60, dibatasi panjang maks 1.
        let dx = (p.x - input.joy.sx) / 60;
        let dy = (p.y - input.joy.sy) / 60;
        const panjang = Math.sqrt(dx * dx + dy * dy);
        if (panjang > 1) {
          dx /= panjang;
          dy /= panjang;
        }
        input.joy.x = dx;
        input.joy.y = dy;
      }
    }
  }, { passive: false });

  function akhiriSentuhan(e) {
    for (const t of e.changedTouches) {
      if (input.joy.active && t.identifier === input.joy.id) {
        // Ketukan: gerakan < 14 px dan durasi < 500 ms -> klik di titik awal.
        const gerak = Math.sqrt(
          Math.pow(input.joy.ox - input.joy.sx, 2) +
          Math.pow(input.joy.oy - input.joy.sy, 2),
        );
        // Posisi lepas bisa jadi titik ketukan; pakai posisi terakhir
        // yang tercatat lewat touchmove bila ada, kalau tidak titik awal.
        const durasi = Date.now() - input.joy.t0;
        if (gerak < 14 && durasi < 500) {
          input.clicks.push({ x: input.joy.sx, y: input.joy.sy });
        }
        input.joy.active = false;
        input.joy.id = null;
        input.joy.x = 0;
        input.joy.y = 0;
      }
    }
    input.actionHeld = false;
  }
  canvas.addEventListener('touchend', akhiriSentuhan);
  canvas.addEventListener('touchcancel', akhiriSentuhan);

  // Metode supaya main.js bisa memanggil input.moveVector() dkk.
  // (Fungsi mandirinya tetap diekspor untuk modul lain.)
  input.moveVector = () => moveVector(input);
  input.actionDown = () => actionDown(input);
  input.consumePressed = (kode) => consumePressed(input, kode);
  input.endFrame = () => endFrame(input);

  return input;
}

// Vektor gerak gabungan keyboard (WASD/panah) + joystick,
// dinormalisasi bila panjang > 1. Kembalikan {x, y} masing-masing -1..1.
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) y += 1;
  if (input.joy.active) {
    x += input.joy.x;
    y += input.joy.y;
  }
  const panjang = Math.sqrt(x * x + y * y);
  if (panjang > 1) {
    x /= panjang;
    y /= panjang;
  }
  return { x, y };
}

// True bila tombol aksi sedang ditekan/ditahan (E atau sentuh).
export function actionDown(input) {
  return input.keys.has('KeyE') || input.actionHeld;
}

// True sekali bila kode ada di pressed (lalu hapus dari pressed).
export function consumePressed(input, kode) {
  if (input.pressed.has(kode)) {
    input.pressed.delete(kode);
    return true;
  }
  return false;
}

// Kosongkan pressed dan clicks di akhir frame.
export function endFrame(input) {
  input.pressed.clear();
  input.clicks.length = 0;
}
