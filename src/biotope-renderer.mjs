/** Living things, water, ice and steam of the observation grounds. Reads the simulation, writes nothing back. */
import { drawPaintedMotion } from './painted-motions.mjs';
import { LIVING } from './biotope.mjs';
import { underGround } from './biotope-simulation.mjs';
import { drawBasin } from './engagement-renderer.mjs';
import { groundUnder } from './simulation.mjs';
import { drawPaintedName } from './painted-cells.mjs';

const write = (c, text, x, y, color, size = 11) => { c.font = `600 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#10191be0'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); };
function glow(c, x, y, r, color, k) { if (k < .03) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00'); c.save(); c.globalAlpha *= k; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); }

function grounds(view, s) {
  const c = view.ctx, n = s.engagement.nature, still = view.combatReducedMotion, purge = n.hazards.find(item => item.kind === 'purge');
  for (const item of n.hazards) {
    if (item.kind === 'water') drawBasin(c, s, item.zone, (item.zone[0] + item.zone[1]) / 2, still, item.tank && purge ? `rgba(122,94,38,${.55 * purge.k})` : null);
    if (item.kind === 'ice') {
      const [a, b] = item.zone; c.save(); c.beginPath(); c.moveTo(a, groundUnder(s, a)); for (let x = a; x <= b; x += 20) c.lineTo(x, groundUnder(s, x) - 1); for (let x = b; x >= a; x -= 20) c.lineTo(x, groundUnder(s, x) + 26); c.closePath(); c.fillStyle = item.broken ? '#4f7583d0' : '#a9cfdab8'; c.fill(); c.clip();
      for (let i = 0; i < 26; i++) { const x = a + (i + .5) * (b - a) / 26, y = groundUnder(s, x), k = Math.sin(i * 12.9); c.strokeStyle = item.broken ? '#e9f6f8d0' : '#eefafc70'; c.lineWidth = item.broken ? 2.4 : 1.2; c.beginPath(); c.moveTo(x - 16, y + 3); c.lineTo(x + k * 10, y + 11 + k * 4); c.lineTo(x + 18 + k * 8, y + 25); c.stroke(); } c.restore();
    }
    if (item.kind === 'surge' && item.state === 'on') {
      const [a, b] = item.reach, t = s.elapsed - item.start, front = Math.min(b, a + t * 620), swell = Math.min(1, (7 - t) * .8); c.save();
      const y = groundUnder(s, (a + b) / 2), g = c.createLinearGradient(0, y - 46, 0, y); g.addColorStop(0, '#d9e2d3c0'); g.addColorStop(.25, '#7f8f7bc0'); g.addColorStop(1, '#4b5a4ee0'); c.fillStyle = g; c.beginPath(); c.moveTo(a, y + 4); for (let x = a; x <= front; x += 14) c.lineTo(x, y - swell * (30 + (still ? 0 : Math.sin(x * .05 - s.elapsed * 9) * 8) + (x > front - 60 ? 14 : 0))); c.lineTo(front + 8, y + 4); c.fill(); c.restore();
    }
  }
}
function jet(view, s, item) {
  const c = view.ctx, y = groundUnder(s, item.x), still = view.combatReducedMotion;
  c.fillStyle = '#20282a'; c.beginPath(); c.ellipse(item.x, y - 2, 34, 7, 0, 0, 7); c.fill(); c.strokeStyle = '#8c6a4d'; c.lineWidth = 4; c.stroke(); c.strokeStyle = '#15191b'; c.lineWidth = 2; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(item.x + i * 11, y - 7); c.lineTo(item.x + i * 11, y + 3); c.stroke(); }
  if (item.state === 'idle') return; const on = item.state === 'on', count = on ? 12 : 4;
  for (let i = 0; i < count; i++) { const k = still ? (i + .5) / count : (s.elapsed * (on ? 1.7 : .5) + i / count) % 1, r = (on ? 20 : 8) + k * (on ? 58 : 16), cy = y - k * (on ? 330 : 60), cx = item.x + Math.sin(i * 2.3 + k * 4) * (6 + k * 26), g = c.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(236,232,220,${(on ? .55 : .3) * (1 - k)})`); g.addColorStop(1, 'rgba(210,205,194,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); }
}
/** The vine and the grass of Thyr keep their painted states: a sheet of poses, not a loop. */
export function drawThyrPlant(c, a, floor, still) {
  if (a.type === 'FL08') return drawPaintedName(c, `thyr/plants/vine-${!a.alive ? 'burnt' : a.worn > .6 ? 'wilted' : !still && a.sign > .6 ? 'inhale' : 'normal'}`, a.x, floor + 3, a.h * 1.25);
  const lean = Math.abs(a.sign) < .3 ? 'calm' : a.sign < 0 ? 'left' : 'right'; return drawPaintedName(c, `thyr/plants/grass-${a.alive ? lean : 'flattened'}`, a.x, floor + 3, a.h * (a.alive ? 1.2 : .5));
}
function draw(view, s, a, t) {
  const c = view.ctx, def = LIVING[a.type], name = a.type.toLowerCase(), floor = groundUnder(s, a.x), still = view.combatReducedMotion;
  if (def.cell) { drawThyrPlant(c, a, floor, still); return; }
  if (!a.alive) {
    if (s.elapsed - a.lostAt > 40) return;
    c.save(); c.translate(a.x, floor + 2); c.scale(1, def.plant ? .28 : .55); c.globalAlpha = .85; if ('filter' in c) c.filter = 'saturate(.35) brightness(.6)';
    drawPaintedMotion(c, name, 0, 0, def.sheet, { facing: a.facing, still: true }); c.restore(); return;
  }
  if (underGround(a)) { if (a.type === 'FU13') { c.save(); c.globalAlpha = .38; c.fillStyle = '#12303d'; c.beginPath(); c.ellipse(a.x, floor + 13, 62, 7, 0, 0, 7); c.fill(); c.restore(); } return; }
  const time = t + a.index * .37, foot = floor - a.up + (def.water ? 13 : 2);
  if (a.type === 'FL05') glow(c, a.x, floor - 14, 70, '#7ff0e2', .12 + a.sign * .42);
  if (a.type === 'FL14') glow(c, a.x, floor - 4, 100, '#6fd8f2', a.sign * .55);
  if (a.type === 'FU15') glow(c, a.x, foot - 8, 30, '#ffe39a', .7);
  if (a.type === 'FU06' && a.chase) glow(c, a.x, floor, 60, '#a9f4ff', .3 + a.sign * .5);
  c.save();
  if (a.mode === 'rise') { // Comes out of the ground it breaks.
    const k = a.sign; c.strokeStyle = '#ef8a5e'; c.lineWidth = 3; c.setLineDash([11, 8]); c.beginPath(); c.ellipse(a.x, floor - 3, 84, 12, 0, 0, 7); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 7; i++) { const x = a.x + (i - 3) * 17, up = 4 + (still ? 5 : Math.abs(Math.sin(s.elapsed * 11 + i * 2)) * (5 + k * 15)); c.fillStyle = i % 2 ? '#5a5148' : '#38332e'; c.beginPath(); c.arc(x, floor - up, 6, 0, 7); c.fill(); }
    c.beginPath(); c.rect(a.x - 160, floor - 260, 320, 260); c.clip(); c.translate(0, a.h * 1.3 * (1 - k * k));
  }
  if (a.type === 'FL10' || a.type === 'FL20') { c.translate(a.x, foot); c.rotate(a.sign * .5); c.translate(-a.x, -foot); }
  if ('filter' in c) { if (a.type === 'FL24' && a.sign > .05) c.filter = `sepia(${a.sign}) saturate(${1 - a.sign * .5}) brightness(${1 - a.sign * .35})`; if (a.type === 'FL22' && a.hp < a.maxHp || a.type === 'FL22' && a.index === 1) c.filter = 'sepia(.7) brightness(.62)'; if (a.flash > 0) c.filter = 'brightness(1.8)'; }
  const frozen = still || ['FU16', 'FU14'].includes(a.type) && a.sign > .05 && a.mode !== 'hop' && a.mode !== 'walk' || a.type === 'FU17' && a.mode === 'shut';
  if (a.type === 'FU17' && a.mode === 'shut') { c.translate(a.x, foot); c.scale(1, .7); c.translate(-a.x, -foot); }
  drawPaintedMotion(c, name, a.x, foot, def.sheet, { time, facing: a.facing, still: frozen, alpha: a.type === 'FU24' ? 1 - a.sign * .4 : def.water ? .9 : 1 }); c.restore();
  if (a.type === 'FU17' && a.sign > .05) for (const r of [26, 46, 66]) { c.strokeStyle = `rgba(233,190,232,${a.sign * .6})`; c.lineWidth = 2; c.beginPath(); c.arc(a.x, floor - 24, r + (still ? 0 : (1 - a.sign) * 30), Math.PI, 0); c.stroke(); }
}
export function drawNature(view, s, t) {
  const n = s.engagement?.nature; if (!n) return; grounds(view, s);
  for (const item of n.hazards) if (item.kind === 'steam' && view.visible(item.x, 200)) jet(view, s, item);
  for (const plants of [true, false]) for (const a of n.creatures) if (Boolean(LIVING[a.type].plant) === plants && !['cling', 'dive'].includes(a.mode) && view.visible(a.x, 220)) draw(view, s, a, t);
}
/** What sits on the hull, or falls on it, passes in front of the machine. */
export function drawNatureFront(view, s, t) { for (const a of s.engagement?.nature?.creatures || []) if (['cling', 'dive'].includes(a.mode)) draw(view, s, a, t); }
export function drawNatureLabels(view, s) {
  const c = view.ctx, n = s.engagement?.nature; if (!n) return; const p = s.player;
  const named = new Set();
  for (const a of [...n.creatures].sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))) {
    if (named.has(a.type) || !a.alive || underGround(a) || Math.abs(a.x - p.x) > 460) continue; named.add(a.type);
    const y = groundUnder(s, a.x) - a.up - a.h - 22, looking = n.looking?.type === a.type; write(c, `${n.notes[a.type] ? '✓ ' : ''}${LIVING[a.type].name.toUpperCase()}`, a.x, y, n.notes[a.type] ? '#a6c3aa' : '#dce3cf');
    if (a.type === 'FL09' && !a.masked && a.heard) write(c, a.side < 0 ? `◀ ${a.heard}` : `${a.heard} ▶`, a.x, y - 15, '#efd9a0', 13);
    if (a.type === 'FL08') write(c, a.worn >= 1 ? 'NE FILTRE PLUS' : `FILTRE ${Math.ceil((1 - a.worn) * 100)} %`, a.x, y - 15, a.worn > .6 ? '#e8a06a' : '#a6c3aa', 12);
    if (looking) { c.fillStyle = '#10191bd0'; c.fillRect(a.x - 32, y + 4, 64, 6); c.fillStyle = '#9fd0d2'; c.fillRect(a.x - 31, y + 5, 62 * Math.min(1, n.looking.k), 4); }
  }
}
