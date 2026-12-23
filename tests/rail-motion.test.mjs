import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, terrainAt, updateGame } from '../src/simulation.mjs';
import { cablePoints, derailPose, railMotion } from '../src/rail-motion.mjs';
import { lossScene } from '../src/sequence.mjs';

const train = () => createGame({ missionId: 'MI02', walkerId: 'WK01', difficulty: 'story', seed: 3 });
test('braking, released air, door and cables follow what the simulation has just done', () => {
  const s = train(); assert.deepEqual(railMotion(s), { braking: 0, still: false, air: 0, door: 0, cables: [0, 0] });
  Object.assign(s.train, { moving: true, brakeWorking: true, brakeProgress: .5 }); assert.equal(railMotion(s).braking, .5);
  Object.assign(s.train, { moving: false, brakeWorking: false, stopped: true }); s.campaign.rescueResolved = true; s.train.harpoons[0].released = true; s.elapsed += .1; assert.equal(railMotion(s).door, 0);
  s.elapsed += .45; const half = railMotion(s); assert.ok(half.door > .4 && half.door < .6 && half.air > 0 && half.cables[0] > .5 && half.cables[1] === 0); assert.deepEqual(railMotion(s), half); s.elapsed += 5; assert.equal(railMotion(s).door, 1);
});
test('a resumed sortie and reduced motion find the train already settled, and nothing is written to it', () => {
  const s = train(); s.train.stopped = s.campaign.rescueResolved = true; const before = structuredClone(s); assert.equal(railMotion(s).door, 1); assert.equal(railMotion(s).air, 1); assert.deepEqual(s, before);
  const quiet = train(); railMotion(quiet, { reducedMotion: true }); quiet.elapsed = 1; quiet.train.harpoons[1].released = true; assert.equal(railMotion(quiet, { reducedMotion: true }).cables[1], 1);
});
test('a fallen cable lies on the ground and still holds to its winch', () => {
  const { train: { harpoons }, planetId } = train(), points = cablePoints(harpoons[0], 1, planetId); assert.deepEqual(points[0], [harpoons[0].x + 24, harpoons[0].y - 22]); for (const [x, y] of points) assert.ok(y <= terrainAt(x, planetId) - 2 + .01 || x === points[0][0]); assert.ok(Math.abs(points.at(-1)[1] - terrainAt(points.at(-1)[0], planetId)) < 4);
});
test('the derailment is shown only when the train really went over the broken track', () => {
  const s = train(); assert.deepEqual(lossScene(s), []); s.train.harpoons.forEach(h => { h.released = true; }); s.campaign.harpoonsReleased = 2; s.train.x = s.train.breakX - 1; for (let i = 0; i < 90 && s.status === 'playing'; i++) updateGame(s, 1 / 60, {});
  assert.equal(s.status, 'lost'); const [shot] = lossScene(s); assert.equal(shot.text, s.outcome); assert.notEqual(shot.state, s); assert.deepEqual(derailPose(s.train, s.train, 0), { dx: 0, dy: 0, angle: 0 }); assert.ok(derailPose(s.train, s.train, 9).angle > .15);
  const shot2 = train(); shot2.status = 'lost'; shot2.train.destroyed = true; assert.deepEqual(lossScene(shot2), []);
});
