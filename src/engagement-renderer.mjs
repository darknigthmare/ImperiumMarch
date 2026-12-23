/** Draws the training grounds from the simulated state. Writes nothing back. */
import { drawPaintedMotion } from './painted-motions.mjs';
import { drawPaintedName } from './painted-cells.mjs';
import { drawPaintedNacreSceneryPart } from './painted-nacre-scenery.mjs';
import { drawPaintedNacreCivilian } from './painted-nacre-civilians.mjs';
import { ADVERSARIES } from './adversaries.mjs';
import { VEHICLES } from './vehicles.mjs';
import { partBox, partOpen } from './vehicle-simulation.mjs';
import { unitPresent, LIMITS } from './engagement-simulation.mjs';
import { groundUnder } from './simulation.mjs';

const UNITS = { ...ADVERSARIES, ...VEHICLES };
const INK = { amber: '#e6b46c', pale: '#dce3cf', red: '#e98a62', blue: '#9fd0d2', dark: '#131c1f' };
function line(c, x1, y1, x2, y2, color, width = 2) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function ring(c, x, y, r, k, color) { c.lineWidth = 5; c.strokeStyle = '#131c1fcc'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); }
function label(c, text, x, y, color = INK.pale, size = 11) { c.font = `600 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#10191be0'; c.lineJoin = 'round'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); }
function rubble(c, x, y, w) { for (let i = 0; i < 9; i++) { const k = Math.sin(i * 7.3 + x), px = x + (i / 8 - .5) * w, h = 7 + Math.abs(k) * 13; c.fillStyle = i % 2 ? '#4d4a43' : '#6a655a'; c.beginPath(); c.moveTo(px - 10, y); c.lineTo(px - 4 + k * 3, y - h); c.lineTo(px + 8, y - h * .6); c.lineTo(px + 12, y); c.fill(); } }

// Intact cell, width drawn (0: use the height), height drawn, worked cell.
const LOOKS = {
  box: ['relay/consoles/post-working', 0, 50], papers: ['relay/consoles/post-idle', 0, 60],
  winch: ['nacre-sites/hydraulics/control-normal', 0, 74], prop: ['foundry-sites/cranes/idle', 90, 0], gauge: ['route/terminals/marker-local', 0, 62], emitter: ['relay/relay-mast/live', 0, 170],
  feed: ['mi18-batteries-1', 0, 54], bridge: ['pl07-6', 170, 0], roof: ['foundry-sites/cranes/idle', 320, 0], circuit: ['relay/consoles/post-working', 0, 58, 'relay/consoles/post-idle'], barge: ['nacre/veille-aval/waiting', 230, 0],
  parley: ['vesper/machinery/radio-available', 0, 56, 'vesper/machinery/radio-contacted'], stock: ['transport/cargo/sealed', 112, 0], home: ['vesper/housing/active', 150, 0], granary: ['pl07-5', 0, 140],
  marker: ['route/terminals/marker-local', 0, 66], pump: ['mi26-1', 0, 66, 'mi26-2'], leak: ['nacre-sites/hydraulics/control-normal', 0, 66], cooler: ['foundry-sites/thermal/deck-hot', 150, 0, 'foundry-sites/thermal/deck-cooled'], conduit: ['foundry-sites/valves/warning', 0, 86, 'foundry-sites/valves/closed'], valve: ['chemical/valves/normal', 0, 76, 'chemical/valves/operated'], generator: ['relay/consoles/post-working', 0, 58, 'relay/consoles/post-idle'], den: ['pl05-5', 190, 0], bracelets: ['route/terminals/terminal-working', 0, 58, 'route/terminals/terminal-idle'], archive: ['mi30-1', 0, 78, 'mi30-3'], lever: ['mi28-1', 0, 54, 'mi28-3'],
};
const RUBBLE = 'vesper-scenery/props/slate-rubble';
const DRAWN = {
  wall: (c, site, y) => wall(c, site, y), stone() {}, stairs() {}, wreck() {},
  brush(c, site, y, t) { // Green wood heaped on embers.
    if (!site.done) { const g = c.createRadialGradient(site.x, y - 14, 4, site.x, y - 14, 92); g.addColorStop(0, '#ff9b4a90'); g.addColorStop(1, '#ff7a2a00'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.beginPath(); c.arc(site.x, y - 14, 92, 0, 7); c.fill(); c.restore(); }
    for (let i = 0; i < 26; i++) { const k = Math.sin(i * 5.7), m = Math.cos(i * 3.1), h = site.h * (1 - Math.abs(k) * .75), x = site.x + k * site.w * .5; line(c, x - 26 * m, y - h * .25, x + 24 * m, y - h * (.7 + .3 * Math.abs(m)), i % 3 ? '#3a3226' : '#6b5a3c', 4 + (i % 3)); }
    for (let i = 0; i < 9; i++) { const k = Math.sin(i * 4.3); c.fillStyle = i % 2 ? '#4b5a3a' : '#33402c'; c.beginPath(); c.ellipse(site.x + k * site.w * .42, y - site.h * (.95 - Math.abs(k) * .6), 17, 7, k, 0, 7); c.fill(); }
    if (!site.done) for (let i = 0; i < 6; i++) { const x = site.x + (i - 2.5) * site.w * .13, h = 15 + Math.abs(Math.sin(t * 5 + i * 1.8)) * 15; c.fillStyle = i % 2 ? '#ffce73' : '#f0813a'; c.beginPath(); c.moveTo(x - 6, y - 4); c.quadraticCurveTo(x - 5, y - h * .6, x, y - h); c.quadraticCurveTo(x + 6, y - h * .5, x + 6, y - 4); c.fill(); }
  },
  rock(c, site, y) { if (!drawPaintedNacreSceneryPart(c, { part: 'shore-rock', x: site.x, y: y + 5, height: site.h * 1.18, width: site.w * 1.35 })) rubble(c, site.x, y, site.w); },
  debris(c, site, y) { for (const [dx, k, face] of [[-.24, .8, -1], [.26, .74, 1], [.02, 1.18, 1]]) if (!drawPaintedName(c, RUBBLE, site.x + dx * site.w, y + 4, site.h * k, { facing: face })) rubble(c, site.x, y, site.w); line(c, site.x + site.w * .3, y - 6, site.x - site.w * .04, y - site.h * 1.15, '#2a2f2e', 8); line(c, site.x + site.w * .3, y - 7, site.x - site.w * .04, y - site.h * 1.15 - 1, '#77654a', 4); },
  track(c, site, y) { c.fillStyle = '#26353a'; c.fillRect(site.x - site.w / 2 - 6, y - 5, site.w + 12, 7); for (let i = 0; i < 6; i++) { const x = site.x + (i - 2.5) * site.w / 6; c.fillStyle = '#a9ded5'; c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x, y - 15 - (i % 2) * 5); c.lineTo(x + 4, y - 4); c.closePath(); c.fill(); } },
  pad(c, site, y) { c.fillStyle = '#2b3436'; c.beginPath(); c.ellipse(site.x, y - 1, site.w / 2, 9, 0, 0, 7); c.fill(); c.strokeStyle = '#e1c777'; c.lineWidth = 3; c.setLineDash([16, 10]); c.beginPath(); c.ellipse(site.x, y - 2, site.w / 2 - 8, 6, 0, 0, 7); c.stroke(); c.setLineDash([]); },
};
export const ENGAGEMENT_CELLS = [...new Set(Object.values(LOOKS).flatMap(look => [look[0], look[3]]).filter(Boolean)), RUBBLE];
function wall(c, site, y) {
  const worn = site.hp / site.maxHp, rows = Math.max(2, Math.round(site.h / 15)), h = site.h / rows;
  for (let row = 0; row < rows; row++) { const n = Math.max(2, Math.round(site.w / 24) + (rows - row > rows / 2 ? 1 : 0)), w = (site.w + (rows - row) * 5) / n;
    for (let i = 0; i < n; i++) { const x = site.x + (i - (n - 1) / 2) * w, top = y - (row + 1) * h; if (worn < .5 && row === rows - 1 && i % 2) continue; const g = c.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, '#a59a7c'); g.addColorStop(1, '#5a5444'); c.fillStyle = INK.dark; c.beginPath(); c.roundRect(x - w / 2 - 1, top - 1, w + 2, h + 2, 6); c.fill(); c.fillStyle = g; c.beginPath(); c.roundRect(x - w / 2 + 1, top + 1, w - 2, h - 2, 6); c.fill(); line(c, x - w * .3, top + h * .55, x + w * .3, top + h * .6, '#3c382d66', 1); } }
}
function support(c, e, foot, ground) {
  if (e.perch < 20) return;
  if (e.type === 'EN23') { const g = c.createLinearGradient(0, foot, 0, ground); g.addColorStop(0, '#8a7657'); g.addColorStop(1, '#4c4437'); c.fillStyle = g; for (const k of [0, 1]) { const x = e.spawnX + k * 170; c.beginPath(); c.moveTo(x - 105, ground); c.quadraticCurveTo(x - 50, foot + 2, x - 14, foot + 2); c.lineTo(x + 16, foot + 1); c.quadraticCurveTo(x + 60, foot + 6, x + 110, ground); c.fill(); } return; }
  const w = e.type === 'EN34' ? 116 : 96, g = c.createLinearGradient(e.x - w / 2, 0, e.x + w / 2, 0); g.addColorStop(0, '#3a4346'); g.addColorStop(.3, '#7f867c'); g.addColorStop(1, '#40484a');
  c.fillStyle = INK.dark; c.fillRect(e.x - w / 2 - 2, foot, w + 4, ground - foot); c.fillStyle = g; c.fillRect(e.x - w / 2, foot + 8, w, ground - foot - 8); c.fillStyle = '#8f9486'; c.fillRect(e.x - w / 2 - 8, foot, w + 16, 9); c.fillStyle = INK.dark; c.fillRect(e.x - w / 2 - 8, foot + 9, w + 16, 2);
  for (let y = foot + 34; y < ground - 6; y += 28) line(c, e.x - w / 2, y, e.x + w / 2, y, '#2229', 1.5); c.fillStyle = '#1a2224'; c.fillRect(e.x - 13, ground - 40, 26, 40);
}

export function drawEngagementSites(view, s, t) {
  const c = view.ctx, g = s.engagement;
  for (const e of s.enemies) if (e.perch && view.visible(e.x, 260)) support(c, e, groundUnder(s, e.x) - e.perch, groundUnder(s, e.x));
  for (const site of g.sites) {
    if (!view.visible(site.x, 260) || site.hidden) continue; const y = groundUnder(s, site.x);
    if (site.destroyed) { rubble(c, site.x, y, site.w); continue; }
    if (DRAWN[site.kind]) { DRAWN[site.kind](c, site, y, view.combatReducedMotion ? 0 : t); continue; }
    const [name, width, height, worked] = LOOKS[site.kind], spent = site.done || site.kind === 'archive' && site.docs < 4;
    if (site.kind === 'archive') for (let i = 0; i < 6 - site.docs; i++) { c.fillStyle = '#242221'; c.beginPath(); c.ellipse(site.x + 58 + i * 11, y - 2, 9, 4, 0, 0, 7); c.fill(); }
    if (!drawPaintedName(c, spent && worked || name, site.x, y, height, { width })) { c.fillStyle = '#596059'; c.fillRect(site.x - site.w / 2, y - site.h, site.w, site.h); c.strokeStyle = INK.dark; c.lineWidth = 2; c.strokeRect(site.x - site.w / 2, y - site.h, site.w, site.h); }
  }
  for (const zone of g.zones) { const y = groundUnder(s, zone.x), left = Math.max(0, zone.at - s.elapsed); c.save(); c.globalAlpha = .75; c.strokeStyle = INK.red; c.lineWidth = 2.5; c.setLineDash([12, 8]); c.beginPath(); c.ellipse(zone.x, y - 3, zone.r, 13, 0, 0, 7); c.stroke(); c.setLineDash([]); c.globalAlpha = .28; c.fillStyle = INK.red; c.beginPath(); c.ellipse(zone.x, y - 3, zone.r * Math.max(.1, 1 - left / 2.6), 11, 0, 0, 7); c.fill(); c.restore(); }
  for (const e of s.enemies) if (e.type === 'EN25' && !e.dead && e.mode !== 'calm' && view.visible(e.x, 700)) for (let x = e.zone[0]; x <= e.zone[1]; x += 32) { const y = groundUnder(s, x), on = e.mode === 'hostile' ? 1 : e.telegraph || .25; c.save(); c.globalAlpha = .3 + on * .6; c.fillStyle = e.mode === 'hostile' ? INK.red : '#bfe0c4'; c.beginPath(); c.moveTo(x, y - 9 - on * 5); c.lineTo(x + 5, y - 1); c.lineTo(x - 5, y - 1); c.fill(); c.restore(); }
  for (const item of g.devices) {
    if (!view.visible(item.x, 120)) continue; const y = groundUnder(s, item.x), blink = view.combatReducedMotion || Math.sin(s.elapsed * (item.fuse ? 22 : 7)) > 0;
    if (item.kind === 'cable') { const e = s.enemies.find(unit => unit.id === item.owner), gun = s.enemies.find(unit => unit.squad === e?.squad && unit.type === 'turret'); if (gun) { c.strokeStyle = INK.dark; c.lineWidth = 7; c.beginPath(); c.moveTo(e.x - 8, e.y); c.quadraticCurveTo(item.x, y + 4, gun.x + 14, y - 26); c.stroke(); c.strokeStyle = '#e8c23f'; c.lineWidth = 4; c.stroke(); } }
    else if (item.kind === 'grenade') { c.fillStyle = '#2b3230'; c.beginPath(); c.arc(item.x, y - 6, 6, 0, 7); c.fill(); }
    else if (item.kind === 'speaker') { line(c, item.x, y, item.x, item.y, '#333c3c', 5); c.fillStyle = INK.dark; c.beginPath(); c.moveTo(item.x + 8, item.y - 5); c.lineTo(item.x - 16, item.y - 16); c.lineTo(item.x - 16, item.y + 16); c.lineTo(item.x + 8, item.y + 5); c.fill(); c.fillStyle = '#8d927f'; c.fillRect(item.x - 15, item.y - 13, 4, 26); if (blink) for (const r of [12, 21]) { c.strokeStyle = '#e6b46c99'; c.lineWidth = 2; c.beginPath(); c.arc(item.x - 18, item.y, r, 2.4, 3.9); c.stroke(); } }
    else if (item.kind === 'barrier') { for (const dx of [-14, 14]) line(c, item.x + dx, y, item.x + dx, y - 40, '#3c4543', 5); for (let i = 0; i < 4; i++) line(c, item.x - 15 + i * 8, y - 31, item.x - 9 + i * 8, y - 31, i % 2 ? '#d8b04c' : '#262d2d', 8); }
    else { c.fillStyle = INK.dark; c.beginPath(); c.roundRect(item.x - 14, y - 13, 28, 14, 4); c.fill(); c.fillStyle = item.kind === 'satchel' ? '#8c7446' : '#727a6d'; c.beginPath(); c.roundRect(item.x - 12, y - 11, 24, 10, 3); c.fill(); if (item.kind === 'satchel') line(c, item.x - 7, y - 8, item.x + 5, y - 4, '#efe9d6', 2); }
    if (blink && !['cable', 'speaker', 'barrier'].includes(item.kind)) { c.fillStyle = '#ff7b52'; c.beginPath(); c.arc(item.x, y - 14, 3.5, 0, 7); c.fill(); c.fillStyle = '#ff7b5233'; c.beginPath(); c.arc(item.x, y - 14, 13, 0, 7); c.fill(); }
  }
  for (const item of g.casualties) if (!item.by && !item.done && view.visible(item.x, 80)) { const y = groundUnder(s, item.x); c.fillStyle = '#20282a'; c.beginPath(); c.ellipse(item.x, y - 5, 19, 5, 0, 0, 7); c.fill(); c.fillStyle = '#5c6353'; c.beginPath(); c.ellipse(item.x - 3, y - 7, 13, 4, 0, 0, 7); c.fill(); }
}

const actors = new WeakMap();
/** The painted residents ask for a home and a phase the training people do not have; this stand-in carries them. */
function actorOf(person) {
  if (!actors.has(person)) actors.set(person, { id: person.id, role: 'resident', homeId: 'exercise' });
  return Object.assign(actors.get(person), { x: person.x, y: person.y, h: 36, alive: person.alive, phase: ['roof', 'waiting'].includes(person.state) ? 'waiting' : 'moving' });
}
export function drawEngagementPeople(view, s, t) {
  const c = view.ctx;
  for (const person of s.engagement.people) { if (!view.visible(person.x, 90) || ['aboard', 'loaded', 'lifted', 'gone', 'below'].includes(person.state) || person.safe && Math.abs(person.x - person.goalX) > 4) continue;
    if (!drawPaintedNacreCivilian(c, actorOf(person), { role: 'resident', time: t, reducedMotion: view.combatReducedMotion, allowLost: true, groundY: groundUnder(s, person.x) - (person.up || 0), shadow: (...args) => person.up ? undefined : view.drawShadow(...args) }) && person.alive) view.drawHuman(person, t, true, ''); }
}
/** Frame of a part within reach, with what is left of it. A broken part smokes and says nothing more. */
function drawParts(view, s, e) {
  const c = view.ctx, far = Math.abs(e.x - s.player.x) > 900 || ['surrendered', 'immobilised', 'left', 'calm'].includes(e.mode);
  for (const part of e.parts) {
    const box = partBox(e, part), x = box.x - box.w / 2, y = box.y - box.h / 2;
    if (part.broken) { c.fillStyle = '#14181bb0'; c.beginPath(); c.ellipse(box.x, box.y, box.w * .32, box.h * .34, 0, 0, 7); c.fill(); if (!view.combatReducedMotion) for (let i = 0; i < 4; i++) { const k = (s.elapsed * .5 + i / 4 + Math.abs(part.dx) * .01) % 1; c.fillStyle = `rgba(52,56,56,${.42 * (1 - k)})`; c.beginPath(); c.arc(box.x + Math.sin(i * 3 + k * 4) * 7, box.y - k * 58, 7 + k * 15, 0, 7); c.fill(); } continue; }
    if (far || !partOpen(e, part)) continue; const hot = s.elapsed - (part.flash ?? -9) < .12, color = hot ? '#fff3cf' : INK.amber, n = Math.min(12, box.w * .28, box.h * .4);
    for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + box.w, y, -1, 1], [x, y + box.h, 1, -1], [x + box.w, y + box.h, -1, -1]]) for (const [ink, width] of [['#10191bd0', 5], [color, 2]]) { c.strokeStyle = ink; c.lineWidth = width; c.beginPath(); c.moveTo(px + sx * n, py); c.lineTo(px, py); c.lineTo(px, py + sy * n); c.stroke(); }
    if (part.hp < part.maxHp) { c.fillStyle = '#10191bd0'; c.fillRect(x, y + box.h + 5, box.w, 5); c.fillStyle = color; c.fillRect(x + 1, y + box.h + 6, (box.w - 2) * part.hp / part.maxHp, 3); }
    if (Math.abs(e.x - s.player.x) < 760) label(c, part.rear ? `${part.label} · PAR DERRIÈRE` : part.label, box.x, y - 6, color, 10);
  }
}
/** Friendly vehicles: hull, load and crew are shown from three different facts. */
export function drawEngagementRigs(view, s, t) {
  const c = view.ctx;
  for (const rig of s.engagement.rigs) {
    const ground = groundUnder(s, rig.x), foot = rig.y + rig.h / 2; if (rig.mode === 'away' || rig.over || !view.visible(rig.x, 260) || rig.type === 'VE18' && rig.safe) continue; if (rig.destroyed) { rubble(c, rig.x, ground, rig.w * .9); rubble(c, rig.x - 20, ground - 10, rig.w * .5); continue; }
    view.drawShadow(rig.x, ground, rig.w * .5, 8); const moving = rig.mode === 'drive' && !rig.blocked && !rig.safe || rig.type === 'VE18' && rig.mode !== 'land' || rig.type === 'VE15' && s.engagement.rigs.some(item => item.type === 'VE14' && item.mode === 'drive' && !item.blocked);
    drawPaintedMotion(c, rig.type.toLowerCase(), rig.x, foot, rig.sheet, { time: t, facing: 1, still: view.combatReducedMotion || !moving });
    if (rig.type === 'VE18' && !view.combatReducedMotion && ground - foot < 140) for (let i = 0; i < 6; i++) { const k = (t * 1.4 + i / 6) % 1, side = i % 2 ? 1 : -1; c.fillStyle = `rgba(190,184,160,${.3 * (1 - k)})`; c.beginPath(); c.arc(rig.x + side * (40 + k * 130), ground - 8 - k * 12, 10 + k * 20, 0, 7); c.fill(); }
    if (rig.hp < rig.maxHp * .5) { c.fillStyle = '#2f3636a0'; for (let i = 0; i < 3; i++) { const k = view.combatReducedMotion ? .3 + i * .2 : (t * .6 + i / 3) % 1; c.beginPath(); c.arc(rig.x - 20 + i * 8, rig.y - 20 - k * 60, 8 + k * 14, 0, 7); c.fill(); } }
  }
}
/** Ground signs of a vehicle: a corridor before a pass, a trembling circle before the drill, the water under the barge. */
/** Water let into the ground: stone lips, depth, a moving surface. */
export function drawBasin(c, s, zone, at, still, tint = null) {
  const [a, b] = zone, y = groundUnder(s, at), g = c.createLinearGradient(0, y - 6, 0, y + 74); g.addColorStop(0, '#4b727a'); g.addColorStop(.25, '#274750'); g.addColorStop(1, '#0b1c22'); c.fillStyle = '#1b2629'; c.fillRect(a - 12, y - 12, b - a + 24, 90); c.fillStyle = g; c.fillRect(a, y - 6, b - a, 84);
  for (const x of [a, b]) { c.fillStyle = '#59645f'; c.fillRect(x - 14, y - 14, 28, 92); c.fillStyle = '#8b9489'; c.fillRect(x - 17, y - 17, 34, 7); }
  for (let row = 0; row < 4; row++) { c.strokeStyle = `rgba(196,218,214,${.5 - row * .11})`; c.lineWidth = 2 - row * .3; c.beginPath(); for (let x = a + 16; x <= b - 16; x += 10) { const w = y - 5 + row * 14 + (still ? 0 : Math.sin(x * .045 + row * 2 + s.elapsed * (1.5 - row * .2)) * 2.4); if ((x + row * 37) % 90 < 20) c.moveTo(x, w); else c.lineTo(x, w); } c.stroke(); }
  if (tint) { c.fillStyle = tint; c.fillRect(a, y - 6, b - a, 84); }
}
export function drawVehicleGround(view, s) {
  const c = view.ctx, still = view.combatReducedMotion;
  for (const e of s.enemies) {
    if (e.dead || !VEHICLES[e.type]) continue;
    if (e.lane) { c.save(); for (let x = e.lane[0] - e.lane[1]; x <= e.lane[0] + e.lane[1]; x += 44) { const y = groundUnder(s, x); c.globalAlpha = .35 + .5 * (e.telegraph || .6); c.fillStyle = INK.red; c.beginPath(); c.moveTo(x - 12, y - 8); c.lineTo(x + e.facing * 12, y - 3); c.lineTo(x - 12, y + 2); c.closePath(); c.fill(); } c.restore(); }
    if (e.type === 'VE11' && ['under', 'rise'].includes(e.mode)) { const y = groundUnder(s, e.x), k = e.mode === 'rise' ? e.telegraph : 0; for (let i = 0; i < 7; i++) { const x = e.x + (i - 3) * 17, up = 5 + (still ? 3 : Math.abs(Math.sin(s.elapsed * 9 + i * 2)) * (6 + k * 16)); c.fillStyle = i % 2 ? '#7c6450' : '#4e4138'; c.beginPath(); c.moveTo(x - 11, y + 2); c.lineTo(x, y - up); c.lineTo(x + 11, y + 2); c.closePath(); c.fill(); } if (k) { c.save(); c.strokeStyle = INK.red; c.lineWidth = 3; c.setLineDash([12, 7]); c.beginPath(); c.ellipse(e.x, y - 3, 100, 14, 0, 0, 7); c.stroke(); c.restore(); } }
    if (e.type === 'VE08' && e.zone) { // A cut in the bank: stone lips, dark water, a moving surface.
      drawBasin(c, s, e.zone, e.spawnX, still);
    }
  }
}
/** True when the unit was drawn here. The seven historical types keep their atlas. */
export function drawAdversary(view, s, e, t) {
  const def = UNITS[e.type]; if (!def) return false; if (e.type === 'VE11' && e.mode === 'under') return true;
  const c = view.ctx, foot = e.kind === 'air' ? e.y + e.h / 2 : e.y + e.h / 2, idle = !e.active || e.speed === 0 && e.phase === 'idle' || e.mode === 'immobilised';
  if (e.kind !== 'air' && !['climb', 'plant'].includes(e.mode)) view.drawShadow(e.x, foot, e.w * .55, 6);
  const alpha = e.cloak ? .16 : e.mode === 'left' ? .5 : 1;
  if (e.type === 'VE11' && e.mode === 'rise') { c.save(); c.beginPath(); c.rect(e.x - 220, foot - 300, 440, 300); c.clip(); drawPaintedMotion(c, 've11', e.x, foot + e.h * (1 - e.telegraph ** 2), def.sheet, { time: t, facing: e.facing || -1, still: view.combatReducedMotion }); c.restore(); return true; }
  if (!drawPaintedMotion(c, e.type.toLowerCase(), e.x, foot, def.sheet, { time: t + e.x * .013, facing: e.facing || -1, still: view.combatReducedMotion || idle, alpha })) { if (def.kind === 'infantry' && e.w < 40) view.drawHuman(e, t); else { c.fillStyle = '#5c6458'; c.fillRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h); c.strokeStyle = INK.dark; c.lineWidth = 2; c.strokeRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h); } }
  if (e.cloak) { c.save(); c.strokeStyle = '#d9f0e455'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const x = e.x - 9 + i * 9 + (view.combatReducedMotion ? 0 : Math.sin(s.elapsed * 3 + i) * 2); line(c, x, foot - 38, x + 2, foot - 3, '#d9f0e455', 1.5); } c.restore(); }
  if (e.parts) drawParts(view, s, e);
  return true;
}
const AIMED = new Set(['VE03', 'VE07', 'VE08', 'EN04', 'EN05', 'EN06', 'EN07', 'EN08', 'EN17', 'EN19', 'EN23', 'EN25', 'EN26', 'EN27', 'EN29', 'EN32', 'EN34']);
/** A weapon keeps its aiming line. Any other act shows how much of it is done. */
export function drawAdversaryTell(view, s, e) {
  if (e.phase !== 'attack') return; const c = view.ctx, jam = s.engagement.effects.jam;
  if (!UNITS[e.type] || AIMED.has(e.type) || e.type === 'VE16' && e.stage === 0) { view.drawTelegraph(e, s); if (jam) for (const dx of [-74, 82]) view.drawTelegraph({ ...e, targetX: e.targetX + dx, targetY: e.targetY - 18 }, s); return; }
  ring(c, e.x, e.y - e.h / 2 - 22, 10, e.telegraph, e.telegraph > .66 ? INK.red : INK.amber);
}

export function drawEngagementFront(view, s, t) {
  const c = view.ctx, g = s.engagement, still = view.combatReducedMotion, tie = g.effects.tether;
  if (tie) { const e = s.enemies.find(unit => unit.id === tie.id), foot = s.player.feet[tie.foot]; if (e && foot) { const slack = Math.max(0, 60 - Math.abs(e.x - foot.x) * .1); c.strokeStyle = INK.dark; c.lineWidth = 5; c.beginPath(); c.moveTo(e.x, e.y - 8); c.quadraticCurveTo((e.x + foot.x) / 2, (e.y + foot.y) / 2 + slack, foot.x, foot.y - 34); c.stroke(); c.strokeStyle = '#c7b98d'; c.lineWidth = 2.5; c.stroke(); } }
  const haul = g.effects.haul; if (haul) { const e = s.enemies.find(unit => unit.id === haul.id), foot = e && s.player.feet.reduce((a, b) => Math.abs(a.x - e.x) < Math.abs(b.x - e.x) ? a : b); if (e) for (const id of haul.lines) { const box = partBox(e, e.parts.find(part => part.id === id)); for (const [ink, width] of [[INK.dark, 6], ['#c9c2a4', 2.5]]) { c.strokeStyle = ink; c.lineWidth = width; c.beginPath(); c.moveTo(box.x, box.y); c.quadraticCurveTo((box.x + foot.x) / 2, Math.max(box.y, foot.y - 30) + 8, foot.x, foot.y - 30); c.stroke(); } } }
  for (const cloud of g.clouds) {
    const veil = cloud.kind === 'veil', n = veil ? 9 : 10; if (!view.visible(cloud.x, cloud.w)) continue;
    for (let i = 0; i < n; i++) { const sway = still ? 0 : Math.sin(s.elapsed * .7 + i * 1.9) * 8, x = cloud.x + (i / (n - 1) - .5) * cloud.w * .8, y = cloud.y + (veil ? 0 : Math.sin(i * 2.4) * cloud.h * .28) + sway;
      if (veil) { const q = c.createLinearGradient(0, cloud.y - cloud.h / 2, 0, cloud.y + cloud.h / 2); q.addColorStop(0, '#dff5ea00'); q.addColorStop(.35, '#cfeadfa8'); q.addColorStop(1, '#8fb9ad5c'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 24 + sway, cloud.y - cloud.h / 2); c.quadraticCurveTo(x + 12, cloud.y, x - 22, cloud.y + cloud.h / 2); c.lineTo(x + 22, cloud.y + cloud.h / 2); c.quadraticCurveTo(x + 34, cloud.y, x + 18 + sway, cloud.y - cloud.h / 2); c.fill(); }
      else { const r = cloud.w * .34, q = c.createRadialGradient(x, y, r * .1, x, y, r); const foul = cloud.kind === 'toxic'; q.addColorStop(0, foul ? '#8f8a72b8' : '#c3c6bcc0'); q.addColorStop(1, foul ? '#4c483a00' : '#6b767400'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
  }
}
const RIG_STATE = { stalled: 'EN PANNE', land: 'EMBARQUEMENT', hover: 'EN ATTENTE', broken: 'DÉSACCORDÉ' };
const STATE = { surrendered: 'RENDU', calm: 'APAISÉ', immobilised: 'IMMOBILISÉE', confiscated: 'DÉSARMÉ' };
export function drawEngagementLabels(view, s) {
  const c = view.ctx, g = s.engagement;
  for (const rig of g.rigs) if (!rig.destroyed && !rig.over && rig.mode !== 'away' && !(rig.type === 'VE18' && rig.safe) && view.visible(rig.x, 120)) { const y = rig.y - rig.h / 2 - 26, text = rig.safe ? 'À L’ABRI' : rig.blocked ? 'VOIE BARRÉE' : RIG_STATE[rig.mode] || ''; label(c, `${rig.name.toUpperCase()}${text ? ` · ${text}` : ''}`, rig.x, y, INK.blue); c.fillStyle = '#10191bd0'; c.fillRect(rig.x - 46, y + 5, 92, 6); c.fillStyle = INK.blue; c.fillRect(rig.x - 45, y + 6, 90 * rig.hp / rig.maxHp, 4); if (rig.mode === 'stalled') { c.fillStyle = INK.amber; c.fillRect(rig.x - 45, y + 13, 90 * Math.min(1, rig.clock / 6), 3); } }
  for (const site of g.sites) if (site.label && !site.destroyed && !site.hidden && view.visible(site.x, 60)) { const top = groundUnder(s, site.x) - Math.max(site.h, LOOKS[site.kind]?.[2] || 0) - 14; label(c, site.kind === 'archive' ? `${site.label} · ${site.docs} / 6` : site.label, site.x, top, site.done ? '#a6c3aa' : INK.amber); if (site.hp < site.maxHp) { c.fillStyle = INK.dark; c.fillRect(site.x - 26, top + 4, 52, 4); c.fillStyle = INK.amber; c.fillRect(site.x - 26, top + 4, 52 * site.hp / site.maxHp, 4); } }
  for (const e of s.enemies) { const def = UNITS[e.type]; if (!def || e.dead || e.cloak || !unitPresent(s, e) || !view.visible(e.x, 40) || ['climb', 'plant', 'grip'].includes(e.mode)) continue; const far = Math.abs(e.x - s.player.x) > 760 && !STATE[e.mode]; if (far) continue; label(c, STATE[e.mode] || def.name.toUpperCase(), e.x, e.y - e.h / 2 - (e.kind === 'infantry' && e.w < 40 ? 44 : 40), STATE[e.mode] ? '#a6c3aa' : INK.pale); }
}
/** What is being done to the walker right now, in words, with the time or the share left. */
export function drawEngagementHud(view, s) {
  const fx = s.engagement.effects, now = s.elapsed, c = view.ctx, x = Math.max(150, s.player.x - view.cameraX), rows = [];
  if (fx.link > .02) rows.push(['LIAISON EXTÉRIEURE', fx.link, INK.red]); if (fx.locked > now) rows.push([`TIR SUSPENDU · ${(fx.locked - now).toFixed(1).replace('.', ',')} s`, (fx.locked - now) / 6, INK.red]);
  if (fx.track > .02) rows.push(['ROUTE RELEVÉE', fx.track, INK.amber]); if (fx.marked > now) rows.push(['MARQUÉ', (fx.marked - now) / LIMITS.mark, INK.amber]); if (fx.dazzled > now) rows.push(['OPTIQUE BROUILLÉE', (fx.dazzled - now) / 3, INK.amber]);
  if (fx.angle > now) rows.push(['ANGLE DONNÉ', (fx.angle - now) / 6, INK.blue]); if (fx.tether) rows.push(['CÂBLE SUR LA JAMBE', fx.tether.braced / 3, INK.amber]); const e = fx.boarder && s.enemies.find(unit => unit.id === fx.boarder); if (e) rows.push([`ABORDAGE · ${Math.max(0, LIMITS.climb - (s.stats.steps - e.steps))} PAS`, e.telegraph, INK.red]);
  if (fx.haul) rows.push([`${fx.haul.lines.length} CÂBLE${fx.haul.lines.length > 1 ? 'S' : ''} · ANCREZ-VOUS`, fx.haul.braced / 4, INK.red]);
  if (fx.jam) rows.push(['VISÉES DÉDOUBLÉES', 1, INK.blue]);
  rows.forEach(([text, k, color], i) => { const y = s.player.y - s.player.height / 2 - 74 - i * 27; c.fillStyle = '#10191bd0'; c.fillRect(x - 78, y - 15, 156, 23); c.fillStyle = '#3a4644'; c.fillRect(x - 72, y + 2, 144, 3); c.fillStyle = color; c.fillRect(x - 72, y + 2, 144 * Math.max(0, Math.min(1, k)), 3); label(c, text, x, y - 2, color, 13); });
}
