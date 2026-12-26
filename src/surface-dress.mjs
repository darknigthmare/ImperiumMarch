/**
 * Dresses the hand-drawn pieces that have no painting of their own: a plate gets patina, a bevel and rivets,
 * a thick beam gets a lit side and a shaded one. Active only for the picture of the game (`graphics`), so the
 * reception tools keep the historical drawing. Presentation only: no size, position or state changes.
 */
let active = false, tile = null;
const patterns = new WeakMap();
export const dressing = on => { active = Boolean(on); };
const noise = n => { const x = Math.sin(n * 127.13 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Mid-grey patina, so an overlay only adds wear: blotches, vertical runs and short scratches. */
function patina() {
  if (tile !== null) return tile;
  try {
    const size = 128, canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }), c = canvas.getContext('2d'), pixels = c.createImageData(size, size);
    const lattice = (x, y, n) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), at = (a, b) => noise(((a % n) + n) % n * 57 + ((b % n) + n) % n * 131 + n); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const v = 128 + (lattice(x / 16, y / 16, 8) - .5) * 86 + (lattice(x / 4, y / 32, 32) - .5) * 46 + (noise(x * 7 + y * 911) - .5) * 26, i = (y * size + x) * 4;
      pixels.data[i] = v * 1.05; pixels.data[i + 1] = v; pixels.data[i + 2] = v * .93; pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0); c.lineWidth = .7;
    for (let i = 0; i < 26; i++) { const x = noise(i) * size, y = noise(i + 40) * size, a = noise(i + 80) * 6.28, r = 4 + noise(i + 9) * 12; c.strokeStyle = i % 3 ? '#e8e2d060' : '#1a202070'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
    tile = canvas;
  } catch { tile = false; }
  return tile;
}
const patternFor = c => { if (!patterns.has(c)) { const source = patina(); patterns.set(c, source && c.createPattern ? c.createPattern(source, 'repeat') : null); } return patterns.get(c); };

export function dressPlate(c, points) {
  if (!active) return;
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]), left = Math.min(...xs), top = Math.min(...ys), w = Math.max(...xs) - left, h = Math.max(...ys) - top;
  if (w < 22 || h < 14) return;
  const pattern = patternFor(c); if (!pattern) return;
  c.save(); c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip();
  c.globalCompositeOperation = 'overlay'; c.globalAlpha *= .85; c.translate(left, top); c.fillStyle = pattern; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha /= .85; c.lineWidth = 2;
  c.strokeStyle = '#f1e8c838'; c.beginPath(); c.moveTo(3, h - 3); c.lineTo(3, 3); c.lineTo(w - 3, 3); c.stroke();
  c.strokeStyle = '#04090b70'; c.beginPath(); c.moveTo(w - 2.5, 3); c.lineTo(w - 2.5, h - 2.5); c.lineTo(3, h - 2.5); c.stroke();
  if (w >= 34 && h >= 30 && points.length === 4) for (const x of [8, w - 8]) for (const y of [8, h - 8]) {
    c.fillStyle = '#0c1416b0'; c.beginPath(); c.arc(x, y + .8, 3, 0, 6.29); c.fill(); c.fillStyle = '#a9a690'; c.beginPath(); c.arc(x, y, 2, 0, 6.29); c.fill();
    c.fillStyle = '#5b341c40'; c.fillRect(x - 1, y + 3, 2, Math.min(16, h - y - 4));
  }
  c.restore();
}
/** Only opaque beams: a translucent stroke is a cable, a trace or a gauge. */
export function dressBeam(c, x1, y1, x2, y2, color, width) {
  if (!active || width < 6 || typeof color !== 'string' || color.length !== 7) return;
  const length = Math.hypot(x2 - x1, y2 - y1); if (length < 26) return;
  const nx = (y2 - y1) / length, ny = -(x2 - x1) / length, up = ny < 0 || (ny === 0 && nx < 0) ? 1 : -1, r = width * .32 * up;
  // Iron under the paint: the plain colour goes darker and greyer, and shows rust where the paint has left.
  c.save(); c.lineCap = 'butt'; c.lineWidth = width; c.strokeStyle = '#3d352c7a'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  const start = Math.abs(Math.round(x1 * 7 + y1 * 13)) % 61;
  c.lineWidth = width * .55; c.strokeStyle = '#8a5230'; c.globalAlpha *= .42; c.setLineDash?.([5, 34, 11, 52, 3, 21]); c.lineDashOffset = start; c.beginPath(); c.moveTo(x1 - nx * r * .4, y1 - ny * r * .4); c.lineTo(x2 - nx * r * .4, y2 - ny * r * .4); c.stroke(); c.restore();
  c.lineWidth = Math.max(1, width * .2);
  c.strokeStyle = '#f4ead03c'; c.beginPath(); c.moveTo(x1 + nx * r, y1 + ny * r); c.lineTo(x2 + nx * r, y2 + ny * r); c.stroke();
  c.strokeStyle = '#03080a78'; c.beginPath(); c.moveTo(x1 - nx * r, y1 - ny * r); c.lineTo(x2 - nx * r, y2 - ny * r); c.stroke();
}

