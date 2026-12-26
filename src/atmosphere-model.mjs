/**
 * One presentation-only weather state per mission. Clouds, rain, wind, fog, sunlight
 * and lightning all read this object, so they cannot contradict each other.
 * It is a pure function of mission and simulated time: no random draw, no saved
 * field, and no effect on tide, visibility, projectiles or any campaign fact.
 */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = n => { const x = Math.sin(n * 127.13 + 311.7) * 43758.5453; return x - Math.floor(x); };
const seedOf = id => [...String(id)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7);
/** Smooth value noise in [-1, 1]. */
const drift = (seed, time) => { const i = Math.floor(time), f = time - i, u = f * f * (3 - 2 * f); return (hash(seed + i) * (1 - u) + hash(seed + i + 1) * u) * 2 - 1; };

/** Colours are display-referred and sampled from the existing painted horizons.
 * sun is a unit-ish [right, up, away] direction; sky is the horizon fade of the clouds. */
export const CLIMATES = Object.freeze({
  PL01: { sun: [.62, .2, .75], sunColor: [1.02, .7, .5], skyTop: [.22, .29, .33], skyLow: [.47, .37, .34], ground: [.58, .43, .32], fog: [.74, .52, .38], horizon: 455, fade: [.36, .56], sky: { threshold: 7, limit: .62 } },
  PL02: { sun: [-.35, .72, .6], sunColor: [.86, .93, .95], skyTop: [.4, .5, .55], skyLow: [.42, .5, .53], ground: [.34, .44, .45], fog: [.55, .67, .69], horizon: 478, fade: [.5, .65], sky: { threshold: 9, limit: .66 } },
  PL03: { sun: [-.45, .8, .4], sunColor: [.92, 1, .74], skyTop: [.42, .56, .46], skyLow: [.5, .64, .52], ground: [.36, .44, .3], fog: [.56, .72, .58], horizon: 400, fade: null, sky: null },
  PL04: { sun: [.4, .6, .7], sunColor: [.86, .76, .7], skyTop: [.3, .29, .31], skyLow: [.43, .39, .39], ground: [.32, .28, .27], fog: [.5, .43, .4], horizon: 430, fade: [.3, .47], sky: { threshold: 6, limit: .55 } },
  PL05: { sun: [-.5, .3, .8], sunColor: [.8, .92, 1.02], skyTop: [.2, .27, .34], skyLow: [.5, .59, .66], ground: [.62, .72, .78], fog: [.72, .81, .87], horizon: 430, fade: null, sky: null },
  PL06: { sun: [.5, .7, .5], sunColor: [1, .88, .92], skyTop: [.42, .38, .5], skyLow: [.7, .6, .66], ground: [.5, .36, .4], fog: [.76, .67, .74], horizon: 420, fade: null, sky: null },
  PL07: { sun: [.55, .55, .6], sunColor: [1.04, .9, .68], skyTop: [.4, .44, .5], skyLow: [.66, .63, .6], ground: [.52, .42, .26], fog: [.78, .73, .62], horizon: 410, fade: null, sky: null },
  PL08: { sun: [.7, .28, .6], sunColor: [1.02, .76, .6], skyTop: [.3, .27, .3], skyLow: [.6, .48, .46], ground: [.42, .34, .3], fog: [.66, .54, .5], horizon: 420, fade: null, sky: null },
});

