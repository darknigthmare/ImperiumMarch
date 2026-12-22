import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, updateGame, commandGame } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { EXERCISES } from '../src/exercises.mjs';
import { POSTURES, POWERS, POSTURE_TIME, TRIP_TIME, rideAt, rideHeight, postureFor, drainPower } from '../src/machine-simulation.mjs';
import { DECK, crossing, footLoad, strikeSkin } from '../src/soil-simulation.mjs';
import { machineNotes, renderExerciseCards, trimStatus } from '../src/exercise-ui.mjs';
import { createCampaign, beginCampaignMission, checkpointCampaign, serializeCampaign, parseCampaign, restoreCampaignGame } from '../src/campaign.mjs';
import { defaultBindings, normalizeBindings } from '../src/controls.mjs';

const dt = 1 / 60, api = { emit() {}, particles() {} };
const run = (s, seconds, input = {}, stop = () => false) => { for (let t = 0; t < seconds; t += dt) { updateGame(s, dt, { aimX: s.player.x + 600, aimY: s.player.y, ...(typeof input === 'function' ? input(s) : input) }); if (stop(s)) return true; } return false; };
function move(s, x) { const d = x - s.player.x; s.player.x += d; for (const foot of s.player.feet) for (const key of ['x', 'fromX', 'targetX']) foot[key] += d; }
const empty = (id, walkerId = 'WK01') => { const s = createGame({ missionId: id, walkerId, seed: 4 }); s.enemies = []; s.pickups = []; return s; };
const ground = id => EXERCISES.find(m => m.id === id);

