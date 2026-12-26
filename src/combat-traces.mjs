/**
 * What a fight leaves behind: footprints, bullet and blast marks on bare ground, spent casings, ricochets, gun recoil,
 * chips of whatever was hit, pieces of what blew up and the short fire of a wrecked machine.
 * Presentation only. It reads events and shots already simulated, keeps its history outside the save and never writes to it.
 */
import { groundUnder, terrainAt } from './simulation.mjs';

const MARKS = 180, CASINGS = 40, CASING_LIFE = 6, RICOCHET_LIFE = .16, GRAVITY = 900;
const RIM = { PL01: '#e0b48c', PL02: '#c3d2cc', PL03: '#b9c794', PL04: '#a8a09a', PL05: '#dbe8ec', PL06: '#d8bccb', PL07: '#d8bd84', PL08: '#cfc0a8' };
const noise = n => { const x = Math.sin(n * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };
/** What a round lifts from the ground of each world: colour, number of chips, how high they jump. */
export const GROUND_CHIPS = Object.freeze({ PL01: ['#c08d66', 5, 1], PL02: ['#7f8d86', 6, .7], PL03: ['#6d5a3c', 6, .8], PL04: ['#8f827a', 5, 1.1], PL05: ['#e9f3f6', 7, 1.35], PL06: ['#a98a94', 5, .9], PL07: ['#c9a566', 6, .9], PL08: ['#b9ad98', 5, 1.2] });
const MACHINES = ['vehicle', 'air', 'turret', 'walker'], METAL = '#59625f', CLOTH = '#8b8371', MASONRY = '#a39a88';
const CHIPS = 72, DEBRIS = 48, FIRES = 5, CHIP_LIFE = .5, DEBRIS_LIFE = 7, FIRE_LIFE = 4;
const memory = new WeakMap();

/** Backward travel of the gun along its own axis; the pivot and the simulated muzzle do not move. */
export function gunRecoil(p, walker, options = {}) {
  if (options.hangar || options.reducedMotion || !(p.fireCooldown > 0) || !(walker.fireRate > 0)) return 0;
  const left = Math.min(1, p.fireCooldown / walker.fireRate);
  return Math.min(9, 4 + walker.legs) * left * left;
}

/** How much of the muzzle flash is left. Another gun keeps the same seven hundredths of a second, whatever its rate. */
export function muzzleFlash(p, walker) {
  if (!walker.gun) return p.fireCooldown > .1 ? 1 : 0;
  return p.fireCooldown > 0 && walker.gun.kind !== 'flame' ? Math.min(1, 1 - (walker.fireRate - p.fireCooldown) / .07) : 0;
}

/** Loaded share of the magazine. While reloading it shows elapsed time, never rounds that do not exist yet. */
export function magazineGauge(p, legs) {
  if (p.reloadTime > 0) return { reloading: true, share: Math.max(0, Math.min(1, 1 - p.reloadTime / (legs === 4 ? 2.2 : 1.8))) };
  return { reloading: false, share: p.maxAmmo ? p.ammo / p.maxAmmo : 0 };
}

const push = (list, item, max) => { list.push(item); if (list.length > max) list.shift(); };

export function observeTraces(s) {
  let m = memory.get(s);
  if (!m) {
    m = { last: s.eventId, marks: [], casings: [], ricochets: [], chips: [], debris: [], fires: [], shots: new Map(), serial: 0 };
    memory.set(s, m);
  }
  const mark = (kind, x, y, size, reach) => {
    if (Math.abs(y - groundUnder(s, x)) > reach) return; // Bridges, roots and wagons carry no ground mark.
    push(m.marks, { kind, x, size, seed: ++m.serial }, MARKS);
  };
  const chip = (x, y, [color, count, jump], back = 0) => { for (let i = 0; i < count; i++) { const n = ++m.serial; push(m.chips, { x, y, at: s.elapsed, id: n, color, size: 2 + noise(n) * 3, vx: (noise(n + 2) - .5) * 190 + back, vy: -(70 + noise(n + 4) * 170) * jump }, CHIPS); } };
  const wreck = (x, y) => {
    const machine = s.enemies.find(e => e.dead && MACHINES.includes(e.kind) && Math.abs(e.x - x) < 6 && Math.abs(e.y - y) < 60), [soil] = GROUND_CHIPS[s.planetId] || GROUND_CHIPS.PL01;
    for (let i = 0; i < (machine ? 10 : 6); i++) { const n = ++m.serial; push(m.debris, { x, y: Math.min(y, groundUnder(s, x) - 12), at: s.elapsed, id: n, color: machine && i % 3 ? METAL : soil, size: machine && i % 3 ? 4 + noise(n) * 8 : 2 + noise(n) * 4, vx: (noise(n + 2) - .5) * 430, vy: -150 - noise(n + 4) * 260 }, DEBRIS); }
    if (machine) push(m.fires, { x, at: s.elapsed, seed: m.serial, w: Math.min(46, machine.w * .32) }, FIRES);
  };
  for (const e of s.events) {
    if (e.id <= m.last) continue;
    if (e.type === 'step') mark('foot', e.x, e.y, s.walker.legs === 6 ? 25 : s.walker.legs === 4 ? 28 : 31, 4);
    else if (e.type === 'explosion' && e.x !== undefined) { mark('blast', e.x, e.y, 58, 90); wreck(e.x, e.y); }
    else if (e.type === 'shot') {
      const px = s.player.x + 9, py = s.player.y + 8, angle = Math.atan2(e.y - py, e.x - px), side = Math.cos(angle) < 0 ? 1 : -1;
      push(m.casings, { x: px + Math.cos(angle) * 22, y: py + Math.sin(angle) * 22 - 8, at: e.time, id: e.id,
        vx: side * (70 + noise(e.id) * 80), vy: -190 - noise(e.id + 7) * 110 }, CASINGS);
    }
  }
  m.last = s.eventId;
  const live = new Map(s.projectiles.map(shot => [shot.id, shot]));
  for (const [id, shot] of m.shots) {
    if (live.has(id) || shot.type !== 'bullet') continue;
    const back = -Math.sign(shot.vx) * 60;
    if (shot.y > groundUnder(s, shot.x)) { mark('bullet', shot.x, groundUnder(s, shot.x), 9, 1); chip(shot.x, groundUnder(s, shot.x) - 2, GROUND_CHIPS[s.planetId] || GROUND_CHIPS.PL01, back); continue; }
    const struck = s.enemies.find(e => e.active && Math.abs(shot.x - e.x) < e.w / 2 + 24 && Math.abs(shot.y - e.y) < e.h / 2 + 24);
    if (!struck) { if (shot.life > .1 && shot.x > 0 && shot.x < s.mission.length && Math.hypot(shot.x - s.player.x, shot.y - s.player.y) > s.player.width) chip(shot.x, shot.y, [MASONRY, 4, .7], back); }
    else if (!MACHINES.includes(struck.kind)) { if (struck.type !== 'fauna') chip(shot.x, shot.y, [CLOTH, 3, .5], back); }
    else push(m.ricochets, { x: shot.x, y: shot.y, at: s.elapsed, angle: Math.atan2(-Math.abs(shot.vy) - 260, -shot.vx * .5) + (noise(m.last + shot.x) - .5) }, 12);
  }
  m.shots = live;
  m.casings = m.casings.filter(k => s.elapsed - k.at < CASING_LIFE);
  m.ricochets = m.ricochets.filter(k => s.elapsed - k.at < RICOCHET_LIFE);
  m.chips = m.chips.filter(k => s.elapsed - k.at < CHIP_LIFE); m.debris = m.debris.filter(k => s.elapsed - k.at < DEBRIS_LIFE); m.fires = m.fires.filter(k => s.elapsed - k.at < FIRE_LIFE);
  return m;
}

/** Position of a casing at simulated time: ballistic, then at rest on the ground it meets. */
export function casingAt(k, elapsed, planetId, ground = x => terrainAt(x, planetId)) {
  const t = Math.max(0, elapsed - k.at), x = k.x + k.vx * t, y = k.y + k.vy * t + GRAVITY * t * t / 2, floor = ground(x) - 2;
  if (y < floor) return { x, y, angle: t * (9 + noise(k.id) * 9), rest: false };
  let low = -k.vy / GRAVITY, high = 4; // Independent of the current time, so the casing never creeps once at rest.
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (k.y + k.vy * mid + GRAVITY * mid * mid / 2 < ground(k.x + k.vx * mid) - 2) low = mid; else high = mid;
  }
  const restX = k.x + k.vx * high;
  return { x: restX, y: ground(restX) - 2, angle: noise(k.id + 3) * .5 - .25, rest: true };
}

