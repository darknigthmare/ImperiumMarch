/**
 * The train of MI02 in movement: hot shoes and sparks while it brakes, the release of its air once it holds, a door that slides,
 * cables that fall when a winch lets go, and the derailment shown after the defeat.
 * Presentation only: positions, dates and losses stay those of the simulation, nothing here is saved.
 */
import { terrainAt } from './simulation.mjs';
import { trainWheelPose } from './painted-transport.mjs';

const memory = new WeakMap(), clamp = n => Math.max(0, Math.min(1, n)), noise = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };
export const RAIL_TIMES = Object.freeze({ door: .9, air: 2.6, cable: .7, derail: 2.4 });

/** Reads the train at a simulated instant; the same instant always gives the same answer. A resumed sortie finds things already settled. */
export function railMotion(s, { reducedMotion = false } = {}) {
  const { train, campaign, elapsed } = s; let m = memory.get(train);
  const settled = -99, seen = (flag, was) => flag ? was ?? elapsed : null;
  if (!m || elapsed < m.at) { m = { at: elapsed, stopped: train.stopped ? settled : null, open: campaign.rescueResolved ? settled : null, released: train.harpoons.map(h => h.released ? settled : null) }; memory.set(train, m); }
  else { m.at = elapsed; m.stopped = seen(train.stopped, m.stopped); m.open = seen(campaign.rescueResolved, m.open); m.released = train.harpoons.map((h, i) => seen(h.released, m.released[i])); }
  const since = (at, length) => at === null ? 0 : reducedMotion ? 1 : clamp((elapsed - at) / length);
  return { braking: train.brakeWorking && train.moving ? clamp(train.brakeProgress) : 0, still: reducedMotion, air: since(m.stopped, RAIL_TIMES.air), door: since(m.open, RAIL_TIMES.door), cables: m.released.map(at => since(at, RAIL_TIMES.cable)) };
}
/** Where a car lies `time` seconds after the engine has reached the broken track. */
export function derailPose(car, train, time) {
  const u = clamp((time - (car === train ? 0 : .35)) / RAIL_TIMES.derail), k = 1 - (1 - u) ** 3;
  if (!u) return { dx: 0, dy: 0, angle: 0 };
  if (car === train) return { dx: 46 * k, dy: 17 * k, angle: .19 * k };
  const near = train.x - car.x < 260; return { dx: (near ? 30 : 12) * k, dy: near ? 6 * k : 0, angle: (near ? -.07 : .012) * k };
}
/** A released cable drops from the winch and lies on the ground; the hook ends where gravity leaves it. */
export function cablePoints(harpoon, fall, planetId) {
  const side = harpoon.index % 2 ? -1 : 1, from = [harpoon.x + 24, harpoon.y - 22], k = fall * fall;
  return Array.from({ length: 9 }, (_, i) => { const u = i / 8, x = from[0] + side * u * 150, taut = from[1] - u * 26, ground = terrainAt(x, planetId) - 2, rest = i === 0 ? from[1] : Math.min(ground, from[1] + u * u * 400); return [x, taut + (rest - taut) * k]; });
}
export const railStroke = (c, points, color, width) => { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke(); };
const puff = (c, x, y, r, color, alpha) => { c.globalAlpha = alpha; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); const soft = c.createRadialGradient(x, y, 0, x, y, r); soft.addColorStop(0, color); soft.addColorStop(1, `${color}00`); c.fillStyle = soft; c.fill(); };

/** Sparks, hot brake shoes, released air and derailment dust, drawn over the cars. */
export function drawRailEffects(c, s, motion, { derail = null, softFlash = false } = {}) {
  const { train } = s, cars = [...train.wagons, train].filter(car => !car.destroyed || derail !== null), beat = Math.floor(s.elapsed * 30);
  c.save();
  for (const [n, car] of cars.entries()) for (const side of [-1, 1]) {
    const wheel = trainWheelPose(car, train, side), rail = car.y + car.h / 2 + 11;
    if (motion.braking) {
      c.globalAlpha = .25 + .65 * motion.braking; c.beginPath(); c.arc(wheel.x, wheel.y, wheel.radius - 2, -.7, .7); c.strokeStyle = '#ff9d55'; c.lineWidth = 3.5; c.stroke();
      if (!motion.still) for (let i = 0; i < 3 + Math.round(5 * motion.braking); i++) { const seed = beat * 7 + n * 53 + side * 11 + i * 3.1, reach = 12 + noise(seed) * 46, lift = noise(seed + 1) * 20 * motion.braking; c.globalAlpha = (softFlash ? .45 : .9) * (1 - noise(seed + 2) * .5); railStroke(c, [[wheel.x - 4 - reach * .5, rail - lift * .5], [wheel.x - 4 - reach, rail - lift]], i % 2 ? '#ffd890' : '#ffab5e', 1.6); }
    }
    if (motion.air > 0 && motion.air < 1) for (let i = 0; i < 3; i++) puff(c, wheel.x + side * (8 + i * 9 + motion.air * 26), rail - 6 - i * 4 - motion.air * 12, 12 + i * 4 + motion.air * 20, '#d9ded6', .5 * (1 - motion.air) ** 1.5);
    if (derail !== null && !motion.still) { const u = clamp(derail / (RAIL_TIMES.derail + 1.6)); if (u > 0 && u < 1) for (let i = 0; i < 6; i++) { const seed = n * 31 + side * 7 + i * 5.3; puff(c, wheel.x + (noise(seed) - .4) * 130 * (.3 + u), rail - noise(seed + 1) * 74 * u, 16 + noise(seed + 2) * 30 + u * 26, '#b99a78', .5 * Math.sin(u * Math.PI)); } }
  }
  c.restore();
}
