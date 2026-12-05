// flight.js — Mode terbang + asteroid.
// Roket melaju dari markas (x=80) ke planet tujuan (x=2600) atau
// sebaliknya saat pulang. Pemain mengarahkan roket, menghindari
// asteroid, dan menjaga BBM serta hull tetap hidup.

import { FLIGHT_DIST_PX, FLIGHT_MAX_SPEED, FLIGHT_FUEL_PER_SEC, ASTEROID_DAMAGE } from './config.js';
import { mulberry32, range, rangeInt } from './random.js';

// Jarak tempuh dunia terbang (px) — dipakai juga render.js.
export { FLIGHT_DIST_PX };

// Buat penerbangan baru. planetTujuan: objek planet (null bila pulang
// ke markas). returning: true bila pulang. seed: angka acak.
export function createFlight(planetTujuan, returning, seed) {
  const rng = mulberry32(seed);
  const jumlah = rangeInt(rng, 9, 13);
  const asteroids = [];
  for (let i = 0; i < jumlah; i += 1) {
    asteroids.push({
      x: range(rng, 500, 2400),
      y: range(rng, 90, 630),
      r: range(rng, 18, 42),
      vx: range(rng, -40, -10),
      vy: range(rng, -25, 25),
      rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.8, 0.8),
      hit: false,
    });
  }
  return {
    x: 80,
    y: 360,
    vx: 0,
    vy: 0,
    progress: 0,
    done: false,
    failed: false,
    failReason: '',
    shake: 0,
    trail: [],
    asteroids,
    dest: planetTujuan,
    returning,
  };
}

// Majukan penerbangan satu frame.
// flight: objek flight; dt: detik; ax/ay: arah input -1..1;
// state: state game (BBM & hull dibaca/ditulis di sini);
// onEvent: dipanggil dengan 'hit', 'fail', atau 'arrive'.
// Kembalikan 'fail' / 'arrive' bila penerbangan berakhir, selain itu null.
export function updateFlight(flight, dt, ax, ay, state, onEvent) {
  // Percepatan dari input + dorongan maju konstan ke arah x.
  flight.vx += ax * 900 * dt + 260 * dt;
  flight.vy += ay * 900 * dt;

  // Redaman kecepatan supaya roket tidak meluncur tanpa kendali.
  const redam = Math.max(0, 1 - 1.4 * dt);
  flight.vx *= redam;
  flight.vy *= redam;

  // Batasi kecepatan maks 340 px/detik.
  const cepat = Math.sqrt(flight.vx * flight.vx + flight.vy * flight.vy);
  if (cepat > FLIGHT_MAX_SPEED) {
    flight.vx = (flight.vx / cepat) * FLIGHT_MAX_SPEED;
    flight.vy = (flight.vy / cepat) * FLIGHT_MAX_SPEED;
  }

  flight.x += flight.vx * dt;
  flight.y += flight.vy * dt;

  // Jaga roket tetap di jalur: y 60..660, x minimal 40.
  if (flight.y < 60) flight.y = 60;
  if (flight.y > 660) flight.y = 660;
  if (flight.x < 40) flight.x = 40;

  // Jejak api: titik di belakang roket, hidup 0,35 detik, maks 26 titik.
  flight.trail.push({ x: flight.x - 34, y: flight.y, life: 0.35, max: 0.35 });
  if (flight.trail.length > 26) flight.trail.shift();
  for (const titik of flight.trail) titik.life -= dt;
  flight.trail = flight.trail.filter((t) => t.life > 0);

  // BBM berkurang 1,6/detik; bila habis, penerbangan gagal.
  state.fuel -= FLIGHT_FUEL_PER_SEC * dt;
  if (state.fuel <= 0) {
    state.fuel = 0;
    flight.done = true;
    flight.failed = true;
    flight.failReason = 'BBM habis di tengah jalan!';
    if (onEvent) onEvent('fail');
    return 'fail';
  }

  // Asteroid bergerak + berputar, memantul di y 50/670. Asteroid yang
  // melayang keluar dari sisi kiri muncul lagi dari kanan supaya
  // rintangan tidak pernah habis di tengah perjalanan.
  for (const ast of flight.asteroids) {
    ast.x += ast.vx * dt;
    ast.y += ast.vy * dt;
    ast.rot += ast.spin * dt;
    if (ast.x < -60) {
      ast.x = 2400 + Math.random() * 100;
      ast.y = 90 + Math.random() * 540;
      ast.hit = false;
    }
    if (ast.y < 50) { ast.y = 50; ast.vy = Math.abs(ast.vy); }
    if (ast.y > 670) { ast.y = 670; ast.vy = -Math.abs(ast.vy); }

    // Tabrakan dengan roket (radius asteroid + 22).
    if (!ast.hit) {
      const dx = ast.x - flight.x;
      const dy = ast.y - flight.y;
      if (Math.sqrt(dx * dx + dy * dy) < ast.r + 22) {
        ast.hit = true;
        state.hull -= ASTEROID_DAMAGE;
        flight.shake = 0.45;
        if (onEvent) onEvent('hit');
        if (state.hull <= 0) {
          state.hull = 0;
          flight.done = true;
          flight.failed = true;
          flight.failReason = 'Kapal rusak parah oleh asteroid!';
          if (onEvent) onEvent('fail');
          return 'fail';
        }
      }
    }
  }

  // Progres perjalanan dan ketibaan.
  flight.progress = Math.min(1, flight.x / FLIGHT_DIST_PX);
  if (flight.x >= FLIGHT_DIST_PX) {
    flight.done = true;
    if (onEvent) onEvent('arrive');
    return 'arrive';
  }
  return null;
}