/** A piece at rest keeps its place: its landing is worked out once. */
function resting(k, s, ground) { if (k.rest) return k.rest; const at = casingAt(k, s.elapsed, s.planetId, ground); if (at.rest) k.rest = at; return at; }

export function drawGroundTraces(c, s, cameraX, width) {
  const m = observeTraces(s), count = m.marks.length;
  m.marks.forEach((k, i) => {
    if (k.x < cameraX - 90 || k.x > cameraX + width + 90) return;
    const y = groundUnder(s, k.x), slope = Math.atan2(groundUnder(s, k.x + 14) - groundUnder(s, k.x - 14), 28);
    c.save(); c.translate(k.x, y); c.rotate(slope); c.globalAlpha = Math.min(1, (count - i < MARKS - 30 ? 1 : (i + 1) / 30)) * (k.kind === 'blast' ? .55 : .62);
    c.fillStyle = '#0d0b0a';
    if (k.kind === 'foot') {
      const w = k.size;
      c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.lineTo(w * .78, 6); c.lineTo(-w * .78, 6); c.closePath(); c.fill();
      c.globalAlpha *= .75; c.fillStyle = RIM[s.planetId] || RIM.PL01; // Pushed-up lip on both sides of the sole.
      for (const side of [-1, 1]) { c.beginPath(); c.moveTo(side * w, 0); c.lineTo(side * (w + 4), -3.5); c.lineTo(side * (w + 11), 0); c.closePath(); c.fill(); }
    } else {
      const w = k.size, d = k.kind === 'blast' ? 11 : 4;
      c.beginPath(); c.moveTo(-w, 0);
      for (let j = 1; j < 8; j++) c.lineTo(-w + w * j / 4, d * Math.sin(Math.PI * j / 8) * (.7 + noise(k.seed * 9 + j) * .5));
      c.lineTo(w, 0); c.closePath(); c.fill();
      if (k.kind === 'blast') { c.globalAlpha *= .5; for (let j = 0; j < 7; j++) { const x = (noise(k.seed + j * 5) - .5) * w * 2.3; c.fillRect(x, -2 - noise(k.seed + j) * 2, 4 + noise(j + k.seed * 3) * 5, 3); } }
    }
    c.restore();
  });
}

