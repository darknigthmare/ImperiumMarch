/**
 * The basin seen from the Line: eight worlds on one ring, spaced by their days of transit.
 * It only draws and counts. Reports decide what is open; the map says it. The globes are computed, no picture is loaded.
 */
import { LINKS, dayOf, formatDay, missionDay } from './calendar.mjs';
import { CAMPAIGN_MISSIONS } from './content.mjs';

export const MAP = Object.freeze({ width: 1280, height: 420 });
const TURN = Math.PI * 2, RING = LINKS.map(([from]) => from), DAYS = LINKS.reduce((n, link) => n + link[2], 0);
/** Angle of a world on the ring: one day of transit is always the same arc. Orthe, the seat, is at the back. */
const angleOf = id => LINKS.slice(0, RING.indexOf(id)).reduce((n, link) => n + link[2], 0) / DAYS * TURN - Math.PI / 2;
const ringPoint = (angle, spread = 1) => { const depth = (Math.sin(angle) + 1) / 2; return { x: MAP.width / 2 + Math.cos(angle) * 520 * spread, y: 196 + Math.sin(angle) * 112 * spread, depth }; };
/** Where each world is drawn, and how large: the near side of the ring is bigger. */
export const WORLDS = Object.freeze(RING.map(id => { const point = ringPoint(angleOf(id)), name = CAMPAIGN_MISSIONS.find(m => m.planetId === id).planet; return Object.freeze({ id, name, ...point, r: Math.round(34 + point.depth * 26) }); }));

/** state: closed (no order yet), here (the next order is there), filed (every report is in), open (some reports are in). */
export function basinState(campaign, nextId) {
  const next = CAMPAIGN_MISSIONS.find(m => m.id === nextId) || CAMPAIGN_MISSIONS.at(-1);
  return WORLDS.map(world => {
    const missions = CAMPAIGN_MISSIONS.filter(m => m.planetId === world.id), filed = missions.filter(m => campaign.completed[m.id]).length;
    return { ...world, filed, total: missions.length, first: missions[0].id, days: missions.map(m => missionDay(m.id)), state: nextId && next.planetId === world.id ? 'here' : filed === missions.length ? 'filed' : filed ? 'open' : 'closed' };
  });
}
const FIRST = dayOf(1, 'Semaille');
export const worldDates = world => `${formatDay(Math.max(FIRST, world.days[0]))} — ${formatDay(world.days.at(-1))}`;

