/** Public-command pilot of the training grounds. Its notes stay beside the game, never in it. */
import { updateGame, commandGame } from '../../src/simulation.mjs';
import { unitPresent, unitOver } from '../../src/engagement-simulation.mjs';
const notes = new WeakMap();
const DEFAULTS = { talk: true, spare: ['EN06', 'EN25', 'EN26', 'EN27', 'EN28', 'EN29', 'EN37', 'EN38', 'EN39', 'EN40', 'EN31', 'EN20', 'EN12'] };
export function pilotExercise(s, options = {}) {
  const o = { ...DEFAULTS, ...options }, dt = 1 / 60;
  while (s.status === 'playing' && s.elapsed < (o.limit || 420)) {
    const p = s.player, g = s.engagement, note = notes.get(s) || notes.set(s, { until: 0, tried: 0 }).get(s), input = { move: p.x > s.extraction.x + 60 ? -1 : 1, aimX: p.x + 600, aimY: p.y };
    const alive = s.enemies.filter(e => unitPresent(s, e) && !unitOver(s, e));
    if (/^E · Mode/.test(s.interaction)) commandGame(s, 'interact');
    const site = o.talk && g.sites.find(item => item.work && !item.done && !item.destroyed && Math.abs(item.x - p.x) < 60 && !(item.kind === 'parley' && s.stats.shots));
    const clerk = o.talk && alive.find(e => e.type === 'EN37' && Math.abs(e.x - p.x) < 165);
    if ((site || clerk) && s.elapsed > note.until) { input.move = 0; input.brace = true; if (!g.job && Math.abs(p.speed) < 3 && p.feet.every(f => f.contact)) commandGame(s, 'interact'); note.tried += dt; if (note.tried > 8) { note.until = s.elapsed + 6; note.tried = 0; } }
    const bomber = alive.find(e => e.type === 'EN20' && e.phase === 'attack'); if (bomber && bomber.clock > (note.hold ? .3 : 5)) { note.hold = true; input.move = 0; } else note.hold = false;
    if (alive.some(e => e.type === 'EN28' && e.mark) || alive.some(e => e.mode === 'false' && Math.abs(e.x - p.x) < 420)) input.move = 0;
    const target = g.devices.filter(d => ['charge', 'satchel', 'cable', 'speaker', 'barrier'].includes(d.kind) && Math.abs(d.x - p.x) < 640 && d.x > p.x).sort((a, b) => a.x - b.x)[0]
      || g.sites.find(item => item.kind === 'feed' && !item.destroyed && Math.abs(item.x - p.x) < 640)
      || alive.filter(e => !o.spare.includes(e.type) && !['false', 'grip', 'climb', 'plant'].includes(e.mode) && Math.abs(e.x - p.x) < 720).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (target) { input.aimX = target.x; input.aimY = target.y; input.fire = !p.overheated && p.heat < 82 && !(target.type === 'EN09'); input.secondary = target.type === 'EN09' || target.type === 'EN36' || target.maxHp > 200;
      if (!g.effects.tether && !g.effects.boarder && Math.abs(target.x - p.x) < 420 && !site && !alive.some(e => e.mode === 'grip')) input.move = o.hold === false ? 1 : 0; }
    if (alive.some(e => ['grip', 'climb', 'plant'].includes(e.mode)) && !note.hold) input.move = 1;
    if (target?.type === 'EN09') input.move = 1;
    input.vent = p.overheated || p.heat > 82;
    o.each?.(s, input);
    updateGame(s, dt, input);
  }
  return s;
}
