/**
 * How a walker carries its weight: feet that roll and follow the slope, a hull that leans over its planted legs,
 * settles after each landing and jolts when hit, a magazine that leaves and comes back.
 * Presentation only. Contacts, collisions, aim and muzzle stay where the simulation put them; nothing here is saved.
 */
import { magazineGauge } from './combat-traces.mjs';

export const MOTION_LIMITS = Object.freeze({ lean: .03, roll: .24, slope: .35, stroke: 6 });
const { lean: LEAN, roll: ROLL, slope: SLOPE, stroke: STROKE } = MOTION_LIMITS, STILL = Object.freeze({ lean: 0, stroke: 0, magazine: null, foot: () => 0 });
const clamp = (n, low, high) => Math.max(low, Math.min(high, n)), mean = list => list.reduce((sum, n) => sum + n, 0) / list.length;
const memory = new WeakMap();

/** Slope under a sole. A step or a gap is not a slope: the foot stays flat on it. */
function slopeUnder(ground, x, half) {
  if (!ground) return 0;
  const angle = Math.atan2(ground(x + half) - ground(x - half), half * 2);
  return Number.isFinite(angle) && Math.abs(angle) <= SLOPE ? angle : 0;
}
/** Heel first off the ground, toe up before landing, flat at both ends of the step. */
export function footAngle(f, { ground = null, half = 24, legs = 2 } = {}) {
  if (f.phase !== 'swing') return slopeUnder(ground, f.x, half);
  const u = clamp(f.progress, 0, 1), from = slopeUnder(ground, f.fromX, half), to = slopeUnder(ground, f.targetX, half);
  return from + (to - from) * u * u * (3 - 2 * u) + Math.sign(f.targetX - f.fromX) * ROLL * (legs === 2 ? 1 : .6) * Math.sin(u * Math.PI * 2);
}

/** Reads the player at a simulated instant. Calling it twice at the same instant gives the same pose. */
export function walkerMotion(p, walker, { elapsed = 0, ground = null, reducedMotion = false, hangar = false } = {}) {
  if (reducedMotion || hangar) return STILL;
  let m = memory.get(p);
  if (!m || elapsed < m.at) { m = { at: elapsed, landed: -9, side: 0, struck: -9, from: 1, hull: p.hull, swinging: new Set() }; memory.set(p, m); }
  if (elapsed > m.at) {
    const landed = p.feet.filter(f => f.contact && m.swinging.has(f.id));
    if (landed.length) { m.landed = elapsed; m.side = Math.sign(mean(landed.map(f => f.x)) - p.x) || 1; }
    if (p.hull < m.hull - .5) { m.struck = elapsed; m.from = p.facing || 1; }
    m.hull = p.hull; m.at = elapsed;
  }
  m.swinging = new Set(p.feet.filter(f => f.phase === 'swing').map(f => f.id));
  const lifted = p.feet.find(f => f.phase === 'swing'), planted = p.feet.filter(f => f.phase !== 'swing');
  const carried = lifted && planted.length ? Math.sin(clamp(lifted.progress, 0, 1) * Math.PI) * clamp((mean(planted.map(f => f.x)) - p.x) / 60, -1, 1) * .014 : 0;
  const pace = clamp((p.speed || 0) / Math.max(1, walker.speed || 1), -1, 1) * .008;
  const weak = clamp(mean(p.feet.map(f => (1 - f.health / 100) * Math.sign(f.homeOffset || 0))) * .03, -.012, .012);
  const ring = (since, size, rate, decay) => since < 1.2 ? size * Math.sin(since * rate) * Math.exp(-since * decay) : 0;
  const settle = ring(elapsed - m.landed, .012 * m.side, 13, 5), shock = ring(elapsed - m.struck, -.022 * m.from, 19, 6);
  const gauge = magazineGauge(p, walker.legs), share = gauge.reloading ? gauge.share : null;
  return {
    lean: clamp((carried + pace) * (p.braced ? .3 : 1) + settle + shock + weak, -LEAN, LEAN),
    stroke: share !== null && share > .84 ? STROKE * Math.sin((share - .84) / .16 * Math.PI) : 0,
    magazine: share === null ? null : share < .3 ? { leaving: true, drop: (share / .3) ** 2 } : share > .5 ? { leaving: false, drop: (1 - Math.min(1, (share - .5) / .3)) ** 2 } : { leaving: true, drop: 1 },
    foot: f => footAngle(f, { ground, half: (walker.footWidth || 48) * .4, legs: walker.legs }),
  };
}
/** Rotates a point of the hull about the gun mount, the one point that never moves. */
export function leaned(p, lean, [x, y]) {
  if (!lean) return [x, y];
  const px = p.x + 9, py = p.y + 8, cos = Math.cos(lean), sin = Math.sin(lean);
  return [px + (x - px) * cos - (y - py) * sin, py + (x - px) * sin + (y - py) * cos];
}
