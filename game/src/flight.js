// ============================================================================
// JELAJAH RADAR v4 — flight.js
// Fisika terbang pesawat Astra-V: thrust / rotate / boost / updateShip.
// Sesuai v4-design.md §5. Sudut 0 = menghadap ATAS (-Y), searah jarum jam.
// Gambar pesawat (ship.jpg) menghadap ke atas, jadi rotate(angle) langsung pas.
// ============================================================================
"use strict";

// DORONG: percepatan ke arah hadap pesawat. Mengembalikan true bila mesin nyala.
function thrust(ship, dt, boosting) {
  var accel = JR_CONFIG.THRUST_ACCEL;
  var ax = Math.sin(ship.angle) * accel;
  var ay = -Math.cos(ship.angle) * accel;
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  ship.thrusting = true;
  return true;
}

// Rotasi pesawat. dir: -1 = kiri (berlawanan jarum jam), +1 = kanan.
function rotate(ship, dir, dt) {
  var rad = (JR_CONFIG.ROT_SPEED * Math.PI) / 180;
  ship.angle += dir * rad * dt;
  // Normalisasi ke [-PI, PI]
  if (ship.angle > Math.PI) ship.angle -= 2 * Math.PI;
  if (ship.angle < -Math.PI) ship.angle += 2 * Math.PI;
}

// BOOST: kecepatan maks x1,7 + konsumsi energi x2,5 (diatur di updateShip).
// Mengembalikan pengali kecepatan maks saat ini.
function boost(ship, boosting) {
  return boosting ? JR_CONFIG.BOOST_MULT : 1;
}

// Update penuh pesawat per frame: input -> percepatan -> drag -> batas
// kecepatan -> gerak -> pantul tepi sektor -> konsumsi energi.
function updateShip(dt) {
  var ship = G.ship;
  var st = G.state;
  var cfg = JR_CONFIG;
  var boosting = input.boost && st.energy > 0;

  ship.thrusting = false;
  ship.boosting = boosting;

  // --- Rotasi dari keyboard / joystick ---
  var rotDir = 0;
  if (input.left) rotDir -= 1;
  if (input.right) rotDir += 1;
  if (input.joyActive) rotDir += input.joyX; // joystick: miring = rotasi
  if (rotDir !== 0) rotate(ship, rotDir, dt);

  // --- Thrust dari keyboard / tombol DORONG (joystick tidak lagi memberi thrust, §2) ---
  // REM menang atas DORONG: saat rem aktif, thrust() tidak dipanggil sama sekali.
  var wantThrust = input.thrust || input.boost;
  if (wantThrust && st.energy > 0 && !input.brake) {
    thrust(ship, dt, boosting);
  }

  // --- Drag / inersia: meluncur pelan lalu berhenti saat tidak thrust ---
  // REM: drag kuat menggantikan drag biasa (bukan ditambah); tidak menghabiskan
  // energi dan tidak menyalakan api thruster (ship.thrusting tetap false).
  var dragK = 1;
  if (!ship.thrusting) {
    dragK = Math.max(0, 1 - (input.brake ? cfg.BRAKE_DRAG : cfg.DRAG) * dt);
  }
  ship.vx *= dragK;
  ship.vy *= dragK;

  // --- REM: jepit ke 0 supaya tidak merangkak pelan selamanya ---
  if (input.brake) {
    var spBrake = Math.hypot(ship.vx, ship.vy);
    if (spBrake < cfg.BRAKE_STOP_SPEED) {
      ship.vx = 0;
      ship.vy = 0;
    }
  }

  // --- Batas kecepatan (normal / BOOST) ---
  var maxV = cfg.MAX_SPEED * boost(ship, boosting);
  var sp = Math.hypot(ship.vx, ship.vy);
  if (sp > maxV) {
    ship.vx = (ship.vx / sp) * maxV;
    ship.vy = (ship.vy / sp) * maxV;
  }

  // --- Gerak ---
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // --- Konsumsi energi ---
  if (ship.thrusting) {
    st.energy -= (boosting ? cfg.ENERGY_BOOST : cfg.ENERGY_THRUST) * dt;
  } else {
    st.energy -= cfg.ENERGY_IDLE * dt;
  }
  if (st.energy < 0) st.energy = 0;

  // --- Tepi sektor: pantul lembut, tanpa damage ---
  clampToSector(ship);

  // --- Invulnerability timer ---
  if (ship.invuln > 0) ship.invuln -= dt;

  // --- Jejak partikel api thruster (efek visual saja) ---
  if (ship.thrusting && G.particles.length < 120) {
    var bx = ship.x - Math.sin(ship.angle) * 26;
    var by = ship.y + Math.cos(ship.angle) * 26;
    G.particles.push({
      x: bx + (G.rng() - 0.5) * 10,
      y: by + (G.rng() - 0.5) * 10,
      vx: -Math.sin(ship.angle) * 60 + (G.rng() - 0.5) * 40,
      vy: Math.cos(ship.angle) * 60 + (G.rng() - 0.5) * 40,
      life: 0.35,
      maxLife: 0.35,
      size: boosting ? 7 : 5,
      color: boosting ? "#7fd4ff" : "#4da6ff",
    });
  }
}

// Pantulan tepi sektor: posisi dijepit, komponen kecepatan dibalik x0,8.
function clampToSector(ship) {
  var cfg = JR_CONFIG;
  var r = ship.radius;
  if (ship.x < r) { ship.x = r; ship.vx = Math.abs(ship.vx) * cfg.EDGE_BOUNCE; }
  if (ship.x > cfg.WORLD_W - r) { ship.x = cfg.WORLD_W - r; ship.vx = -Math.abs(ship.vx) * cfg.EDGE_BOUNCE; }
  if (ship.y < r) { ship.y = r; ship.vy = Math.abs(ship.vy) * cfg.EDGE_BOUNCE; }
  if (ship.y > cfg.WORLD_H - r) { ship.y = cfg.WORLD_H - r; ship.vy = -Math.abs(ship.vy) * cfg.EDGE_BOUNCE; }
}
