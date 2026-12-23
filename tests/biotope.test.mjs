import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, updateGame, commandGame } from '../src/simulation.mjs';
import { FAUNA, FLORA, LIVING } from '../src/biotope.mjs';
import { EXERCISES } from '../src/exercises.mjs';
import { CREATURE_ROUTINES, natureFootfall, natureReport, underGround, hitCreature } from '../src/biotope-simulation.mjs';
import { sightBlocked, engagementReport } from '../src/engagement-simulation.mjs';
import { MOTIONS } from '../src/painted-motions.mjs';
import { exerciseStats, exerciseSummary, renderAdversarySheet } from '../src/exercise-ui.mjs';

const dt = 1 / 60;
function move(s, x) { const d = x - s.player.x; s.player.x += d; for (const foot of s.player.feet) for (const key of ['x', 'fromX', 'targetX']) foot[key] += d; }
/** A ground with the named species only, the walker at a chosen distance of the first one. */
function lone(id, types, away = -300) {
  const s = createGame({ missionId: id, walkerId: 'WK01', seed: 3 }), n = s.engagement.nature; s.enemies = []; s.pickups = []; n.creatures = n.creatures.filter(a => types.includes(a.type)); const a = n.creatures.find(b => b.type === types[0]); move(s, a.x + away); return { s, n, a, of: type => n.creatures.filter(b => b.type === type) };
}
function run(s, seconds, input = {}, stop = () => false) { for (let t = 0; t < seconds; t += dt) { updateGame(s, dt, { aimX: s.player.x + 600, aimY: s.player.y - 200, ...(typeof input === 'function' ? input(s) : input) }); if (stop(s)) return true; } return false; }
const legs = s => s.player.feet.reduce((sum, foot) => sum + foot.health, 0);
const api = { particles() {}, emit() {}, hitSite: () => {}, ground: () => 600, hitPerson() {} };
const work = (s, id) => { move(s, s.engagement.sites.find(site => site.id === id).x); run(s, 1.5); commandGame(s, 'interact'); return run(s, 4, {}, () => s.engagement.sites.find(site => site.id === id).done); };

