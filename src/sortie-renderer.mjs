/**
 * Presentation of every shared sortie. It reads the simulated scene and the declared `art`, `halls`
 * and labels; it owns no rule, no position and no saved value.
 */
import { dressBeam, dressPlate } from './surface-dress.mjs';
import { groundUnder } from './simulation.mjs';
import { alertReady, sortieForceAlert, sortieJobs, sortieRules, sortieSummary } from './sorties/engine.mjs';
import { drawWorkshopAsset } from './workshop-assets.mjs';
import { drawPaintedNacreCivilian } from './painted-nacre-civilians.mjs';
import { drawPaintedLaboratory } from './painted-laboratory.mjs';
import { drawPaintedSortie } from './painted-sorties.mjs';
import { drawPaintedName } from './painted-cells.mjs';
import { drawPaintedMotion } from './painted-motions.mjs';
import { drawPaintedTrainCar } from './painted-transport.mjs';
import { bakedPiece, levelKitReady } from './level-kit.mjs';
import { TRIAL_ART } from './trial-renderer.mjs';

const W = 1600, HALL = 430;
const INK = { edge: '#b0bdac', amber: '#e1b370', mint: '#b7d9bc', lost: '#d69a7e', dark: '#1a2329' };
const noise = n => { const x = Math.sin(n * 91.7 + 47.3) * 24634.6345; return x - Math.floor(x); };
const artOf = (s, id) => sortieRules(s.missionId).parts.find(part => part.id === id);
const jobDone = (s, id) => Boolean(s.sortie.jobs[id]?.completedAt);
const jobBusy = (s, id) => Boolean(s.sortie.jobs[id]?.working);
function line(c, x1, y1, x2, y2, color, width = 1) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.stroke(); dressBeam(c, x1, y1, x2, y2, color, width); }
function poly(c, points, fill) { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill(); }
function label(c, value, x, y, size = 10, color = '#d9d2b2', width = 350) { c.font = `500 ${size}px "IBM Plex Mono", "Courier New", monospace`; c.fillStyle = color; c.textAlign = 'center'; c.fillText(value, x, y, width); }

const halls = s => sortieRules(s.missionId).halls || [];
export const sortieIndoors = (s, x) => halls(s).some(hall => x > hall.from - 60 && x < hall.to + 40);
/** Lowest ground of the hall, so that its wall never floats. */
const floorOf = (s, hall) => { let y = 0; for (let x = hall.from; x <= hall.to; x += 60) y = Math.max(y, groundUnder(s, x)); return y; };
const floors = new Map();
function hallFloor(s, hall) { const key = `${s.missionId}:${hall.from}`; if (!floors.has(key)) floors.set(key, floorOf(s, hall)); return floors.get(key); }

/** Rain and ash stop at the roof. Coordinates are those of the screen. */
export function clipHalls(c, s, cameraX) {
  if (!halls(s).length) return;
  c.beginPath(); c.rect(0, 0, W, 900);
  for (const hall of halls(s)) c.rect(hall.from - cameraX, hallFloor(s, hall) - HALL, hall.to - hall.from, HALL);
  c.clip('evenodd');
}

/** Ceiling lamp of each bay: warm while the level is served, red for the whole duration of its purge, all but dead afterwards. */
export function hallLamps(s, { still = false, time = s.elapsed } = {}) {
  return halls(s).flatMap(hall => {
    const floor = hallFloor(s, hall) + 8, count = Math.max(1, Math.round((hall.to - hall.from) / 320)), bay = (hall.to - hall.from) / count;
    const clock = hall.gas && s.sortie.clocks[hall.gas], purging = clock && clock.startedAt !== null && clock.stoppedAt === null && clock.expiredAt === null;
    return Array.from({ length: count }, (_, i) => ({ hall, floor, bay, x: hall.from + bay * (i + .5), y: floor - 322, dead: Boolean(clock?.expiredAt), beat: purging && !still ? .72 + .28 * Math.sin(time * 5 + i) : 1,
      tone: purging ? [226, 92, 58] : clock?.expiredAt ? [150, 150, 120] : [238, 204, 146] }));
  });
}
/** The rear wall of a hall is behind its people, not between them and the lamps: for light it is mostly air. */
export function openHalls(c, s, cameraX, scale) {
  c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.86)';
  for (const hall of halls(s)) { const y = hallFloor(s, hall); c.fillRect((hall.from + 14 - cameraX) * scale, (y - HALL + 40) * scale, (hall.to - hall.from - 28) * scale, (HALL - 40) * scale); }
  c.restore();
}

