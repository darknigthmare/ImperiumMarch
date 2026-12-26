/**
 * Presentation of the chassis trials: what a watcher sees, where a shell falls, how a wall stands.
 * Every shape reads a position, a clock or a gauge that the simulation already owns.
 */
import { dressBeam } from './surface-dress.mjs';
import { groundUnder } from './simulation.mjs';
import { sortieJobs } from './sorties/engine.mjs';
import { drawFarGround } from './far-worlds.mjs';
import { drawPaintedName } from './painted-cells.mjs';
import { drawPaintedNacreCivilian } from './painted-nacre-civilians.mjs';
import { LAMP, HOUND, DESK, beamAt, truckAt, readingAt } from './sorties/ct17.mjs';
import { FLIGHT as MARK_FLIGHT, BLAST as MARK_BLAST } from './sorties/ct19.mjs';
import { WALL, gustAt, holdAt, jetAt, metres } from './sorties/ct21.mjs';
import { PADS, STATION, FLIGHT, BLAST, rangeOf } from './sorties/ct22.mjs';
import { DOOR, holding } from './sorties/ct23.mjs';
import { QUAY, waterLevel, bedAt } from './sorties/ct24.mjs';

const W = 1600, H = 900, TAU = Math.PI * 2;
const noise = n => { const x = Math.sin(n * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };
const smooth = u => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const done = (s, id) => s.sortie.jobs[id]?.completedAt != null;
function line(c, x1, y1, x2, y2, color, width = 1) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.stroke(); dressBeam(c, x1, y1, x2, y2, color, width); }
function poly(c, points, fill) { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill(); }
function text(c, value, x, y, size, color, align = 'center') { c.font = `500 ${size}px "IBM Plex Mono", "Courier New", monospace`; c.textAlign = align; c.fillStyle = color; c.fillText(value, x, y); }
function glow(c, x, y, r, color) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
const actors = new Map(), figure = (id, x, y, h = 38) => { if (!actors.has(id)) actors.set(id, { id, role: 'resident', homeId: 'sortie', alive: true, w: 22 }); return Object.assign(actors.get(id), { x, y: y - h / 2, h, phase: 'waiting' }); };
const person = (c, id, x, y, h, options = {}) => { const actor = figure(id, x, y, h); if (options.moving) actor.phase = 'moving'; return drawPaintedNacreCivilian(c, actor, { role: 'resident', time: 0, groundY: y, ...options }) || (c.fillStyle = '#39423f', c.fillRect(x - h * .13, y - h, h * .26, h), true); };

/** The climb of CT21 turns the whole scene by a quarter: ahead becomes up. The angle depends only on the place reached. */
export function trialTilt(s) {
  if (s.missionId !== 'CT21') return null;
  const x = s.player.x, k = smooth((x - 470) / 210) * (1 - smooth((x - 3390) / 190));
  return k > .001 ? { k, angle: -Math.PI / 2 * k, x, y: s.player.groundY } : null;
}
export function tiltAnchor(tilt, cameraX) { return [mix(tilt.x - cameraX, W * .57, tilt.k), mix(tilt.y, H * .66, tilt.k)]; }

