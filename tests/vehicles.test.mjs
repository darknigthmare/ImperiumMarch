import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, updateGame } from '../src/simulation.mjs';
import { VEHICLES, FRIENDS } from '../src/vehicles.mjs';
import { EXERCISES } from '../src/exercises.mjs';
import { VEHICLE_BRAINS, engagementReport, unitPresent, outOfFire } from '../src/engagement-simulation.mjs';
import { partBox } from '../src/vehicle-simulation.mjs';
import { MOTIONS } from '../src/painted-motions.mjs';

const dt = 1 / 60;
function move(s, x) { const d = x - s.player.x; s.player.x += d; for (const foot of s.player.feet) for (const key of ['x', 'startX', 'targetX', 'fromX', 'toX']) if (typeof foot[key] === 'number') foot[key] += d; }
/** One vehicle at a chosen distance, with its own crew when `keep` names it. */
function lone(id, type, away = -450, { keep = [], walkerId = 'WK01', sites = false } = {}) {
  const s = createGame({ missionId: id, walkerId, seed: 3 }), e = s.enemies.find(unit => unit.type === type) || null, g = s.engagement, rig = g.rigs.find(item => item.type === type);
  s.pickups = []; s.enemies = s.enemies.filter(unit => unit === e || keep.includes(unit.type)); if (!sites) g.sites = g.sites.filter(site => ['feed', 'pad', 'track'].includes(site.kind)); if (rig) g.rigs = g.rigs.filter(item => item === rig || keep.includes(item.type));
  move(s, (e || rig).x + away); if (e) e.when = 0; return { s, e, g, rig };
}
function run(s, seconds, input = {}, stop = () => false) { for (let t = 0; t < seconds; t += dt) { updateGame(s, dt, { aimX: s.player.x + 600, aimY: s.player.y, ...(typeof input === 'function' ? input(s) : input) }); if (stop(s)) return true; } return false; }
const part = (e, id) => e.parts.find(item => item.id === id);
const shootPart = (e, id) => s => { const box = partBox(e, part(e, id)); return { aimX: box.x, aimY: box.y, fire: s.player.heat < 84, vent: s.player.overheated }; };
const feet = s => s.player.feet.reduce((sum, foot) => sum + foot.health, 0);
const unhurt = s => s.player.hull === s.player.maxHull;