/** Rear walls stand behind the ground line. */
export function drawSortieBackdrop(renderer, s, t = s.elapsed) {
  const c = renderer.ctx, lamps = hallLamps(s, { still: renderer.combatReducedMotion, time: t });
  for (const hall of halls(s)) {
    if (hall.to < renderer.cameraX || hall.from > renderer.cameraX + W) continue;
    const floor = hallFloor(s, hall) + 8;
    for (const { x, bay, tone, beat, dead } of lamps.filter(lamp => lamp.hall === hall)) {
      if (!renderer.visible(x, bay)) continue;
      if (levelKitReady(s.planetId)) { const piece = bakedPiece(s.planetId, 'hallbay', { haze: .12 }), scale = bay / 320; c.drawImage(piece.canvas, x - piece.width * scale / 2, floor - piece.height, piece.width * scale, piece.height); }
      else { c.fillStyle = '#39393c'; c.fillRect(x - bay / 2, floor - HALL, bay, HALL); line(c, x - bay / 2, floor - HALL, x - bay / 2, floor, '#23282b', 14); }
      const power = (dead ? .1 : .24) * beat;
      const light = c.createLinearGradient(0, floor - 322, 0, floor); light.addColorStop(0, `rgba(${tone},${power})`); light.addColorStop(1, `rgba(${tone},0)`);
      poly(c, [[x - 40, floor - 322], [x + 40, floor - 322], [x + 142, floor], [x - 142, floor]], light);
      c.fillStyle = `rgba(${tone},${.4 + .5 * beat})`; c.fillRect(x - 36, floor - 324, 72, 5);
    }
    c.fillStyle = '#14191ccc'; c.fillRect(hall.from + 44, floor - 360, 142, 28); label(c, hall.sign, hall.from + 115, floor - 341, 15, '#d8c79c', 130);
    if (hall.exit !== undefined) drawHatch(c, hall.exit, groundUnder(s, hall.exit));
  }
}
function drawHatch(c, x, y) {
  c.fillStyle = '#191f21'; c.fillRect(x - 24, y - 60, 48, 60); c.strokeStyle = '#8f8a6f'; c.lineWidth = 3; c.strokeRect(x - 24, y - 60, 48, 60); dressPlate(c, [[x - 24, y - 60], [x + 24, y - 60], [x + 24, y], [x - 24, y]]);
  for (let k = 0; k < 5; k++) line(c, x - 14, y - 10 - k * 11, x + 14, y - 10 - k * 11, '#6c7468', 2);
  c.fillStyle = '#a9d3b6'; c.fillRect(x - 12, y - 72, 24, 5); label(c, 'TRAPPE', x, y - 78, 9, INK.mint);
}