const BACK = {
  CT24(r, s) { // The high ground stands on masonry down to the edge of the picture.
    const c = r.ctx, from = r.cameraX - 40, to = r.cameraX + W + 40; c.beginPath(); c.moveTo(from, H + 40); for (let x = from; x <= to; x += 40) c.lineTo(x, groundUnder(s, x) + 60); c.lineTo(to, H + 40); c.closePath(); c.fillStyle = '#16282e'; c.fill();
  },
  CT17(r, s, t) {
    const c = r.ctx, lamp = s.sortie.parts.lamp, truck = truckAt(s.elapsed);
    if (!lamp.destroyed && !done(s, 'wire')) {
      const x = beamAt(s.elapsed), top = lamp.y - lamp.h / 2 - 8, y = groundUnder(s, x), g = c.createLinearGradient(lamp.x, top, x, y); g.addColorStop(0, '#fff0c8b0'); g.addColorStop(1, '#ffe6a82e');
      poly(c, [[lamp.x - 5, top], [lamp.x + 5, top], [x + 115, y], [x - 115, y]], g); glow(c, lamp.x, top, 46, '#fff2cfcc');
      c.save(); c.translate(x, y + 1); c.scale(1, .12); glow(c, 0, 0, 125, '#fff1c4b8'); c.restore();
    }
    if (truck !== null) { const y = groundUnder(s, truck); r.drawShadow(truck, y, 70, 7); drawPaintedName(c, 'route/logistics/truck-normal', truck, y + 1, 92, { facing: 1 }); poly(c, [[truck + 82, y - 34], [truck + 330, y - 62], [truck + 330, y + 2], [truck + 82, y - 24]], '#ffe7b02e'); }
    // Reading, his lamp falls on the page. Looking up, it falls on the street.
    const y = groundUnder(s, DESK), reads = readingAt(s.elapsed); c.fillStyle = '#3b3028'; c.fillRect(DESK - 34, y - 27, 62, 5); for (const dx of [-29, 21]) c.fillRect(DESK + dx, y - 24, 5, 24); c.fillStyle = '#d9cfae'; c.fillRect(DESK - 24, y - 31, 24, 4);
    person(c, 'commissaire', DESK + 40, y, 46, { facing: -1 }); line(c, DESK + 6, y - 28, DESK + 6, y - 47, '#8f8a6f', 2);
    if (reads) poly(c, [[DESK + 6, y - 47], [DESK - 26, y - 28], [DESK + 18, y - 28]], '#ffe3a08c'); else for (const side of [-1, 1]) poly(c, [[DESK + 6, y - 47], [DESK + side * 280, y - 56], [DESK + side * 280, y]], '#ffdf9a3a');
    glow(c, DESK + 6, y - 47, 24, '#ffe9b8dd');
    // The dog's ears: rings only while a step has really been heard.
    const hound = s.sortie.parts.hound; if (!hound.destroyed && Math.abs(s.player.x - HOUND) < 480 && s.sortie.gauges.seen > 1) for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(hound.x - 34, hound.y - 20, 20 + k * 17, Math.PI * .8, Math.PI * 1.3); c.strokeStyle = `rgba(230,190,120,${s.sortie.gauges.seen / 130 / (k + 1)})`; c.lineWidth = 2; c.stroke(); }
  },
  CT19(r, s) { // The viaduct under the walker, the high road behind it.
    const c = r.ctx, from = Math.max(860, r.cameraX - 200), to = Math.min(3340, r.cameraX + W + 200);
    for (let x = Math.floor(Math.max(400, r.cameraX - 120) / 180) * 180; x < Math.min(3800, r.cameraX + W + 180); x += 180) { const y = groundUnder(s, x) - 196; poly(c, [[x - 7, y + 8], [x + 7, y + 8], [x + 13, y + 200], [x - 13, y + 200]], '#4b574f'); line(c, x, y + 60, x + 180, groundUnder(s, x + 180) - 188, '#5b675c', 3); }
    c.beginPath(); for (let x = Math.max(300, r.cameraX - 60); x < Math.min(4000, r.cameraX + W + 60); x += 30) c.lineTo(x, groundUnder(s, x) - 190); c.strokeStyle = '#3c463f'; c.lineWidth = 13; c.stroke(); c.strokeStyle = '#8b9378'; c.lineWidth = 3; c.stroke();
    r.trialArches = [from, to];
  },
  CT21(r, s) { // Rock, floor and void around the climb; nothing here is a surface.
    const c = r.ctx, x = s.player.x, k = trialTilt(s)?.k || 0; if (!k) return;
    const y = groundUnder(s, x), rock = c.createLinearGradient(0, y, 0, y + 900); rock.addColorStop(0, '#5d5a5c'); rock.addColorStop(.3, '#33363c'); rock.addColorStop(1, '#171c23');
    c.save(); c.globalAlpha = k; const slab = c.createLinearGradient(WALL.from - 420, 0, WALL.from - 20, 0); slab.addColorStop(0, '#161b20'); slab.addColorStop(1, '#6b665d'); c.fillStyle = slab; c.fillRect(WALL.from - 900, y - 1400, 880, 1410); // The sorting slab, far below.
    c.fillStyle = '#a59c86'; c.fillRect(WALL.from - 24, y - 1400, 4, 1410); c.restore();
    c.fillStyle = rock; c.fillRect(x - 1300, y + 60, 2600, 1500);
  },
  CT23(r, s) { if (r.visible(DOOR, 400)) { const c = r.ctx, y = groundUnder(s, DOOR); glow(c, DOOR, y - 120, s.sortie.flags['ram-3'] === null ? 60 : 230, '#e9b0703c'); } },
};

