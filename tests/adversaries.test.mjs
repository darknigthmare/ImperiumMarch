import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, updateGame, commandGame } from '../src/simulation.mjs';
import { ADVERSARIES } from '../src/adversaries.mjs';
import { EXERCISES } from '../src/exercises.mjs';
import { ENEMY_TYPES, MISSIONS, WALKERS } from '../src/content.mjs';
import { ADVERSARY_BRAINS, engagementReport, unitPresent } from '../src/engagement-simulation.mjs';
import { ENGAGEMENT_CELLS } from '../src/engagement-renderer.mjs';
import { paintedNameKnown } from '../src/painted-cells.mjs';
import { MOTIONS } from '../src/painted-motions.mjs';
import { pilotExercise } from './helpers/exercise-pilot.mjs';

const dt = 1 / 60;
/** One unit, alone, at a chosen distance: what it does can only come from its own rule. */
function lone(id, type, away = -400, { keep = [], walkerId = 'WK01' } = {}) {
  const s = createGame({ missionId: id, walkerId, seed: 3 }), e = s.enemies.find(unit => unit.type === type);
  s.pickups = []; s.enemies = s.enemies.filter(unit => unit === e || keep.includes(unit.type)); move(s, e.x + away); return { s, e, g: s.engagement };
}
function move(s, x) { const d = x - s.player.x; s.player.x += d; for (const foot of s.player.feet) for (const key of ['x', 'startX', 'targetX', 'fromX', 'toX']) if (typeof foot[key] === 'number') foot[key] += d; }
function run(s, seconds, input = {}, stop = () => false) { for (let t = 0; t < seconds; t += dt) { updateGame(s, dt, { aimX: s.player.x + 600, aimY: s.player.y, ...(typeof input === 'function' ? input(s) : input) }); if (stop(s)) return true; } return false; }
const fireAt = target => s => ({ aimX: target().x, aimY: target().y, fire: true });
const feet = s => s.player.feet.reduce((sum, foot) => sum + foot.health, 0);

