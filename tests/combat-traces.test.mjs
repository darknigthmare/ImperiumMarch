import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { createGame, terrainAt, updateGame } from '../src/simulation.mjs';
import { casingAt, gunRecoil, magazineGauge, observeTraces } from '../src/combat-traces.mjs';

const game = walkerId => createGame({ missionId: 'OP01', walkerId, seed: 7, assist: true });

function run(observe, seconds = 9) {
  const s = game('WK05'), seen = { shots: 0, steps: 0 };
  let last = s.eventId;
  if (observe) observeTraces(s);
  for (let i = 0; i < seconds * 60; i++) {
    updateGame(s, 1 / 60, { move: i < 420 ? 1 : 0, fire: i > 120, aimX: s.player.x + 380, aimY: terrainAt(s.player.x + 380, s.planetId) + 40 });
    for (const e of s.events) if (e.id > last) { if (e.type === 'shot') seen.shots++; if (e.type === 'step') seen.steps++; }
    last = s.eventId;
    if (observe) observeTraces(s);
  }
  return { s, seen };
}

test('watching the traces never changes the simulation', () => {
  assert.deepEqual(run(true).s, run(false).s);
});

test('each bare-ground step leaves one footprint and bullets that reach the ground leave a mark there', () => {
  const { s, seen } = run(true), m = observeTraces(s);
  assert.ok(seen.steps > 3 && seen.shots > 5, JSON.stringify(seen));
  assert.equal(m.marks.filter(k => k.kind === 'foot').length, seen.steps);
  const bullets = m.marks.filter(k => k.kind === 'bullet').length;
  assert.ok(bullets > 0 && bullets <= seen.shots);
  assert.ok(m.casings.length > 0 && m.casings.length <= Math.min(40, seen.shots));
});

test('history is bounded and an old event is not replayed for a restored game', () => {
  const s = game('WK01'), m = observeTraces(s);
  for (let i = 0; i < 900; i++) { s.events = [{ id: ++s.eventId, type: 'step', x: 300 + i, y: terrainAt(300 + i, s.planetId), time: 0 }]; observeTraces(s); }
  assert.equal(m.marks.length, 180);
  assert.equal(observeTraces(structuredClone(s)).marks.length, 0);
});

test('a step on a raised support leaves no mark on the ground below', () => {
  const s = game('WK01'), m = observeTraces(s);
  s.events.push({ id: ++s.eventId, type: 'step', x: 500, y: terrainAt(500, s.planetId) - 40, time: 0 }); observeTraces(s);
  assert.equal(m.marks.length, 0);
});

test('a casing flies, then stays on the ground', () => {
  const k = { x: 500, y: terrainAt(500, 'PL01') - 200, at: 1, id: 3, vx: -90, vy: -220 };
  assert.equal(casingAt(k, 1.1, 'PL01').rest, false);
  const a = casingAt(k, 3, 'PL01'), b = casingAt(k, 6, 'PL01');
  assert.ok(a.rest); assert.deepEqual(a, b); assert.ok(Math.abs(a.y - terrainAt(a.x, 'PL01') + 2) < 1);
});

test('recoil returns to battery before the next round, for every walker', () => {
  for (const walker of PLAYABLE_WALKERS) {
    const at = fireCooldown => gunRecoil({ fireCooldown }, walker);
    assert.ok(at(walker.fireRate) > at(walker.fireRate / 2) && at(walker.fireRate) <= 10);
    assert.equal(at(0), 0);
    assert.equal(gunRecoil({ fireCooldown: walker.fireRate }, walker, { reducedMotion: true }), 0);
  }
});

test('the magazine gauge shows time while reloading and rounds otherwise', () => {
  for (const walkerId of ['WK01', 'WK05', 'WK09']) {
    const s = game(walkerId), p = s.player;
    p.ammo = Math.floor(p.maxAmmo / 2);
    assert.equal(magazineGauge(p, s.walker.legs).share, p.ammo / p.maxAmmo);
    updateGame(s, 1 / 60, { reload: true });
    assert.ok(p.reloadTime > 0, walkerId);
    let last = 0;
    while (p.reloadTime > 0) { const g = magazineGauge(p, s.walker.legs); assert.ok(g.reloading && g.share >= last && g.share <= 1); last = g.share; updateGame(s, 1 / 60, {}); }
    assert.ok(last > .95); assert.equal(magazineGauge(p, s.walker.legs).share, 1);
  }
});