const FRONT = {
  CT19(r, s) { // Masonry over the soil drawn by the terrain: the arches show the valley under the walker.
    const c = r.ctx, [from, to] = r.trialArches || [860, 3340];
    for (let x = Math.floor(from / 210) * 210; x < to; x += 210) { if (x < 860 || x + 210 > 3400) continue;
      const a = groundUnder(s, x), b = groundUnder(s, x + 210), y = (a + b) / 2, top = d => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [x + k * 30, groundUnder(s, x + k * 30) + d]);
      poly(c, [...top(5), [x + 210, b + 270], [x, a + 270]], '#565647'); poly(c, [...top(5), ...top(18).reverse()], '#7f7a69');
      const hollow = c.createLinearGradient(0, y + 50, 0, y + 250); hollow.addColorStop(0, '#1b2b2b'); hollow.addColorStop(1, '#6d8175'); c.beginPath(); c.moveTo(x + 30, y + 260); c.lineTo(x + 30, y + 120); c.arc(x + 105, y + 120, 75, Math.PI, 0); c.lineTo(x + 180, y + 260); c.closePath(); c.fillStyle = hollow; c.fill();
      c.beginPath(); c.arc(x + 105, y + 120, 79, Math.PI, 0); c.strokeStyle = '#928b75'; c.lineWidth = 7; c.setLineDash([17, 3]); c.stroke(); c.setLineDash([]);
      for (let k = 0; k < 9; k++) { const px = x + noise(k + x) * 200, py = y + 24 + noise(k * 3 + x) * 40; line(c, px, py, px + 16, py, '#454538', 1.4); } }
  },
  CT21(r, s, t) {
    const c = r.ctx, tilt = trialTilt(s); if (!tilt) return;
    const from = Math.max(WALL.from, s.player.x - 700), to = Math.min(WALL.to, s.player.x + 900), moving = r.combatReducedMotion ? 0 : t;
    for (const deep of [840, 630, 420, 210]) drawFarGround(c, s.planetId, { from: s.player.x - 900, to: s.player.x + 900, groundAt: x => groundUnder(s, x + deep * 1.7) + deep }); // The same silica, bed behind bed.
    const dark = c.createLinearGradient(0, tilt.y + 60, 0, tilt.y + 820); dark.addColorStop(0, '#141a2300'); dark.addColorStop(1, '#10151dd8'); c.fillStyle = dark; c.fillRect(s.player.x - 1300, tilt.y + 60, 2600, 1500);
    for (const [a, b] of [WALL.overhang]) if (b > from && a < to) { // A cast belt that leans out over the climber.
      const y = groundUnder(s, (a + b) / 2); poly(c, [[a, y], [a + 34, y - 30], [b - 60, y - 36], [b, y], [b, y + 130], [a, y + 130]], '#454b52'); line(c, a + 34, y - 30, b - 60, y - 36, '#8f979b', 4); for (let x = a + 50; x < b - 60; x += 44) line(c, x, y - 28, x + 8, y + 120, '#363c43', 3);
    }
    for (let i = Math.floor(from / WALL.cell); i * WALL.cell < to; i++) { // What the foot will find: iron, crack or loose pipe.
      const x = (i + .5) * WALL.cell, y = groundUnder(s, x), hold = holdAt(x); if (x < WALL.from || x > WALL.to) continue;
      if (hold === 2) { for (const d of [-17, 9]) { line(c, x + d, y + 7, x + d, y - 9, '#a7a08a', 5); line(c, x + d + 14, y + 7, x + d + 14, y - 9, '#a7a08a', 5); line(c, x + d - 1, y - 9, x + d + 15, y - 9, '#d3cbb0', 5); } }
      else if (hold === 1) { c.beginPath(); c.moveTo(x - 32, y + 1); for (let k = 1; k < 7; k++) c.lineTo(x - 32 + k * 11, y + 3 + noise(i * 7 + k) * 20); c.strokeStyle = '#11151a'; c.lineWidth = 4; c.stroke(); line(c, x - 26, y - 1, x + 26, y - 1, '#8b8478', 2); }
      else { line(c, x - 34, y - 5, x + 24, y - 11, '#8a5136', 9); line(c, x - 34, y - 8, x + 24, y - 14, '#c98a5c', 2); line(c, x + 24, y - 11, x + 30, y + 14, '#5a3426', 7); }
    }
    WALL.ledges.forEach(([a, b]) => { if (b < from || a > to) return; const y = groundUnder(s, a); poly(c, [[a - 26, y + 40], [a - 6, y - 150], [a + 6, y - 150], [a + 8, y + 40]], '#77705f'); line(c, a + 6, y - 150, a + 8, y + 10, '#c3b996', 4); });
    WALL.jets.forEach((at, i) => { if (s.sortie.parts[`pipe-${i + 1}`].destroyed || !jetAt(s.elapsed, i) || at < from - 200 || at > to + 200) return;
      const y = groundUnder(s, at); for (let k = 0; k < 13; k++) { const u = (k / 13 + moving * .9) % 1, x = at + 60 - u * 210, spread = 12 + u * 40; glow(c, x, y - 34 - Math.sin(u * 3) * 34 + (noise(k) - .5) * spread, 20 + u * 34, `rgba(236,226,206,${.42 * (1 - u)})`); } });
    if (gustAt(s.elapsed)) for (let k = 0; k < 26; k++) { const x = s.player.x - 560 + noise(k) * 1200, off = r.combatReducedMotion ? 300 : (noise(k * 3) * 900 + moving * 900) % 900, y = tilt.y - 900 + off; line(c, x, y - 90 - noise(k * 5) * 90, x + 3, y, `rgba(232,238,232,${.5 * tilt.k * (1 - off / 1000)})`, 1.6); }
  },
  CT24(r, s, t) { // One level for the whole basin; the road disappears where its bed is lower.
    const c = r.ctx, level = waterLevel(s.elapsed), from = Math.max(QUAY.edge, r.cameraX - 40), to = Math.min(3000, r.cameraX + W + 40); if (level < 2) return;
    let last = QUAY.edge; for (let x = QUAY.edge; x < 3000; x += 12) if (bedAt(x) < level) last = x; const y = groundUnder(s, last) + 1, points = [];
    for (let x = from; x <= Math.min(last, to); x += 12) if (bedAt(x) < level) points.push(x); if (points.length < 2) return;
    const move = r.combatReducedMotion ? 0 : t, wave = x => y + Math.sin(x / 31 + move * 1.7) * 1.8 + Math.sin(x / 13 - move * 2.3), g = c.createLinearGradient(0, y, 0, y + 130); g.addColorStop(0, '#6d9296b0'); g.addColorStop(.25, '#2c5360c8'); g.addColorStop(1, '#10262fe8');
    c.beginPath(); points.forEach((x, i) => i ? c.lineTo(x, wave(x)) : c.moveTo(x, wave(x))); for (const x of [...points].reverse()) c.lineTo(x, groundUnder(s, x) + 3); c.closePath(); c.fillStyle = g; c.fill();
    c.beginPath(); points.forEach((x, i) => i ? c.lineTo(x, wave(x)) : c.moveTo(x, wave(x))); c.strokeStyle = '#d5e6df'; c.lineWidth = 2; c.stroke();
    for (const foot of s.player.feet) if (foot.x > QUAY.edge && foot.x < last && foot.y > y) { c.beginPath(); c.ellipse(foot.x, wave(foot.x), 34, 4, 0, 0, TAU); c.strokeStyle = '#e4efe9b0'; c.lineWidth = 1.6; c.stroke(); }
  },
};
/** Shells of a battery nobody sees: a falling line for the last second, then the ground. */
function drawFall(r, s, x, at, flight, lift, radius) {
  const c = r.ctx, left = at - s.elapsed, y = groundUnder(s, x) - lift; if (!r.visible(x, 400)) return;
  if (left > 0) { if (left < .7) line(c, x - left * 420, y - left * 1400, x - left * 420 - 26, y - left * 1400 - 88, '#fff0c8', 4); c.beginPath(); c.ellipse(x, y, radius * (1 - left / flight * .55), 9, 0, 0, TAU); c.strokeStyle = '#e8b26f88'; c.lineWidth = 2; c.stroke(); return; }
  const age = -left; c.save(); c.translate(x, y); c.scale(1, .16); glow(c, 0, 0, radius, '#0b0c0db8'); c.restore(); if (age > 4) return;
  if (age < .35) glow(c, x, y - 40, radius * 1.4, `rgba(255,214,140,${1 - age / .35})`);
  const still = r.combatReducedMotion; for (let k = 0; k < 14; k++) { const u = still ? .6 : Math.min(1, age / 2.4), side = (noise(k) - .5) * 2, px = x + side * radius * .8 * Math.sqrt(u), py = y - (30 + noise(k * 3) * 190) * Math.sqrt(u) * (1 - Math.abs(side) * .5); glow(c, px, py, 26 + u * 48, `rgba(${k % 3 ? '92,84,76' : '150,132,110'},${.55 * (1 - age / 4)})`); }
}
/** Behind the actors, in world coordinates. */
export function drawTrialBack(r, s, t) { if (s.mission.trial) BACK[s.missionId]?.(r, s, t); }
/** Mist closes the void under the climber: the painted horizon stops there. */
export function drawTrialSky(c, tilt) { const g = c.createLinearGradient(0, 560, 0, H); g.addColorStop(0, '#8d86a000'); g.addColorStop(.42, '#8d86a0'); g.addColorStop(1, '#3b3d4d'); c.save(); c.globalAlpha = tilt.k; c.fillStyle = g; c.fillRect(0, 560, W, H - 560); c.restore(); }
export function drawTrialGround(r, s, t) { if (s.mission.trial && ['CT19', 'CT21'].includes(s.missionId)) FRONT[s.missionId](r, s, t); }
/** In front of the walker. */
export function drawTrialFront(r, s, t) {
  if (!s.mission.trial) return; const c = r.ctx, g = s.sortie.gauges, p = s.player;
  if (s.missionId === 'CT24') FRONT.CT24(r, s, t);
  if (s.missionId === 'CT19') {
    for (const n of [1, 2]) if (done(s, `mark-${n}`)) drawFall(r, s, g[`x-${n}`], s.sortie.jobs[`mark-${n}`].completedAt + MARK_FLIGHT, MARK_FLIGHT, 196, MARK_BLAST);
    if (s.decision.resolved && s.sortie.flags['salvo-2'] === null && !p.move) { const y = groundUnder(s, p.aimX) - 196; line(c, p.x, p.y - 40, p.aimX, y, '#e98d6a55', 1.4); for (const side of [-1, 1]) { line(c, p.aimX + side * MARK_BLAST, y - 12, p.aimX + side * MARK_BLAST, y + 12, '#f0a583', 3); line(c, p.aimX + side * 8, y - 20, p.aimX + side * 24, y - 20, '#f0a583', 2); } }
  }
  if (s.missionId === 'CT22') for (const n of [1, 2, 3, 4]) if (done(s, `salvo-${n}`)) { const fired = s.sortie.jobs[`salvo-${n}`].completedAt; drawFall(r, s, g[`x-${n}`], fired + FLIGHT, FLIGHT, 0, BLAST); if (s.elapsed - fired < .3) glow(c, p.x + 40, p.y - 110, 210, `rgba(255,220,150,${1 - (s.elapsed - fired) / .3})`); }
  if (s.missionId === 'CT22' && Object.entries(s.sortie.jobs).some(([id, job]) => id.startsWith('salvo') && job.working)) { const y = p.groundY; poly(c, [[p.x - 96, y - 34], [p.x - 74, y - 40], [p.x - 112, y + 20], [p.x - 138, y + 14]], '#8d8f86'); line(c, p.x - 60, y - 48, p.x - 90, y - 30, '#2c3439', 8); }
  if (s.missionId === 'CT20') { // The plate over the hold takes the colour of the air inside.
    const hot = Math.max(0, (g.hold - 45) / 55); if (hot > 0 && Object.values(s.sortie.people).some(q => q.state === 'aboard' && !q.destroyed)) { c.save(); c.translate(p.x - 8, p.y - 4); c.scale(1.5, .7); glow(c, 0, 0, 78, `rgba(232,112,52,${.5 * hot})`); c.restore(); }
    if (Object.entries(s.sortie.jobs).some(([id, job]) => id.startsWith('vent') && job.working)) for (let k = 0; k < 9; k++) { const u = r.combatReducedMotion ? k / 9 : (t * .7 + k / 9) % 1; glow(c, p.x - 20 + (noise(k) - .5) * 90, p.y - 46 - u * 120, 14 + u * 36, `rgba(226,220,206,${.4 * (1 - u)})`); }
  }
}