test('fifteen vehicles: eleven hostile with a rule, four to protect, all painted, all on a ground', () => {
  assert.equal(Object.keys(VEHICLES).length + Object.keys(FRIENDS).length, 15); assert.deepEqual([...VEHICLE_BRAINS].sort(), Object.keys(VEHICLES).sort());
  const units = new Set(EXERCISES.flatMap(m => m.engagement.units.map(unit => unit.type))), rigs = new Set(EXERCISES.flatMap(m => (m.engagement.rigs || []).map(unit => unit.type)));
  for (const type of Object.keys(VEHICLES)) assert.ok(units.has(type), type); for (const type of Object.keys(FRIENDS)) assert.ok(rigs.has(type), type);
  for (const [type, def] of Object.entries({ ...VEHICLES, ...FRIENDS })) { assert.ok(MOTIONS.includes(type.toLowerCase()), type); assert.ok(def.tell && def.answer, type); }
});
test('VE03 stops turning without tracks; its engine only answers from behind', () => {
  const { s, e } = lone('EX09', 'VE03', -480); run(s, 30, shootPart(e, 'moteur')); assert.equal(part(e, 'moteur').hp, part(e, 'moteur').maxHp);
  const b = lone('EX09', 'VE03', -480); assert.ok(run(b.s, 30, shootPart(b.e, 'chenilles'), () => part(b.e, 'chenilles').broken)); const facing = b.e.facing; move(b.s, b.e.x + 380); run(b.s, 5); assert.equal(b.e.facing, facing);
  const hull = b.s.player.hull; run(b.s, 6); assert.equal(b.s.player.hull, hull); assert.ok(run(b.s, 20, shootPart(b.e, 'moteur'), () => b.e.mode === 'immobilised')); assert.equal(b.e.dead, false);
});
test('VE03 announces its shot and turns slowly when it can', () => { const { s, e } = lone('EX09', 'VE03', -480); assert.ok(run(s, 8, {}, () => e.phase === 'attack')); run(s, 1.3); assert.ok(unhurt(s)); assert.ok(run(s, 4, {}, () => !unhurt(s))); move(s, e.x + 400); run(s, 2); assert.equal(e.facing, -1); run(s, 1); assert.equal(e.facing, 1); });
test('VE04 sets its jacks before it fires, and falls if one goes', () => {
  const { s, e, g } = lone('EX09', 'VE04', -650); run(s, 1, shootPart(e, 'verins')); assert.equal(part(e, 'verins').hp, 80); assert.ok(run(s, 8, {}, () => g.zones.length)); assert.equal(e.mode, 'set'); assert.ok(run(s, 8, {}, () => e.mode === 'move'));
  const b = lone('EX09', 'VE04', -560); assert.ok(run(b.s, 40, shootPart(b.e, 'verins'), () => b.e.mode === 'immobilised'));
});
test('VE05 lands three men, or gives them up if its engine dies first; then it takes its wounded away', () => {
  const { s, e, g } = lone('EX09', 'VE05', -900, { keep: ['rifle', 'rocket'] }); s.enemies = s.enemies.filter(unit => unit.squad === 'h'); const men = s.enemies.filter(unit => unit !== e); assert.ok(men.every(unit => !unitPresent(s, unit))); assert.ok(run(s, 20, {}, () => g.alerts.ramp !== undefined)); assert.ok(men.every(unit => unitPresent(s, unit)));
  men[0].dead = men[1].dead = true; g.casualties.push({ x: e.x + 40, by: null, done: false }); assert.ok(run(s, 40, {}, () => e.mode === 'left')); assert.equal(g.evacuated, 1);
  const b = lone('EX09', 'VE05', -640, { keep: ['rifle', 'rocket'] }); b.s.enemies = b.s.enemies.filter(unit => unit.squad === 'h'); part(b.e, 'moteur').hp = 5; assert.ok(run(b.s, 6, shootPart(b.e, 'moteur'), () => b.e.mode === 'immobilised')); assert.ok(b.s.enemies.filter(unit => unit !== b.e).every(unit => unit.mode === 'surrendered'));
});
test('VE06 lights its lane before a pass; outside the lane nothing falls, and without optics it goes home', () => {
  const { s, e } = lone('EX09', 'VE06', -500); assert.ok(run(s, 20, {}, () => e.mode === 'mark')); assert.ok(unhurt(s)); const stay = s.player.hull; run(s, 5); assert.ok(s.player.hull < stay);
  const b = lone('EX09', 'VE06', -500); assert.ok(run(b.s, 20, {}, () => b.e.mode === 'mark')); move(b.s, b.s.player.x - 520); run(b.s, 5); assert.ok(unhurt(b.s));
  part(b.e, 'optique').hp = 1; assert.ok(run(b.s, 40, shootPart(b.e, 'optique'), () => part(b.e, 'optique').broken)); assert.ok(run(b.s, 20, {}, () => b.e.mode === 'left'));
});
test('VE07 harpoons a leg and slides home; a torn skirt leaves it there', () => {
  const { s, e, g } = lone('EX10', 'VE07', -620); assert.ok(run(s, 20, {}, () => g.effects.tether)); run(s, 3.4, { brace: true }); assert.equal(g.effects.tether, null);
  const b = lone('EX10', 'VE07', -420); assert.ok(run(b.s, 40, shootPart(b.e, 'jupe'), () => b.e.mode === 'immobilised'));
});
test('VE08 throws one line per winch; bracing holds, and a broken winch frees the leg', () => {
  const { s, e, g } = lone('EX10', 'VE08', -520); assert.ok(run(s, 25, {}, () => g.effects.haul?.lines.length === 2)); const before = feet(s); run(s, 2); assert.ok(feet(s) < before); const held = feet(s); run(s, 1.5, { brace: true }); assert.ok(held - feet(s) < 1.5);
  part(e, 'treuil-avant').hp = 1; run(s, 6, shootPart(e, 'treuil-avant'), () => part(e, 'treuil-avant').broken); assert.ok(!g.effects.haul?.lines.includes('treuil-avant')); part(e, 'treuil-arriere').hp = 1; assert.ok(run(s, 8, shootPart(e, 'treuil-arriere'), () => e.mode === 'immobilised')); run(s, .1); assert.equal(g.effects.haul, null);
});
test('VE09 circles and calls a shell, unless a rock keeps it on one side', () => {
  const { s, g } = lone('EX10', 'VE09', -300); assert.ok(run(s, 16, {}, () => g.zones.length));
  const b = lone('EX10', 'VE09', -420, { sites: true }), rock = b.g.sites.find(site => site.id === 'rocher-1'); move(b.s, rock.x - 110); run(b.s, 16); assert.ok(b.e.dead || b.e.x > rock.x);
});
test('VE10 has three drones; the hatch ends the launches, the generator sets them all down', () => {
  const { s, e, g } = lone('EX11', 'VE10', -500, { keep: ['drone'] }), drones = s.enemies.filter(unit => unit.type === 'drone'); assert.equal(drones.filter(unit => unitPresent(s, unit)).length, 0); assert.ok(run(s, 14, {}, () => g.alerts['berceau-1'] !== undefined));
  part(e, 'generateur').hp = 1; assert.ok(run(s, 8, shootPart(e, 'generateur'), () => e.mode === 'immobilised')); assert.ok(drones.every(unit => unit.mode === 'calm')); const hull = s.player.hull; run(s, 5); assert.ok(s.player.hull >= hull - 12);
  const b = lone('EX11', 'VE10', -500, { keep: ['drone'] }); part(b.e, 'trappe').hp = 1; assert.ok(run(b.s, 20, shootPart(b.e, 'trappe'), () => part(b.e, 'trappe').broken)); const sent = Object.keys(b.g.alerts).length; run(b.s, 12); assert.equal(Object.keys(b.g.alerts).length, sent);
});
test('VE11 cannot be shot underground, shakes before it comes out, and stops when the current is cut', () => {
  const { s, e } = lone('EX11', 'VE11', -400); assert.ok(run(s, 6, {}, () => e.mode === 'under')); assert.equal(unitPresent(s, e), false); assert.ok(run(s, 12, {}, () => e.mode === 'rise')); assert.ok(unhurt(s)); run(s, 1.9); assert.equal(e.mode, 'out'); assert.ok(!unhurt(s));
  const b = lone('EX11', 'VE11', -400); run(b.s, 12, {}, () => b.e.mode === 'rise'); move(b.s, b.e.x - 330); run(b.s, 1.9); assert.ok(unhurt(b.s)); part(b.e, 'tete').hp = 1; assert.ok(run(b.s, 3, shootPart(b.e, 'tete'), () => b.e.mode === 'immobilised'));
  const c = lone('EX11', 'VE11', -300), feed = c.g.sites.find(site => site.id === 'courant'); run(c.s, 3); feed.destroyed = true; run(c.s, .1); assert.equal(c.e.mode, 'immobilised');
});
test('VE13 yields through its cabin, and the transmission is a separate loss', () => {
  const { s, e } = lone('EX12', 'VE13', -420); assert.ok(run(s, 20, shootPart(e, 'cabine'), () => e.mode === 'surrendered')); assert.equal(engagementReport(s).sowing, true); assert.ok(outOfFire(s, e));
  const b = lone('EX12', 'VE13', -420); part(b.e, 'transmission').hp = 1; part(b.e, 'pompe').broken = true; run(b.s, 6, shootPart(b.e, 'transmission'), () => part(b.e, 'transmission').broken); assert.equal(engagementReport(b.s).sowing, false); assert.notEqual(b.e.mode, 'surrendered');
  const c = lone('EX12', 'VE13', -190); run(c.s, 6); assert.ok(feet(c.s) < 200); const d = lone('EX12', 'VE13', -190); part(d.e, 'pompe').broken = true; run(d.s, 6); assert.ok(unhurt(d.s));
});
test('VE16 loses its guns, then its step, then its voice; its hull never counts, and eight people walk out', () => {
  const { s, e, g } = lone('EX14', 'VE16', -620); run(s, 3, s2 => ({ aimX: e.x, aimY: e.y + 10, fire: true })); assert.equal(e.hp, e.maxHp);
  for (const [stage, ids] of [[0, ['canon-avant', 'canon-arriere']], [1, ['appui-avant', 'appui-arriere']], [2, ['relais']]]) { assert.equal(e.stage, stage); for (const id of ids) { part(e, id).hp = 1; assert.ok(run(s, 8, shootPart(e, id), () => part(e, id).broken), id); } }
  assert.equal(e.mode, 'surrendered'); assert.equal(g.people.filter(person => person.role === 'crew').length, 8); run(s, 25); assert.equal(engagementReport(s).lost, 0);
});
test('VE16 shakes whoever is not braced', () => { const go = brace => { const { s, e } = lone('EX14', 'VE16', -420); e.stage = 1; run(s, 9, { brace }); return s; }; assert.ok(!unhurt(go(false))); assert.ok(unhurt(go(true))); });
test('VE01 waits at rubble, breaks down once and starts again under cover, and its crew outlives it', () => {
  const { s, rig, g } = lone('EX12', 'VE01', 500, { sites: true }); assert.ok(run(s, 40, {}, () => rig.blocked)); const x = rig.x; run(s, 3); assert.equal(rig.x, x); g.sites.find(site => site.id === 'gravats-1').destroyed = true; run(s, 2); assert.ok(rig.x > x);
  rig.hp = 100; rig.hitAt = s.elapsed; run(s, .1); assert.equal(rig.mode, 'stalled'); assert.ok(run(s, 10, {}, () => rig.mode === 'drive')); assert.ok(rig.hp > 150);
  rig.hp = 1; s.projectiles.push({ id: 'x', x: rig.x + 160, y: rig.y, prevX: rig.x + 160, prevY: rig.y, vx: -600, vy: 0, team: 'enemy', type: 'bullet', damage: 10, radius: 2, life: 2, trail: [] }); run(s, .5); assert.equal(rig.destroyed, true); assert.equal(g.people.filter(person => person.alive).length, 2); assert.equal(engagementReport(s).rigs[0].load, 0);
});
test('VE14 follows its tracks; on a broken one the archives go on foot', () => {
  const whole = lone('EX13', 'VE14', 500); whole.s.enemies = []; move(whole.s, 760); assert.ok(run(whole.s, 80, {}, () => whole.rig.safe)); assert.equal(engagementReport(whole.s).rigs[0].load, 6);
  const { s, rig, g } = lone('EX13', 'VE14', 1500); g.sites.find(site => site.id === 'piste-1').destroyed = true; assert.ok(run(s, 40, {}, () => rig.mode === 'left')); assert.equal(rig.safe, false); assert.ok(run(s, 90, () => ({ move: s.player.x < g.people.find(person => person.rig)?.x + 500 ? 1 : 0 }), () => rig.safe));
});
test('VE15 screens the skiff from shots, and five close steps undo it', () => {
  const { s, rig, g } = lone('EX13', 'VE15', -300, { keep: ['VE14'] }); const shooter = createGame({ missionId: 'EX13', seed: 3 }).enemies[0]; s.enemies = [shooter]; move(s, 900); shooter.x = 1500; assert.ok(run(s, 20, {}, () => g.clouds.some(cloud => cloud.screen)));
  const skiff = g.rigs.find(item => item.type === 'VE14'), hp = skiff.hp; s.projectiles.push({ id: 'x', x: rig.x + 260, y: skiff.y, prevX: rig.x + 260, prevY: skiff.y, vx: -700, vy: 0, team: 'enemy', type: 'bullet', damage: 60, radius: 2, life: 2, trail: [] }); run(s, .8); assert.equal(skiff.hp, hp);
  const b = lone('EX13', 'VE15', -150, { keep: ['VE14'] }); move(b.s, 700); b.s.enemies = []; run(b.s, 14); move(b.s, b.rig.x - 120); run(b.s, 12, { move: 1 }, () => b.rig.mode === 'broken'); assert.equal(b.rig.mode, 'broken');
});
test('VE18 lands only on a clear pad, carries three at a time, and has fuel for three turns', () => {
  const { s, rig, g } = lone('EX13', 'VE18', -350); s.enemies = []; assert.ok(run(s, 60, {}, () => rig.safe)); assert.ok(g.people.every(person => person.safe && person.state === 'lifted')); assert.equal(rig.trips, 2);
  const b = lone('EX13', 'VE18', 0); b.s.enemies = []; run(b.s, 90, {}, () => b.rig.over); assert.equal(b.rig.over, true); assert.ok(b.g.people.every(person => !person.safe));
});