const snowLips = (c, x, y, half) => { for (const side of [-1, 1]) poly(c, [[x + side * half, y - 3], [x + side * (half - 34), y - 9], [x + side * (half - 60), y + 3], [x + side * half, y + 9]], '#e8f1f4'); };
const rubble = (c, x, y, w, color = '#2c3032') => { for (let k = 0; k < 7; k++) { const px = x + (noise(x + k) - .5) * w, r = 5 + noise(k + x * 3) * 9; poly(c, [[px - r, y], [px - r * .4, y - r], [px + r * .7, y - r * .7], [px + r, y]], k % 2 ? color : '#4b4d49'); } };
/** A crate already carried away, or not yet available, is neither drawn nor named. */
const standing = (s, part) => { const rule = artOf(s, part.id); return !(rule.shown && !rule.shown(s)) && !(rule.takeAway && jobDone(s, rule.job)); };
const jobOf = (s, part) => artOf(s, part.id).job || 'operate';
/** One drawing per declared `art`. x is the centre of the body, y its base. */
const ART = {
  ...TRIAL_ART,
  door(c, s, part, x, y) {
    const n = part.id.slice(5), open = jobDone(s, part.id) || part.destroyed, job = s.sortie.jobs[part.id], clock = s.sortie.clocks[`gas-${n}`];
    if (open) {
      c.fillStyle = '#15191b'; c.fillRect(x - 48, y - 130, 96, 130);
      const warm = c.createRadialGradient(x, y - 70, 6, x, y - 60, 84); warm.addColorStop(0, '#d99a5c55'); warm.addColorStop(1, '#d99a5c00'); c.fillStyle = warm; c.fillRect(x - 48, y - 130, 96, 130);
      drawPaintedLaboratory(c, clock?.expiredAt ? 'banc-refroidissement' : clock?.stoppedAt ? 'banc-repos' : clock ? 'banc-chauffe' : 'banc-repos', x, y - 2, 58);
    }
    const state = open ? 'sas-ouvert' : job?.working && job.progress > .45 ? 'sas-entrouvert' : 'sas-verrouille';
    if (!drawPaintedLaboratory(c, state, x, y, part.h, { alpha: part.destroyed ? .6 : 1 })) { c.fillStyle = '#6d5a4c'; c.fillRect(x - part.w / 2, y - part.h, part.w, part.h); c.fillStyle = open ? '#14181a' : '#b9b19a'; c.fillRect(x - 40, y - part.h + 28, 80, part.h - 28); }
    if (part.destroyed) rubble(c, x, y, 130);
  },
  valve(c, s, part, x, y) { drawWorkshopAsset(c, { part: 'valve', state: part.destroyed ? 'destroyed' : jobDone(s, part.id) ? 'isolated' : 'open', x, y, width: part.w, height: part.h, progress: s.sortie.jobs[part.id]?.progress || 0 }); },
  desk(c, s, part, x, y) { drawWorkshopAsset(c, { part: 'workshop-control', state: part.destroyed ? 'destroyed' : jobBusy(s, jobOf(s, part)) ? 'working' : jobDone(s, jobOf(s, part)) ? 'stopped' : 'idle', x, y, width: part.w, height: part.h, progress: s.sortie.jobs[jobOf(s, part)]?.progress || 0 }); },
  copier(c, s, part, x, y) {
    if (part.destroyed) { rubble(c, x, y, 110); return; }
    if (!drawPaintedLaboratory(c, jobDone(s, 'schemas') ? 'copieur-ejection' : jobBusy(s, 'schemas') ? 'copieur-lecture' : 'copieur-veille', x, y, part.h * .92)) { c.fillStyle = '#6a6252'; c.fillRect(x - part.w / 2, y - part.h * .6, part.w, part.h * .6); }
  },
  archive(c, s, part, x, y) {
    if (part.destroyed) { rubble(c, x, y, 90); return; }
    const w = part.w, h = part.h;
    c.fillStyle = '#5a5f58'; c.fillRect(x - w / 2, y - h, w, h); c.strokeStyle = '#1b2225'; c.lineWidth = 2.5; c.strokeRect(x - w / 2, y - h, w, h);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) {
      const out = jobDone(s, 'instruction') && row === 1 && col === 1 ? 5 : 0, px = x - w / 2 + 5 + col * (w / 2 - 3), py = y - h + 6 + row * (h - 10) / 4;
      c.fillStyle = out ? '#8d8c74' : '#73786c'; c.fillRect(px, py + out, w / 2 - 8, (h - 10) / 4 - 4); c.fillStyle = '#d8cfae'; c.fillRect(px + 6, py + 4 + out, 16, 5);
    }
  },
  // A production sprite per state of its job: at rest, being worked on, finished.
  painted(c, s, part, x, y) {
    const rule = artOf(s, part.id), list = typeof rule.sprites === 'function' ? rule.sprites(s) : rule.sprites, finished = jobDone(s, rule.job);
    if (!standing(s, part)) return;
    if (part.destroyed) { rubble(c, x, y, part.w); return; }
    const name = list[finished ? list.length - 1 : jobBusy(s, rule.job) ? Math.min(1, list.length - 1) : 0];
    if (rule.rail) { line(c, x - part.w * .7, y - 1, x + part.w * .7, y - 1, '#6f6a5f', 4); for (let k = -3; k <= 3; k++) line(c, x + k * part.w * .2, y, x + k * part.w * .2, y + 7, '#4a4038', 7); }
    const facing = rule.facing || (part.goalX !== null && part.goalX < part.x ? -1 : 1);
    if (!drawPaintedName(c, name, x, y, rule.drawH || part.h, { facing })) { c.fillStyle = '#5b5f58'; c.fillRect(x - part.w / 2, y - part.h, part.w, part.h); c.strokeStyle = '#1b2225'; c.lineWidth = 2; c.strokeRect(x - part.w / 2, y - part.h, part.w, part.h); }
  },
  cooler(c, s, part, x, y) {
    const state = part.destroyed ? 'destroyed' : jobDone(s, 'link') ? 'online' : jobBusy(s, 'link') ? 'repairing' : 'isolated';
    drawWorkshopAsset(c, { part: 'cooler', state, x, y, width: part.w * 1.15, height: part.h * 1.18, progress: s.sortie.jobs.link?.progress || 0 });
  },
  // Two chained sleepers thrown under a foot. Nothing stands on the road before the job is done.
  wedge(c, s, part, x, y) {
    if (part.destroyed) { rubble(c, x, y, part.w); return; }
    if (!jobDone(s, part.id.replace('stop', 'wedge'))) { c.setLineDash([9, 7]); line(c, x - part.w / 2, y - 2, x + part.w / 2, y - 2, INK.amber, 3); c.setLineDash([]); return; }
    poly(c, [[x - 44, y], [x + 40, y], [x + 40, y - 34], [x + 18, y - 36]], '#6b5038'); poly(c, [[x - 44, y], [x + 18, y - 36], [x + 12, y - 28], [x - 34, y]], '#8d6c4b');
    for (let k = 0; k < 4; k++) line(c, x - 18 + k * 15, y - 2, x - 2 + k * 11, y - 24 - k * 3, '#4b3728', 1.4); line(c, x + 30, y - 35, x + 30, y, '#2f3436', 5);
  },
  // Rolling stock: the wheels turn with the real distance.
  car(c, s, part, x, y) {
    const loco = artOf(s, part.id).loco, car = { ...part, kind: 'ore' }, train = loco ? car : { moving: false };
    if (!drawPaintedTrainCar(c, car, train, {})) { c.fillStyle = part.destroyed ? '#2f3132' : '#5a5148'; c.fillRect(x - part.w / 2, y - part.h, part.w, part.h - 14); for (const dx of [-1, 1]) { c.beginPath(); c.arc(x + dx * (part.w / 2 - 24), y - 12, 12, 0, 7); c.fillStyle = '#23282b'; c.fill(); } }
  },
  // People counted as charges, standing behind a rail. They are part of the place, not simulated.
  /** The ravine opens below the deck; ice, strain and collapse all come from the simulated bridge. */
  trestle(c, s, part, x, y) {
    const half = part.w / 2 - 20, left = x - half, right = x + half, strain = s.sortie.gauges.strain, ice = s.sortie.gauges.ice / 60, sag = part.destroyed ? 0 : strain * .07;
    const deep = c.createLinearGradient(0, y, 0, y + 260); deep.addColorStop(0, '#5f7683'); deep.addColorStop(.35, '#2f404b'); deep.addColorStop(1, '#141d25');
    poly(c, [[left, y - 2], [left + 34, y + 60], [left + 22, y + 150], [left + 70, y + 420], [right - 60, y + 420], [right - 26, y + 170], [right - 40, y + 70], [right, y - 2]], deep);
    line(c, left, y - 2, left + 34, y + 60, '#c3d5dc', 4); line(c, right, y - 2, right - 40, y + 70, '#c3d5dc', 4);
    for (const px of [x - half * .55, x, x + half * .55]) { // Two trestles and the central pier.
      for (const dx of [-15, 15]) line(c, px + dx * .5, y + sag, px + dx * 1.5, y + 330, '#4a4338', px === x ? 13 : 8);
      for (let k = 0; k < 4; k++) line(c, px - 14 - k * 3, y + 30 + k * 66, px + 17 + k * 3, y + 74 + k * 66, '#6b6050', 4);
      c.fillStyle = '#7b6e5a'; c.fillRect(px - 24, y + sag - 1, 48, 12);
    }
    const drop = px => part.destroyed ? (1 - Math.abs(px - x) / half) * 190 : Math.sin((px - left) / (right - left) * Math.PI) * sag;
    for (let px = left; px < right; px += 22) {
      if (part.destroyed && Math.abs(px + 11 - x) < 70) continue;
      const a = y + drop(px), b = y + drop(px + 21);
      poly(c, [[px, a], [px + 20, b], [px + 20, b + 10], [px, a + 10]], Math.round((px - left) / 22) % 3 ? '#7d6f59' : '#6c604d');
      line(c, px, a + 14, px + 22, b + 14, '#4d463a', 6); // Main beam.
      if (Math.round((px - left) / 22) % 4 === 0) line(c, px, a, px, a - 34, '#5c5344', 4);
      line(c, px, a - 32, px + 22, b - 32, '#8b7f69', 2);
      const kept = (px < x ? jobDone(s, 'ice-1') : jobDone(s, 'ice-2')) ? 0 : ice; // Each half is cleared by its own job.
      if (kept > 0 && !part.destroyed) { const long = 20 + (px * 7 % 31); poly(c, [[px, a + 17], [px + 18, b + 17], [px + 11, b + 17 + long], [px + 6, a + 17 + long * .6]], '#cfe2ea'); c.fillStyle = '#e6f0f3'; c.fillRect(px, a - 4, 22, 5); }
    }
    if (strain > 55 && !part.destroyed) for (const px of [x - 60, x + 44]) line(c, px, y + sag + 2, px + 14, y + sag + 14, '#1c1712', 3);
  },
  crowd(c, s, part, x, y) {
    const { rows = 1, share } = artOf(s, part.id), here = Math.ceil(13 * rows * (share ? share(s) : 1)); // Emptied from the front as people really leave.
    for (let k = here - 1; k >= 0; k--) { const row = rows - 1 - Math.floor(k / 13), px = x - part.w / 2 + 14 + k % 13 * (part.w - 28) / 12 + row % 2 * 13, ground = y - (k % 3) * 2 - row * 9;
      if (!drawPaintedNacreCivilian(c, crowdActor(k, px, ground), { role: 'resident', time: 0, reducedMotion: true, groundY: ground })) { c.fillStyle = '#40453f'; c.fillRect(px - 5, ground - 38, 10, 38); } }
    c.fillStyle = '#11181c30'; c.fillRect(x - part.w / 2, y - 46, part.w, 46);
    for (const h of [14, 30]) line(c, x - part.w / 2 - 6, y - h, x + part.w / 2 + 6, y - h, '#8f8a6f', 3);
    for (let px = x - part.w / 2 - 6; px <= x + part.w / 2 + 7; px += 72) line(c, px, y, px, y - 34, '#6c7468', 4);
  },
  // Lowered until its closing is covered; the plate really follows the work.
  ramp(c, s, part, x, y) {
    const work = s.sortie.jobs.ramp, step = Math.round(8 * (1 - (work?.progress || 0)));
    if (part.destroyed) { rubble(c, x, y, 150); return; }
    if (!drawPaintedSortie(c, `passerelle-${step}`, x + part.w / 2, y, 0, { scale: .5, facing: -1, pivot: 0 })) line(c, x - part.w / 2, y - 6, x + part.w / 2, y - 26 - (8 - step) * 14, '#6d6a5c', 10);
  },
  ship(c, s, part, x, y) {
    if (part.destroyed) { rubble(c, x, y, part.w); return; }
    if (!drawPaintedSortie(c, 'veilleuse-0', x, y, 0, { width: part.w, facing: -1 })) { c.fillStyle = '#8a806a'; c.fillRect(x - part.w / 2, y - part.h * .8, part.w, part.h * .6); }
    if (s.sortie.gauges.hull < 100) { const gx = x + part.w * .3, g = c.createRadialGradient(gx, y - 70, 2, gx, y - 70, 38); g.addColorStop(0, s.sortie.gauges.hull > 50 ? '#1b1d1ecc' : '#d9743fcc'); g.addColorStop(1, '#1b1d1e00'); c.fillStyle = g; c.fillRect(gx - 40, y - 110, 80, 80); }
  },
  // A floating plate: tight cracks at rest, open water once it has given way.
  plate(c, s, part, x, y) {
    const strain = s.sortie.gauges[artOf(s, part.id).gauge] || 0, half = part.w / 2;
    if (part.destroyed) {
      const water = c.createLinearGradient(0, y - 4, 0, y + 74); water.addColorStop(0, '#0f3a4a'); water.addColorStop(1, '#061820');
      poly(c, [[x - half, y - 2], [x - half * .5, y + 2], [x + half * .4, y], [x + half, y - 2], [x + half * .8, y + 46], [x, y + 74], [x - half * .8, y + 44]], water);
      for (let k = 0; k < 6; k++) { const px = x - half * .8 + k * half * .32, w = 26 + noise(k + x) * 34, tip = (noise(k * 3 + x) - .5) * 14; poly(c, [[px - w / 2, y + 6 + tip], [px - w * .2, y - 5], [px + w / 2, y + 3 - tip], [px + w * .3, y + 13]], k % 2 ? '#dbe9ee' : '#a9c8d3'); }
      return;
    }
    c.save(); c.globalAlpha = .5 + strain / 200;
    for (let k = 0; k < 7; k++) { let px = x - half + (k + .5) * part.w / 7, py = y; c.beginPath(); c.moveTo(px, py); for (let i = 0; i < 4; i++) { px += (noise(k * 9 + i) - .5) * 30; py += 9 + noise(k * 5 + i) * 13; c.lineTo(px, py); } c.strokeStyle = '#123644'; c.lineWidth = 1.4 + strain / 34; c.stroke(); }
    line(c, x - half, y + 1, x + half, y + 1, '#5fa3b8', 2 + strain / 40); c.restore();
  },
  // A production loop on a simulated body. It runs only while the body really moves.
  motion(c, s, part, x, y, t, still) {
    const rule = artOf(s, part.id); if (!standing(s, part)) return;
    if (part.destroyed) { rubble(c, x, y, part.w, '#3b3f40'); return; }
    drawPaintedMotion(c, rule.motion, x, y, rule.drawW || part.w * 1.3, { time: t, still: still || part.departedAt === null || part.arrivedAt !== null || Boolean(rule.moving && !rule.moving(s, part)), facing: part.goalX !== null && part.goalX < x ? -1 : 1 });
  },
  // A thawed cut in the ground. Row of tags on their stakes, nothing else is shown.
  pit(c, s, part, x, y) {
    const half = part.w / 2; c.save(); c.translate(x, y + 2); c.scale(half / 60, 1);
    const hollow = c.createRadialGradient(0, 0, 6, 0, 0, 60); hollow.addColorStop(0, 'rgba(6,16,22,.9)'); hollow.addColorStop(.62, 'rgba(12,28,36,.72)'); hollow.addColorStop(1, 'rgba(20,44,54,0)');
    c.beginPath(); c.rect(-60, 0, 120, 60); c.clip(); c.fillStyle = hollow; c.fillRect(-60, 0, 120, 60); c.restore();
    for (let k = 0; k < 9; k++) { const px = x - half * .8 + k * half * .2, h = 18 + noise(k) * 9; line(c, px, y + 6, px + (noise(k * 3) - .5) * 5, y - h, '#7a6f5c', 3); c.fillStyle = jobDone(s, jobOf(s, part)) ? INK.mint : '#d8cfae'; c.fillRect(px - 5, y - h, 11, 7); }
    snowLips(c, x, y, half);
  },
  // A covered body: the sheet and the number, nothing else.
  body(c, s, part, x, y) {
    poly(c, [[x - 32, y], [x - 30, y - 9], [x - 20, y - 15], [x - 8, y - 11], [x + 12, y - 13], [x + 27, y - 9], [x + 33, y]], '#a9a695');
    line(c, x - 26, y - 7, x + 24, y - 6, '#77776b', 1.5); c.fillStyle = part.destroyed || !jobDone(s, part.id.replace('body', 'number')) ? '#d8cfae' : INK.mint; c.fillRect(x + 14, y - 11, 11, 7);
  },
};

