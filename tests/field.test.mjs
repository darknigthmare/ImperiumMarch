import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, updateGame, commandGame } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { EXERCISES } from '../src/exercises.mjs';
import { FIELD, fieldReach, fieldReport } from '../src/field-simulation.mjs';
import { engagementReport } from '../src/engagement-simulation.mjs';
import { ARMS, MODULES } from '../src/equipment.mjs';
import { renderEquipment, kitStatus } from '../src/equipment-ui.mjs';
import { machineNotes, renderExerciseCards, exerciseStats } from '../src/exercise-ui.mjs';
import { createCampaign, beginCampaignMission, parseCampaign } from '../src/campaign.mjs';
import { drawEngagementPeople } from '../src/engagement-renderer.mjs';
import { setPaintedNacreCivilianImage, clearPaintedNacreCivilians } from '../src/painted-nacre-civilians.mjs';
import { PAINTED_NACRE_CIVILIANS_LAYOUT } from '../src/painted-nacre-civilians-layout.mjs';
import { pilotExercise } from './helpers/exercise-pilot.mjs';

const dt = 1 / 60;
const run = (s, seconds, input = {}, stop = () => false) => { for (let t = 0; t < seconds; t += dt) { updateGame(s, dt, { aimX: s.player.x + 600, aimY: s.player.y, ...(typeof input === 'function' ? input(s) : input) }); if (stop(s)) return true; } return false; };
function move(s, x) { const d = x - s.player.x; s.player.x += d; for (const foot of s.player.feet) for (const key of ['x', 'fromX', 'targetX']) foot[key] += d; }
/** A ground without its units; `at` puts the walker there. */
function calm(id, at, arm = null, modules = [], walkerId = 'WK05') { const s = createGame({ missionId: id, walkerId, seed: 4, kit: { arm, modules } }); s.enemies = []; s.pickups = []; move(s, at); run(s, .3); return s; }
const said = (s, text) => s.events.some(event => text.test(event.text));
const work = (s, seconds = 12) => { assert.ok(commandGame(s, 'interact'), s.interaction); return run(s, seconds, { brace: true }, () => !s.engagement.job); };

