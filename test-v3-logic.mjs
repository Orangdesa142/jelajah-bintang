// Tes modul logika Jelajah Bintang v3 (Node, deterministik, tanpa browser).
// Menjalankan: node test-v3-logic.mjs  (dari ~/workspace/space-game/repo)
import { newGame, secureAll, loseUnsecured, addMedal } from './game/src/state.js';
import { buildWorld, scanPlanet, canReach, fuelRange } from './game/src/world.js';
import { startMining, updateMining, nearestRock } from './game/src/mining.js';
import { startFlight, updateFlight, flightWasClean } from './game/src/flight.js';
import { checkMissions, missionProgress } from './game/src/missions.js';
import { PLANETS } from './game/src/config.js';

const hasil = { lolos: [], gagal: [] };
function ok(nama, cond, info = '') {
  if (cond) { hasil.lolos.push(nama); console.log(`  ✓ ${nama}${info ? ' — ' + info : ''}`); }
  else { hasil.gagal.push(nama); console.log(`  ✗ GAGAL: ${nama}${info ? ' — ' + info : ''}`); }
}
const fx = { sfx: () => {}, toast: () => {} };

// --- 1. scanPlanet: pindai pertama menemukan Pyro, biaya 60 ---
console.log('\n== LOGIC 1: scan ==');
{
  const s = newGame();
  const r = scanPlanet(s);
  ok('pindai pertama menemukan Pyro', r.ok && r.planet.id === 'pyro', r.ok ? r.planet.name : r.reason);
  ok('biaya pindai 60 (100->40)', s.credits === 40, 'credits=' + s.credits);
  ok('stats.scans = 1', s.stats.scans === 1);
}

// --- 2. buildWorld: Nexa selalu punya Inti Bintang ---
console.log('\n== LOGIC 2: buildWorld Nexa ==');
{
  const s = newGame();
  s.currentPlanet = 'nexa';
  let punyaInti = 0;
  for (let i = 0; i < 50; i++) {
    const w = buildWorld(s);
    if (w.rocks.some((r) => r.tier === 4)) punyaInti++;
    ok('world Nexa punya planet nexa', w.planet.id === 'nexa');
    if (i > 0) break; // cukup 1x untuk planet; loop untuk jaminan tier 4
  }
  // Ulang 50x untuk jaminan tier 4 (loop di atas hanya 1x karena break).
  let n = 0;
  for (let i = 0; i < 50; i++) { const w = buildWorld(s); if (w.rocks.some((r) => r.tier === 4)) n++; }
  ok('Nexa selalu punya Inti Bintang (50/50)', n === 50, n + '/50');
  const w = buildWorld(s);
  ok('batu punya x,y,tier,mined', w.rocks.every((r) => typeof r.x === 'number' && typeof r.y === 'number' && typeof r.tier === 'number' && r.mined === false));
  ok('jumlah batu 5..8', w.rocks.length >= 5 && w.rocks.length <= 8, String(w.rocks.length));
}

// --- 3. mining: start + update sampai done, unsecured naik ---
console.log('\n== LOGIC 3: mining ==');
{
  const s = newGame();
  s.currentPlanet = 'verdia';
  const w = buildWorld(s);
  const rock = w.rocks[0];
  const miner = startMining(s, w, rock);
  ok('startMining mengembalikan miner', !!miner && miner.rock === rock);
  ok('durasi tier 0 = 1.2s', miner.duration === 1.2, String(miner.duration));
  let res = null, langkah = 0;
  while (res !== 'done' && langkah < 500) { res = updateMining(1 / 60, miner, s, w, fx); langkah++; }
  ok('mining selesai (done)', res === 'done', 'langkah=' + langkah);
  ok('unsecured[tier] naik 1', s.unsecured[rock.tier] === 1, JSON.stringify(s.unsecured));
  ok('stats.mined = 1', s.stats.mined === 1);
  ok('batu ditandai mined', rock.mined === true);
  // nearestRock melewati batu yang sudah ditambang.
  const dekat = nearestRock(w, rock.x, rock.y);
  ok('nearestRock melewati batu mined', dekat !== rock);
}