/** [motion, drawn width]. A unit may be shown by a production loop instead of the generic atlas. */
const SKINS = { purge: ['en31', 42], squad: ['en38', 172], hound: ['en39', 92], militia: ['en29', 38], harvester: ['en30', 132], commissar: ['en37', 112], gunner: ['en34', 104], swarm: ['en35', 96], charge: ['en36', 128], radical: ['en24', 44], watcher: ['en25', 50] };
const unitRule = (s, e) => { const alert = sortieForceAlert(s, e.id); return alert ? alert.units[Number(e.id.slice(e.id.lastIndexOf('-') + 1)) - 1] : null; };
export const sortieForceName = (s, e) => s.sortie && unitRule(s, e)?.[3] || null;
export function drawSortieForce(renderer, s, e, t) {
  const skin = SKINS[unitRule(s, e)?.[2]]; if (!skin) return false;
  const y = e.y + e.h / 2;
  renderer.drawShadow(e.x, y, skin[1] * .36, 4);
  return drawPaintedMotion(renderer.ctx, skin[0], e.x, y, skin[1], { time: t + e.x * .01, facing: e.facing || -1, still: renderer.combatReducedMotion });
}

const crowdActor = (k, x, y) => ({ id: `colonne-${k}`, role: 'resident', homeId: 'sortie', alive: true, x, y: y - 19, w: 22, h: 38, phase: 'waiting' });
export function drawSortieSite(renderer, s, t = s.elapsed) {
  const c = renderer.ctx;
  for (const part of Object.values(s.sortie.parts)) if (renderer.visible(part.x, 220)) {
    const y = part.y + part.h / 2; ART[artOf(s, part.id).art](c, s, part, part.x, y, t, renderer.combatReducedMotion);
    if (!part.destroyed && part.hp < part.maxHp) { c.fillStyle = '#31474e'; c.fillRect(part.x - 40, y - part.h - 8, 80, 3); c.fillStyle = INK.lost; c.fillRect(part.x - 40, y - part.h - 8, 80 * part.hp / part.maxHp, 3); }
  }
  for (const hall of halls(s)) if (hall.gas) drawGas(renderer, s, hall, t);
}
/** The gas thickens over its real clock and stays after it has run out. */
function drawGas(renderer, s, hall, t) {
  const clock = s.sortie.clocks[hall.gas], rule = sortieRules(s.missionId).clocks.find(item => item.id === hall.gas);
  if (clock.startedAt === null || hall.to < renderer.cameraX || hall.from > renderer.cameraX + W) return;
  const until = clock.stoppedAt ?? clock.expiredAt ?? s.elapsed, fill = Math.min(1, (until - clock.startedAt) / rule.duration), cleared = clock.stoppedAt === null ? 0 : Math.min(1, (s.elapsed - clock.stoppedAt) / 12);
  const strength = fill * (1 - cleared); if (strength < .03) return;
  const c = renderer.ctx, move = renderer.combatReducedMotion ? 0 : t;
  c.save(); c.beginPath(); c.rect(hall.from, 0, hall.to - hall.from, 900); c.clip();
  for (let k = Math.floor(Math.max(hall.from, renderer.cameraX - 120) / 70); k * 70 < Math.min(hall.to, renderer.cameraX + W + 120); k++) {
    const x = k * 70 + Math.sin(move * .5 + k) * 26, r = 46 + noise(k) * 40, y = groundUnder(s, x) - 8 - strength * (26 + noise(k * 3) * 78);
    const g = c.createRadialGradient(x, y, 2, x, y, r * 1.6); g.addColorStop(0, `rgba(178,190,112,${.2 * strength})`); g.addColorStop(1, 'rgba(178,190,112,0)');
    c.fillStyle = g; c.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
  }
  c.restore();
}

