/** Draws the training grounds from the simulated state. Writes nothing back. */
import { drawPaintedMotion } from './painted-motions.mjs';
import { drawPaintedName } from './painted-cells.mjs';
import { drawPaintedNacreCivilian } from './painted-nacre-civilians.mjs';
import { ADVERSARIES } from './adversaries.mjs';
import { unitPresent, LIMITS } from './engagement-simulation.mjs';
import { groundUnder } from './simulation.mjs';

const INK = { amber: '#e6b46c', pale: '#dce3cf', red: '#e98a62', blue: '#9fd0d2', dark: '#131c1f' };
function line(c, x1, y1, x2, y2, color, width = 2) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function ring(c, x, y, r, k, color) { c.lineWidth = 5; c.strokeStyle = '#131c1fcc'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.lineWidth = 3; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); }
function label(c, text, x, y, color = INK.pale, size = 11) { c.font = `600 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#10191be0'; c.lineJoin = 'round'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); }
function rubble(c, x, y, w) { for (let i = 0; i < 9; i++) { const k = Math.sin(i * 7.3 + x), px = x + (i / 8 - .5) * w, h = 7 + Math.abs(k) * 13; c.fillStyle = i % 2 ? '#4d4a43' : '#6a655a'; c.beginPath(); c.moveTo(px - 10, y); c.lineTo(px - 4 + k * 3, y - h); c.lineTo(px + 8, y - h * .6); c.lineTo(px + 12, y); c.fill(); } }

// Intact cell, width drawn (0: use the height), height drawn, worked cell.
const LOOKS = {
  feed: ['mi18-batteries-1', 0, 54], bridge: ['pl07-6', 170, 0], roof: ['foundry-sites/cranes/idle', 320, 0], circuit: ['relay/consoles/post-working', 0, 58, 'relay/consoles/post-idle'], barge: ['nacre/veille-aval/waiting', 230, 0],
  parley: ['vesper/machinery/radio-available', 0, 56, 'vesper/machinery/radio-contacted'], stock: ['transport/cargo/sealed', 112, 0], home: ['vesper/housing/active', 150, 0], granary: ['pl07-5', 0, 140],
  marker: ['route/terminals/marker-local', 0, 66], pump: ['mi26-1', 0, 66, 'mi26-2'], bracelets: ['route/terminals/terminal-working', 0, 58, 'route/terminals/terminal-idle'], archive: ['mi30-1', 0, 78, 'mi30-3'], lever: ['mi28-1', 0, 54, 'mi28-3'],
};
export const ENGAGEMENT_CELLS = [...new Set(Object.values(LOOKS).flatMap(look => [look[0], look[3]]).filter(Boolean))];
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
    if (!view.visible(site.x, 260)) continue; const y = groundUnder(s, site.x);
    if (site.destroyed) { rubble(c, site.x, y, site.w); continue; }
    if (site.kind === 'wall') { wall(c, site, y); continue; }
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

export function drawEngagementPeople(view, s, t) {
  const c = view.ctx;
  for (const person of s.engagement.people) { if (!view.visible(person.x, 90) || ['aboard', 'loaded', 'gone'].includes(person.state) || person.safe && Math.abs(person.x - person.goalX) > 4) continue;
    if (!drawPaintedNacreCivilian(c, person, { role: 'resident', time: t, reducedMotion: view.combatReducedMotion, allowLost: true, groundY: groundUnder(s, person.x), shadow: (...args) => view.drawShadow(...args) }) && person.alive) view.drawHuman(person, t, true, ''); }
}
/** True when the unit was drawn here. The seven historical types keep their atlas. */
export function drawAdversary(view, s, e, t) {
  const def = ADVERSARIES[e.type]; if (!def) return false;
  const c = view.ctx, foot = e.kind === 'air' ? e.y + e.h / 2 : e.y + e.h / 2, idle = !e.active || e.speed === 0 && e.phase === 'idle' || e.mode === 'immobilised';
  if (e.kind !== 'air' && !['climb', 'plant'].includes(e.mode)) view.drawShadow(e.x, foot, e.w * .55, 6);
  const alpha = e.cloak ? .16 : e.mode === 'left' ? .5 : 1;
  if (!drawPaintedMotion(c, e.type.toLowerCase(), e.x, foot, def.sheet, { time: t + e.x * .013, facing: e.facing || -1, still: view.combatReducedMotion || idle, alpha })) { if (def.kind === 'infantry' && e.w < 40) view.drawHuman(e, t); else { c.fillStyle = '#5c6458'; c.fillRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h); c.strokeStyle = INK.dark; c.lineWidth = 2; c.strokeRect(e.x - e.w / 2, e.y - e.h / 2, e.w, e.h); } }
  if (e.cloak) { c.save(); c.strokeStyle = '#d9f0e455'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const x = e.x - 9 + i * 9 + (view.combatReducedMotion ? 0 : Math.sin(s.elapsed * 3 + i) * 2); line(c, x, foot - 38, x + 2, foot - 3, '#d9f0e455', 1.5); } c.restore(); }
  return true;
}
const AIMED = new Set(['EN04', 'EN05', 'EN06', 'EN07', 'EN08', 'EN17', 'EN19', 'EN23', 'EN25', 'EN26', 'EN27', 'EN29', 'EN32', 'EN34']);
/** A weapon keeps its aiming line. Any other act shows how much of it is done. */
export function drawAdversaryTell(view, s, e) {
  if (e.phase !== 'attack') return; const c = view.ctx, jam = s.engagement.effects.jam;
  if (!ADVERSARIES[e.type] || AIMED.has(e.type)) { view.drawTelegraph(e, s); if (jam) for (const dx of [-74, 82]) view.drawTelegraph({ ...e, targetX: e.targetX + dx, targetY: e.targetY - 18 }, s); return; }
  ring(c, e.x, e.y - e.h / 2 - 22, 10, e.telegraph, e.telegraph > .66 ? INK.red : INK.amber);
}

export function drawEngagementFront(view, s, t) {
  const c = view.ctx, g = s.engagement, still = view.combatReducedMotion, tie = g.effects.tether;
  if (tie) { const e = s.enemies.find(unit => unit.id === tie.id), foot = s.player.feet[tie.foot]; if (e && foot) { const slack = Math.max(0, 60 - Math.abs(e.x - foot.x) * .1); c.strokeStyle = INK.dark; c.lineWidth = 5; c.beginPath(); c.moveTo(e.x, e.y - 8); c.quadraticCurveTo((e.x + foot.x) / 2, (e.y + foot.y) / 2 + slack, foot.x, foot.y - 34); c.stroke(); c.strokeStyle = '#c7b98d'; c.lineWidth = 2.5; c.stroke(); } }
  for (const cloud of g.clouds) {
    const veil = cloud.kind === 'veil', n = veil ? 9 : 10; if (!view.visible(cloud.x, cloud.w)) continue;
    for (let i = 0; i < n; i++) { const sway = still ? 0 : Math.sin(s.elapsed * .7 + i * 1.9) * 8, x = cloud.x + (i / (n - 1) - .5) * cloud.w * .8, y = cloud.y + (veil ? 0 : Math.sin(i * 2.4) * cloud.h * .28) + sway;
      if (veil) { const q = c.createLinearGradient(0, cloud.y - cloud.h / 2, 0, cloud.y + cloud.h / 2); q.addColorStop(0, '#dff5ea00'); q.addColorStop(.35, '#cfeadfa8'); q.addColorStop(1, '#8fb9ad5c'); c.fillStyle = q; c.beginPath(); c.moveTo(x - 24 + sway, cloud.y - cloud.h / 2); c.quadraticCurveTo(x + 12, cloud.y, x - 22, cloud.y + cloud.h / 2); c.lineTo(x + 22, cloud.y + cloud.h / 2); c.quadraticCurveTo(x + 34, cloud.y, x + 18 + sway, cloud.y - cloud.h / 2); c.fill(); }
      else { const r = cloud.w * .34, q = c.createRadialGradient(x, y, r * .1, x, y, r); q.addColorStop(0, '#c3c6bcc0'); q.addColorStop(1, '#6b767400'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
  }
}
const STATE = { surrendered: 'RENDU', calm: 'APAISÉ', immobilised: 'IMMOBILISÉE', confiscated: 'DÉSARMÉ' };
export function drawEngagementLabels(view, s) {
  const c = view.ctx, g = s.engagement;
  for (const site of g.sites) if (site.label && !site.destroyed && view.visible(site.x, 60)) { const top = groundUnder(s, site.x) - Math.max(site.h, LOOKS[site.kind]?.[2] || 0) - 14; label(c, site.kind === 'archive' ? `${site.label} · ${site.docs} / 6` : site.label, site.x, top, site.done ? '#a6c3aa' : INK.amber); if (site.hp < site.maxHp) { c.fillStyle = INK.dark; c.fillRect(site.x - 26, top + 4, 52, 4); c.fillStyle = INK.amber; c.fillRect(site.x - 26, top + 4, 52 * site.hp / site.maxHp, 4); } }
  for (const e of s.enemies) { const def = ADVERSARIES[e.type]; if (!def || e.dead || e.cloak || !unitPresent(s, e) || !view.visible(e.x, 40) || ['climb', 'plant', 'grip'].includes(e.mode)) continue; const far = Math.abs(e.x - s.player.x) > 760 && !STATE[e.mode]; if (far) continue; label(c, STATE[e.mode] || def.name.toUpperCase(), e.x, e.y - e.h / 2 - (e.kind === 'infantry' && e.w < 40 ? 44 : 40), STATE[e.mode] ? '#a6c3aa' : INK.pale); }
}
/** What is being done to the walker right now, in words, with the time or the share left. */
export function drawEngagementHud(view, s) {
  const fx = s.engagement.effects, now = s.elapsed, c = view.ctx, x = Math.max(150, s.player.x - view.cameraX), rows = [];
  if (fx.link > .02) rows.push(['LIAISON EXTÉRIEURE', fx.link, INK.red]); if (fx.locked > now) rows.push([`TIR SUSPENDU · ${(fx.locked - now).toFixed(1).replace('.', ',')} s`, (fx.locked - now) / 6, INK.red]);
  if (fx.track > .02) rows.push(['ROUTE RELEVÉE', fx.track, INK.amber]); if (fx.marked > now) rows.push(['MARQUÉ', (fx.marked - now) / LIMITS.mark, INK.amber]); if (fx.dazzled > now) rows.push(['OPTIQUE BROUILLÉE', (fx.dazzled - now) / 3, INK.amber]);
  if (fx.angle > now) rows.push(['ANGLE DONNÉ', (fx.angle - now) / 6, INK.blue]); if (fx.tether) rows.push(['CÂBLE SUR LA JAMBE', fx.tether.braced / 3, INK.amber]); const e = fx.boarder && s.enemies.find(unit => unit.id === fx.boarder); if (e) rows.push([`ABORDAGE · ${Math.max(0, LIMITS.climb - (s.stats.steps - e.steps))} PAS`, e.telegraph, INK.red]);
  if (fx.jam) rows.push(['VISÉES DÉDOUBLÉES', 1, INK.blue]);
  rows.forEach(([text, k, color], i) => { const y = s.player.y - s.player.height / 2 - 74 - i * 27; c.fillStyle = '#10191bd0'; c.fillRect(x - 78, y - 15, 156, 23); c.fillStyle = '#3a4644'; c.fillRect(x - 72, y + 2, 144, 3); c.fillStyle = color; c.fillRect(x - 72, y + 2, 144 * Math.max(0, Math.min(1, k)), 3); label(c, text, x, y - 2, color, 13); });
}