test('twenty-one animals and twenty-three plants, painted, placed and explained', () => {
  assert.equal(Object.keys(FAUNA).length, 21); assert.equal(Object.keys(FLORA).length, 23); assert.deepEqual([...CREATURE_ROUTINES].sort(), Object.keys(FAUNA).sort());
  const placed = new Set(EXERCISES.flatMap(m => (m.engagement.nature?.life || []).map(item => item.type)));
  for (const [type, def] of Object.entries(LIVING)) { assert.ok(placed.has(type), type); assert.ok(def.cell || MOTIONS.includes(type.toLowerCase()), type); assert.ok(def.tell && def.answer, type); }
  for (const m of EXERCISES.filter(item => item.engagement.nature)) { const s = createGame({ missionId: m.id, seed: 2 }); for (const a of s.engagement.nature.creatures) for (const key of ['x', 'y', 'up', 'hp', 'home']) assert.ok(Number.isFinite(a[key]), `${m.id} ${a.type} ${key}`); assert.equal((renderAdversarySheet(m).match(/<dt>/g) || []).length >= new Set(m.engagement.nature.life.map(item => item.type)).size, true); }
});
test('standing still and quiet writes a species down; moving or shooting does not', () => {
  const { s, n } = lone('EX15', ['FL03'], -200); run(s, 3, { move: .2 }); s.stats.shots = 0; const before = n.notes.FL03; run(s, 3); assert.ok(n.notes.FL03); assert.equal(before, undefined);
  const b = lone('EX15', ['FL03'], -200); run(b.s, 4, { fire: true }); assert.equal(b.n.notes.FL03, undefined);
});
test('FU01 comes to a hot hull, warms it, and leaves when it has cooled', () => {
  const { s, n } = lone('EX15', ['FU01'], -250); assert.ok(run(s, 14, () => { s.player.heat = 60; return {}; }, () => n.clog >= 4)); assert.ok(run(s, 30, {}, () => n.clog === 0 && s.player.heat < 30));
  const c = lone('EX15', ['FU01'], -900); run(c.s, 3); assert.equal(c.n.clog, 0);
});
test('FU02 crosses safely before a stopped walker and bolts under a moving one', () => {
  const { s, of } = lone('EX15', ['FU02'], -500); assert.ok(run(s, 16, {}, () => of('FU02').every(a => a.mode === 'done'))); assert.ok(of('FU02').every(a => a.alive));
  const b = lone('EX15', ['FU02'], -500); run(b.s, 1.2, { move: 1 }); assert.ok(b.of('FU02').every(a => a.mode === '')); assert.ok(run(b.s, 5, { move: 1 }, () => b.a.mode === 'cross')); assert.ok(b.s.engagement.nature.saidBolt);
});
test('FU03 answers to trampling, not to a crossing, and glass root keeps it down', () => {
  const stamp = s => { for (let i = 0; i < 5; i++) natureFootfall(s, { ...s.player.feet[0], x: s.player.x }, { ...api, hitSite: () => {} }); };
  const { s, a } = lone('EX15', ['FU03'], 0); run(s, 3); stamp(s); run(s, .1); assert.equal(a.mode, 'rise'); const before = legs(s); run(s, 2.4); assert.ok(legs(s) < before); run(s, 4); assert.ok(underGround(a));
  const b = lone('EX15', ['FU03', 'FL03'], 0); move(b.s, 3200); b.of('FL03').forEach(root => { root.x = 3200; root.hp = root.maxHp = 1e4; }); run(b.s, 3); stamp(b.s); run(b.s, .1); assert.equal(b.a.mode, '');
});
test('FU04 stays over the bank it reveals, and the bank hides', () => { const { s, of } = lone('EX16', ['FU04'], -600); run(s, 12); const bank = s.engagement.clouds.find(c => c.kind === 'mist'); assert.ok(of('FU04').every(a => Math.abs(a.x - bank.x) < 260)); assert.ok(sightBlocked(s, bank.x - 400, bank.y, bank.x + 400, bank.y)); });
test('FU05 pinches whoever crowds it and moves its door for whoever waits', () => {
  const { s, a } = lone('EX16', ['FU05'], -150), before = legs(s); run(s, 3); assert.ok(legs(s) < before); const b = lone('EX16', ['FU05'], -350); assert.ok(run(b.s, 12, {}, () => b.a.mode === 'done')); assert.equal(legs(b.s), before); assert.ok(a.alive);
});
test('FU06 follows the leak: no current, no chase', () => {
  const { s, of } = lone('EX16', ['FU06'], -60), before = legs(s); run(s, 6); assert.ok(legs(s) < before); assert.ok(work(s, 'fuite')); const held = legs(s); run(s, 6); assert.equal(legs(s), held); assert.ok(of('FU06').every(a => !a.chase && a.alive));
});
test('FU10 climbs on a hull that rests, walks off with it, and prefers the cold tray', () => {
  const { s, of, a } = lone('EX17', ['FU10'], -200); const warm = () => { s.player.heat = Math.max(20, s.player.heat); return {}; }; assert.ok(run(s, 14, warm, () => a.mode === 'cling')); const health = s.player.radiator.health; run(s, 2, warm); assert.ok(s.player.radiator.health < health); run(s, 5, { move: -1 }); assert.notEqual(a.mode, 'cling');
  assert.ok(work(s, 'bac')); assert.ok(run(s, 8, {}, () => of('FU10').every(b => b.mode === 'done')));
});
test('FU11 keeps coming while the pipe leaks and goes down for good once it is shut', () => {
  const { s, a } = lone('EX17', ['FU11'], -200); assert.ok(run(s, 12, {}, () => a.mode === 'rise')); assert.ok(run(s, 14, {}, () => a.mode === '')); assert.ok(run(s, 14, {}, () => a.mode === 'rise')); run(s, 5); assert.ok(work(s, 'conduite')); assert.ok(run(s, 12, {}, () => a.mode === 'done')); assert.ok(a.alive);
});
test('FU12 and FL10 both announce the jet before it burns', () => {
  const { s, n, a, of } = lone('EX17', ['FU12', 'FL10'], 0), jet = n.hazards[0]; move(s, jet.x); assert.ok(run(s, 10, {}, () => jet.state === 'sign')); run(s, 1.5); assert.ok(Math.abs(a.x - a.home) > 60); assert.ok(of('FL10').some(b => b.sign > .5)); const heat = s.player.heat; assert.ok(run(s, 4, {}, () => jet.state === 'on')); run(s, 1); assert.ok(s.player.heat > heat + 10);
});
test('FU13 strikes a warm motionless foot, not a cold one, and gives up on one that moves', () => {
  const warm = s => () => { s.player.heat = 40; return {}; }, { s, a } = lone('EX18', ['FU13'], 0); assert.ok(run(s, 8, warm(s), () => a.mode === 'rise')); const before = legs(s); run(s, 1.7, warm(s)); assert.ok(legs(s) < before);
  const b = lone('EX18', ['FU13'], 0); b.s.player.heat = 0; run(b.s, 9); assert.equal(legs(b.s), before); const c = lone('EX18', ['FU13'], 0); assert.ok(run(c.s, 8, warm(c.s), () => c.a.mode === 'rise')); run(c.s, 1.6, { move: 1 }); assert.equal(legs(c.s), before);
});
test('FU14 passes a quiet walker; two loud noises make it break the ice', () => {
  const { s, of } = lone('EX18', ['FU14'], -500); assert.ok(run(s, 40, {}, () => of('FU14').every(a => a.mode === 'done'))); assert.ok(of('FU14').every(a => a.alive));
  const b = lone('EX18', ['FU14'], -500), ice = b.n.hazards[0]; b.of('FU14').forEach(a => { a.goal = 2900; }); run(b.s, .6, { fire: true }); assert.ok(b.a.mode === 'freeze'); assert.ok(run(b.s, 6, { fire: true }, () => b.a.mode === 'panic')); assert.ok(run(b.s, 9, {}, () => ice.broken));
});
test('FU15 written down leads five people to the warm hollow', () => { const { s } = lone('EX18', ['FU15'], -200); s.mission.engagement; assert.ok(s.engagement.people.every(p => p.state === 'waiting')); assert.ok(run(s, 30, {}, () => s.engagement.people.every(p => p.safe))); });
test('FU16 freezes, then hops out of reach, and is never an adversary', () => { const { s, a } = lone('EX19', ['FU16'], -330); run(s, .5, { move: 1 }); assert.equal(a.sign, 1); assert.ok(run(s, 6, { move: 1 }, () => a.mode === 'hop')); run(s, 2); assert.ok(a.alive); assert.equal(s.enemies.length, 0); });
test('FU17 repeats hurried steps to every rifle, and silica swallows them', () => {
  const quick = (s, n) => { n.lastStep = s.elapsed - .3; natureFootfall(s, { ...s.player.feet[0], x: s.player.x }, api); }; const { s, n, a } = lone('EX19', ['FU17'], -200); run(s, 1); quick(s, n); assert.equal(a.sign, 1); assert.equal(s.engagement.noiseAt, s.elapsed);
  const b = lone('EX19', ['FU17', 'FL16'], -200); b.of('FL16')[0].x = b.s.player.x + 40; run(b.s, 1); quick(b.s, b.n); assert.equal(b.a.sign, 0);
});
test('FU18 dives on a bright gun, not on a silent one, nor under a roof', () => {
  const { s, a } = lone('EX19', ['FU18'], -500); run(s, 6); assert.notEqual(a.mode, 'dive'); assert.ok(run(s, 9, { fire: true }, () => s.engagement.effects.dazzled > s.elapsed)); const b = lone('EX19', ['FU18'], -70); run(b.s, 9, { fire: true }); assert.ok(b.s.engagement.effects.dazzled < b.s.elapsed);
});
test('FU19 cleans the canal in peace and turns back at gunfire', () => { const { s, a } = lone('EX20', ['FU19'], -400); run(s, 5); const x = a.x; assert.ok(x > a.home); run(s, 1.2, { fire: true }); assert.equal(a.mode, 'fear'); run(s, 2); assert.ok(a.x < x); assert.ok(run(s, 40, {}, () => a.mode === 'done')); });
test('FU20 leaves before the machine is on screen', () => { const s = createGame({ missionId: 'EX20', seed: 3 }), a = s.engagement.nature.creatures.find(b => b.type === 'FU20'); move(s, 640); run(s, 1); assert.equal(a.mode, 'fly'); assert.ok(s.enemies[0].x - s.player.x > 900); });
test('FU21 comes out ten seconds before the water, which spares whoever was warned', () => {
  const go = warn => { const { s, n, of } = lone('EX20', ['FU21', 'FL21'], 0); move(s, 2970); run(s, .1); if (!warn) for (const p of s.engagement.people) p.role = 'stay'; assert.ok(n.hazards[1].start > s.elapsed + 9); move(s, 3150); run(s, 6); assert.ok(of('FU21').every(a => a.x > a.home)); move(s, 4000); run(s, 14); return s.engagement.people.filter(p => p.role !== 'keeper' && !p.alive).length; };
  assert.equal(go(true), 0); assert.equal(go(false), 4);
});
test('FL21 holds the dyke: felled, the water goes further', () => { const reach = fell => { const { s, n, a } = lone('EX20', ['FL21'], -650); if (fell) hitCreature(s, a, 999, api); run(s, .2); return n.hazards[1].reach[1]; }; assert.equal(reach(true) - reach(false), 260); });
test('FU22 rises before the terrace fires', () => { const s = createGame({ missionId: 'EX21', seed: 3 }), a = s.engagement.nature.creatures.find(b => b.type === 'FU22'), e = s.enemies[0]; move(s, e.x - 500); assert.ok(run(s, 12, {}, () => a.mode === 'fly')); assert.ok(!s.projectiles.some(shot => shot.team === 'enemy')); });
test('FU23 shows the wall that hides a generator', () => { const { s, a } = lone('EX21', ['FU23'], -250), site = s.engagement.sites.find(item => item.id === 'groupe'); assert.equal(site.hidden, true); run(s, .2); assert.equal(site.hidden, false); assert.equal(a.mode, 'leave'); assert.ok(work(s, 'groupe')); });
test('FU24 fades with the purge and recovers when the valve is shut; FL24 browns first', () => {
  const { s, of } = lone('EX21', ['FU24', 'FL24'], 0); run(s, 12); assert.ok(of('FL24')[0].sign > .4 && of('FL24')[0].sign > of('FU24')[0].sign); assert.ok(work(s, 'vanne')); const sick = of('FU24')[0].sign; run(s, 3); assert.ok(of('FU24')[0].sign < sick); assert.equal(natureReport(s).harmed, 0);
  const b = lone('EX21', ['FU24'], 0); run(b.s, 60); assert.equal(natureReport(b.s).harmed, 5);
});
test('broken plants leave what they held: dust, soot, sulphur, a slope, a footbridge, a track', () => {
  for (const [id, type, kind] of [['EX15', 'FL01', 'dust'], ['EX15', 'FL02', 'toxic'], ['EX17', 'FL12', 'toxic']]) { const { s, a } = lone(id, [type]); hitCreature(s, a, 999, { ...api, ground: () => 600 }); const c = s.engagement.clouds.find(item => item.kind === kind); assert.ok(c, type); const x = c.x; run(s, 2); assert.ok(c.x > x); }
  for (const [id, type, site] of [['EX16', 'FL04', 'passerelle'], ['EX19', 'FL18', 'piste']]) { const { s, a } = lone(id, [type]); s.projectiles.push({ id: 'x', x: a.x, y: a.y - 4, prevX: a.x - 5, prevY: a.y - 4, vx: 10, vy: 0, team: 'player', type: 'rocket', damage: 2000, radius: 4, life: 2, trail: [] }); if (type === 'FL18') { for (let i = 0; i < 4; i++) natureFootfall(s, { ...s.player.feet[0], x: a.x }, { ...api, hitSite: (g, item) => { item.destroyed = true; } }); } run(s, .3); assert.equal(s.engagement.sites.find(item => item.id === site).destroyed, true, type); }
  const { s, a } = lone('EX15', ['FL03'], 0), before = legs(s); hitCreature(s, a, 999, api); assert.ok(legs(s) < before);
});
test('screens hide from afar and open up close; a far blast touches nothing', () => {
  for (const [id, type] of [['EX15', 'FL02'], ['EX16', 'FL04'], ['EX19', 'FL17'], ['EX20', 'FL19'], ['EX21', 'FL23']]) { const { s, n, a } = lone(id, [type]); n.creatures = [a]; assert.ok(sightBlocked(s, a.x - 500, a.y, a.x + 500, a.y), type); assert.ok(!sightBlocked(s, a.x - 150, a.y, a.x + 500, a.y), type); }
  const { s, n, a } = lone('EX20', ['FL19', 'FL20', 'FL21'], 0); s.projectiles.push({ id: 'x', x: a.x + 900, y: 500, prevX: a.x + 890, prevY: 500, vx: 10, vy: 900, team: 'player', type: 'rocket', damage: 200, radius: 4, life: 2, trail: [] }); run(s, 2); assert.ok(n.creatures.every(b => b.alive && b.hp === b.maxHp));
});
test('crust under moss and soft ground under willow answer to weight', () => {
  const { s, a } = lone('EX17', ['FL11'], -300); for (let i = 0; i < 3; i++) natureFootfall(s, { ...s.player.feet[0], x: a.x }, api); assert.ok(a.alive); natureFootfall(s, { ...s.player.feet[0], x: a.x }, api); assert.equal(a.alive, false);
  const b = lone('EX18', ['FL13'], 0), foot = b.s.player.feet[0], health = foot.health; foot.x = b.a.x; natureFootfall(b.s, foot, api); assert.ok(foot.health < health);
});
test('small animals leave the shadow of a foot', () => { const { s, of } = lone('EX15', ['FU01'], -260); run(s, 9, { move: 1 }); assert.ok(of('FU01').filter(a => a.alive).length >= 5); });
test('the debrief reads the notes, the losses and the plants', () => { const { s, a } = lone('EX19', ['FU16', 'FL16'], -200); run(s, 5); hitCreature(s, a, 99, api); const r = engagementReport(s); assert.equal(r.nature.harmed, 1); assert.deepEqual(exerciseStats(s)[0], ['ESPÈCES RELEVÉES', `${r.nature.seen} / 2`]); assert.match(exerciseSummary(s), /Lièvre de silice : 1 perdu sur 3/); });
test('FL08 keeps the air good for people and hull, wears out, and dies by fire or blast, not by a foot', () => {
  const smoke = (s, x) => s.engagement.clouds.push({ kind: 'toxic', x, y: 500, w: 190, h: 130, until: s.elapsed + 400 }), pin = s => () => { for (const c of s.engagement.clouds) c.x = s.engagement.nature.creatures[0].x; return {}; };
  const { s, a } = lone('EX28', ['FL08'], 0); s.engagement.nature.hazards = []; const people = s.engagement.people; for (const person of people) Object.assign(person, { x: a.x, role: 'still' }); smoke(s, a.x); s.player.heat = 0;
  run(s, 8, pin(s)); assert.ok(people.every(person => person.hp === 50)); assert.equal(s.player.heat, 0); assert.ok(a.worn > .25 && a.worn < .4);
  assert.ok(run(s, 40, pin(s), () => a.worn >= 1)); run(s, 2, pin(s)); assert.ok(people.every(person => person.hp < 50)); assert.ok(s.player.heat > 0);
  natureFootfall(s, { ...s.player.feet[0], x: a.x }, api); assert.equal(a.alive, true); hitCreature(s, a, 200, api); assert.equal(a.alive, false);
});
test('FL09 leans toward what walks, names it, and says nothing under our own steps or for what flies', () => {
  const { s, a } = lone('EX28', ['FL09'], -300), person = s.engagement.people[0], walkBy = speed => () => { person.x += speed * dt; return {}; }; s.engagement.nature.hazards = []; for (const other of s.engagement.people) other.role = 'still'; run(s, 2); assert.equal(a.heard, null);
  person.x = a.x + 420; run(s, 1, walkBy(20)); assert.equal(a.heard, 'PAS'); assert.equal(a.side, 1); assert.ok(a.sign > .9); person.x = a.x - 380; run(s, 1.5, walkBy(20)); assert.equal(a.side, -1);
  let masked = false; run(s, 3, () => { person.x += 20 * dt; masked ||= a.masked && a.heard === null; return { move: 1 }; }); assert.ok(masked); person.x = a.x + 2000; run(s, 3, walkBy(20)); assert.equal(a.heard, null);
});
test('six people cross from vine to vine; smothering the fire is cleaner than blowing it up', () => {
  const free = ids => { const s = createGame({ missionId: 'EX28', walkerId: 'WK01', seed: 3 }); s.enemies = []; for (const id of ids) s.engagement.sites.find(site => site.id === id).done = 1; move(s, 1430); run(s, .1); move(s, 700); return s; }, group = s => s.engagement.people;
  const s = free(['tas-1', 'tas-2']); assert.ok(run(s, 130, {}, () => group(s).every(p => p.safe))); assert.ok(group(s).every(p => p.alive && p.x > 3290));
  const lit = free([]); let waited = false; run(lit, 60, () => { waited ||= group(lit).some(p => p.end !== undefined && p.state === 'waiting'); return {}; }); assert.ok(waited && group(lit).every(p => p.alive)); assert.ok(lit.engagement.clouds.length);
  const b = free(['tas-2']), heap = b.engagement.sites.find(site => site.id === 'tas-1'); heap.destroyed = true; run(b, .2); assert.ok(b.engagement.clouds.some(c => c.w === 340)); assert.equal(b.engagement.nature.hazards[0].state, 'over');
  for (const m of ['EX28']) assert.equal(EXERCISES.find(item => item.id === m).planetId, 'PL03');
});