/** One stable actor per simulated person, so that the walk follows the distance really covered. */
const actors = new WeakMap();
function actorOf(p) {
  let actor = actors.get(p);
  if (!actor) { actor = { id: p.id, role: 'resident', homeId: 'sortie', alive: true }; actors.set(p, actor); }
  return Object.assign(actor, { x: p.x, y: p.y, h: Math.max(36, p.h), w: p.w, phase: p.state === 'walking' ? 'moving' : 'waiting', alive: !p.destroyed });
}
const adultsOf = (s, p) => sortieRules(s.missionId).people(s.campaign.context).find(item => item.id === p.id)?.adults === true;
const groups = new WeakMap(), groupOf = (s, p) => sortieRules(s.missionId).people(s.campaign.context).find(item => item.id === p.id)?.group || 1;
function groupActor(p, k) {
  if (!groups.has(p)) groups.set(p, []);
  return groups.get(p)[k] ??= { id: `${p.id}-${k}`, role: 'resident', homeId: 'sortie', alive: true };
}
/** The pose is one drawing; while the person really walks it takes the rhythm of the ground covered. */
function drawLook(renderer, s, rules, p, y, t) {
  const look = rules.looks?.[p.id]; if (!look) return false;
  const c = renderer.ctx, name = typeof look === 'function' ? look(s) : look, lying = p.slots === 2, stride = p.state === 'walking' && !renderer.combatReducedMotion ? Math.sin(p.x * .28) : 0;
  if (/^en\d/.test(name)) { // A production loop, repeated for each member of the group.
    const n = groupOf(s, p), moving = p.state === 'walking' && !renderer.combatReducedMotion; let drawn = false;
    for (let k = n - 1; k >= 0; k--) { const x = p.x - (k - (n - 1) / 2) * 27, foot = groundUnder(s, x); renderer.drawShadow(x, foot, 14, 3); drawn = drawPaintedMotion(c, name, x, foot, 44, { time: t + k * .37, still: !moving, facing: p.goalX !== null && p.goalX < p.x ? -1 : 1 }) || drawn; }
    return drawn;
  }
  const facing = p.goalX !== null && p.goalX < p.x ? -1 : 1, rise = lying ? 0 : Math.abs(stride) * 2.2, options = { facing, tilt: lying ? 0 : stride * .035 };
  renderer.drawShadow(p.x, y, lying ? 34 : 14, 3);
  return drawPaintedSortie(c, name, p.x, y - rise, lying ? 36 : 46, options) || drawPaintedLaboratory(c, name, p.x, y - rise, 46, { facing });
}
/** People already counted out by a gauge: a presentation of that flow, no body is added to the simulation. */
function drawFlow(renderer, s, [from, to], t) {
  const c = renderer.ctx, span = to - from, still = renderer.combatReducedMotion;
  for (let k = 0; k < 14; k++) {
    const u = ((still ? 0 : t * 46) + k * span / 14 + k * k * 7 % 19) % span, x = from + u, ground = groundUnder(s, x), actor = flowActor(k);
    if (!renderer.visible(x, 40)) continue;
    Object.assign(actor, { x, y: ground - 19, phase: still ? 'waiting' : 'moving' });
    c.save(); c.globalAlpha = Math.min(1, u / 50, (span - u) / 160); drawPaintedNacreCivilian(c, actor, { role: 'resident', time: t, reducedMotion: still, groundY: ground, facing: 1 }); c.restore();
  }
}
const flowActors = [], flowActor = k => flowActors[k] ??= { id: `rampe-${k}`, role: 'resident', homeId: 'sortie', alive: true, w: 22, h: k % 5 === 3 ? 27 : 38 };
export function drawSortieActors(renderer, s, t = s.elapsed) {
  const c = renderer.ctx, rules = sortieRules(s.missionId), flow = rules.flow?.(s);
  if (flow) drawFlow(renderer, s, flow, t);
  for (const item of rules.figures || []) if (renderer.visible(item.x, 90) && item.sprite(s)) drawPaintedSortie(c, item.sprite(s), item.x, groundUnder(s, item.x), item.h);
  for (const p of Object.values(s.sortie.people)) {
    if (!['here', 'walking'].includes(p.state) || !renderer.visible(p.x, 90)) continue;
    const y = p.y + p.h / 2;
    if (!p.destroyed && drawLook(renderer, s, rules, p, y, t)) { /* Named person with a production portrait of the whole body. */ }
    else if (groupOf(s, p) > 1 && !p.destroyed) for (let k = groupOf(s, p) - 1; k >= 0; k--) { // A family walks as a file, on one rope. It is one simulated body.
      const x = p.x - (k - (groupOf(s, p) - 1) / 2) * 21, foot = groundUnder(s, x), member = groupActor(p, k); Object.assign(member, { x, h: k % 3 === 2 && !adultsOf(s, p) ? 27 : 38 - k % 2 * 3, w: 22, phase: p.state === 'walking' ? 'moving' : 'waiting' }); member.y = foot - member.h / 2;
      if (!drawPaintedNacreCivilian(c, member, { role: 'resident', time: t, reducedMotion: renderer.combatReducedMotion, groundY: foot, shadow: (...args) => renderer.drawShadow(...args) })) renderer.drawHuman({ ...p, x, fleeing: p.goalX > p.x }, t, true, '');
      if (k && s.mission.planetId === 'PL05') line(c, x + 4, foot - 17, x + 17, foot - 19, '#c9a95c', 1.4);
    }
    else if (p.slots === 2) { // Stretcher case: two poles, a blanket, a head. It never stands.
      line(c, p.x - 30, y - 9, p.x + 30, y - 9, '#8b8468', 3); for (const d of [-24, 24]) line(c, p.x + d, y - 9, p.x + d, y, '#5e5f55', 3);
      poly(c, [[p.x - 22, y - 10], [p.x - 20, y - 19], [p.x + 8, y - 21], [p.x + 18, y - 14], [p.x + 20, y - 10]], p.destroyed ? '#77776b' : '#8fa39a');
      if (!p.destroyed) { c.beginPath(); c.arc(p.x + 25, y - 16, 5.5, 0, Math.PI * 2); c.fillStyle = '#b89a7e'; c.fill(); }
    } else if (rules.portraits?.[p.id] && !p.destroyed) {
      const pose = rules.portraits[p.id](s); if (!drawPaintedLaboratory(c, pose, p.x, y, Math.max(44, p.h))) renderer.drawHuman({ ...p, fleeing: false }, t, true, '');
    } else if (!drawPaintedNacreCivilian(c, actorOf(p), { role: 'resident', time: t, reducedMotion: renderer.combatReducedMotion, allowLost: true, groundY: y, shadow: (...args) => renderer.drawShadow(...args) }) && !p.destroyed) renderer.drawHuman({ ...p, fleeing: p.goalX > p.x }, t, true, '');
    if (!p.destroyed && p.hp < p.maxHp) { c.fillStyle = INK.lost; c.fillRect(p.x - 14, y - p.h - 7, 28 * p.hp / p.maxHp, 3); }
  }
}