// --- globes -----------------------------------------------------------------------------------------------------------
const hash = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k), at = (a, b, c) => hash(i + a, j + b, k + c);
  return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w);
}
const fbm = (x, y, z, octaves = 5) => { let sum = 0, size = .5, total = 0; for (let o = 0; o < octaves; o++) { sum += noise(x, y, z) * size; total += size; size *= .52; x = x * 2.03 + 11.7; y = y * 2.03 + 5.1; z = z * 2.03 + 3.9; } return sum / total; };
/** ramp: heights and colours. glow: light of its own, seen on the night side. */
const LOOKS = Object.freeze({
  PL01: { ramp: [[.2, 58, 34, 28], [.42, 128, 66, 42], [.56, 176, 104, 66], [.72, 214, 158, 112]], air: [232, 148, 96], cloud: [.6, 222, 176, 140, .5], scale: 2.4, bands: .16, glow: [.7, 255, 170, 90, .35] },
  PL02: { ramp: [[.2, 14, 44, 58], [.5, 34, 92, 104], [.56, 116, 158, 146], [.6, 122, 126, 96], [.76, 160, 158, 130]], air: [142, 206, 214], cloud: [.46, 214, 228, 226, .92], scale: 2.7, caps: .92, sea: .55 },
  PL03: { ramp: [[.2, 20, 58, 60], [.42, 28, 82, 62], [.5, 44, 104, 58], [.64, 96, 142, 74], [.8, 176, 180, 116]], air: [168, 226, 178], cloud: [.52, 226, 240, 220, .75], scale: 3.1, sea: .42 },
  PL04: { ramp: [[.2, 26, 22, 24], [.45, 52, 44, 44], [.62, 84, 72, 68], [.8, 118, 102, 92]], air: [214, 120, 78], cloud: [.58, 92, 78, 74, .8], scale: 3, cracks: [255, 116, 38] },
  PL05: { ramp: [[.2, 72, 126, 152], [.42, 138, 184, 202], [.55, 198, 222, 230], [.75, 240, 248, 250]], air: [176, 224, 246], cloud: [.56, 244, 250, 255, .7], scale: 2.6, caps: .55, cracks: [70, 132, 162], cold: true },
  PL06: { ramp: [[.2, 62, 58, 104], [.42, 108, 92, 142], [.56, 166, 128, 160], [.68, 178, 108, 110], [.82, 226, 212, 226]], air: [212, 182, 240], cloud: [.55, 238, 226, 246, .7], scale: 2.8, bands: .08 },
  PL07: { ramp: [[.2, 44, 84, 98], [.42, 98, 118, 66], [.54, 172, 152, 74], [.68, 212, 178, 92], [.82, 172, 126, 74]], air: [226, 214, 160], cloud: [.54, 244, 236, 216, .75], scale: 2.5, sea: .42, glow: [.62, 255, 206, 128, .6] },
  PL08: { ramp: [[.2, 38, 42, 52], [.44, 72, 68, 72], [.58, 116, 92, 82], [.76, 160, 130, 104]], air: [220, 142, 118], cloud: [.57, 176, 150, 142, .65], scale: 3.4, glow: [.42, 255, 190, 112, 1] },
});
const TW = 256, TH = 128;
const colourAt = (ramp, h) => { let i = 0; while (i < ramp.length - 2 && h > ramp[i + 1][0]) i++; const a = ramp[i], b = ramp[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])); return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]; };
/** One world unrolled: colour, its own light, and height, for 256 × 128 points. */
export function paintWorld(id) { const rows = paintRows(id); for (;;) { const step = rows.next(); if (step.done) return step.value; } }
function* paintRows(id) {
  const look = LOOKS[id], n = TW * TH, colour = new Uint8ClampedArray(n * 3), glow = new Uint8ClampedArray(n * 3), seed = RING.indexOf(id) * 37 + 5;
  for (let v = 0; v < TH; v++) {
    if (v % 4 === 0) yield; const lat = (v + .5) / TH * Math.PI, sy = Math.cos(lat), ring = Math.sin(lat);
    for (let u = 0; u < TW; u++) {
      const lon = u / TW * TURN, x = Math.cos(lon) * ring * look.scale + seed, y = sy * look.scale + seed, z = Math.sin(lon) * ring * look.scale, at = (v * TW + u) * 3;
      const warp = fbm(x + 7, y, z, 3) - .5; let h = clamp((fbm(x + warp, y + warp * .6, z, 5) - .5) * 1.75 + .5 + (look.bands ? Math.sin((sy + warp * .5) * 19) * look.bands * .5 : 0));
      let [r, g, b] = colourAt(look.ramp, h); const relief = h > (look.sea ?? 0) ? (fbm(x * 3.1, y * 3.1, z * 3.1, 3) - .5) * 60 : 0; r += relief; g += relief; b += relief;
      if (look.caps && Math.abs(sy) + warp * .3 > look.caps) { const t = clamp((Math.abs(sy) + warp * .3 - look.caps) * 9); r = mix(r, 232, t); g = mix(g, 242, t); b = mix(b, 246, t); }
      let light = [0, 0, 0];
      if (look.cracks) { const line = 1 - Math.abs(fbm(x * 1.6 + 21, y * 1.6, z * 1.6, 4) - .5) * (look.cold ? 26 : 20); if (line > 0) { if (look.cold) { r = mix(r, look.cracks[0], line * .7); g = mix(g, look.cracks[1], line * .7); b = mix(b, look.cracks[2], line * .7); } else { const heat = line * clamp((.62 - h) * 5); light = look.cracks.map(c => c * heat); } } }
      if (look.glow) { const town = fbm(x * 1.3 + 40, y * 1.3, z * 1.3, 3), grain = hash(u, v, seed); if (town > .5 && h > (look.sea ?? 0) && grain > 1 - (town - .42) * look.glow[4]) light = [look.glow[1], look.glow[2], look.glow[3]].map(c => c * (.35 + grain * .65)); }
      const veil = clamp((fbm(x * 1.2 + 90 + warp * 2.4, y * 2.1, z * 1.2, 5) - look.cloud[0] + .06) * 7) * look.cloud[4]; r = mix(r, look.cloud[1], veil); g = mix(g, look.cloud[2], veil); b = mix(b, look.cloud[3], veil); light = light.map(c => c * (1 - veil * .7));
      colour[at] = r; colour[at + 1] = g; colour[at + 2] = b; glow[at] = light[0]; glow[at + 1] = light[1]; glow[at + 2] = light[2];
    }
  }
  return { colour, glow, air: look.air };
}
/** For one radius: which point of the unrolled world each pixel shows, and how the sun falls on it. */
function lens(r) {
  const edge = Math.ceil(r * 1.12), size = edge * 2, points = [], tilt = .34, ct = Math.cos(tilt), st = Math.sin(tilt), sun = [-.62, -.46, .63];
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = (px + .5 - edge) / r, y = (py + .5 - edge) / r, d = Math.hypot(x, y); if (d > 1.12) continue;
    const z = Math.sqrt(Math.max(0, 1 - d * d)), day = clamp((x * sun[0] + y * sun[1] + z * sun[2]) * 1.5 + .12), rim = d <= 1 ? (1 - z) ** 2.6 : clamp(1 - (d - 1) / .12) ** 2 * .75;
    const tx = x * ct + y * st, ty = y * ct - x * st, u = Math.floor((Math.atan2(tx, z) / TURN + 1) * TW), v = Math.min(TH - 1, Math.floor(Math.acos(clamp(-ty, -1, 1)) / Math.PI * TH));
    const facing = clamp((x * sun[0] + y * sun[1]) / (d || 1) * .5 + .62); points.push([(py * size + px) * 4, u, v, day, rim * facing, d <= 1 ? 1 : 0, clamp((1.12 - d) / .12), clamp((1 - d) * r)]);
  }
  return { size, points };
}

