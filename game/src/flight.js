// flight.js — Terbang antar planet: kapal melaju melewati hujan asteroid.
// Pemain menggeser kapal kiri-kanan; tabrakan mengurangi hull, BBM terus
// berkurang. Sampai bila progres penuh; hancur bila BBM habis atau hull 0.
// Kristal BELUM DIAMANKAN hanya hilang bila hancur — penanganannya ada di
// main.js lewat loseUnsecured(). Semua komentar Bahasa Indonesia.

import { FLIGHT_SECONDS, FUEL_PER_DISTANCE, ASTEROID_DAMAGE } from './config.js';

// Kecepatan kapal menyamping (piksel/detik) saat digeser pemain.
export const SHIP_SPEED = 420;
// Laju muncul asteroid dasar (per detik) di jarak 1; naik dengan jarak.
export const ASTEROID_BASE_RATE = 0.9;
// Tambahan laju asteroid per satuan jarak planet.
export const ASTEROID_RATE_PER_DISTANCE = 0.25;
// Kecepatan jatuh asteroid (piksel/detik), dasar + naik dengan jarak.
export const ASTEROID_BASE_SPEED = 160;
export const ASTEROID_SPEED_PER_DISTANCE = 22;

// Mulai satu penerbangan. direction: 'out' (markas -> planet) atau
// 'home' (planet -> markas). Mengembalikan objek flight.
export function startFlight(state, planet, direction) {
  const dir = direction === 'home' ? 'home' : 'out';
  return {
    planet,
    direction: dir,
    // Progres 0..1; penuh setelah FLIGHT_SECONDS detik.
    progress: 0,
    // Posisi kapal (x saja yang bergerak; y tetap di bawah layar).
    // shipY = 520 agar sama dengan kapalY yang digambar render.js.
    shipX: 640,
    shipY: 520,
    asteroids: [], // {x, y, r, speed, rot, rotSpeed}
    spawnT: 0.5, // pewaktu muncul asteroid berikutnya
    damaged: false, // true bila kapal sempat tertabrak di penerbangan ini
    shake: 0, // sisa waktu getar layar
    // BBM yang harus habis selama satu arah ini (konsisten dengan
    // fuelNeeded di world.js: jarak * 10 per arah).
    fuelBurn: (planet.distance * FUEL_PER_DISTANCE) / FLIGHT_SECONDS,
    time: 0,
  };
}

// Lanjutkan penerbangan satu frame. input = {x} arah gerak -1..1 (dari
// keyboard atau joystick). fx (opsional) = { sfx } untuk bunyi tabrakan.
// Mengembalikan 'arrived' bila sampai, 'crashed' bila BBM habis / hull 0,
// atau 'flying' bila masih di perjalanan.
export function updateFlight(dt, flight, state, input, fx) {
  flight.time += dt;
  flight.progress += dt / FLIGHT_SECONDS;
  if (flight.shake > 0) flight.shake -= dt;

  // Geser kapal kiri-kanan, dijepit di dalam layar.
  const dir = (input && typeof input.x === 'number' ? input.x : 0);
  flight.shipX += dir * SHIP_SPEED * dt;
  if (flight.shipX < 50) flight.shipX = 50;
  if (flight.shipX > 1230) flight.shipX = 1230;

  // BBM berkurang perlahan selama terbang.
  state.fuel -= flight.fuelBurn * dt;
  if (state.fuel < 0) state.fuel = 0;

  // Munculkan asteroid dari atas; makin jauh planet, makin banyak & cepat.
  flight.spawnT -= dt;
  const rate = ASTEROID_BASE_RATE + ASTEROID_RATE_PER_DISTANCE * flight.planet.distance;
  if (flight.spawnT <= 0) {
    flight.spawnT = 1 / rate;
    const speed = ASTEROID_BASE_SPEED + ASTEROID_SPEED_PER_DISTANCE * flight.planet.distance;
    // Jangan jatuhkan asteroid tepat di atas kapal — beri celah menghindar.
    let ax = 40 + Math.random() * 1200;
    if (Math.abs(ax - flight.shipX) < 70) ax = Math.min(1230, Math.max(40, ax + 160));
    flight.asteroids.push({
      x: ax,
      y: -50,
      r: 22 + Math.random() * 22,
      speed: speed * (0.8 + Math.random() * 0.4),
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 2,
    });
  }

  // Gerakkan asteroid dan cek tabrakan dengan kapal.
  for (let i = flight.asteroids.length - 1; i >= 0; i--) {
    const a = flight.asteroids[i];
    a.y += a.speed * dt;
    a.rot += a.rotSpeed * dt;
    if (a.y > 780) {
      flight.asteroids.splice(i, 1);
      continue;
    }
    const dx = a.x - flight.shipX;
    const dy = a.y - flight.shipY;
    const hitR = a.r + 26; // 26 = radius tabrakan kapal
    if (dx * dx + dy * dy < hitR * hitR) {
      flight.asteroids.splice(i, 1);
      state.hull -= ASTEROID_DAMAGE;
      flight.damaged = true;
      flight.shake = 0.25;
      if (fx && typeof fx.sfx === 'function') fx.sfx('hit');
    }
  }

  if (state.hull <= 0) {
    state.hull = 0;
    return 'crashed';
  }
  if (state.fuel <= 0 && flight.progress < 1) {
    return 'crashed';
  }
  if (flight.progress >= 1) {
    flight.progress = 1;
    return 'arrived';
  }
  return 'flying';
}

// Apakah penerbangan ini selesai tanpa kerusakan sama sekali?
export function flightWasClean(flight) {
  return !flight.damaged;
}