/** Only the object that can be worked on, and the nearest ones, carry text. */
export function drawSortieLabels(renderer, s) {
  const c = renderer.ctx, jobs = sortieJobs(s), near = jobs.filter(job => Math.abs(job.x - s.player.x) <= s.mission.sortie.interactionRadius).sort((a, b) => Math.abs(a.x - s.player.x) - Math.abs(b.x - s.player.x))[0];
  const busy = jobs.find(job => job.work?.working) || near;
  for (const part of Object.values(s.sortie.parts)) {
    if (part.id.startsWith('pad-') || !standing(s, part) || !renderer.visible(part.x, 120) || busy && Math.abs(busy.x - part.x) < 175 || Math.abs(part.x - s.player.x) > 700 || ['body', 'ram-door'].includes(artOf(s, part.id).art)) continue;
    if (Math.abs(part.x - s.player.x) < s.player.width / 2 + 90) continue; // Behind the hull.
    label(c, artOf(s, part.id).label, part.x, part.y - part.h / 2 - 16, 10, part.destroyed ? INK.lost : INK.edge, 250);
  }
  for (const p of Object.values(s.sortie.people)) if (['here', 'walking'].includes(p.state) && renderer.visible(p.x, 60))
    label(c, `${p.id.startsWith('c-') ? p.id.slice(2) : (sortieRules(s.missionId).people(s.campaign.context).find(item => item.id === p.id)?.name || '').replace(/^(Père|Sœur) /, '').split(/,? /)[0].toLocaleUpperCase('fr-FR')}${p.destroyed ? ' · MORT' : ''}`, p.x, p.y - p.h / 2 - 12, 10, p.destroyed ? INK.lost : p.state === 'walking' ? INK.mint : INK.amber, 78);
  if (busy && s.status === 'playing' && !s.decision.active) {
    const x = Math.max(renderer.cameraX + 190, Math.min(renderer.cameraX + W - 190, busy.x)), top = Math.max(262, s.player.y - s.player.height / 2 - 78);
    c.fillStyle = '#18232be8'; c.fillRect(x - 176, top - 17, 352, busy.work?.working ? 40 : 26); line(c, x - 176, top - 17, x + 176, top - 17, INK.amber, 1); line(c, x, top + (busy.work?.working ? 23 : 9), x, s.player.y - s.player.height / 2, '#e1b37055', 1);
    label(c, busy.text.toLocaleUpperCase('fr-FR'), x, top, 11, '#ecd9ac', 338);
    if (busy.work?.working) { c.fillStyle = '#33454c'; c.fillRect(x - 160, top + 10, 320, 6); c.fillStyle = INK.amber; c.fillRect(x - 160, top + 10, 320 * busy.work.progress, 6); }
  }
}
export function drawSortieInstrument(renderer, s) {
  const c = renderer.ctx, v = sortieSummary(s), x = 800, y = 106;
  c.fillStyle = '#162b30ee'; c.fillRect(x - 410, y, 820, 30 + v.lines.length * 19); line(c, x - 410, y, x + 410, y, '#c5a870', 2);
  label(c, v.stage, x, y + 20, 12, '#e3c798', 795); v.lines.forEach((text, i) => label(c, text, x, y + 40 + i * 19, 9, '#c2d2be', 795));
}
export function drawSortieMarkers(c, s, toX, by) {
  for (const part of Object.values(s.sortie.parts)) if (standing(s, part)) { c.fillStyle = part.destroyed ? INK.lost : jobDone(s, part.id) ? INK.mint : '#d8b883'; if (artOf(s, part.id).art !== 'body') c.fillRect(toX(part.x) - 1.5, by - 3, 3, 7); }
  for (const p of Object.values(s.sortie.people)) if (['here', 'walking'].includes(p.state)) { c.beginPath(); c.arc(toX(p.x), by - 7, 1.7, 0, Math.PI * 2); c.fillStyle = p.destroyed ? INK.lost : INK.amber; c.fill(); }
  for (const e of s.enemies) { const alert = sortieForceAlert(s, e.id); if (!e.dead && alert && alertReady(s, alert.id)) { c.beginPath(); c.arc(toX(e.x), by + 8, 2.4, 0, Math.PI * 2); c.fillStyle = '#d88e73'; c.fill(); } }
}