// --- 4. flight: terbang sampai, BBM berkurang, asteroid merusak hull ---
console.log('\n== LOGIC 4: flight ==');
{
  const s = newGame();
  s.fuel = 100; s.hull = 100;
  const planet = PLANETS.find((p) => p.id === 'pyro'); // jarak 2
  const f = startFlight(s, planet, 'out');
  ok('startFlight: fuelBurn = 20/6', Math.abs(f.fuelBurn - 20 / 6) < 0.001, String(f.fuelBurn));
  let res = null, langkah = 0;
  const input = { x: 0 };
  while (res !== 'arrived' && res !== 'crashed' && langkah < 1000) { res = updateFlight(1 / 60, f, s, input, fx); langkah++; }
  ok('flight tiba (arrived) ~6 detik', res === 'arrived', res + ' langkah=' + langkah);
  ok('BBM berkurang 20 (100->80)', Math.abs(s.fuel - 80) < 0.5, 'fuel=' + s.fuel.toFixed(2));
  ok('flight bersih bila tidak kena asteroid (atau rusak bila kena)', typeof f.damaged === 'boolean');
  console.log('  (catatan: asteroid acak — damaged=' + f.damaged + ', hull=' + s.hull + ')');
  // Crash: BBM 0 sebelum sampai.
  const s2 = newGame();
  s2.fuel = 1; s2.hull = 100;
  const f2 = startFlight(s2, PLANETS.find((p) => p.id === 'stellara'), 'out'); // jarak 10, butuh 100
  let res2 = null, l2 = 0;
  while (res2 !== 'arrived' && res2 !== 'crashed' && l2 < 1000) { res2 = updateFlight(1 / 60, f2, s2, input, fx); l2++; }
  ok('BBM habis -> crashed', res2 === 'crashed', res2);
  // Crash: hull 0 karena asteroid (paksa hull rendah + tabrakan).
  const s3 = newGame();
  s3.fuel = 100; s3.hull = 5;
  const f3 = startFlight(s3, PLANETS.find((p) => p.id === 'pyro'), 'out');
  f3.asteroids.push({ x: f3.shipX, y: f3.shipY, r: 30, speed: 0, rot: 0, rotSpeed: 0 });
  const res3 = updateFlight(1 / 60, f3, s3, input, fx);
  ok('tabrakan asteroid saat hull 5 -> crashed', res3 === 'crashed', res3 + ' hull=' + s3.hull);
}

// --- 5. secureAll / loseUnsecured ---
console.log('\n== LOGIC 5: kargo ==');
{
  const s = newGame();
  s.unsecured = [3, 2, 0, 0, 1];
  const n = secureAll(s);
  ok('secureAll mengembalikan jumlah (6)', n === 6, String(n));
  ok('secureAll memindahkan ke safe', s.safe[0] === 3 && s.safe[1] === 2 && s.safe[4] === 1);
  ok('secureAll mengosongkan unsecured', s.unsecured.every((v) => v === 0));
  ok('starcoreSecured naik 1', s.stats.starcoreSecured === 1);
  ok('quartzSecured naik 2', s.stats.quartzSecured === 2);
  const s2 = newGame();
  s2.unsecured = [2, 1, 0, 0, 0];
  const hilang = loseUnsecured(s2);
  ok('loseUnsecured {count 3, value 60}', hilang.count === 3 && hilang.value === 60, JSON.stringify(hilang));
  ok('loseUnsecured mengosongkan unsecured', s2.unsecured.every((v) => v === 0));
  ok('lostTotal naik 3', s2.stats.lostTotal === 3);
}

// --- 6. misi + medali ---
console.log('\n== LOGIC 6: misi & medali ==');
{
  const s = newGame();
  s.stats.starcoreSecured = 1;
  const done = checkMissions(s);
  ok('misi utama selesai saat starcoreSecured > 0', s.missions.utama === true);
  ok('medali intibintang dibuka', s.medals.includes('intibintang'));
  ok('checkMissions idempotent (tidak dobel)', checkMissions(s).length === 0);
  const prog = missionProgress(s);
  ok('missionProgress 4 misi sampingan', prog.length === 4);
  ok('missionProgress punya current/target/done', prog.every((m) => typeof m.current === 'number' && typeof m.target === 'number' && typeof m.done === 'boolean'));
  // Pilot Tangguh: damagedReturns > 0.
  const s2 = newGame();
  s2.stats.damagedReturns = 1;
  checkMissions(s2);
  ok('medali Pilot Tangguh dari damagedReturns', s2.medals.includes('tangguh'));
  // Penyelamat Kristal: securedTotal >= 10 & lostTotal == 0.
  const s3 = newGame();
  s3.stats.securedTotal = 10; s3.stats.lostTotal = 0;
  checkMissions(s3);
  ok('medali Penyelamat Kristal', s3.medals.includes('penyelamat'));
  // Terbang Mulus: flightsNoDamage >= 10.
  const s4 = newGame();
  s4.stats.flightsNoDamage = 10;
  const d4 = checkMissions(s4);
  ok('misi Terbang Mulus selesai', !!s4.missions.sampingan['terbang-mulus']);
  // Jual Besi: ironSold >= 20.
  const s5 = newGame();
  s5.stats.ironSold = 20;
  checkMissions(s5);
  ok('misi Jual Besi selesai', !!s5.missions.sampingan['jual-besi']);
}

// --- 7. canReach / fuelRange ---
console.log('\n== LOGIC 7: jangkauan ==');
{
  const s = newGame(); // kapal lv 1, range 2
  ok('kapal lv1 bisa ke Pyro (jarak 2)', canReach(s, PLANETS.find((p) => p.id === 'pyro')));
  ok('kapal lv1 TIDAK bisa ke Kryos (jarak 3)', !canReach(s, PLANETS.find((p) => p.id === 'kryos')));
  s.shipLevel = 5;
  ok('kapal lv5 bisa ke Nexa (jarak 9)', canReach(s, PLANETS.find((p) => p.id === 'nexa')));
  s.fuel = 100;
  ok('fuelRange(100) = 5', fuelRange(s) === 5, String(fuelRange(s)));
}

console.log('\n== RINGKASAN LOGIC ==');
console.log(`LOLOS: ${hasil.lolos.length} | GAGAL: ${hasil.gagal.length}`);
if (hasil.gagal.length) console.log('GAGAL:\n- ' + hasil.gagal.join('\n- '));
process.exit(hasil.gagal.length ? 1 : 0);