/** cover: cloud fraction. rain needs cloud. ash/dust/fog are independent local matter. wind: world units/s. */
const PLANET_WEATHER = {
  PL01: { cover: .46, rain: 0, ash: .25, dust: .5, fog: .28, wind: 46, storm: 0 },
  PL02: { cover: .8, rain: .5, ash: 0, dust: 0, fog: .4, wind: -62, storm: 0 },
  PL03: { cover: .5, rain: 0, ash: 0, dust: 0, fog: .55, wind: 14, storm: 0 },
  PL04: { cover: .76, rain: 0, ash: .75, dust: .2, fog: .42, wind: 34, storm: 0 },
  PL05: { cover: .7, rain: 0, snow: .45, sheen: .3, ash: 0, dust: 0, fog: .34, wind: -85, storm: 0 },
  PL06: { cover: .4, rain: 0, ash: 0, dust: .3, fog: .3, wind: 30, storm: 0 },
  PL07: { cover: .55, rain: 0, ash: 0, dust: .35, fog: .24, wind: 40, storm: 0 },
  PL08: { cover: .72, rain: 0, ash: .3, dust: .1, fog: .34, wind: -28, storm: 0 },
};
const MISSION_WEATHER = {
  op02: { cover: .92, rain: .95, fog: .5, wind: -120, storm: 1 },
  MI02: { cover: .4, dust: .8, wind: 105 },
  MI04: { cover: .56, dust: .35, ash: .4 },
  MI05: { cover: .74, rain: .3 },
  MI06: { cover: .86, rain: .85, wind: -90 },
  MI07: { cover: .72, rain: .2, fog: .55 },
  MI08: { cover: .94, rain: 1, wind: -125, storm: 1 },
  MI10: { fog: .7 },
  MI12: { rain: .4, cover: .85, fog: .6 },
  MI17: { snow: .3, fog: .22, wind: -120, swell: { from: 60, to: 330, snow: 1, fog: .72 } },
  MI18: { snow: .3, fog: .3, wind: -60 },
  MI19: { snow: .6, fog: .5, wind: -110 },
  MI20: { snow: .75, fog: .42, wind: 130 },
};

export function atmosphereAt({ missionId, planetId, time = 0, reducedMotion = false } = {}) {
  const climate = CLIMATES[planetId];
  if (!climate || !Number.isFinite(time)) return null;
  const base = { ...PLANET_WEATHER[planetId], ...MISSION_WEATHER[missionId] }, seed = seedOf(missionId);
  const t = reducedMotion ? 0 : Math.max(0, time);
  // Fronts take minutes to cross; gusts take seconds.
  // A storm that rises over the mission, on the same clock as everything else.
  const swell = base.swell ? smooth(base.swell.from, base.swell.to, t) : 0, risen = key => (base[key] || 0) + (swell ? (base.swell[key] - (base[key] || 0)) * swell : 0);
  const front = t ? drift(seed, t / 80) - drift(seed, 0) : 0, gust = drift(seed + 400, t / 5);
  const cover = clamp(base.cover + front * .12), rain = base.rain * smooth(.55, .78, cover);
  const light = lightningAt(seed, t) * base.storm * (reducedMotion ? 0 : 1);
  return { missionId, planetId, climate, time: t, seed, cover, rain, wet: rain > 0 ? clamp(.35 + rain * .65) : base.sheen || 0, snow: clamp(risen('snow') * (1 + gust * .2)),
    ash: base.ash, dust: base.dust * (1 + gust * .35), fog: clamp(risen('fog') + front * .08), wind: base.wind * (1 + gust * .22),
    // The integral of mean wind, not wind × t: gusts must never make clouds jump backwards.
    drift: base.wind * t, sunlight: clamp(1.12 - cover * .62 - rain * .15, .25, 1), lightning: light };
}

/** At most one soft double pulse in each 17-second window, about one window in two. */
export function lightningAt(seed, time) {
  const window = Math.floor(time / 17), k = seed + window * 13;
  if (window < 0 || hash(k) < .5) return 0;
  const age = time - window * 17 - 2 - hash(k + 1) * 12;
  if (age < 0 || age > 1.2) return 0;
  return smooth(0, .06, age) * Math.exp(-age * 5) + .45 * smooth(.28, .34, age) * Math.exp(-Math.max(0, age - .34) * 6);
}

/**
 * Connected sky region of a decoded panorama, found from its top edge at runtime.
 * The painted PNG stays untouched; reliefs, cranes and chimneys stay in front of the clouds.
 */
export function skyMask(pixels, width, height, { threshold, limit }) {
  const mask = new Uint8Array(width * height), stack = [], bottom = Math.floor(height * limit);
  for (let x = 0; x < width; x++) { mask[x] = 255; stack.push(x); }
  while (stack.length) {
    const i = stack.pop(), x = i % width, y = (i - x) / width;
    for (const [nx, ny] of [[x, y + 1], [x, y - 1], [x + 1, y], [x - 1, y]]) {
      if (nx < 0 || nx >= width || ny < 0 || ny >= bottom) continue;
      const n = ny * width + nx;
      if (mask[n]) continue;
      const a = i * 4, b = n * 4;
      if (Math.max(Math.abs(pixels[a] - pixels[b]), Math.abs(pixels[a + 1] - pixels[b + 1]), Math.abs(pixels[a + 2] - pixels[b + 2])) > threshold) continue;
      mask[n] = 255; stack.push(n);
    }
  }
  // Matter not connected to the ground (stars, planet rim, brush marks) belongs to the sky.
  const solid = new Uint8Array(width * height);
  for (let x = 0; x < width; x++) { const i = (height - 1) * width + x; solid[i] = 1; stack.push(i); }
  while (stack.length) {
    const i = stack.pop(), x = i % width, y = (i - x) / width;
    for (const [nx, ny] of [[x, y + 1], [x, y - 1], [x + 1, y], [x - 1, y]]) {
      const n = ny * width + nx;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height || solid[n] || mask[n]) continue;
      solid[n] = 1; stack.push(n);
    }
  }
  for (let i = 0; i < mask.length; i++) if (!solid[i]) mask[i] = 255;
  return mask;
}

