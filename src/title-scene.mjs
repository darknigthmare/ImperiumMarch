/**
 * Life over the title painting: smoke from its chimneys, the fire on the horizon, dust at the feet, embers and lamps.
 * The painting itself is untouched; places are in its own pixels (1672 × 941). Nothing here reads or writes a game.
 */
export const ART = Object.freeze({ width: 1672, height: 941 });
const TAU = Math.PI * 2, noise = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
export const PLACES = Object.freeze({
  chimneys: [[829, 397, 1], [838, 397, .8], [875, 400, 1], [888, 400, 1.1], [911, 431, .6]], fires: [[790, 455, 150, .16], [657, 600, 34, .4]], feet: [[985, 716, 1], [1255, 742, 1.25]],
  lamps: [[1448, 152, 46, '255,166,64', .5], [1557, 190, 22, '255,214,160', .5], [1580, 194, 20, '255,214,160', .45], [1488, 204, 14, '255,190,120', .35]], masts: [[1303, 58], [1369, 38], [1622, 482]],
});
/** Everything on screen at a time t, as plain discs: [x, y, radius, colour, alpha]. A function of time alone. */
export function titleLife(t) {
  const discs = [];
  for (const [i, [x, y, size]] of PLACES.chimneys.entries()) for (let k = 0; k < 9; k++) { const p = (t * .055 + k / 9 + i * .137) % 1, sway = noise(i * 11 + k) - .5; discs.push([x + p * 92 + sway * 26 * p, y - p * 84 + p * p * 22, (4 + p * 25) * size, '50,37,34', Math.min(1, p * 9) * (1 - p) ** 1.5 * .34]); }
  for (const [i, [x, y, r, strength]] of PLACES.fires.entries()) discs.push([x, y, r, '255,138,58', strength * (.62 + .22 * Math.sin(t * 1.7 + i) + .16 * Math.sin(t * 4.3 + i * 2))]);
  for (const [i, [x, y, size]] of PLACES.feet.entries()) for (let k = 0; k < 7; k++) { const p = (t * .035 + k / 7 + i * .21) % 1, n = noise(i * 7 + k * 3); discs.push([x + (n - .72) * 210 - p * 90, y - p * 46 - n * 16, (34 + p * 62) * size, '196,150,118', Math.sin(p * Math.PI) * .09]); }
  for (let k = 0; k < 46; k++) { const p = (t * (.03 + noise(k) * .035) + noise(k + 50)) % 1, x = 380 + noise(k + 90) * 1150 + Math.sin(t * .7 + k) * 16 + p * 110, y = 880 - p * (430 + noise(k + 20) * 330); discs.push([x, y, 1.1 + noise(k + 5) * 1.7, k % 3 ? '255,168,92' : '255,214,150', Math.sin(p * Math.PI) * (.45 + .4 * Math.sin(t * 5 + k * 3))]); }
  for (const [x, y, r, colour, a] of PLACES.lamps) discs.push([x, y, r, colour, a * (.82 + .18 * Math.sin(t * .9 + x))]);
  for (const [i, [x, y]] of PLACES.masts.entries()) { const on = (t * .45 + i * .31) % 1; if (on < .16) discs.push([x, y, 9, '255,92,64', Math.sin(on / .16 * Math.PI) * .9]); }
  return discs.filter(d => d[4] > .004);
}
export class TitleScene {
  constructor(backdrop, canvas) { this.backdrop = backdrop; this.ctx = canvas.getContext('2d'); this.time = 0; this.drawn = -1; this.lean = [0, 0]; this.dots = new Map(); }
  /** A soft disc per colour, drawn once. */
  dot(colour) {
    if (!this.dots.has(colour)) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${colour},1)`); g.addColorStop(.4, `rgba(${colour},.5)`); g.addColorStop(1, `rgba(${colour},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.dots.set(colour, c); }
    return this.dots.get(colour);
  }
  /** pointer: -1..1 on both axes, or null. Still pictures with reduced motion. */
  frame(dt, { pointer = null, still = false } = {}) {
    if (still) { if (this.drawn === 0) return; this.time = 6; this.drawn = 0; this.backdrop.style.transform = ''; } else {
      this.time += dt; if (this.drawn > 0 && this.time - this.drawn < .033) return; this.drawn = this.time; const k = .06; this.lean = this.lean.map((v, i) => v + ((pointer?.[i] || 0) - v) * k);
      this.backdrop.style.transform = `translate3d(${-this.lean[0] * 9}px,${-this.lean[1] * 5}px,0) scale(${1.022 + Math.sin(this.time * .09) * .006})`;
    }
    const c = this.ctx, scale = c.canvas ? c.canvas.width / ART.width : 1; c.setTransform(scale, 0, 0, scale, 0, 0); c.clearRect(0, 0, ART.width, ART.height);
    for (const [x, y, r, colour, alpha] of titleLife(this.time)) { c.globalAlpha = Math.min(1, alpha); c.drawImage(this.dot(colour), x - r, y - r, r * 2, r * 2); } c.globalAlpha = 1;
  }
}
