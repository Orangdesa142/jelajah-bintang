// Jelajah Bintang — mode terbang antar planet.
// Roket dikemudikan pemain, asteroid melayang, tabrakan merusak
// hull, BBM terus berkurang. Sampai di tujuan = mendarat.
// Pulang ke markas = kristal BELUM DIAMANKAN jadi AMAN.

import { FLIGHT_SPEED, FLIGHT_FUEL_BURN, ASTEROID_HIT_DAMAGE } from './config.js';
import { makeRng, range, rangeInt } from './random.js';

export const FLIGHT_DIST_PX = 2600; // "jarak" tempuh dalam px dunia terbang

export function createFlight(destPlanet, returning, seed) {
  const rng = makeRng(seed);
  const asteroids = [];
  const n = rangeInt(rng, 9, 13);
  for (let i = 0; i < n; i++) {
    asteroids.push({
      x: range(rng, 500, FLIGHT_DIST_PX - 200),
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
    dest: destPlanet, // planet tujuan (null bila pulang ke markas)
    returning, // true = perjalanan pulang ke Markas Zeta
    x: 80,
    y: 360,
    vx: 0,
    vy: 0,
    progress: 0, // 0..1
    asteroids,
    done: false,
    failed: false, // hull 0 atau BBM habis
    failReason: '',
    shake: 0,
    trail: [],
  };
}

// ax, ay: arah input -1..1. Kembalikan kejadian ('hit' | 'arrive' | 'fail' | null).
export function updateFlight(flight, dt, ax, ay, state, onEvent) {
  const accel = 900;
  flight.vx += ax * accel * dt;
  flight.vy += ay * accel * dt;
  // Dorong maju terus supaya perjalanan selesai, tapi pemain yang mengatur arah.
  flight.vx += 260 * dt;
  flight.vx *= Math.max(0, 1 - 1.4 * dt);
  flight.vy *= Math.max(0, 1 - 1.4 * dt);
  const maxV = FLIGHT_SPEED;
  const sp = Math.hypot(flight.vx, flight.vy);
  if (sp > maxV) {
    flight.vx = (flight.vx / sp) * maxV;
    flight.vy = (flight.vy / sp) * maxV;
  }
  flight.x += flight.vx * dt;
  flight.y += flight.vy * dt;
  if (flight.y < 60) flight.y = 60;
  if (flight.y > 660) flight.y = 660;
  flight.x = Math.max(40, flight.x);

  // Jejak api roket.
  flight.trail.push({ x: flight.x - 34, y: flight.y, life: 0.35 });
  if (flight.trail.length > 26) flight.trail.shift();
  for (const t of flight.trail) t.life -= dt;

  // BBM berkurang selama terbang.
  state.fuel = Math.max(0, state.fuel - FLIGHT_FUEL_BURN * dt);
  if (state.fuel <= 0 && !flight.done) {
    flight.done = true;
    flight.failed = true;
    flight.failReason = 'BBM habis di tengah jalan!';
    if (onEvent) onEvent('fail');
    return 'fail';
  }

  // Asteroid bergerak + tabrakan.
  for (const a of flight.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.y < 50 || a.y > 670) a.vy *= -1;
    if (a.hit) continue;
    const dx = a.x - flight.x;
    const dy = a.y - flight.y;
    if (dx * dx + dy * dy < (a.r + 22) * (a.r + 22)) {
      a.hit = true;
      state.hull = Math.max(0, state.hull - ASTEROID_HIT_DAMAGE);
      flight.shake = 0.45;
      if (onEvent) onEvent('hit');
      if (state.hull <= 0) {
        flight.done = true;
        flight.failed = true;
        flight.failReason = 'Kapal rusak parah oleh asteroid!';
        if (onEvent) onEvent('fail');
        return 'fail';
      }
    }
  }

  flight.progress = Math.min(1, flight.x / FLIGHT_DIST_PX);
  if (flight.x >= FLIGHT_DIST_PX && !flight.done) {
    flight.done = true;
    if (onEvent) onEvent('arrive');
    return 'arrive';
  }
  return null;
}