/** Effect level of detail. `every` values are frame intervals between refreshes. */
export const GRAPHICS_TIERS = Object.freeze({
  classic: null,
  low: { gpu: false, drops: .5, smoothing: 'medium' },
  medium: { gpu: true, clouds: [320, 148], cloudSteps: 20, cloudEvery: 3, lightEvery: 2, lightSteps: .6, reflections: false, drops: .7, smoothing: 'medium' },
  high: { gpu: true, material: true, clouds: [480, 222], cloudSteps: 32, cloudEvery: 2, lightEvery: 1, lightSteps: 1, reflections: true, drops: 1, smoothing: 'high' },
  ultra: { gpu: true, material: true, clouds: [800, 370], cloudSteps: 52, cloudEvery: 1, lightEvery: 1, lightSteps: 1.5, reflections: true, drops: 1.4, smoothing: 'high' },
});
export const GRAPHICS_SETTINGS = Object.freeze(['auto', ...Object.keys(GRAPHICS_TIERS)]);
const AUTO_ORDER = ['high', 'medium', 'low'];

/** Automatic mode starts at High and steps down when most frames stay over budget.
 * It never steps back up inside a mission, which would make the image oscillate. */
export class GraphicsGovernor {
  constructor() { this.reset(); }
  reset() { this.level = 0; this.restart(); }
  restart() { this.count = this.total = this.slow = this.stalled = 0; }
  get tier() { return AUTO_ORDER[this.level]; }
  get lowest() { return this.level === AUTO_ORDER.length - 1; }
  /** milliseconds: real interval between two drawn frames. Counting slow frames, rather than
   * averaging them, keeps one decoding hitch from lowering the whole mission. */
  sample(milliseconds) {
    if (!(milliseconds > 0) || milliseconds > 4000) { this.restart(); return this.tier; }
    this.count++; this.total += milliseconds;
    if (milliseconds > 24) this.slow++;
    if (milliseconds > 90) this.stalled++;
    if (this.count >= 4 && this.total >= 1500) {
      if (this.stalled > this.count * .6) this.level = AUTO_ORDER.length - 1;
      else if (this.slow > this.count * .6) this.level = Math.min(this.level + 1, AUTO_ORDER.length - 1);
      this.restart();
    }
    return this.tier;
  }
}

/**
 * Size of the picture against the size asked by the screen. It shrinks while thirty pictures a second are out of reach
 * and grows back when they are easy. Each growth that fails doubles the wait before the next, so the picture does not swing.
 */
export const SCALES = Object.freeze([1, .85, .7, .55]);
export class ResolutionGovernor {
  constructor() { this.reset(); }
  reset() { this.level = 0; this.wait = 12000; this.calm = 0; this.grown = false; this.restart(); }
  restart() { this.count = this.total = this.slow = 0; }
  get scale() { return SCALES[this.level]; }
  sample(milliseconds) {
    if (!(milliseconds > 0) || milliseconds > 4000) { this.restart(); return this.scale; }
    this.count++; this.total += milliseconds; if (milliseconds > 36) this.slow++;
    if (this.count < 8 || this.total < 1500) return this.scale;
    if (this.slow > this.count * .4) { if (this.grown) this.wait = Math.min(this.wait * 2, 192000); this.level = Math.min(this.level + 1, SCALES.length - 1); this.calm = 0; this.grown = false; }
    else if (this.slow < this.count * .06 && this.level) { this.calm += this.total; if (this.calm >= this.wait) { this.level--; this.calm = 0; this.grown = true; } }
    else this.calm = 0;
    this.restart(); return this.scale;
  }
}
