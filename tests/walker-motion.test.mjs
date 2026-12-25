import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { createGame, commandGame, updateGame, groundUnder } from '../src/simulation.mjs';
import { productionLegPose } from '../src/production-assets.mjs';
import { MOTION_LIMITS, footAngle, leaned, walkerMotion } from '../src/walker-motion.mjs';
import { drawWalker } from '../src/renderer.mjs';
import { walkerRecorder } from './helpers/walker-render-recorder.mjs';

const start = (walkerId = 'WK01', missionId = 'OP01') => createGame({ missionId, walkerId, difficulty: 'story', seed: 3 });
const read = s => walkerMotion(s.player, s.walker, { elapsed: s.elapsed, ground: x => groundUnder(s, x) });
/** Walks by public commands and calls `each` after every simulated frame. */
function walk(s, seconds, each, input = { move: 1 }) { let group = 0; for (let i = 0; i < seconds * 60; i++) { if (commandGame(s, 'step', group)) group = 1 - group; updateGame(s, 1 / 60, input); each?.(i); } }

for (const w of PLAYABLE_WALKERS) test(`${w.id}: planted feet never slide, lifted feet roll, and nothing jumps`, () => {
  const s = start(w.id), planted = new Map(); let last = null, lifts = 0, rolled = 0, leanMost = 0;
  walk(s, 6, () => {
    const m = read(s), angles = s.player.feet.map(m.foot), swinging = new Set(s.player.feet.filter(f => f.phase === 'swing').map(f => f.group)); assert.ok(swinging.size <= 1, 'one group in the air');
    s.player.feet.forEach((f, i) => { if (f.contact) { const x = planted.get(f.id); if (x !== undefined) assert.equal(f.x, x); planted.set(f.id, f.x); } else { planted.delete(f.id); lifts++; rolled = Math.max(rolled, Math.abs(angles[i])); } if (last) assert.ok(Math.abs(angles[i] - last.angles[i]) < .16, `foot ${i} ${angles[i]} ${last.angles[i]}`); });
    assert.ok(Math.abs(m.lean) <= MOTION_LIMITS.lean); leanMost = Math.max(leanMost, Math.abs(m.lean)); if (last) assert.ok(Math.abs(m.lean - last.lean) < .012, `lean ${m.lean} ${last.lean}`); last = { angles, lean: m.lean };
  });
  assert.ok(lifts > 20 && rolled > .1 && leanMost > .004, `${lifts} ${rolled} ${leanMost}`);
});
test('the heel leaves first, the toe lands last, and a sole is flat at both ends', () => {
  const f = { phase: 'swing', fromX: 0, targetX: 100, x: 30, progress: 0 }, at = u => footAngle({ ...f, progress: u });
  assert.equal(at(0), 0); assert.ok(Math.abs(at(1)) < 1e-12); assert.ok(at(.25) > .2 && at(.75) < -.2); assert.ok(footAngle({ ...f, targetX: -100, progress: .25 }) < -.2);
  const slope = x => 500 + x * .2, ledge = x => x > 0 ? 400 : 500; assert.ok(Math.abs(footAngle({ phase: 'stance', x: 10 }, { ground: slope }) - Math.atan(.2)) < 1e-9); assert.equal(footAngle({ phase: 'stance', x: 0 }, { ground: ledge }), 0);
});
test('the gun mount never moves, and the thigh stays on the leaning hull', () => {
  const s = start('WK05'); walk(s, 3); const p = s.player, mount = [p.x + 9, p.y + 8]; assert.deepEqual(leaned(p, .03, mount), mount);
  for (const f of p.feet) { const still = productionLegPose(p, s.walker, f), hip = leaned(p, .02, still.hip), pose = productionLegPose(p, s.walker, f, { hip }); assert.deepEqual(pose.hip, hip); assert.deepEqual(pose.contact, still.contact); const long = Math.hypot(pose.knee[0] - hip[0], pose.knee[1] - hip[1]); assert.ok(Math.abs(long - pose.upper) < 1e-6); }
});
test('a landing and a hit ring out, a pause holds the pose, reduced motion keeps it still', () => {
  const s = start('WK09'); let touched = null; walk(s, 4, () => { read(s); if (touched === null && s.player.feet.every(f => f.contact) && s.stats.steps) touched = s.elapsed; }); assert.ok(touched !== null);
  for (let i = 0; i < 120; i++) { updateGame(s, 1 / 60, {}); read(s); } const calm = read(s).lean; assert.equal(read(s).lean, calm); assert.ok(Math.abs(calm) < .002);
  s.player.hull -= 20; let most = 0; for (let i = 0; i < 40; i++) { updateGame(s, 1 / 60, {}); most = Math.max(most, Math.abs(read(s).lean)); } assert.ok(most > .008, String(most));
  const still = walkerMotion(s.player, s.walker, { elapsed: s.elapsed, reducedMotion: true }); assert.equal(still.lean, 0); assert.equal(still.foot(s.player.feet[0]), 0); assert.equal(still.magazine, null);
});
test('the magazine leaves, comes back, and the breech closes before the first round', () => {
  const s = start('WK01'); s.player.ammo = 1; commandGame(s, 'reload'); assert.ok(s.player.reloadTime > 0); const seen = [];
  while (s.player.reloadTime > 0) { const m = read(s); if (m.magazine) seen.push([m.magazine.leaving, m.magazine.drop, m.stroke]); updateGame(s, 1 / 60, {}); }
  assert.ok(seen[0][0] && seen[0][1] < .05); assert.ok(seen.some(v => v[1] === 1)); assert.ok(!seen.at(-1)[0] && seen.at(-1)[1] === 0); assert.ok(Math.max(...seen.map(v => v[2])) > 5 && seen.at(-1)[2] < 1.5); assert.equal(read(s).magazine, null);
});
test('the real renderer moves the picture and leaves the game untouched; without the modern picture nothing changes', () => {
  const s = start('WK05'); walk(s, 2.2); while (s.player.feet.every(f => f.contact)) walk(s, 1 / 60); walk(s, .1); const before = JSON.stringify(s);
  const draw = options => { const rec = walkerRecorder(); drawWalker(rec.ctx, s.player, s.walker, s.elapsed, options); assert.ok(rec.balanced()); return JSON.stringify(rec.calls.map(({ method, args, matrix }) => [method, args.filter(v => typeof v === 'number'), matrix])); };
  const classic = draw({}), modern = draw({ traces: true, ground: x => groundUnder(s, x) }), reduced = draw({ traces: true, reducedMotion: true, ground: x => groundUnder(s, x) });
  assert.equal(reduced, classic); assert.notEqual(modern, classic); assert.equal(JSON.stringify(s), before);
});
