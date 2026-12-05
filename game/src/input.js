// ============================================================================
// JELAJAH RADAR v4 — input.js
// Keyboard (WASD/panah + Spasi PING + Shift BOOST + P/Esc jeda) dan sentuh:
// joystick virtual kiri bawah + tombol DORONG (tahan) + tombol PING (tap).
// Semua aksi sentuh edge-triggered dan minimal 56x56 px (§3).
// ============================================================================
"use strict";

// Status input mentah — dibaca flight.js tiap frame.
var input = {
  thrust: false,   // W / panah atas / tombol DORONG
  boost: false,    // Shift (tahan)
  brake: false,    // S / panah bawah / tombol REM (tahan)
  left: false,     // A / panah kiri
  right: false,    // D / panah kanan
  joyActive: false,
  joyX: 0,         // -1..1 (miring = rotasi)
};

var _keys = {};

function initInput() {
  // ---------- Keyboard ----------
  window.addEventListener("keydown", function (e) {
    if (e.repeat) {
      // Cegah scroll / aksi ganda dari key repeat; PING tetap edge-triggered.
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "ArrowDown") e.preventDefault();
      return;
    }
    _keys[e.code] = true;
    syncKeys();
    if (e.code === "Space") {
      e.preventDefault();
      ping(); // edge-triggered: satu tekan = satu PING
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
    }
    if (e.code === "Enter") {
      // Enter di layar judul / hasil = aksi utama.
      if (G.screen === "title") startGame();
      else if (G.screen === "result") nextSector();
      else if (G.screen === "win" || G.screen === "lose") startGame();
    }
  });
  window.addEventListener("keyup", function (e) {
    _keys[e.code] = false;
    syncKeys();
  });
  window.addEventListener("blur", function () {
    _keys = {};
    syncKeys();
    input.thrust = false;
    input.boost = false;
    input.brake = false;
  });

  // ---------- Tombol sentuh DORONG / PING / Jeda ----------
  bindHoldButton("btn-thrust", function (on) { input.thrust = on; });
  bindHoldButton("btn-brake", function (on) { input.brake = on; });
  bindTapButton("btn-ping", function () { ping(); });
  bindTapButton("btn-pause", function () { togglePause(); });
  bindTapButton("btn-mute", function () { toggleMute(); });

  // ---------- Joystick virtual ----------
  var joy = document.getElementById("joystick");
  var knob = document.getElementById("joy-knob");
  var joyId = null;
  if (joy && knob) {
    var joyMove = function (e) {
      var r = joy.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = (e.clientX - cx) / (r.width / 2);
      var dy = (e.clientY - cy) / (r.height / 2);
      var len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      input.joyX = dx;
      input.joyActive = len > 0.25;
      // Jarak geser knob mengikuti ukuran joystick aktual (90/110/140 px):
      // radius joystick dikurangi setengah knob dikurangi 2 px, supaya knob
      // tidak meluber keluar lingkaran di joystick kecil (kolom A: 90 px).
      var maxT = (r.width / 2) - (knob.offsetWidth / 2) - 2;
      knob.style.transform = "translate(" + dx * maxT + "px," + dy * maxT + "px)";
    };
    var joyEnd = function () {
      joyId = null;
      input.joyActive = false;
      input.joyX = 0;
      knob.style.transform = "translate(0px,0px)";
    };
    joy.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      joyId = e.pointerId;
      joy.setPointerCapture(e.pointerId);
      joyMove(e);
    });
    joy.addEventListener("pointermove", function (e) {
      if (e.pointerId === joyId) joyMove(e);
    });
    joy.addEventListener("pointerup", function (e) { if (e.pointerId === joyId) joyEnd(); });
    joy.addEventListener("pointercancel", function (e) { if (e.pointerId === joyId) joyEnd(); });
  }

  // Cegah menu konteks / seleksi saat menahan tombol di HP.
  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest("#touch-controls, #joystick, #hud")) e.preventDefault();
  });
}

function syncKeys() {
  input.thrust = !!(_keys["KeyW"] || _keys["ArrowUp"]);
  input.left = !!(_keys["KeyA"] || _keys["ArrowLeft"]);
  input.right = !!(_keys["KeyD"] || _keys["ArrowRight"]);
  input.boost = !!(_keys["ShiftLeft"] || _keys["ShiftRight"]);
  input.brake = !!(_keys["KeyS"] || _keys["ArrowDown"]);
  // Shift saja tanpa W tetap dihitung boost (dipakai flight.js bersama thrust).
}

// Tombol TAHAN (DORONG): nyala saat pointerdown, mati saat pointerup/leave.
function bindHoldButton(id, fn) {
  var el = document.getElementById(id);
  if (!el) return;
  var on = function (e) { e.preventDefault(); el.classList.add("active"); fn(true); };
  var off = function (e) { if (e) e.preventDefault(); el.classList.remove("active"); fn(false); };
  el.addEventListener("pointerdown", on);
  el.addEventListener("pointerup", off);
  el.addEventListener("pointercancel", off);
  el.addEventListener("pointerleave", off);
  el.addEventListener("lostpointercapture", off);
}

// Tombol TAP (PING, jeda): satu pointerdown = satu aksi (edge-triggered).
function bindTapButton(id, fn) {
  var el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    el.classList.add("active");
    fn();
    setTimeout(function () { el.classList.remove("active"); }, 120);
  });
}
