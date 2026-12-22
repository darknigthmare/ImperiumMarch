import { commandGame, updateGame } from '../../src/simulation.mjs';
import { sortieJobs, sortieSolids, sortieShotHits } from '../../src/sorties/engine.mjs';

function clearLine(s, target) {
  const p = s.player, ox = p.x + 9, oy = p.y + 8, d = Math.hypot(target.x - ox, target.y - oy), muzzle = s.walker.legs === 4 ? 112 : s.walker.legs === 6 ? 101 : 92;
  if (d < muzzle + 18) return false;
  const fx = ox + (target.x - ox) * muzzle / d, fy = oy + (target.y - oy) * muzzle / d, aimed = { ...s, player: { ...p, aimX: target.x, aimY: target.y } };
  for (const part of sortieSolids(s)) {
    if (part.destroyed || part === target || !sortieShotHits(aimed, part, { team: 'player' })) continue;
    let low = 0, high = 1;
    for (const [o, v, c, size] of [[fx, target.x - fx, part.x, part.w], [fy, target.y - fy, part.y, part.h]]) {
      const min = c - size / 2 - 4, max = c + size / 2 + 4;
      if (Math.abs(v) < 1e-8) { if (o < min || o > max) { high = -1; break; } } else { let a = (min - o) / v, b = (max - o) / v; if (a > b) [a, b] = [b, a]; low = Math.max(low, a); high = Math.min(high, b); }
    }
    if (low <= high) return false;
  }
  return true;
}
/**
 * Plays any sortie with public commands only.
 * order(jobs, s) returns the wanted job id, or null to walk to `approach(s)`.
 */
export function pilotSortie(s, { choice = 'defy', pick, approach, stopAt = null, observe = null, maxFrames = 90000, standOff = 420, destroy = null, fight = true, patient = true, hunt = 760, hold = null, settle = 22, spare = null, aim = null, steer = null } = {}) {
  let stopped = null; // Once it brakes for a job, the pilot lets the long strides finish instead of turning back.
  for (let frame = 0; frame < maxFrames && s.status === 'playing'; frame++) {
    if (stopAt?.(s)) break;
    if (s.decision.active) { commandGame(s, 'choice', choice); continue; }
    const p = s.player, unit = fight ? s.enemies.filter(e => !e.dead && e.active && !spare?.(e, s) && Math.abs(e.x - p.x) < hunt).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0] : null;
    const wreck = destroy?.(s), foe = wreck || unit, jobs = sortieJobs(s), job = jobs.find(item => item.id === pick?.(jobs, s)) || null, working = jobs.some(item => item.work?.working);
    const goal = s.extraction.active ? s.extraction.x : job ? job.x : approach?.(s) ?? p.x;
    let move = 0, fire = false;
    const vent = p.heat > 74 || p.overheated;
    if (hold?.(s) && !working) move = 0;
    else if (foe && !(working && !wreck)) {
      const shot = clearLine(s, foe), gap = foe.x - p.x;
      if (shot && Math.abs(gap) < 700) fire = !vent && !s.projectiles.some(item => item.team === 'player' && item.life > 3.6);
      else move = Math.abs(gap) < standOff - 60 ? -Math.sign(gap) || -1 : Math.sign(gap);
    } else if (patient && !working && Object.values(s.sortie.people).some(q => q.state === 'walking' && !q.destroyed && Math.abs(q.x - p.x) < 330)) move = 0;
    else if (Math.abs(goal - p.x) > (job ? stopped === job.id ? settle : 22 : 30)) { move = Math.sign(goal - p.x); stopped = null; }
    else if (job) { stopped = job.id; if (!working) commandGame(s, 'interact'); }
    const sight = !fire && aim?.(s), wheel = steer?.(s, job); if (wheel !== null && wheel !== undefined) move = wheel; // A trial may impose its own pace.
    updateGame(s, 1 / 60, { move, brace: !move, vent, fire, aimX: sight ? sight[0] : foe?.x, aimY: sight ? sight[1] : foe?.y, repair: p.radiator?.health < 40 });
    observe?.(s, frame);
  }
  return s;
}
