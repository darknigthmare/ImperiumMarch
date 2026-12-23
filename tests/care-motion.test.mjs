import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/simulation.mjs';
import { careMotion, stepLift } from '../src/care-motion.mjs';

const care = () => createGame({ missionId: 'MI07', walkerId: 'WK05', difficulty: 'story', seed: 3 });
test('the step opens only once the ambulance holds, and folds before the road', () => {
  const s = care(), v = s.ambulance.vehicle; v.called = v.moving = true; assert.equal(careMotion(s).step, 0);
  s.elapsed += 1; v.moving = false; v.stopReached = true; for (const t of s.ambulance.staff) t.phase = 'outside'; assert.equal(careMotion(s).step, 0);
  s.elapsed += .4; const half = careMotion(s); assert.ok(half.step > .4 && half.step < .6 && half.brake && half.dip !== 0); assert.deepEqual(careMotion(s), half);
  s.elapsed += 2; assert.equal(careMotion(s).step, 1); assert.equal(careMotion(s).dip, 0);
  v.moving = true; careMotion(s); s.elapsed += 1; assert.equal(careMotion(s).step, 0);
});
test('a resumed sortie, a wreck and reduced motion are read as they are, without writing', () => {
  const s = care(), v = s.ambulance.vehicle; v.called = v.stopReached = v.arrived = true; s.ambulance.handover.completed = true; const before = structuredClone(s); s.elapsed = before.elapsed = 40;
  assert.equal(careMotion(s).step, 1); assert.deepEqual(s, before);
  v.destroyed = true; s.elapsed += 2; careMotion(s); s.elapsed += 2; assert.equal(careMotion(s).step, 0); assert.equal(careMotion(s).lit, false);
  const quiet = care(); careMotion(quiet, { reducedMotion: true }); quiet.elapsed = 1; quiet.ambulance.vehicle.stopReached = true; quiet.ambulance.staff[0].phase = 'outside'; const still = careMotion(quiet, { reducedMotion: true }); assert.equal(still.step, 1); assert.equal(still.dip, 0);
});
test('someone coming down is on the step, then on the ground', () => {
  const v = { x: 100, destroyed: false }; assert.ok(stepLift({ x: 100, phase: 'transferring' }, v) > 20); assert.equal(stepLift({ x: 140, phase: 'transferring' }, v), 0); assert.equal(stepLift({ x: 100, phase: 'outside' }, v), 0); assert.equal(stepLift({ x: 100, phase: 'transferring' }, { ...v, destroyed: true }), 0);
});