test('iron answers a machine at rest, wood never does, and both can be seen in time by every chassis', () => {
  const s = calm('EX25', 1000), [iron, wood] = s.engagement.field.mines; assert.equal(iron.known, false); run(s, FIELD.listen + .2); assert.equal(iron.known, true); assert.equal(wood.known, false);
  for (const walker of PLAYABLE_WALKERS) { const g = calm('EX25', 1500 - 420, null, [], walker.id), mine = g.engagement.field.mines[1]; g.engagement.field.mines[0].end = 'lifted'; run(g, 20, { move: 1 }, () => mine.known); run(g, 3); assert.equal(mine.end, null, `${walker.name} stops before the wood`); assert.ok(work(g)); assert.equal(mine.end, 'lifted'); }
});
test('a foot sets a mine off, a hull above it does not', () => {
  const s = calm('EX25', 1290), mine = s.engagement.field.mines[0], hull = s.player.hull; run(s, 1); assert.equal(mine.end, null); assert.equal(s.player.hull, hull);
  const b = calm('EX25', 900); assert.ok(run(b, 30, { move: 1 }, () => b.engagement.field.mines.some(item => item.end === 'stepped'))); assert.ok(b.player.hull < b.player.maxHull); assert.equal(fieldReport(b).blown, 1);
});
test('the wire waits for the hull while its box stands, and is dead once the box is', () => {
  const s = calm('EX25', 3020), wired = s.engagement.field.mines[5]; run(s, FIELD.fuse + .3); assert.equal(wired.end, 'fired');
  const b = createGame({ missionId: 'EX25', walkerId: 'WK05', seed: 4 }); b.enemies = []; b.engagement.sites.find(site => site.id === 'detonateur').destroyed = true; move(b, 3020); run(b, 3); assert.equal(b.engagement.field.mines[5].end, null);
});
test('the five only walk once the lane is empty', () => {
  const s = calm('EX25', 1700), f = s.engagement.field; for (const mine of f.mines.slice(1)) mine.end = 'lifted'; run(s, 2); const crew = s.engagement.people.filter(person => person.role === 'lane'); assert.ok(crew.every(person => person.state === 'waiting')); f.mines[0].end = 'lifted'; run(s, 1); assert.ok(crew.every(person => person.state === 'walking'));
});
test('AR17 only answers a mine already found, and never wood', () => {
  const s = calm('EX25', 1000, 'AR17'), [iron, wood] = s.engagement.field.mines, shoot = mine => { run(s, 2, { aimX: mine.x, aimY: s.player.y }); const stock = s.player.rockets; run(s, 1.3, () => ({ aimX: mine.x, aimY: s.player.y, secondary: s.player.rockets === stock })); assert.equal(s.player.rockets, stock - 1); };
  iron.known = false; s.engagement.field.still = -99; shoot(iron); assert.equal(iron.end, null); assert.ok(said(s, /rien réveillé/)); s.engagement.field.still = 0; run(s, 2); assert.ok(iron.known); shoot(iron); assert.equal(iron.end, 'probed'); assert.equal(s.player.hull, s.player.maxHull);
  wood.known = true; shoot(wood); assert.equal(wood.end, null); assert.ok(said(s, /du bois/));
});
test('MD12 reads a stone with its doubt; without it the stone stays a stone', () => {
  const read = modules => { const s = calm('EX25', 820, null, modules); assert.ok(work(s)); return s; }; let s = read(['MD12']); assert.equal(s.engagement.field.stones[0].read, 'read'); assert.ok(said(s, /sûr à 85 %/)); assert.ok(s.engagement.field.mines.every(mine => mine.kind !== 'wood' || !mine.known), 'a zone, not a position');
  s = read([]); assert.equal(s.engagement.field.stones[0].read, 'seen'); assert.ok(said(s, /Personne à bord/)); assert.ok(EXERCISES.find(m => m.id === 'EX25').engagement.field.stones.every(stone => stone.sure < 100));
});
test('a roof empties by the stairs, or faster down a cable that ties the machine and fears fire', () => {
  const left = s => s.engagement.people.filter(person => person.roof === 'toit-1' && ['roof', 'descending'].includes(person.state)).length;
  const s = calm('EX26', 1530); run(s, 3); assert.equal(left(s), 4); assert.ok(work(s)); let from = s.elapsed; assert.ok(run(s, 20, {}, () => !left(s))); const stairs = s.elapsed - from;
  const c = calm('EX26', 1150, 'AR18'); run(c, .2, { aimX: 1400, aimY: c.player.y - 40, secondary: true }); assert.equal(c.engagement.field.line, 'toit-1'); from = c.elapsed; assert.ok(run(c, 20, {}, () => !left(c))); assert.ok(c.elapsed - from < stairs * .55);
  const m = calm('EX26', 1150, 'AR18'); run(m, .2, { aimX: 1400, aimY: m.player.y - 40, secondary: true }); run(m, .6); run(m, 2, { move: 1 }); assert.equal(m.engagement.field.line, null); assert.equal(left(m), 4); assert.ok(m.engagement.people.filter(p => p.roof === 'toit-1').every(p => p.up === 236));
  const f = createGame({ missionId: 'EX26', walkerId: 'WK05', seed: 4, kit: { arm: 'AR18', modules: [] } }); move(f, 1150); const stock = f.player.rockets; run(f, .1, { aimX: 1400, aimY: f.player.y - 40, secondary: true }); assert.equal(f.engagement.field.line, null); assert.equal(f.player.rockets, stock); assert.ok(said(f, /sous le feu/));
  const o = createGame({ missionId: 'op01', walkerId: 'WK05', seed: 4, kit: { arm: 'AR18', modules: [] } }); run(o, .5, { secondary: true }); assert.ok(said(o, /Personne sur un toit/)); assert.equal(o.player.rockets, o.player.maxRockets);
});
test('the wounded limp beside the hull or lie in MD13, which takes two magazines', () => {
  const safe = modules => { const s = calm('EX26', 3230, null, modules), from = s.elapsed; assert.ok(run(s, 40, {}, () => s.engagement.people.filter(person => person.role === 'wounded').every(person => person.safe))); return [s, s.elapsed - from]; };
  const [bare, slow] = safe([]), [nacelle, quick] = safe(['MD13']); assert.ok(quick < slow / 3, `${quick} ${slow}`); assert.equal(nacelle.engagement.field.carried, 3); assert.equal(bare.player.maxReserveAmmo - nacelle.player.maxReserveAmmo, bare.player.maxAmmo * 2); assert.match(kitStatus(nacelle, 0), /NACELLE 3 \/ 4/);
});
test('a copy shares the fate of the hull; MD10 shields it until it burns, MD16 sends it away and is heard', () => {
  const copy = modules => { const s = calm('EX27', 860, null, modules); assert.ok(work(s)); return s; }, state = s => s.engagement.field.papers[0].state, hit = (s, n) => { s.player.hull -= n; run(s, .1); };
  let s = copy([]); assert.equal(state(s), 'aboard'); hit(s, FIELD.jolt - 2); assert.equal(state(s), 'aboard'); hit(s, FIELD.jolt + 4); assert.equal(state(s), 'lost'); assert.equal(s.objectives.find(goal => goal.id === 'papers').current, 1); assert.ok(work(s)); assert.equal(state(s), 'aboard', 'the original can be copied again');
  s = copy(['MD10']); hit(s, 100); assert.equal(state(s), 'aboard'); s.player.hull = s.player.maxHull * .3; run(s, .1); assert.equal(state(s), 'lost'); assert.ok(said(s, /archiveur a brûlé/));
  s = copy(['MD16']); assert.ok(s.walker.visible >= 1.3); s.engagement.effects.jam = false; run(s, FIELD.send + .3); assert.equal(state(s), 'sent'); assert.ok(s.engagement.alerts.relay !== undefined); hit(s, 100); assert.equal(state(s), 'sent');
});
test('the relay stays silent while the jammer stands', () => {
  const s = createGame({ missionId: 'EX27', walkerId: 'WK05', seed: 4, kit: { arm: null, modules: ['MD16'] } }); s.enemies = s.enemies.filter(e => e.type === 'EN14'); move(s, s.enemies[0].x - 400); s.enemies[0].timer = 99; s.engagement.field.papers[0].state = 'aboard'; run(s, 6); assert.equal(s.engagement.field.papers[0].state, 'aboard'); s.enemies[0].dead = true; run(s, 5); assert.equal(s.engagement.field.papers[0].state, 'sent');
});
test('MD14 clears a wreck two and a half times faster, but only anchored', () => {
  const time = modules => { const s = calm('EX27', 2240, null, modules), from = s.elapsed; assert.ok(work(s, 15)); assert.ok(s.engagement.sites.find(site => site.id === 'epave').done); return s.elapsed - from; }; assert.ok(time(['MD14']) < time([]) * .45);
  const s = calm('EX27', 2240, null, ['MD14']); assert.ok(commandGame(s, 'interact')); run(s, .5); assert.equal(s.engagement.job, null); assert.ok(said(s, /Ancrez/));
});
test('MD15 takes one part from a machine that is down, in any mission, and its reprise reads back', () => {
  const s = createGame({ missionId: 'op01', walkerId: 'WK05', seed: 4, kit: { arm: null, modules: ['MD15'] } }), turret = s.enemies.find(e => e.kind === 'turret') || Object.assign(s.enemies[0], { kind: 'turret' }); for (const e of s.enemies) { e.x = 5400; e.timer = 99; } Object.assign(turret, { x: s.player.x + 80, dead: true });
  run(s, 6); assert.equal(s.loadout.salvaged.length, 0, 'a full reserve takes nothing'); s.player.reserveAmmo = 0; run(s, 6); assert.deepEqual(s.loadout.salvaged, [turret.id]); assert.equal(s.player.reserveAmmo, s.player.maxAmmo); s.player.reserveAmmo = 0; run(s, 7); assert.equal(s.player.reserveAmmo, 0, 'once per wreck');
  const file = structuredClone(beginCampaignMission(createCampaign(), { missionId: 'MI01', walkerId: 'WK01', seed: 3 }).campaign), game = createGame({ missionId: 'MI01', walkerId: 'WK01', seed: 3, kit: { arm: null, modules: ['MD15'] } }); run(game, 1);
  Object.assign(game.enemies[0], { dead: true, hp: 0 }); game.loadout.salvaged.push(game.enemies[0].id); file.checkpoint = structuredClone(game); assert.deepEqual(parseCampaign(JSON.stringify(file)).checkpoint.loadout.salvaged, [game.enemies[0].id]);
  file.checkpoint.loadout.salvaged.push('jamais-vu'); assert.throws(() => parseCampaign(JSON.stringify(file)));
});
test('each new part names its grounds, the sheets read, and all three grounds end with the bare chassis and with the parts', () => {
  for (const part of [...ARMS, ...MODULES].filter(item => item.grounds)) for (const n of part.grounds.split(', ')) assert.ok(EXERCISES.some(m => m.number === n), part.id);
  const html = renderEquipment({ walker: PLAYABLE_WALKERS[0], kit: { arm: null, modules: [] }, tab: 'payload', open: () => true, missionName: id => id }); assert.match(html, /PAS ENCORE EN MISSION/); assert.equal(html.split('data-kit-part').length - 1, 5);
  const cards = renderExerciseCards(EXERCISES, 'EX25', () => false); for (const text of ['7 MINES', '2 TOITS', '3 CLASSEURS']) assert.ok(cards.includes(text), text);
  for (const id of ['EX25', 'EX26', 'EX27']) assert.ok(machineNotes(EXERCISES.find(m => m.id === id), PLAYABLE_WALKERS[0]).length);
  for (const [id, kit, w] of [['EX25', null, 'WK01'], ['EX26', null, 'WK16'], ['EX27', null, 'WK09'], ['EX25', { arm: 'AR17', modules: ['MD12'] }, 'WK05'], ['EX26', { arm: 'AR18', modules: ['MD13'] }, 'WK05'], ['EX27', { arm: null, modules: ['MD10', 'MD16'] }, 'WK05']]) { const s = pilotExercise(createGame({ missionId: id, walkerId: w, seed: 5, kit })); assert.equal(s.status, 'won', `${id} ${w}`); assert.equal(engagementReport(s).lost, 0); assert.ok(exerciseStats(s).length); }
});
test('the people of a ground wear the painted residents, not the fallback figure', () => {
  const s = createGame({ missionId: 'EX26', walkerId: 'WK05', seed: 4 }), drawn = [], ctx = { save() {}, restore() {}, translate() {}, scale() {}, drawImage: image => drawn.push(image) }; let fallback = 0; const sheet = PAINTED_NACRE_CIVILIANS_LAYOUT.residents, image = { complete: true, naturalWidth: sheet.size[0], naturalHeight: sheet.size[1], width: sheet.size[0], height: sheet.size[1] };
  setPaintedNacreCivilianImage('residents', image); drawEngagementPeople({ ctx, visible: () => true, drawShadow() {}, drawHuman: () => { fallback++; } }, s, 0); clearPaintedNacreCivilians(); assert.equal(fallback, 0); assert.equal(drawn.length, 10);
});