export function drawAirTraces(c, s, options = {}) {
  const m = memory.get(s);
  if (!m || options.reducedMotion) return;
  const ground = x => groundUnder(s, x);
  for (const k of m.debris) {
    const at = resting(k, s, ground), w = k.size;
    c.save(); c.translate(at.x, at.y); c.rotate(at.angle); c.globalAlpha = Math.min(1, (DEBRIS_LIFE - (s.elapsed - k.at)) / 2); c.fillStyle = k.color;
    c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * .3, -w * (.4 + noise(k.id + 9) * .5)); c.lineTo(w * .8, -w * .3); c.lineTo(w, w * .25); c.lineTo(-w * .2, w * .35); c.closePath(); c.fill(); c.restore();
  }
  for (const k of m.fires) {
    const age = s.elapsed - k.at, force = Math.min(1, age * 4) * Math.min(1, (FIRE_LIFE - age) / 2.5), base = ground(k.x) + 2;
    c.save();
    for (let i = 0; i < 9; i++) { // Uneven tongues, brighter at the root; no hazard is simulated here.
      const n = noise(k.seed + i), x = k.x + (i - 4 + n - .5) * k.w / 6, h = (9 + n * n * 30) * force * (.72 + .28 * Math.sin(s.elapsed * (6 + n * 7) + i * 2.4)), sway = Math.sin(s.elapsed * 4 + i * 1.7) * 5 * n, w = 3 + n * 5;
      for (const [color, size, alpha] of [['#c65a26', 1, .6], ['#ffc873', .5, .8]]) { const W = w * size, H = h * size; c.globalAlpha = alpha * force; c.fillStyle = color; c.beginPath(); c.moveTo(x - W, base); c.quadraticCurveTo(x - W * 1.1, base - H * .45, x + sway * size, base - H); c.quadraticCurveTo(x + W * 1.1, base - H * .4, x + W, base); c.closePath(); c.fill(); }
    }
    c.restore();
  }
  for (const k of m.chips) {
    const age = s.elapsed - k.at, y = Math.min(ground(k.x + k.vx * age), k.y + k.vy * age + GRAVITY * age * age / 2);
    c.save(); c.globalAlpha = 1 - age / CHIP_LIFE; c.fillStyle = k.color; c.fillRect(k.x + k.vx * age - k.size / 2, y - k.size / 2, k.size, k.size); c.restore();
  }
  for (const k of m.casings) {
    const at = resting(k, s, ground);
    c.save(); c.translate(at.x, at.y); c.rotate(at.angle); c.globalAlpha = Math.min(1, (CASING_LIFE - (s.elapsed - k.at)) / 1.5);
    c.fillStyle = '#6d4c24'; c.fillRect(-6, -2.5, 12, 5); c.fillStyle = '#d9ae62'; c.fillRect(-6, -2.5, 10, 2.4);
    c.restore();
  }
  for (const k of m.ricochets) {
    const t = (s.elapsed - k.at) / RICOCHET_LIFE, from = 90 * t, dx = Math.cos(k.angle), dy = Math.sin(k.angle);
    c.save(); c.globalAlpha = 1 - t; c.strokeStyle = '#ffe3ad'; c.lineWidth = 2; c.beginPath();
    c.moveTo(k.x + dx * from, k.y + dy * from); c.lineTo(k.x + dx * (from + 34), k.y + dy * (from + 34)); c.stroke(); c.restore();
  }
}
