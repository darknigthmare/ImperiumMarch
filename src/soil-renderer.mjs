/** Draws the matter underfoot, the decks, the low passages and the armoured faces. It reads the rules and writes nothing. */
import { groundUnder } from './simulation.mjs';
import { drawPaintedName } from './painted-cells.mjs';
import { drawPaintedNacreCivilian } from './painted-nacre-civilians.mjs';
import { MATTERS, deckLimit, footLoad } from './soil-simulation.mjs';
import { drawBasin } from './engagement-renderer.mjs';

const noise = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
function label(c, text, x, y, color = '#e8e2cf', size = 11) { c.font = `600 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#101918'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); }
/** A band that follows the real ground line, faded at both ends. */
function band(c, s, zone, depth, stops) {
  const [a, b] = zone, y0 = groundUnder(s, a), g = c.createLinearGradient(0, y0 - 6, 0, y0 + depth + 20); stops.forEach(([k, color]) => g.addColorStop(k, color));
  c.fillStyle = g; c.beginPath(); c.moveTo(a, groundUnder(s, a) + 1); for (let x = a; x <= b; x += 16) c.lineTo(x, groundUnder(s, x) - 3 * Math.min(1, (x - a) / 40, (b - x) / 40)); c.lineTo(b, groundUnder(s, b) + 1);
  for (let x = b; x >= a; x -= 16) c.lineTo(x, groundUnder(s, x) + depth * Math.min(1, (x - a) / 70, (b - x) / 70) * (.75 + noise(Math.round(x / 16)) * .3)); c.closePath(); c.fill();
}
const PATCH = {
  mud(c, s, zone, t) { band(c, s, zone, 34, [[0, '#5b4a36'], [.35, '#3d3124'], [1, '#2a221900']]);
    for (let i = 0, x = zone[0] + 40; x < zone[1] - 40; x += 62, i++) { const w = 20 + noise(i) * 24, y = groundUnder(s, x) + 1; c.fillStyle = '#8fa0a088'; c.beginPath(); c.ellipse(x, y, w, 3.4, 0, 0, 7); c.fill(); c.fillStyle = '#d7e0da55'; c.beginPath(); c.ellipse(x - w * .2 + Math.sin(t * .6 + i) * 2, y - .8, w * .45, 1.1, 0, 0, 7); c.fill(); } },
  ice(c, s, zone) { band(c, s, zone, 30, [[0, '#e3f3f6'], [.3, '#8fc0cbcc'], [1, '#5d93a200']]); },
  rubble(c, s, zone) { band(c, s, zone, 20, [[0, '#6d675b'], [1, '#48433a00']]); for (let i = 0, x = zone[0] + 30; x < zone[1] - 20; x += 74, i++) drawPaintedName(c, 'vesper-scenery/props/slate-rubble', x, groundUnder(s, x) + 7, 20 + noise(i) * 15, { facing: i % 2 ? 1 : -1 }); },
  steel(c, s, zone) { band(c, s, zone, 14, [[0, '#a9b0aa'], [.4, '#646c69'], [1, '#3a424100']]); for (let x = zone[0] + 14; x < zone[1]; x += 44) { c.fillStyle = '#2b3331'; c.beginPath(); c.arc(x, groundUnder(s, x) + 4, 2, 0, 7); c.fill(); } },
};
function deck(view, s, item, t) {
  const c = view.ctx, [a, b] = item.zone, y = groundUnder(s, (a + b) / 2), still = view.combatReducedMotion, sag = item.broken ? 0 : item.fatigue * 7, below = s.engagement.people.filter(person => person.deck === item.id);
  if (below.length) { // A room under the boards: lamp light, and the people who live there.
    const g = c.createLinearGradient(0, y, 0, y + 96); g.addColorStop(0, '#1c1a17'); g.addColorStop(1, '#2f281e'); c.fillStyle = g; c.fillRect(a, y, b - a, 96); const lamp = c.createRadialGradient((a + b) / 2, y + 34, 4, (a + b) / 2, y + 40, (b - a) * .42); lamp.addColorStop(0, '#ffcf83aa'); lamp.addColorStop(1, '#ffcf8300'); if (!item.broken) { c.fillStyle = lamp; c.fillRect(a, y, b - a, 96); }
    for (const person of below) if (person.alive || item.broken) drawPaintedNacreCivilian(c, { ...person, role: 'resident', y: y + 72 }, { role: 'resident', time: t, reducedMotion: true, allowLost: true, groundY: y + 90, shadow() {} });
    c.fillStyle = '#171513'; c.fillRect(a, y + 90, b - a, 8);
  } else drawBasin(c, s, [a, b], (a + b) / 2, still);
  for (const x of [a, b]) { c.fillStyle = '#4a4f48'; c.fillRect(x - 13, y - 8, 26, 104); c.fillStyle = '#7e8479'; c.fillRect(x - 16, y - 10, 32, 8); }
  const site = s.engagement.sites.find(other => other.id === item.prop); if (site?.done && !item.broken) for (let x = a + 60; x < b - 20; x += 90) { c.fillStyle = '#c39a55'; c.fillRect(x - 5, y + 10, 10, 82); c.fillStyle = '#e0b86c'; c.fillRect(x - 17, y + 9, 34, 7); }
  const n = Math.round((b - a) / 34), w = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const k = (i + .5) / n, dip = Math.sin(k * Math.PI) * sag, x = a + i * w; c.save(); c.translate(x + w / 2, y - 7 + dip);
    if (item.broken) { if (i > 1 && i < n - 2) { c.translate((noise(i) - .5) * 26, 62 + noise(i * 3) * 20); c.rotate((noise(i * 7) - .5) * 2.2); } else c.rotate(i < n / 2 ? .22 : -.22); }
    const g = c.createLinearGradient(0, 0, 0, 13); g.addColorStop(0, i % 2 ? '#8d7452' : '#7c6648'); g.addColorStop(1, '#3b3024'); c.fillStyle = g; c.fillRect(-w / 2 + 1, 0, w - 2, 13); c.fillStyle = '#1d1812'; c.fillRect(-w / 2 + 5, 4, 2, 2); c.fillRect(w / 2 - 7, 4, 2, 2);
    if (!item.broken && noise(i * 5 + 2) < item.fatigue) { c.strokeStyle = '#120d08'; c.lineWidth = 1.6 + item.fatigue * 1.6; c.beginPath(); c.moveTo(-w * .3, 0); c.lineTo(-w * .05, 5); c.lineTo(-w * .12, 9); c.lineTo(w * .2, 13); c.stroke(); } c.restore();
  }
}
function lintel(view, s, gate) {
  const c = view.ctx, y = groundUnder(s, gate.x), job = s.engagement.job, lift = 130 * (gate.open ? 1 : job?.id === gate.site ? job.progress : 0), top = y - gate.clear - lift, h = 46, a = gate.x - gate.w / 2, b = gate.x + gate.w / 2;
  for (const x of [a + 12, b - 12]) { const g = c.createLinearGradient(x - 11, 0, x + 11, 0); g.addColorStop(0, '#2b2f2f'); g.addColorStop(.4, '#7f8278'); g.addColorStop(1, '#31383a'); c.fillStyle = g; c.fillRect(x - 11, y - gate.clear - 190, 22, gate.clear + 190); c.fillStyle = '#23292a'; c.fillRect(x - 20, y - 10, 40, 11); for (let k = y - 40; k > y - gate.clear - 180; k -= 46) { c.fillStyle = '#9a9b8c'; c.fillRect(x - 13, k, 26, 5); } }
  const g = c.createLinearGradient(0, top - h, 0, top); g.addColorStop(0, '#9a7a56'); g.addColorStop(.35, '#6b5340'); g.addColorStop(1, '#2d2522'); c.fillStyle = g; c.fillRect(a - 14, top - h, gate.w + 28, h); c.fillStyle = '#1e1a18'; c.fillRect(a - 14, top - 3, gate.w + 28, 3);
  c.save(); c.beginPath(); c.rect(a - 14, top - 14, gate.w + 28, 11); c.clip(); for (let x = a - 30; x < b + 30; x += 26) { c.fillStyle = '#d9a942'; c.beginPath(); c.moveTo(x, top - 3); c.lineTo(x + 13, top - 3); c.lineTo(x + 24, top - 14); c.lineTo(x + 11, top - 14); c.fill(); } c.restore();
  for (let x = a; x < b; x += 24) { c.fillStyle = '#c2a37c'; c.beginPath(); c.arc(x, top - h + 9, 2.4, 0, 7); c.fill(); }
}
export function drawSoil(view, s, t) {
  const g = s.engagement; if (!g.soil && !g.gates.length) return; const c = view.ctx, open = (a, b) => view.visible((a + b) / 2, (b - a) / 2 + 120);
  if (g.soil) { for (const patch of g.soil.patches) if (open(...patch.zone)) PATCH[patch.kind](c, s, patch.zone, view.combatReducedMotion ? 0 : t); for (const item of g.soil.decks) if (open(...item.zone)) deck(view, s, item, t); }
  for (const gate of g.gates) if (gate.kind === 'lintel' && view.visible(gate.x, gate.w)) lintel(view, s, gate);
}
export function drawSoilFront(view, s) {
  const g = s.engagement, c = view.ctx; if (!g.soil) return;
  for (const e of s.enemies) if (e.skin && !e.dead && view.visible(e.x, 120)) {
    const k = e.skin.hp / e.skin.max, y = e.y + e.h / 2; if (k <= 0) continue; const lean = Math.min(1.15, e.skin.tilt * Math.PI / 180), h = e.h * .95, foot = e.x + e.facing * (e.w * .5 + 12), top = foot - e.facing * Math.min(e.w * .7, h * Math.tan(lean) * .55);
    const q = c.createLinearGradient(foot, y, top, y - h); q.addColorStop(0, '#3c4442'); q.addColorStop(.5, '#9aa096'); q.addColorStop(1, '#5a625f'); c.strokeStyle = '#151b1c'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(foot, y - 4); c.lineTo(top, y - h); c.stroke(); c.strokeStyle = q; c.lineWidth = 10; c.stroke(); c.lineCap = 'butt';
    for (let i = 0; i < Math.round((1 - k) * 7); i++) { const m = .15 + noise(i + e.x) * .7; c.fillStyle = '#12181a'; c.beginPath(); c.arc(foot + (top - foot) * m, y - 4 - (h - 4) * m, 3.2, 0, 7); c.fill(); }
  }
  for (const pulse of g.soil.pulses) { const site = g.sites.find(item => item.id === pulse.site); if (site.destroyed || site.done || !view.visible(site.x, pulse.range)) continue; const y = groundUnder(s, site.x) - 70, age = s.elapsed - (pulse.fired ?? -9), sign = pulse.state === 'sign' ? 1 - (pulse.at - s.elapsed) / 1.6 : 0;
    if (sign) { c.strokeStyle = `rgba(150,214,232,${.3 + sign * .6})`; c.lineWidth = 3; c.beginPath(); c.arc(site.x, y, 60 * (1 - sign) + 12, 0, 7); c.stroke(); } if (age < .6) { c.strokeStyle = `rgba(190,236,246,${.8 * (1 - age / .6)})`; c.lineWidth = 6 * (1 - age / .6) + 1; c.beginPath(); c.arc(site.x, y, view.combatReducedMotion ? pulse.range : pulse.range * age / .6, 0, 7); c.stroke(); } }
}
export function drawSoilLabels(view, s) {
  const g = s.engagement, c = view.ctx; for (const gate of g.gates) if (!gate.open && gate.clear < 300 && view.visible(gate.x, gate.w)) label(c, gate.kind === 'lintel' ? 'PASSAGE BAS' : 'MURET', gate.x, gate.kind === 'lintel' ? groundUnder(s, gate.x) - gate.clear - 56 : groundUnder(s, gate.x) - gate.clear - 14, '#f0c564');
  if (!g.soil) return; for (const patch of g.soil.patches) if (view.visible((patch.zone[0] + patch.zone[1]) / 2, 40)) { const x = (patch.zone[0] + patch.zone[1]) / 2; label(c, MATTERS[patch.kind].name, x, groundUnder(s, x) + 44, '#cfcab8', 10); }
  for (const item of g.soil.decks) { const x = (item.zone[0] + item.zone[1]) / 2; if (!view.visible(x, 200)) continue; const y = groundUnder(s, x) + 122, load = footLoad(s.walker);
    label(c, item.broken ? 'EFFONDRÉ' : item.probed ? `PORTE ${String(Math.round(deckLimit(s, item) * 10) / 10).replace('.', ',')} T · VOUS ${String(load).replace('.', ',')} T PAR APPUI` : 'CHARGE INCONNUE', x, y, item.broken || item.fatigue > .66 ? '#ff9a78' : '#e8e2cf'); if (!item.broken) { c.fillStyle = '#121a1bd0'; c.fillRect(x - 60, y + 6, 120, 6); c.fillStyle = item.fatigue > .66 ? '#e07c65' : item.fatigue > .3 ? '#f0c564' : '#8fc7b0'; c.fillRect(x - 59, y + 7, 118 * (1 - item.fatigue), 4); } }
  for (const mark of g.soil.marks) { const k = (mark.until - s.elapsed) / 1.1; c.save(); c.globalAlpha = Math.min(1, k * 2); label(c, mark.word, mark.x, mark.y - 30 - (view.combatReducedMotion ? 0 : (1 - k) * 22), mark.word === 'RICOCHET' ? '#a9d8e6' : mark.word === 'BLINDAGE ENTAMÉ' ? '#f0c564' : '#ff9a78', 14); c.restore(); }
}
