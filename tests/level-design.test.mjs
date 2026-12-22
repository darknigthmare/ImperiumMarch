import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_MISSIONS } from '../src/content.mjs';
import { createGame } from '../src/simulation.mjs';
import { KIT, KIT_PLANETS } from '../src/level-kit.mjs';
import { BEATS, LEVEL_PLANS, levelLayout, playableIntervals } from '../src/level-design.mjs';

test('every playable mission has a plan whose beats and pieces exist', () => {
  assert.deepEqual(Object.keys(LEVEL_PLANS).sort(), ALL_MISSIONS.map(mission => mission.id).sort());
  for (const mission of ALL_MISSIONS) {
    const plan = LEVEL_PLANS[mission.id], kit = KIT[mission.planetId];
    assert.equal(plan.beats[0][0], 0);
    plan.beats.forEach(([x, kind], i) => { assert.ok(BEATS[kind], `${mission.id} ${kind}`); if (i) assert.ok(x > plan.beats[i - 1][0] && x < mission.length); });
    for (const [part, x] of [...plan.far, ...plan.set]) { assert.ok(kit[part], `${mission.id} ${part}`); assert.ok(x > 0 && x < mission.length); }
  }
});

test('no dressing stands on a playable object, an interaction point, a support or another piece', () => {
  for (const mission of ALL_MISSIONS) {
    const layout = levelLayout(mission.id), taken = playableIntervals(mission.id), masses = [];
    assert.deepEqual(layout.missed, [], `${mission.id}: an authored piece has no safe place`);
    for (const item of [...layout.set, ...layout.clusters]) {
      const half = KIT[mission.planetId][item.part][0] * item.scale / 2, from = item.x - half, to = item.x + half;
      assert.ok(from > 0 && to < mission.length);
      for (const [a, b] of taken) assert.ok(to <= a || from >= b, `${mission.id} ${item.part}@${item.x} meets [${a}, ${b}]`);
      for (const [a, b] of masses) assert.ok(to <= a || from >= b, `${mission.id} ${item.part}@${item.x} overlaps another mass`);
      masses.push([from, to]);
      for (const bit of item.trail || []) { assert.ok(KIT_PLANETS[mission.planetId].layout.props.frames[bit.part]); for (const [a, b] of taken) assert.ok(bit.x + bit.width / 2 <= a || bit.x - bit.width / 2 >= b, `${mission.id} trail`); }
    }
  }
});

test('the evidence, relays and supplies of each mission are covered by the exclusion intervals', () => {
  for (const mission of ALL_MISSIONS) {
    const game = createGame({ missionId: mission.id }), taken = playableIntervals(mission.id), covered = x => taken.some(([a, b]) => x >= a && x <= b);
    for (const item of [game.evidence, game.extraction, ...game.pickups, ...game.relays, ...game.civilians]) assert.ok(covered(item.x), `${mission.id} ${item.id}`);
  }
});

test('no screen is left without a landmark and a layout never changes', () => {
  for (const mission of ALL_MISSIONS) {
    const { far } = levelLayout(mission.id);
    // Parallax .5 shows 3200 world units of landmarks per screen.
    for (let camera = 0; camera <= mission.length - 1500; camera += 100) assert.ok(far.some(item => Math.abs((item.x - camera - 800) * .5) < 780), `${mission.id} camera ${camera}`);
    assert.equal(levelLayout(mission.id), levelLayout(mission.id));
  }
});

test('operation waves keep their roster and keep the first supply crate clear', () => {
  const roster = { op01: 'buggy2 drone2 rifle4 rocket3 turret1', op02: 'buggy3 drone2 rifle4 rocket4', op03: 'boss1 drone2 fauna2 rifle2 rocket2 turret1' };
  for (const [id, expected] of Object.entries(roster)) {
    const game = createGame({ missionId: id }), count = {};
    for (const enemy of game.enemies) count[enemy.type] = (count[enemy.type] || 0) + 1;
    assert.equal(Object.keys(count).sort().map(type => type + count[type]).join(' '), expected);
    for (const crate of game.pickups.slice(0, 1)) assert.ok(game.enemies.every(enemy => Math.abs(enemy.x - crate.x) >= 200), `${id} ${crate.x}`);
  }
});

test('missions that count or identify buildings receive no lookalike', () => {
  const buildings = ['ruin', 'windwall', 'dwelling', 'kiln'];
  for (const id of ['MI03', 'MI09', 'MI10']) for (const item of [...levelLayout(id).far, ...levelLayout(id).set]) assert.ok(!buildings.includes(item.part), `${id} ${item.part}`);
  for (const item of levelLayout('MI07').set) assert.notEqual(item.part, 'stilthouses');
});