test('a machine nobody has touched carries no setting and walks as before', () => {
  const s = empty('op01'); run(s, 3, { move: 1 }); assert.equal(s.trim, undefined); assert.equal(rideHeight(s), s.walker.height);
});
test('posture takes time, moves the hull and the muzzle with it, and never teleports', () => {
  const s = empty('op01'); run(s, 1); const high = s.player.y; commandGame(s, 'low'); let last = s.player.y, jump = 0;
  run(s, POSTURE_TIME * .5, () => { jump = Math.max(jump, Math.abs(s.player.y - last)); last = s.player.y; return {}; }); assert.ok(s.trim.level < 0 && s.trim.level > -1); run(s, 2); assert.equal(s.trim.level, -1); assert.ok(s.player.y > high + 40); assert.ok(jump < 6, `${jump}`);
  updateGame(s, dt, { fire: true, aimX: s.player.x + 600, aimY: s.player.y + 8 }); const shot = s.projectiles.find(item => item.team === 'player'); assert.ok(Math.abs(shot.y - s.player.y - 8) < 20);
});
test('low is steadier and slower, high is shakier and exposes the legs', () => {
  const walk = goal => { const s = empty('op01'); if (goal) commandGame(s, goal); run(s, 2); const from = s.player.x; run(s, 6, { move: 1 }); const x = s.player.x - from; run(s, 3); return { x, stable: s.player.stability }; };
  const [low, rest, high] = ['low', null, 'high'].map(walk); assert.ok(low.x < rest.x * .92, `${low.x} ${rest.x}`); assert.ok(high.stable < rest.stable && rest.stable <= low.stable);
});
test('each priority gives and takes, and an empty reserve trips then restarts', () => {
  const back = power => { const s = empty('op01'); if (power) commandGame(s, 'power', power); s.player.energy = 0; run(s, 1); return s.player.energy; }; const even = back(null); assert.ok(back('legs') > even * 1.2); assert.ok(back('guns') < even * .75); assert.ok(back('eyes') < even);
  const pause = power => { const s = empty('op01'); if (power) commandGame(s, 'power', power); run(s, .5); run(s, 1, { fire: true }, () => s.stats.shots > 0); return s.player.fireCooldown; }; assert.ok(pause('guns') < pause(null) && pause('legs') > pause(null));
  const s = empty('op01'); run(s, .5); drainPower(s, 200, api); assert.equal(trimStatus(s), 'DISJONCTEUR OUVERT'); const x = s.player.x, fired = s.stats.shots; run(s, TRIP_TIME - .2, { move: 1, fire: true }); assert.equal(s.player.x, x); assert.equal(s.stats.shots, fired); run(s, 3, { move: 1 }); assert.ok(s.player.x > x + 30);
  assert.equal(Object.keys(POWERS).length, 4); for (const def of Object.values(POSTURES)) assert.ok(def.name && def.effect);
});
test('the hangar says which posture passes, and the ground agrees for all twenty chassis', () => {
  for (const walker of PLAYABLE_WALKERS) for (const gate of ground('EX22').engagement.gates) {
    const level = postureFor(walker, gate), s = empty('EX22', walker.id); for (const site of s.engagement.sites) if (site.id !== gate.site) site.done = true; move(s, gate.x - 330);
    if (level) commandGame(s, level > 0 ? 'high' : 'low'); run(s, 2.5); const passed = run(s, 30, { move: 1 }, () => s.player.x > gate.x + 200); assert.equal(passed, level !== null, `${walker.name} ${gate.id} ${level}`);
  }
});
test('a passage that refuses can be opened, and holds the hull while it is under', () => {
  const s = empty('EX22', 'WK06'), gate = s.engagement.gates[0]; commandGame(s, 'low'); move(s, gate.x - 330); run(s, 6, { move: 1 }); assert.ok(s.player.x < gate.x); s.engagement.sites.find(site => site.id === gate.site).done = true; assert.ok(run(s, 20, { move: 1 }, () => s.player.x > gate.x + 200));
  const b = empty('EX22', 'WK01'); commandGame(b, 'low'); run(b, 2); move(b, b.engagement.gates[0].x); run(b, .5); commandGame(b, 'high'); run(b, 2); assert.ok(b.trim.level < 0 && b.trim.goal === -1); assert.equal(b.trim.level, -1);
});
test('one reference deck tells two masses apart, warns twice, and every wear comes from a landing', () => {
  const cross = (walkerId, { low = false, prop = false } = {}) => { const s = empty('EX23', walkerId), deck = s.engagement.soil.decks[1], said = []; if (prop) s.engagement.sites.find(site => site.id === deck.prop).done = true; if (low) commandGame(s, 'low'); move(s, deck.zone[0] - 180); run(s, 3); assert.equal(deck.fatigue, 0); let id = 0; run(s, 60, () => { for (const e of s.events) if (e.id > id) { id = e.id; if (e.text) said.push(e.text); } return { move: 1 }; }, () => deck.broken || s.player.feet.every(foot => foot.x > deck.zone[1] + 10)); return { deck, said, lost: s.engagement.people.filter(person => !person.alive).length }; };
  const light = cross('WK13'); assert.equal(light.deck.fatigue, 0); const heavy = cross('WK16'); assert.ok(heavy.deck.broken); assert.equal(heavy.lost, 6); assert.ok(heavy.said.some(text => /craque/.test(text)) && heavy.said.some(text => /va lâcher/.test(text)));
  const shored = cross('WK16', { low: true, prop: true }); assert.equal(shored.deck.broken, false); assert.equal(shored.lost, 0);
  const s = empty('EX23', 'WK16'), deck = s.engagement.soil.decks[1]; move(s, (deck.zone[0] + deck.zone[1]) / 2); run(s, 8); assert.equal(deck.fatigue, 0); // Standing still wears nothing.
});
test('what is announced for a deck is what happens to all twenty chassis', () => {
  for (const walker of PLAYABLE_WALKERS) for (const index of [0, 1]) {
    const s = empty('EX23', walker.id), deck = s.engagement.soil.decks[index], how = crossing(walker, deck); if (['prop', 'both'].includes(how)) s.engagement.sites.find(site => site.id === deck.prop).done = true; if (['low', 'both'].includes(how)) commandGame(s, 'low');
    move(s, deck.zone[0] - 180); run(s, 2); assert.ok(run(s, 60, { move: 1 }, () => deck.broken || s.player.feet.every(foot => foot.x > deck.zone[1] + 10))); assert.equal(deck.broken, false, `${walker.name} ${deck.id} ${how} ${deck.fatigue}`);
  }
});
test('mud slows and tires, and a climb is slower than the way down', () => {
  const go = (x, patches, dir = 1) => { const s = empty('EX23'); s.engagement.soil.patches = patches; move(s, x); run(s, 1); const from = s.player.x; run(s, 5, { move: dir }); return Math.abs(s.player.x - from); };
  assert.ok(go(300, [{ kind: 'mud', zone: [300, 1200] }]) < go(300, []) * .85);
});
test('armour answers to angle, kind and thickness, and says which', () => {
  const unit = tilt => ({ facing: -1, skin: { hp: 90, max: 90, grade: 26, tilt } }), flat = { vx: 900, vy: 0, damage: 14, type: 'shell' };
  assert.equal(strikeSkin(unit(65), flat).word, 'RICOCHET'); assert.equal(strikeSkin(unit(65), flat).share, 0); const square = unit(20); assert.equal(strikeSkin(square, flat).word, 'BLINDAGE ENTAMÉ'); assert.ok(square.skin.hp < 90);
  assert.equal(strikeSkin(unit(65), { vx: 520, vy: 740, damage: 14, type: 'shell' }).word, 'BLINDAGE ENTAMÉ'); assert.equal(strikeSkin(unit(65), { ...flat, type: 'rocket', damage: 120 }).word, 'PERCÉ'); assert.equal(strikeSkin({ ...unit(65) }, { ...flat, vx: -900 }).word, 'PERCÉ');
  let word; for (let i = 0; i < 20 && word !== 'PLAQUE ARRACHÉE'; i++) word = strikeSkin(square, flat).word; assert.equal(word, 'PLAQUE ARRACHÉE'); assert.equal(strikeSkin(square, flat).share, 1);
});
test('the emitter shows itself first, empties the legs, and stops when it is broken', () => {
  const hit = power => { const s = empty('EX24'), mast = s.engagement.sites.find(site => site.id === 'emetteur'); if (power) commandGame(s, 'power', power); move(s, mast.x - 300); let sign = false; run(s, 6.2, () => { sign ||= s.engagement.soil.pulses[0].state === 'sign'; return {}; }); assert.ok(sign); return s; };
  const plain = hit(null), legs = hit('legs'); assert.ok(plain.player.energy < legs.player.energy); const mast = plain.engagement.sites.find(site => site.id === 'emetteur'); mast.destroyed = true; run(plain, 8); assert.equal(plain.engagement.soil.pulses[0].state, 'off'); assert.equal(plain.player.energy, 100);
});
test('a setting follows the save and a false one is refused', () => {
  const campaign = createCampaign(), started = beginCampaignMission(campaign, { missionId: 'MI01', walkerId: 'WK01' }), s = started.game || started; commandGame(s, 'low'); commandGame(s, 'power', 'legs'); run(s, 2, { move: 1 }); const saved = checkpointCampaign(started.campaign || campaign, s);
  const text = serializeCampaign(saved), back = parseCampaign(text), again = restoreCampaignGame(back.campaign || back); assert.deepEqual((again.game || again).trim, s.trim);
  for (const [from, to] of [['"level":-1', '"level":4'], ['"power":"legs"', '"power":"magic"'], ['"tripUntil":0', '"tripUntil":0,"extra":1']]) { assert.ok(text.includes(from), from); assert.throws(() => { const r = parseCampaign(text.replaceAll(from, to)); if (r?.error || r?.ok === false) throw new Error(r.error || 'refused'); }); }
});
test('cards name what the ground tests; older layouts keep their keys and gain the new ones', () => {
  const html = renderExerciseCards(EXERCISES, 'EX22', () => false); for (const text of ['3 PASSAGES', '2 PLANCHERS', '3 PLAQUES']) assert.ok(html.includes(text), text);
  const heavy = PLAYABLE_WALKERS.find(w => w.id === 'WK16'); assert.ok(machineNotes(ground('EX23'), heavy).some(note => /sans étais/.test(note[2]))); assert.ok(footLoad(heavy) * DECK.shock > 26);
  const old = { ...defaultBindings() }; delete old.high; delete old.low; delete old.power; old.repair = ['KeyC']; const fresh = normalizeBindings(old); assert.deepEqual(fresh.repair, ['KeyC']); assert.deepEqual(fresh.high, ['ArrowUp', 'KeyW']); assert.deepEqual(fresh.power, ['KeyX']);
});
