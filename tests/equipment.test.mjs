import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMS, MODULES, SLOTS, carryLimit, readKit, kitRefusal, fitWalker, massOf } from '../src/equipment.mjs';
import { PLAYABLE_WALKERS, CAMPAIGN_MISSIONS } from '../src/content.mjs';
import { createGame, updateGame, listenGround } from '../src/simulation.mjs';
import { sightFactor, smoked } from '../src/arms-simulation.mjs';
import { createCampaign, beginCampaignMission, parseCampaign } from '../src/campaign.mjs';

const kit = (arm, ...modules) => ({ arm, modules });
function field(arm, modules = [], options = {}) {
  const s = createGame({ missionId: 'op01', walkerId: 'WK05', seed: 7, kit: { arm, modules }, ...options });
  s.enemies.forEach(e => { e.x = 5400; e.timer = 99; });
  return s;
}
const run = (s, seconds, input = {}) => { for (let i = 0; i < seconds * 60; i++) updateGame(s, 1 / 60, typeof input === 'function' ? input(s, i) : input); return s; };
const put = (s, type, x, hp) => { const e = s.enemies.find(item => item.type === type) || s.enemies[0]; Object.assign(e, { x, timer: 99, speed: 0, y: s.player.groundY - e.h / 2 }); if (hp) e.hp = hp; return e; };
const at = (target, extra = {}) => ({ aimX: target.x, aimY: target.y, ...extra });

test('every part names a filed report, a slot, a gain and a cost, and fits at least one chassis', () => {
  const ids = CAMPAIGN_MISSIONS.map(m => m.id);
  for (const item of [...ARMS, ...MODULES]) {
    assert.ok(ids.includes(item.unlock) && item.mass > 0 && item.effect && item.cost, item.id);
    assert.ok(PLAYABLE_WALKERS.some(w => item.mass <= carryLimit(w)), item.id);
  }
  assert.ok(MODULES.every(item => SLOTS[item.slot])); assert.equal(new Set([...ARMS, ...MODULES].map(i => i.id)).size, 33);
});

test('a bare chassis is the historical one, and a kit is canonical: one part per slot, unknown parts dropped', () => {
  for (const w of PLAYABLE_WALKERS) assert.equal(fitWalker(w, readKit(null), 'PL01'), w);
  assert.equal('loadout' in createGame({ missionId: 'op01' }), false);
  assert.deepEqual(readKit({ arm: 'XX', modules: ['MD03', 'MD01', 'MD11', 'nope'] }), { arm: null, modules: ['MD01', 'MD11'] });
  assert.match(kitRefusal(PLAYABLE_WALKERS[0], kit('AR11', 'MD04', 'MD07', 'MD01')), /points de masse/);
  assert.match(kitRefusal(PLAYABLE_WALKERS[0], kit('AR02'), () => false), /MI01/);
  assert.equal(massOf(kit('AR02', 'MD01')), 2);
});

test('each support weapon spends its own stock and does what its line says', () => {
  const hurt = (arm, type, distance, seconds, extra = {}) => { const s = field(arm), e = put(s, type, s.player.x + distance, 5000); run(s, .5, at(e, extra)); const before = s.player.rockets; run(s, seconds, at(e, { secondary: true, ...extra })); assert.ok(s.player.rockets < before, `${arm} did not fire`); return 5000 - e.hp; };
  assert.ok(hurt('AR02', 'rifle', 260, 1) > 40); assert.ok(hurt('AR03', 'turret', 700, 1.5) > 200); assert.ok(hurt('AR04', 'turret', 900, 1.6) >= 210);
  assert.ok(hurt('AR08', 'rifle', 600, 2) > 200); assert.ok(hurt('AR09', 'turret', 800, 2.6) > 90); assert.ok(hurt('AR12', 'rifle', 350, 2.2) > 40);
  assert.ok(hurt('AR10', 'rifle', 170, .4) > 100); assert.ok(hurt('AR15', 'turret', 600, 1) > 40); assert.ok(hurt('AR11', 'turret', 1200, 5, { brace: true }) > 500);
});

test('stance, charge and energy are real conditions', () => {
  let s = field('AR11'), e = put(s, 'turret', 1500, 5000); run(s, 4, at(e, { secondary: true })); assert.equal(s.player.rockets, 2); assert.ok(s.events.some(v => /ancrez/.test(v.text)));
  s = field('AR04'); e = put(s, 'turret', 1300, 5000); run(s, .5, at(e, { secondary: true })); assert.equal(s.player.rockets, 10, 'released before full charge'); run(s, 3, at(e, { secondary: true })); assert.equal(s.player.rockets, 9, 'one shot per press');
  s = field('AR13'); s.player.energy = 10; run(s, .2, { secondary: true }); assert.equal(s.player.rockets, 6);
});

test('the needle goes through units on its line; the plate stops both sides', () => {
  let s = field('AR04'); const [a, b] = s.enemies; a.type = b.type = 'rifle'; for (const [e, x] of [[a, 1200], [b, 1260]]) Object.assign(e, { x, speed: 0, timer: 99, hp: 5000, h: 60, w: 30 });
  run(s, 1.6, () => ({ aimX: 1230, aimY: a.y, secondary: true })); assert.ok(a.hp < 5000 && b.hp < 5000);
  s = field('AR16'); const e = put(s, 'turret', 1000, 5000); run(s, .4, at(e, { secondary: true })); const plate = s.loadout.plate; assert.ok(plate);
  s.projectiles.push({ id: 'x', x: plate.x + 200, y: plate.y, prevX: plate.x + 200, prevY: plate.y, vx: -400, vy: 0, team: 'enemy', type: 'bullet', damage: 30, radius: 2, life: 2, trail: [] });
  const hull = s.player.hull; run(s, 1.5, at(e)); assert.equal(s.player.hull, hull); assert.equal(plate.hp, 390); run(s, 14, {}); assert.equal(s.loadout.plate, null);
});

