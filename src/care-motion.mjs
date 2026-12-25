/**
 * The ambulance of MI07 when it moves, stops and opens: lamps, a nose that dips, a side step, people who come down it.
 * Presentation only: who is aboard, who walks and who has arrived stays with the simulation, nothing here is saved.
 */
import { terrainAt } from './simulation.mjs';

const memory = new WeakMap(), clamp = n => Math.max(0, Math.min(1, n)), RAMP = .8, DIP = .9, REACH = 34, SILL = 30;

/** Reads the vehicle at a simulated instant. A resumed sortie finds the step already where it should be. */
export function careMotion(s, { reducedMotion = false } = {}) {
  const { vehicle: v, handover, patients, staff } = s.ambulance, { elapsed } = s, held = !v.moving && !v.destroyed && (v.stopReached || v.arrived);
  const open = held && (v.arrived ? handover.working || handover.completed : staff.some(t => t.alive && t.phase === 'outside')); let m = memory.get(v);
  if (!m || elapsed < m.at) { m = { moving: v.moving, stopped: -9, open, turned: -9 }; memory.set(v, m); }
  if (m.moving && !v.moving) m.stopped = elapsed; if (m.open !== open) m.turned = elapsed; Object.assign(m, { at: elapsed, moving: v.moving, open });
  const turn = reducedMotion ? 1 : clamp((elapsed - m.turned) / RAMP), since = elapsed - m.stopped;
  return {
    step: open ? turn : m.turned < 0 ? 0 : 1 - turn, brake: held, lit: v.called && !v.destroyed,
    dip: reducedMotion || since > DIP ? 0 : .022 * Math.sin(since / DIP * Math.PI * 2) * (1 - since / DIP),
    lamp: reducedMotion ? .6 : .35 + .4 * (.5 + .5 * Math.sin(elapsed * 3.2)), carried: patients.filter(p => p.alive && p.phase === 'aboard').length,
  };
}
/** Height above the ground of someone still on the side step; nobody walks through the hull. */
export function stepLift(person, vehicle) {
  if (vehicle.destroyed || person.phase !== 'transferring') return 0;
  return SILL * clamp(1 - Math.abs(person.x - vehicle.x) / REACH);
}
const glow = (c, x, y, r, color, alpha) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, `${color}00`); c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
export function drawCareLights(c, s, motion) {
  const v = s.ambulance.vehicle; if (!motion.lit) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, v.x - 20, v.y - v.h / 2 - 4, 46, '#ffb35c', motion.lamp * .7); if (motion.brake) glow(c, v.x - v.w / 2 + 3, v.y + 16, 22, '#ff5a44', .6);
  if (v.moving) { const x = v.x + v.w / 2 - 4, y = v.y + 14, g = c.createLinearGradient(x, y, x + 190, y); g.addColorStop(0, '#ffeec2'); g.addColorStop(1, '#ffeec200'); c.globalAlpha = .28; c.fillStyle = g; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 190, y - 22); c.lineTo(x + 190, y + 40); c.lineTo(x, y + 6); c.fill(); }
  c.restore();
}
/** The side step folds down from the sill to the ground, on the side of whoever watches. */
export function drawCareStep(c, s, motion) {
  if (!motion.step) return; const v = s.ambulance.vehicle, sill = v.y + v.h / 2 - 12, foot = sill + (terrainAt(v.x, s.planetId) + 5 - sill) * motion.step, wide = 23 + 5 * motion.step;
  c.save(); c.fillStyle = '#16262b'; c.fillRect(v.x - 21, v.y - 26, 42, sill - v.y + 26); c.fillStyle = '#c9b98a'; c.globalAlpha = .3; c.fillRect(v.x - 17, v.y - 22, 34, sill - v.y + 20); c.globalAlpha = 1;
  c.beginPath(); c.moveTo(v.x - 21, sill); c.lineTo(v.x + 21, sill); c.lineTo(v.x + wide, foot); c.lineTo(v.x - wide, foot); c.closePath(); c.fillStyle = '#6f7d74'; c.fill(); c.strokeStyle = '#c8cba9'; c.lineWidth = 1.5; c.stroke();
  c.strokeStyle = '#3d4b47'; for (let i = 1; i < 4; i++) { const y = sill + (foot - sill) * i / 4, w = 21 + (wide - 21) * i / 4; c.beginPath(); c.moveTo(v.x - w, y); c.lineTo(v.x + w, y); c.stroke(); } c.restore();
}