/** One bar beside the machine for the measure that decides the trial. */
const METERS = {
  CT17: s => ['REPÉRÉ', s.sortie.gauges.seen / 100, s.sortie.jobs.titles.completedAt !== null], CT18: s => ['TENSION', s.sortie.gauges.tension / 100, s.sortie.jobs.open.completedAt === null && s.sortie.jobs.hold.completedAt === null],
  CT20: s => ['CHALEUR DE LA SOUTE', s.sortie.gauges.hold / 100, Object.values(s.sortie.people).some(p => p.state === 'aboard' && !p.destroyed), .82],
  CT21: s => ['ADHÉRENCE', s.sortie.gauges.grip / 100, Boolean(trialTilt(s)), 0, true], CT23: s => ['SORTIS', s.sortie.gauges.out / 600, holding(s), 0, true],
};
function drawMeter(c, s, x, y) {
  const [name, value, shown, limit = 0, good = false] = METERS[s.missionId]?.(s) || []; if (!shown) return;
  const bad = good ? value < .35 && s.missionId === 'CT21' : value > (limit || .7); c.fillStyle = '#101a1fd8'; c.fillRect(x - 74, y - 13, 148, 25); c.fillStyle = '#38474c'; c.fillRect(x - 66, y + 3, 132, 5); c.fillStyle = bad ? '#e27f5c' : good ? '#a9d3b6' : '#dfb873'; c.fillRect(x - 66, y + 3, 132 * value, 5);
  if (limit) line(c, x - 66 + 132 * limit, y, x - 66 + 132 * limit, y + 11, '#f0dcc0', 2); text(c, `${name} ${Math.round(value * 100)} %`, x, y - 2, 9, bad ? '#f2b39a' : '#d9d2b2');
}
/** What the observer writes on the map: every mark is a round that really fell. */
function drawRangeCard(c, s, x, y) {
  const to = v => x - 250 + (v - 800) / 3300 * 500, g = s.sortie.gauges, p = s.player, fired = [1, 2, 3, 4].filter(n => done(s, `salvo-${n}`));
  c.fillStyle = '#e4dcc2ee'; c.fillRect(x - 268, y - 62, 536, 82); line(c, x - 250, y, x + 250, y, '#4a4538', 2);
  for (let v = 1000; v <= 4000; v += 500) { line(c, to(v), y - 3, to(v), y + 4, '#4a4538', 1.4); text(c, String(v), to(v), y + 14, 8, '#6a624f'); }
  PADS.forEach((v, i) => { c.fillStyle = '#4a4538'; c.fillRect(to(v) - 6, y - 5, 12, 4); text(c, String(i + 1), to(v), y - 9, 9, '#4a4538'); });
  poly(c, [[to(2270), y], [to(2460), y - 22], [to(2650), y]], '#8f8a74'); c.fillStyle = '#7c2f22'; c.fillRect(to(STATION) - 5, y - 20, 10, 20); for (const v of [3540, 3700, 3860]) { c.fillStyle = '#566a72'; c.fillRect(to(v) - 5, y - 9, 10, 9); }
  const aimed = p.x + rangeOf(s); if (s.sortie.flags.late === null && !s.sortie.parts.station.destroyed && fired.length < 4) { c.beginPath(); c.moveTo(to(p.x), y - 5); c.quadraticCurveTo((to(p.x) + to(aimed)) / 2, y - 78, to(aimed), y - 2); c.setLineDash([5, 4]); c.strokeStyle = '#7c2f22'; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); }
  for (const n of fired) if (s.sortie.flags[`impact-${n}`] !== null) { const at = to(g[`x-${n}`]); line(c, at - 5, y - 32, at + 5, y - 22, '#1f1c16', 2.4); line(c, at + 5, y - 32, at - 5, y - 22, '#1f1c16', 2.4); text(c, String(n), at + 11, y - 26, 9, '#1f1c16'); }
  text(c, 'CARTE DE NELL IVAR · LE VENT N’Y EST PAS', x - 258, y - 50, 9, '#6a624f', 'left');
}
/** Upright text and gauges. `place` maps a world point to the screen when the scene is turned. */
export function drawTrialLabels(r, s, place) {
  if (!s.mission.trial) return; const c = r.ctx, p = s.player, tilt = trialTilt(s);
  if (!tilt) { drawMeter(c, s, p.x, p.y + p.height / 2 + 128); if (s.missionId === 'CT22' && s.decision.resolved && !s.sortie.parts.station.destroyed) drawRangeCard(c, s, Math.max(r.cameraX + 290, p.x + 90), p.y - 210); return; }
  const [px, py] = place(p.x, p.groundY); drawMeter(c, s, px + 170, py - 30);
  for (let m = 10; m <= 210; m += 10) { const [x, y] = place(WALL.from + m * 14, groundUnder(s, WALL.from + m * 14) + 46); if (y > 60 && y < 860) { line(c, x, y, x + (m % 50 ? 12 : 26), y, '#e1d8bb90', m % 50 ? 1.2 : 2.4); text(c, `${m} M`, x + 32, y + 4, m % 50 ? 9 : 13, '#e1d8bbc0', 'left'); } }
  for (const q of Object.values(s.sortie.people)) if (['here', 'walking'].includes(q.state)) {
    const ledge = WALL.ledges.find(([a, b]) => q.x > a && q.x < b), [x, y] = place(ledge[0] + 8, groundUnder(s, ledge[0]) - 92); if (y < 40 || y > 880) continue;
    person(c, q.id, x, y, 46, { facing: 1, allowLost: true }); text(c, q.id.toUpperCase(), x, y - 54, 10, '#d9d2b2');
  }
  const job = sortieJobs(s).filter(j => Math.abs(j.x - p.x) <= s.mission.sortie.interactionRadius)[0]; if (!job) return;
  c.fillStyle = '#18232be8'; c.fillRect(px - 420, py - 24, 270, job.work?.working ? 40 : 26); text(c, job.text.toUpperCase(), px - 285, py - 7, 10, '#ecd9ac'); if (job.work?.working) { c.fillStyle = '#e1b370'; c.fillRect(px - 408, py + 4, 246 * job.work.progress, 5); }
}
/** Drawings declared by the trials only: [art](c, s, part, x, base, t). */
export const TRIAL_ART = {
  'far-crowd'(c, s, part, x, y, t, still) { // Fifteen people. From here they are one stain, unless someone has held the long glass on them.
    if (part.destroyed) { c.save(); c.translate(x, y); c.scale(1, .2); glow(c, 0, 0, 80, '#1a1613cc'); c.restore(); return; }
    const near = done(s, 'look'), step = still || part.arrivedAt !== null || part.departedAt === null ? 0 : t;
    for (let k = 14; k >= 0; k--) { const px = x - 66 + k * 9.4 + noise(k + part.x * 0) * 6, child = k % 5 === 3, h = (child ? 13 : 19) + noise(k * 7) * 3, bob = step ? Math.abs(Math.sin(step * 5 + k)) * 1.4 : 0;
      if (near) person(c, `${part.id}-${k}`, px, y - bob, h * 1.55, { facing: 1, time: step, moving: Boolean(step) }); else { c.fillStyle = '#2c332e'; c.beginPath(); c.ellipse(px, y - h * .42 - bob, 4.6, h * .45, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(px, y - h - bob, 2.7, 0, TAU); c.fill(); } }
    if (near && part.id === 'column-2') { poly(c, [[x + 74, y - 13], [x + 100, y - 13], [x + 94, y - 4], [x + 80, y - 4]], '#6d5a43'); c.beginPath(); c.arc(x + 98, y - 3, 4, 0, TAU); c.strokeStyle = '#2f2a22'; c.lineWidth = 2; c.stroke(); line(c, x + 60, y - 14, x + 78, y - 12, '#4b3d2c', 2); }
  },
  pad(c, s, part, x, y) { for (let k = -3; k <= 3; k++) { c.fillStyle = k % 2 ? '#7a6d58' : '#8a7c64'; c.fillRect(x + k * 21 - 10, y - 5, 20, 9); } line(c, x - 78, y + 5, x + 78, y + 5, '#3a352c', 4); text(c, part.id.slice(-1), x + 92, y - 5, 17, '#d9d2b2'); },
  'ram-door'(c, s, part, x, y) { // The slab is up only while the shoulder of the machine is under it.
    const flags = s.sortie.flags, hits = [1, 2, 3].filter(n => flags[`ram-${n}`] !== null).length, w = part.w, h = part.h;
    if (flags.collapse !== null) { for (let k = 0; k < 22; k++) { const px = x + (noise(k) - .5) * 330, r = 16 + noise(k * 3) * 38, base = y - noise(k * 5) * 90 * (1 - Math.abs(px - x) / 180); poly(c, [[px - r, base], [px - r * .5, base - r], [px + r * .6, base - r * .8], [px + r, base]], k % 2 ? '#3f4143' : '#5b5a55'); } return; }
    c.fillStyle = '#0d1113'; c.fillRect(x - w / 2, y - h, w, h); if (hits === 3) glow(c, x, y - 90, 130, '#e6a96a66');
    const shut = done(s, 'close') || done(s, 'release'), open = hits < 3 || shut ? 0 : holding(s) || !s.decision.resolved || s.decision.choice === 'obey' ? .84 : s.sortie.gauges.out >= 600 ? .5 : .42, bottom = y - (h - 22) * open;
    const steel = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); steel.addColorStop(0, '#3a4145'); steel.addColorStop(.45, '#79807f'); steel.addColorStop(1, '#30363a'); c.save(); c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.clip(); c.fillStyle = steel; c.fillRect(x - w / 2, bottom - h, w, h);
    for (let k = 0; k < 5; k++) { line(c, x - w / 2, bottom - 26 - k * 48, x + w / 2, bottom - 26 - k * 48, '#23292c', 3); for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x - w / 2 + 16 + i * 28, bottom - 36 - k * 48, 2.6, 0, TAU); c.fillStyle = '#a6a89d'; c.fill(); } }
    for (let n = 0; n < hits; n++) { const px = x - 34 + n * 33, py = bottom - 92 + n * 21; c.beginPath(); c.ellipse(px, py, 34, 26, .3 * n, 0, TAU); c.fillStyle = '#1b2023a8'; c.fill(); c.beginPath(); c.arc(px, py, 27, 3.5, 5.6); c.strokeStyle = '#b9b9ab'; c.lineWidth = 2; c.stroke(); }
    c.restore(); for (const side of [-1, 1]) { c.fillStyle = '#4c4b47'; c.fillRect(x + side * (w / 2 + 14) - 14, y - h - 20, 28, h + 20); line(c, x + side * (w / 2 + 3), y - h, x + side * (w / 2 + 3), y, '#8e8875', 3); }
    c.fillStyle = '#5b5850'; c.fillRect(x - w / 2 - 34, y - h - 34, w + 68, 38); text(c, 'CONTINUITÉ · 4', x, y - h - 9, 17, '#cfc4a2');
  },
};