test('smoke blocks aim both ways, the emitter silences drones, the arc and the cable hold a vehicle', () => {
  let s = field('AR07'); run(s, 1.8, i => ({ aimX: 700, aimY: 500, secondary: s.elapsed < .1 })); const cloud = s.loadout.clouds[0]; assert.ok(cloud && smoked(s, 300, cloud.y, 1200, cloud.y)); run(s, 11, {}); assert.equal(s.loadout.clouds.length, 0);
  const drones = arm => { const g = field(arm), e = g.enemies[0]; Object.assign(e, { type: 'drone', kind: 'air', w: 48, h: 26, x: 700, timer: 0, speed: 0, hp: 9000, range: 710, windup: .65 }); let fired = 0; for (let i = 0; i < 300; i++) { updateGame(g, 1 / 60, { secondary: i < 2, aimX: 3000, aimY: 100 }); fired += g.projectiles.some(v => v.team === 'enemy') ? 1 : 0; } return fired; };
  assert.equal(drones('AR13'), 0); assert.ok(drones(null) > 0, 'the same drone fires without the emitter');
  s = field('AR14'); const e = put(s, 'rifle', 800, 5000); Object.assign(e, { kind: 'vehicle', w: 85, h: 44 }); run(s, 1.2, at(e, { secondary: true })); assert.equal(s.loadout.holds[0]?.kind, 'cable'); const x = e.x; run(s, 1); assert.ok(e.x < x - 30);
  s = field('AR06'); const v = put(s, 'rifle', 520, 5000); v.kind = 'vehicle'; run(s, .2, at(v, { secondary: true })); assert.equal(s.loadout.holds[0]?.kind, 'arc'); assert.equal(v.hp, 5000);
});

test('each module changes its rule, and charges for it', () => {
  const bare = PLAYABLE_WALKERS.find(w => w.id === 'WK05'), fit = (id, planet = 'PL01') => fitWalker(bare, kit(null, id), planet);
  assert.ok(fit('MD01').grip && fit('MD01').visible > 1); assert.ok(fit('MD02').wading && fit('MD02').stepTime > bare.stepTime); assert.ok(fit('MD03').iceGrip && fit('MD03').recharge < 1);
  assert.ok(fit('MD06', 'PL02').cooling > bare.cooling && fit('MD06', 'PL04').cooling < bare.cooling); assert.ok(fit('MD07').ammo < bare.ammo); assert.ok(fit('MD11').visible > 1);
  let s = field(null, ['MD04']); s.projectiles.push({ id: 'x', x: 500, y: s.player.y, prevX: 500, prevY: s.player.y, vx: -400, vy: 0, team: 'enemy', type: 'bullet', damage: 40, radius: 2, life: 2, trail: [] }); run(s, 1); assert.equal(s.player.hull, s.player.maxHull); assert.ok(s.loadout.tiles < 150);
  s = field(null, ['MD08']); s.player.heat = 100; s.player.overheated = true; run(s, .05); assert.equal(s.player.overheated, false); s.player.overheated = true; s.player.heat = 100; run(s, .05); assert.equal(s.player.overheated, true, 'one pulse a minute');
  s = field(null, ['MD05']); assert.ok(sightFactor(s) < 1); s.player.hull = 1; assert.equal(sightFactor(s), 1);
  s = field(null, ['MD09']); put(s, 'rifle', 2000); run(s, 1); assert.equal(listenGround(s).length, 0); run(s, 1.2); assert.ok(listenGround(s).length > 0); run(s, .2, { move: 1 }); assert.equal(listenGround(s).length, 0);
});

test('a kit follows the checkpoint, and a tampered one is refused', () => {
  const locked = beginCampaignMission(createCampaign(), { missionId: 'MI01', walkerId: 'WK01', kit: kit('AR02') }); assert.equal(locked.ok, false);
  const started = beginCampaignMission(createCampaign(), { missionId: 'MI01', walkerId: 'WK01', seed: 3 }); assert.equal('loadout' in started.game, false);
  // The same start with its parts already aboard.
  const campaign = started.campaign, game = createGame({ missionId: 'MI01', walkerId: 'WK01', seed: 3, kit: kit('AR07', 'MD04', 'MD09') });
  run(game, 3, { secondary: true, aimX: 800, aimY: 400 }); assert.ok(game.loadout.clouds.length);
  const file = structuredClone(campaign); file.checkpoint = structuredClone(game); parseCampaign(JSON.stringify(file));
  for (const cheat of [g => { g.loadout.tiles = 9999; }, g => { g.walker.damage = 999; }, g => { g.loadout.modules.push('MD11'); }, g => { g.player.rockets = 99; }]) { const bad = JSON.parse(JSON.stringify(file)); cheat(bad.checkpoint); assert.throws(() => parseCampaign(JSON.stringify(bad))); }
});