/** Ground cover per planet: share of filled places, blade heights and three shades from back to front. */
export const COVER = Object.freeze({
  PL01: { share: .15, low: 6, high: 15, shades: ['#6b5638', '#8d7146', '#b0925c'] },
  PL03: { share: .82, low: 11, high: 31, shades: ['#2c4a33', '#47683f', '#7d9a58'] },
  PL06: { share: .34, low: 7, high: 19, shades: ['#5c3134', '#8a4a48', '#b57a68'] },
  PL07: { share: .72, low: 9, high: 23, shades: ['#5b5630', '#8b7d3f', '#c2a859'] },
});
/** Blades sway with the mission's wind and lie down under the walker's real feet. `free(x)` says where bare soil is. */
export function drawGroundCover(c, { planetId, from, to, groundAt, free, feet = [], wind = 0, time = 0, still = false, front = false }) {
  const cover = COVER[planetId]; if (!active || !cover) return;
  const step = 9, lean = Math.max(-1, Math.min(1, wind / 90)); c.save(); c.lineCap = 'round';
  for (let shade = front ? 2 : 0; shade < (front ? 3 : 2); shade++) {
    c.beginPath();
    for (let k = Math.floor(from / step); k < to / step; k++) {
      const seed = k * 3 + shade, patch = noise(Math.floor(k / 7) + 900);
      if (noise(seed) > cover.share * (.45 + patch) * (front ? .4 : 1)) continue;
      const x = k * step + noise(seed + 5000) * step; if (!free(x)) continue;
      const y = groundAt(x) + (front ? 7 : 1); let height = (cover.low + noise(seed + 700) * (cover.high - cover.low)) * (.7 + patch * .5), push = 0;
      for (const foot of feet) { const d = x - foot.x, near = 1 - Math.abs(d) / 44; if (near > 0 && Math.abs(foot.y - y) < 46) { push += (d < 0 ? -1 : 1) * near * 1.5; height *= 1 - near * .45; } }
      const sway = still ? 0 : (Math.sin(time * 1.9 + x * .013) * .5 + Math.sin(time * 4.3 + x * .07) * .14) * (.25 + Math.abs(lean) * .6), tip = height * ((noise(seed + 90) - .5) * .7 + lean * .5 + sway + push), half = 1 + height * .035;
      c.moveTo(x - half, y); c.quadraticCurveTo(x - half * .5 + tip * .25, y - height * .62, x + tip, y - height); c.quadraticCurveTo(x + half * .6 + tip * .3, y - height * .5, x + half, y);
    }
    c.fillStyle = cover.shades[shade]; c.fill();
  }
  c.restore();
}