export class BasinMap {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.paints = Boolean(this.ctx?.createImageData?.(1, 1)?.data); this.globes = new Map(); this.time = 0; this.drawn = -1; this.stars = Array.from({ length: 240 }, (_, i) => [hash(i, 3, 9) * MAP.width, hash(i, 7, 2) * MAP.height, hash(i, 1, 4)]); }
  /** A globe is prepared on the first frame that needs it, a few bands per frame, so the page never stops. */
  globe(world) {
    let g = this.globes.get(world.id); if (g) return g; if (this.preparing) return null; this.preparing = true;
    if (this.writing?.id !== world.id) this.writing = { id: world.id, rows: paintRows(world.id) }; const until = performance.now() + 8; let step; do step = this.writing.rows.next(); while (!step.done && performance.now() < until); if (!step.done) return null; this.writing = null;
    const view = lens(world.r), canvas = this.canvas.ownerDocument.createElement('canvas'); canvas.width = canvas.height = view.size; const ctx = canvas.getContext('2d');
    g = { ...step.value, ...view, canvas, ctx, image: ctx.createImageData(view.size, view.size), turn: -1 }; this.globes.set(world.id, g); return g;
  }
  turnGlobe(g, turn, dim) {
    if (g.turn === turn && g.dim === dim) return; g.turn = turn; g.dim = dim; const { data } = g.image, [ar, ag, ab] = g.air, lit = dim ? .5 : 1;
    for (const [at, u, v, day, rim, inside, fade, edge] of g.points) {
      const from = (v * TW + (u + turn) % TW) * 3, night = clamp(1 - day * 2.4) * inside, air = rim * lit; if (!inside) { data[at] = ar; data[at + 1] = ag; data[at + 2] = ab; data[at + 3] = 255 * air * fade; continue; }
      data[at] = (g.colour[from] * (day + .035) + g.glow[from] * night) * lit + ar * air; data[at + 1] = (g.colour[from + 1] * (day + .04) + g.glow[from + 1] * night) * lit + ag * air; data[at + 2] = (g.colour[from + 2] * (day + .055) + g.glow[from + 2] * night) * lit + ab * air; data[at + 3] = 255 * Math.max(edge, air * fade);
    }
    g.ctx.putImageData(g.image, 0, 0);
  }
  /** Thirty pictures a second at most; one still picture with reduced motion. */
  frame(dt, state, { shown, still = false } = {}) {
    if (!this.paints) return false; // The buttons and the text carry the map alone.
    this.time += still ? 0 : dt; const signature = `${shown}:${state.map(w => w.state + w.filed).join()}`; this.preparing = false;
    if (still ? this.signature === signature && this.globes.size === WORLDS.length : this.signature === signature && this.time - this.drawn < .033) return false;
    this.signature = signature; this.drawn = this.time; const c = this.ctx, t = this.time; c.clearRect(0, 0, MAP.width, MAP.height);
    for (const [x, y, s] of this.stars) { c.globalAlpha = .15 + s * .5 * (.75 + Math.sin(t * (.4 + s) + s * 40) * .25); c.fillStyle = s > .9 ? '#f2d3a6' : '#c9d8dc'; const size = .7 + s * 1.3; c.fillRect(x, y, size, size); } c.globalAlpha = 1;
    this.line(state, t); for (const world of [...state].sort((a, b) => a.depth - b.depth)) this.world(world, world.id === shown, t); return true;
  }
  line(state, t) {
    const c = this.ctx, here = state.find(w => w.state === 'here'); c.lineCap = 'round';
    for (const [from, to] of LINKS) {
      const a = angleOf(from); let b = angleOf(to); if (b <= a) b += TURN; const done = [from, to].every(id => state.find(w => w.id === id).state !== 'closed');
      c.beginPath(); for (let i = 0; i <= 24; i++) { const p = ringPoint(mix(a, b, i / 24)); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.strokeStyle = done ? '#d9ab7a88' : '#8fa39a3d'; c.lineWidth = done ? 1.6 : 1; c.setLineDash(done ? [] : [3, 7]); c.stroke();
      c.setLineDash([]); if (!done) continue; // Traffic only where a report proves the way.
      for (let i = 0; i < 2; i++) { const k = (t * .035 + i / 2 + hash(i, RING.indexOf(from), 5)) % 1, p = ringPoint(mix(a, b, k)); c.fillStyle = '#ffe2b8'; c.globalAlpha = Math.sin(k * Math.PI) * .8; c.beginPath(); c.arc(p.x, p.y, 1 + p.depth, 0, TURN); c.fill(); c.globalAlpha = 1; }
    }
    if (here) { const pulse = t * .5 % 1; c.strokeStyle = '#efc08c'; c.globalAlpha = 1 - pulse; c.lineWidth = 1.5; c.beginPath(); c.arc(here.x, here.y, here.r + 8 + pulse * 18, 0, TURN); c.stroke(); c.globalAlpha = 1; }
  }
  world(world, shown, t) {
    const c = this.ctx, g = this.globe(world); if (g) { this.turnGlobe(g, Math.floor(t * 2.2 + world.x) % TW, world.state === 'closed' && !shown); c.drawImage(g.canvas, Math.round(world.x - g.size / 2), Math.round(world.y - g.size / 2)); }
    const r = world.r + 11; c.lineWidth = 2.5; c.lineCap = 'butt';
    for (let i = 0; i < world.total; i++) { const from = -Math.PI / 2 + i / world.total * TURN + .07; c.strokeStyle = i < world.filed ? '#8fc7b0' : shown ? '#d9ab7a80' : '#a8b4ab33'; c.beginPath(); c.arc(world.x, world.y, r, from, from + TURN / world.total - .14); c.stroke(); }
    if (shown) { c.strokeStyle = '#efc08c'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, x = world.x + Math.cos(a) * (r + 13), y = world.y + Math.sin(a) * (r + 13), sx = Math.sign(Math.cos(a)), sy = Math.sign(Math.sin(a)); c.beginPath(); c.moveTo(x - sx * 9, y); c.lineTo(x, y); c.lineTo(x, y - sy * 9); c.stroke(); } }
  }
}