test('thirty-six adversaries have a rule, a painted loop, a sign and an answer, and each stands on a ground', () => {
  assert.equal(Object.keys(ADVERSARIES).length, 36);
  const used = new Set(EXERCISES.flatMap(m => m.engagement.units.map(unit => unit.type)));
  for (const [type, def] of Object.entries(ADVERSARIES)) {
    assert.ok(used.has(type), `${type} appears nowhere`); assert.ok(MOTIONS.includes(type.toLowerCase()), type); assert.ok(def.tell && def.answer, type);
    assert.ok(ADVERSARY_BRAINS.includes(type), `${type} has no behaviour`); assert.ok(!ENEMY_TYPES[type]);
  }
  for (const name of ENGAGEMENT_CELLS) assert.ok(paintedNameKnown(name), name);
  assert.deepEqual(MISSIONS.map(m => m.planetId), ['PL01', 'PL02', 'PL03']);
});
test('EN03 lays charges in the way, and a charge can be shot before a foot finds it', () => {
  const { s, g } = lone('EX01', 'EN03', -520); assert.ok(run(s, 14, {}, () => g.devices.length === 1));
  const hull = s.player.hull; assert.ok(run(s, 12, fireAt(() => g.devices[0] || s.player), () => !g.devices.some(item => item.kind === 'charge'))); assert.ok(s.player.hull > hull - 12);
  const b = lone('EX01', 'EN03', -520); run(b.s, 14, {}, () => b.g.devices.length === 1); b.s.enemies = []; const before = b.s.player.hull; run(b.s, 12, { move: 1 }); assert.ok(b.s.player.hull < before);
});
test('EN04 needs to see: his shells fall where he pointed, and a wall cancels the mark', () => {
  const { s, g } = lone('EX01', 'EN04', -620); s.engagement.sites = []; assert.ok(run(s, 9, {}, () => g.zones.length)); const spot = g.zones[0].x, hull = s.player.hull; assert.ok(Math.abs(spot - s.player.x) < 40); run(s, 4); assert.ok(s.player.hull < hull);
  const b = lone('EX01', 'EN04', -620); b.s.engagement.sites = [{ id: 'm', kind: 'wall', x: b.e.x - 120, y: b.e.y, w: 60, h: 400, hp: 900, maxHp: 900 }]; assert.equal(run(b.s, 12, {}, () => b.g.zones.length), false);
});
test('EN05 rolls a grenade that waits before it goes off', () => {
  const { s, g } = lone('EX01', 'EN05', -380); assert.ok(run(s, 8, {}, () => g.devices.some(item => item.kind === 'grenade'))); const hull = s.player.hull; run(s, .8); assert.equal(s.player.hull, hull); run(s, 1); assert.ok(s.player.hull < hull);
});
test('EN06 carries the fallen away and only fires when the walker is on him', () => {
  const { s, e, g } = lone('EX01', 'EN06', -600); g.casualties.push({ x: e.x - 120, by: null, done: false }); run(s, 12); assert.equal(g.evacuated, 1); assert.equal(s.player.hull, s.player.maxHull);
});
test('EN07 keeps his shot for a reload', () => {
  const { s } = lone('EX02', 'EN07', -500); run(s, 6); assert.equal(s.player.hull, s.player.maxHull); s.player.ammo = 3; commandGame(s, 'reload'); run(s, 4); assert.ok(s.player.hull < s.player.maxHull);
});
test('EN08 calls one foot then the other, and his men lose the count without him', () => {
  const { s, e, g } = lone('EX02', 'EN08', -420, { keep: ['rifle'] }); s.enemies = s.enemies.filter(unit => unit.squad === 'c'); g.sites = []; const mate = s.enemies.find(unit => unit !== e), pace = mate.cooldown;
  assert.ok(run(s, 6, {}, () => e.mode === 'salvo')); const first = e.targetX; assert.ok(run(s, 2, {}, () => e.targetX !== first)); e.hp = 1; assert.ok(run(s, 8, fireAt(() => e), () => e.dead || e.mode === 'surrendered')); if (e.dead) assert.ok(mate.cooldown > pace);
});
test('EN09 stops bullets from the front and is reached from behind', () => {
  const { s, e } = lone('EX02', 'EN09', -400); s.engagement.sites = []; run(s, 4, fireAt(() => ({ x: e.x, y: e.y }))); assert.equal(e.hp, e.maxHp);
  const b = lone('EX02', 'EN09', 300); b.s.engagement.sites = []; b.e.facing = -1; run(b.s, 1.4, fireAt(() => b.e)); assert.ok(b.e.hp < b.e.maxHp);
});
test('EN11 grips a foot until three steps shake him off', () => {
  const { s, e } = lone('EX03', 'EN11', -300); assert.ok(run(s, 14, {}, () => e.mode === 'grip')); const health = feet(s); run(s, 1); assert.ok(feet(s) < health); assert.ok(run(s, 8, { move: 1 }, () => e.mode === 'stunned' || e.dead));
});
test('EN12 mends the turret through a cable that can be cut, and gives up when approached', () => {
  const { s, e, g } = lone('EX03', 'EN12', -560, { keep: ['turret'] }), gun = s.enemies.find(unit => unit.type === 'turret'); gun.hp = 40; assert.ok(run(s, 8, {}, () => g.devices.some(item => item.kind === 'cable'))); run(s, 1); assert.ok(gun.hp > 40);
  const cable = g.devices.find(item => item.kind === 'cable'); assert.ok(run(s, 10, fireAt(() => cable), () => e.mode === 'cut')); move(s, e.x - 200); run(s, .1); assert.equal(e.mode, 'surrendered');
});
test('EN14 doubles the aiming marks near it, and only there', () => { const { s, g } = lone('EX03', 'EN14', -500); run(s, .2); assert.equal(g.effects.jam, true); s.enemies[0].dead = true; run(s, .2); assert.equal(g.effects.jam, false); });
test('EN15 marks the walker unless it is stopped while it transmits', () => { const { s, e, g } = lone('EX03', 'EN15', -400); assert.ok(run(s, 8, {}, () => e.mode === 'beacon')); assert.ok(g.effects.marked < s.elapsed); run(s, 1.5); assert.ok(g.effects.marked > s.elapsed); });
test('EN16 crawls to the next footprint and goes off there', () => { const { s, e } = lone('EX03', 'EN16', -300); const hull = s.player.hull; assert.ok(run(s, 12, { move: 1 }, () => e.dead)); run(s, .1); assert.ok(s.player.hull < hull); });
test('EN17 slows the walk with a line that bracing breaks', () => {
  const { s, g } = lone('EX04', 'EN17', -480); assert.ok(run(s, 10, {}, () => g.effects.tether)); assert.ok(run(s, 6, { brace: true }, () => !g.effects.tether));
});
test('EN18 climbs aboard and falls after four steps, or blows his charge', () => {
  const { s, e } = lone('EX04', 'EN18', -300); assert.ok(run(s, 10, {}, () => e.mode === 'climb')); assert.ok(run(s, 8, { move: 1 }, () => e.mode === 'dazed' || e.dead)); assert.equal(s.player.hull, s.player.maxHull);
  const b = lone('EX04', 'EN18', -300); run(b.s, 22); assert.ok(b.s.player.hull < b.s.player.maxHull - 40);
});
test('EN19 is armoured until the shutter opens, then blurs the sight', () => { const { s, e, g } = lone('EX04', 'EN19', -500); run(s, .1); assert.equal(e.armor, .8); assert.ok(run(s, 8, {}, () => e.phase === 'attack')); run(s, .1); assert.equal(e.armor, 0); assert.ok(run(s, 6, {}, () => g.effects.dazzled > s.elapsed)); });
test('EN20 counts only while the walker moves, and gives up once the circuit is cut', () => {
  const { s, e, g } = lone('EX04', 'EN20', -520); run(s, 3, { move: 1 }); assert.ok(e.clock > 1); const count = e.clock; run(s, 3); assert.ok(e.clock < count); move(s, 3240); run(s, .5); commandGame(s, 'interact'); run(s, 3.4); assert.equal(e.mode, 'surrendered'); assert.ok(g.people.every(person => person.alive));
  const b = lone('EX04', 'EN20', -520); b.e.mark = 1; b.e.clock = 8.9; run(b.s, 2, { move: 1 }); assert.ok(b.g.people.every(person => !person.alive));
});
test('EN21 brings three men, unless someone spoke to him before any shot', () => {
  const { s, g } = lone('EX05', 'EN21', -500, { keep: ['rifle', 'rocket'] }); assert.ok(s.enemies.filter(unit => unit.after).every(unit => !unitPresent(s, unit))); assert.ok(run(s, 12, {}, () => g.alerts.signal !== undefined)); assert.ok(s.enemies.every(unit => unitPresent(s, unit)));
  const b = lone('EX05', 'EN21', -620); move(b.s, 760); run(b.s, .4); commandGame(b.s, 'interact'); run(b.s, 3.3); assert.ok(b.g.sites.find(site => site.id === 'relais').done); run(b.s, 12); assert.equal(b.g.alerts.signal, undefined);
});
test('EN22 goes for the military stock with a charge that can be shot in time', () => {
  const { s, e, g } = lone('EX05', 'EN22', -600); move(s, 1980); assert.ok(run(s, 20, {}, () => g.devices.some(item => item.kind === 'satchel'))); assert.ok(run(s, 8, fireAt(() => g.devices[0] || s.player), () => !g.devices.length)); assert.equal(g.sites.find(site => site.id === 'stock').destroyed, false); assert.ok(e);
});
test('EN23 shows himself only to fire, then changes place', () => { const { s, e } = lone('EX05', 'EN23', -500); assert.equal(unitPresent(s, e), false); const x = e.x; assert.ok(run(s, 8, {}, () => unitPresent(s, e))); assert.ok(run(s, 4, {}, () => !unitPresent(s, e))); assert.notEqual(e.x, x); });
test('EN24 never surrenders, and the granary is lost if nobody stops him', () => { const { s, e, g } = lone('EX05', 'EN24', -700); move(s, 2750); e.hp = 5; run(s, 30, {}, () => g.sites.find(site => site.id === 'grenier').destroyed); assert.ok(g.sites.find(site => site.id === 'grenier').destroyed); assert.notEqual(e.mode, 'surrendered'); });
test('EN25 warns for five seconds, and lets through whoever states a reason', () => {
  const { s, e } = lone('EX06', 'EN25', -300); run(s, 4.5); assert.equal(s.player.hull, s.player.maxHull); assert.notEqual(e.mode, 'hostile'); run(s, 5); assert.ok(s.player.hull < s.player.maxHull);
  const b = lone('EX06', 'EN25', -480); move(b.s, 1040); run(b.s, .4); commandGame(b.s, 'interact'); run(b.s, 3.3); assert.equal(b.e.mode, 'calm');
});
test('EN26 only reaches a foot that stays', () => { const { s } = lone('EX06', 'EN26', -400), health = feet(s); run(s, 3.8); assert.equal(feet(s), health); run(s, 3); assert.ok(feet(s) < health); const b = lone('EX06', 'EN26', -800), full = feet(b.s); run(b.s, 7, { move: 1 }); assert.equal(feet(b.s), full); });
test('EN27 is seen when the walker stops', () => { const { s, e } = lone('EX06', 'EN27', -900); run(s, .3, { move: 1 }); assert.equal(e.cloak, true); run(s, 4); assert.equal(e.cloak, false); });
test('EN28 hides people who leave, then lowers the veil', () => { const { s, e, g } = lone('EX06', 'EN28', -600); assert.ok(run(s, 3, {}, () => g.clouds.length)); assert.ok(run(s, 60, {}, () => e.mode === 'calm')); assert.equal(g.clouds.length, 0); assert.ok(g.people.every(person => person.alive && person.safe)); });
test('EN29 defends the pump and stops once it is seen running', () => { const { s, e } = lone('EX07', 'EN29', -300); run(s, 5); assert.ok(s.player.hull < s.player.maxHull); move(s, 1000); run(s, .4); commandGame(s, 'interact'); run(s, 3.4); assert.equal(e.mode, 'calm'); });
test('EN30 stops with its engine whole before it is destroyed', () => { const { s, e } = lone('EX07', 'EN30', -420); assert.ok(run(s, 40, fireAt(() => e), () => e.mode === 'immobilised')); assert.equal(e.dead, false); assert.ok(e.hp > 0); });
test('EN37 reads until someone stands close, and his death brings the garrison', () => {
  const far = lone('EX07', 'EN37', -600); run(far.s, 6); assert.equal(far.g.people.filter(person => person.state === 'revoked').length, 1);
  const { s, e, g } = lone('EX07', 'EN37', -140); s.engagement.sites = []; run(s, 6); assert.equal(g.people.filter(person => person.state === 'revoked').length, 0); commandGame(s, 'interact'); run(s, 2.8); assert.equal(e.mode, 'confiscated'); assert.equal(g.alerts.martyr, undefined);
  const b = lone('EX07', 'EN37', -500, { keep: ['rifle'] }); b.e.hp = 1; run(b.s, 6, fireAt(() => b.e), () => b.e.dead); assert.ok(b.g.alerts.martyr !== undefined); assert.ok(b.s.enemies.every(unit => unit.dead || unitPresent(b.s, unit)));
});
test('EN38 loads while its loudspeaker speaks; killing it kills those aboard', () => {
  const { s, e, g } = lone('EX07', 'EN38', -500); assert.ok(run(s, 20, {}, () => g.people.some(person => person.state === 'loaded'))); const aboard = g.people.find(person => person.state === 'loaded'); e.hp = 1; run(s, 10, fireAt(() => e), () => e.dead); assert.equal(aboard.alive, false);
  const b = lone('EX07', 'EN38', -500); run(b.s, .1); const speaker = b.g.devices.find(item => item.kind === 'speaker'); assert.ok(run(b.s, 12, fireAt(() => speaker), () => !b.g.devices.includes(speaker))); run(b.s, .2); assert.equal(b.e.mode, 'surrendered'); assert.ok(b.g.people.filter(person => person.role === 'load').every(person => person.alive));
});
test('EN39 follows a trail that noise or the wrist terminal breaks', () => {
  const { s, g } = lone('EX07', 'EN39', -190), prey = g.people.find(person => person.role === 'flee'); run(s, 25, {}, () => prey.state === 'gone'); assert.equal(prey.state, 'gone');
  const b = lone('EX07', 'EN39', -190), lucky = b.g.people.find(person => person.role === 'flee'); move(b.s, 2760); run(b.s, .4); commandGame(b.s, 'interact'); run(b.s, 3.4); assert.equal(b.e.mode, 'calm'); run(b.s, 12); assert.notEqual(lucky.state, 'gone');
});
test('EN31 burns one file at a time and stops when he is cut off', () => { const { s, e, g } = lone('EX08', 'EN31', -600), site = g.sites.find(item => item.id === 'archives'); run(s, 9.5); assert.equal(site.docs, 4); move(s, e.x + 120); run(s, .2); assert.equal(e.mode, 'surrendered'); assert.equal(site.docs, 4); });
test('EN32 raises his hands with slung rifles: from afar he yields, up close he fires', () => {
  const far = lone('EX08', 'EN32', -500); far.e.hp = 60; run(far.s, 7); assert.equal(far.e.mode, 'surrendered'); const { s, e } = lone('EX08', 'EN32', -500); e.hp = 60; run(s, .1); assert.equal(e.mode, 'false'); move(s, e.x - 200); run(s, 2); assert.equal(e.mode, 'fight'); assert.ok(s.player.hull < s.player.maxHull);
});
test('EN33 suspends the guns, unless the machine is switched to local control', () => {
  const { s, g } = lone('EX08', 'EN33', -500); run(s, 9.3); assert.ok(g.effects.locked > s.elapsed); const shots = s.stats.shots; run(s, 2, { fire: true }); assert.equal(s.stats.shots, shots);
  const b = lone('EX08', 'EN33', -500); run(b.s, 3); assert.match(b.s.interaction, /Mode local/); commandGame(b.s, 'interact'); run(b.s, 8); assert.equal(b.g.effects.link, 0); assert.ok(b.g.effects.locked < b.s.elapsed);
});
test('EN34 closes for good when its feed is cut', () => { const { s, e } = lone('EX01', 'EN34', -500), feed = s.engagement.sites.find(site => site.id === 'alimentation'); assert.ok(run(s, 20, fireAt(() => feed), () => feed.destroyed)); run(s, .1); assert.equal(e.mode, 'calm'); });
test('EN35 sends the route to armed drones, and a gantry hides from it', () => {
  const { s, g } = lone('EX03', 'EN35', -20, { keep: ['drone'] }); g.sites = []; assert.ok(run(s, 40, {}, () => g.alerts.track !== undefined)); assert.ok(s.enemies.filter(unit => unit.type === 'drone').every(unit => unitPresent(s, unit)));
  const b = lone('EX03', 'EN35', 20); assert.equal(run(b.s, 40, {}, () => b.g.alerts.track !== undefined), false);
});
test('EN36 blows where it falls: far from the footbridge if it is stopped in time', () => {
  const { s, e, g } = lone('EX02', 'EN36', -600), bridge = g.sites.find(site => site.id === 'passerelle'); e.hp = 1; g.sites = [bridge]; run(s, 10, fireAt(() => e), () => e.dead); run(s, 1); assert.equal(bridge.destroyed, false);
  const b = lone('EX02', 'EN36', -1500), way = b.g.sites.find(site => site.id === 'passerelle'); run(b.s, 60, {}, () => way.destroyed); assert.ok(way.destroyed);
});
test('EN40 sends one card in three to the column until its switch is blocked', () => {
  const { s, g } = lone('EX08', 'EN40', -600); run(s, 5); assert.equal(g.people.filter(person => person.way === 'column').length, 1); move(s, 3480); run(s, .4); commandGame(s, 'interact'); run(s, 3); assert.equal(s.enemies[0].mode, 'calm'); const gone = g.people.filter(person => person.state === 'gone').length; run(s, 8); assert.equal(g.people.filter(person => person.state === 'gone').length, gone);
});
test('someone who gave up is out of the line of fire; a blast on him is written down', () => {
  const { s, e, g } = lone('EX03', 'EN12', -200, { keep: ['turret'] }); run(s, 1.2); assert.equal(e.mode, 'surrendered'); const x = e.x; run(s, 1, fireAt(() => e)); assert.equal(e.dead, false); assert.notEqual(e.x, x); assert.equal(g.executed, 0);
});
for (const mission of EXERCISES) test(`${mission.id} is finished by public commands with every historical chassis, twice the same way`, () => {
  for (const walker of WALKERS) { const play = () => pilotExercise(createGame({ missionId: mission.id, walkerId: walker.id, seed: 11 })); const s = play(); assert.equal(s.status, 'won', `${mission.id} ${walker.id} ${s.outcome}`); assert.ok(s.extraction.active); if (walker.id === 'WK01') assert.deepEqual(engagementReport(play()), engagementReport(s)); }
});
