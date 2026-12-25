import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_MISSIONS, PLAYABLE_WALKERS } from '../src/content.mjs';
import { createGame, updateGame } from '../src/simulation.mjs';
import { KIT, KIT_PLANETS } from '../src/level-kit.mjs';
import { sortieRules } from '../src/sorties/engine.mjs';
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
    if (mission.id === 'CT21') continue; // Upright, the wall itself fills the picture and the far plane is not drawn.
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
  for (const item of [...levelLayout('MI06').far, ...levelLayout('MI06').set]) assert.notEqual(item.part, 'stilthouses');
  for (const item of levelLayout('MI07').set) assert.notEqual(item.part, 'stilthouses');
});

test('no enemy starts in a rest beat, and every operation breathes before each wave', () => {
  for (const mission of ALL_MISSIONS) {
    const { beats } = LEVEL_PLANS[mission.id], enemies = createGame({ missionId: mission.id }).enemies;
    beats.forEach(([from, kind], i) => {
      if (kind !== 'rest') return;
      const to = beats[i + 1]?.[0] ?? mission.length;
      for (const enemy of enemies) assert.ok(enemy.x < from || enemy.x >= to, `${mission.id} ${enemy.type}@${enemy.x} stands in the rest ${from}-${to}`);
    });
  }
  for (const id of ['op01', 'op02', 'op03']) {
    const { beats } = LEVEL_PLANS[id], xs = createGame({ missionId: id }).enemies.map(enemy => enemy.x), sizes = [];
    beats.forEach(([from, kind], i) => {
      if (kind !== 'arena') return;
      const inside = xs.filter(x => x >= from && x < beats[i + 1][0]), before = xs.filter(x => x < from);
      sizes.push(inside.length); assert.ok(inside.length, `${id} empty arena ${from}`);
      if (before.length) assert.ok(Math.min(...inside) - Math.max(...before) >= 500, `${id} no pause before ${from}`);
    });
    assert.ok(sizes[0] <= Math.max(...sizes.slice(1)), `${id} opens on its peak`);
  }
});

test('no cluster hides the starting point of an enemy', () => {
  for (const mission of ALL_MISSIONS) for (const enemy of createGame({ missionId: mission.id }).enemies) for (const item of levelLayout(mission.id).clusters)
    assert.ok(Math.abs(item.x - enemy.x) >= 70 + KIT[mission.planetId][item.part][0] * item.scale / 2, `${mission.id} ${item.part}@${item.x} ${enemy.type}@${enemy.x}`);
});

test('OP01 brings each enemy type into range alone before mixing it', () => {
  const entries = createGame({ missionId: 'op01' }).enemies.map(enemy => ({ type: enemy.type, x: enemy.x - enemy.range })).sort((a, b) => a.x - b.x), seen = new Set();
  entries.forEach((entry, i) => {
    if (seen.has(entry.type)) return; seen.add(entry.type);
    for (const other of [entries[i - 1], entries[i + 1]]) if (other) assert.ok(Math.abs(other.x - entry.x) >= 200, `${entry.type} arrives with ${other.type}`);
  });
});

test('every walker can walk every mission to its exit; only the marked low branch of MI09 stops tall hulls', () => {
  const stopped = [];
  // A trial is only walked in the machine it lends, and the armoured door of CT23 is broken by momentum, not by walking.
  for (const mission of ALL_MISSIONS.filter(m => m.id !== 'CT23')) for (const walker of PLAYABLE_WALKERS.filter(w => !mission.walkerId || w.id === mission.walkerId)) {
    const game = createGame({ missionId: mission.id, walkerId: walker.id, seed: 3 }); game.enemies = [];
    // The declared passages of EX22 are stops by design: tests/machine.test.mjs crosses each of them by its own rule.
    for (const gate of game.engagement?.gates || []) game.engagement.sites.find(site => site.id === gate.site).done = true;
    let last = game.player.x, still = 0;
    while (still < 480 && game.player.x < mission.extractionX && game.status === 'playing') {
      updateGame(game, 1 / 60, { move: 1, aimX: game.player.x + 400, aimY: game.player.y });
      if (game.player.x > last + 2) { last = game.player.x; still = 0; } else still++;
    }
    if (game.player.x < mission.extractionX && game.status !== 'won') {
      stopped.push(`${mission.id} ${walker.id}`);
      assert.equal(mission.id, 'MI09', `${mission.id} ${walker.id} stops at ${Math.round(game.player.x)}`);
      assert.ok(game.notified.thyrHeight, 'the detour is announced');
    }
  }
  assert.deepEqual(stopped, ['WK01', 'WK06', 'WK14', 'WK03', 'WK08', 'WK11', 'WK15', 'WK16', 'WK19'].map(id => `MI09 ${id}`));
});

test('every sortie that goes under a roof has that wall in the kit of its planet', () => {
  let halls = 0; for (const mission of ALL_MISSIONS) if (sortieRules(mission.id)?.halls?.length) { halls++; assert.ok(KIT[mission.planetId].hallbay, `${mission.id} ${mission.planetId}`); }
  assert.ok(halls >= 10);
});
