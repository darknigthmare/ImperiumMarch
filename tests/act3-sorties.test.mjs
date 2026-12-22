import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { freeSlots, sortieStoodDown } from '../src/sorties/engine.mjs';
import { SORTIE_PILOTS } from './helpers/sortie-pilots.mjs';

const done = { MI16: { defected: true, sparesBoarded: 1, proofsArrived: ['pt01', 'pt03'] }, MI17: { fuelKept: 2, sheltered: ['n1184', 'n1190'] }, MI18: { pt05Acquired: true, published: true }, MI19: { evacuated: 9 } };
const play = (missionId, options = {}, deployment = {}) => SORTIE_PILOTS[missionId](createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 21, campaignContext: { completed: done }, ...deployment }), options);

for (const missionId of ['MI17', 'MI18', 'MI19', 'MI20']) test(`${missionId} is finished by public commands with the seven walkers and both decisions`, () => {
  for (const walker of PLAYABLE_WALKERS) for (const choice of ['obey', 'defy']) { const s = play(missionId, { choice }, { walkerId: walker.id, difficulty: 'normal' }); assert.equal(s.status, 'won', `${walker.id} ${choice} ${s.outcome}`); }
});
test('MI17: an unprobed plate gives way under a full rack, never under a probed or light one', () => {
  const heavy = play('MI17', { probe: false }), light = play('MI17');
  assert.ok(heavy.campaign.platesBroken > 0); assert.equal(light.campaign.platesBroken, 0);
  assert.ok(heavy.status !== 'won' || heavy.player.feet.some(f => f.health < 100));
});
test('MI17: the crest replaces the plates and brings the only patrol', () => {
  const s = play('MI17', { crest: true });
  assert.equal(s.status, 'won'); assert.equal(s.campaign.route, 'crest'); assert.equal(s.campaign.platesProbed, 0); assert.notEqual(s.sortie.alerts.patrol.readyAt, null);
  assert.equal(play('MI17').sortie.alerts.patrol.triggeredAt, null);
});
test('MI17: a seat is given only when a crate is left, and the cold takes those who stay out', () => {
  let least = 9; const s = play('MI17', { observe: g => { least = Math.min(least, freeSlots(g)); } });
  assert.ok(least >= 0); assert.equal(s.campaign.sheltered.length + s.campaign.cratesKept <= 6, true);
  const kept = play('MI17', { choice: 'obey', tarp: false });
  assert.equal(kept.campaign.cratesKept, 6); assert.equal(kept.campaign.frozenOrKilled.length, 6);
  assert.equal(play('MI17', { choice: 'obey' }).campaign.frozenOrKilled.length, 4);
});
test('MI18: no current, no copy; what was copied survives', () => {
  const s = play('MI18', { couple: false, observe: g => { if (g.sortie.jobs['vol-2'].completedAt !== null && !g.sortie.flags.blackout) for (const id of ['cell-1', 'cell-2', 'cell-3']) Object.assign(g.sortie.parts[id], { hp: 0, destroyed: true, destroyedAt: g.elapsed }); } });
  assert.equal(s.status, 'won'); assert.equal(s.campaign.blackout, true); assert.equal(s.campaign.volumesCopied, 2); assert.equal(s.campaign.published, false); assert.equal(s.campaign.pt05Acquired, false);
});
test('MI18: publishing exposes the people sheltered in MI17, silence does not', () => {
  assert.equal(play('MI18').campaign.exposedRefugees, 2); assert.equal(play('MI18', { choice: 'obey' }).campaign.exposedRefugees, 0);
});
test('MI19: hounds follow live bracelets, and only them', () => {
  const live = play('MI19', { cut: false }), cut = play('MI19'), masked = play('MI19', { cut: false, horn: true });
  assert.equal(live.sortie.alerts.squad.reason, 'hound'); assert.equal(cut.campaign.foundByHounds, false); assert.equal(masked.campaign.foundByHounds, false);
});
test('MI19: closing on time leaves more families than holding the gate', () => {
  const closed = play('MI19', { choice: 'obey' }), held = play('MI19');
  assert.ok(held.campaign.evacuated > closed.campaign.evacuated); assert.ok(held.campaign.evacuated <= 12); assert.equal(held.campaign.evacuated + held.campaign.leftBehind + held.campaign.dead, 17);
});
test('MI20: Renn stops firing after reading and seeing her crew treated', () => {
  let truce = false; const s = play('MI20', { observe: g => { const edda = g.enemies.find(e => e.type === 'boss'); if (sortieStoodDown(g, edda)) truce = true; } });
  assert.equal(truce, true); assert.equal(s.campaign.edda, 'passage'); assert.equal(s.enemies.find(e => e.type === 'boss').dead, false); assert.equal(s.campaign.captivesFreed.length, 4);
  const empty = play('MI20', { talk: false }, { campaignContext: { completed: {} } });
  assert.equal(empty.campaign.proofsShown, 0); assert.equal(empty.campaign.edda, 'prisoner');
});
test('MI20: without covers nobody crosses the ice', () => {
  assert.equal(play('MI20', { covers: false }).campaign.captivesFreed.length, 0);
});
test('every painted state used by the sorties exists and is loaded on its planet', async () => {
  const { SORTIE_SPRITES, sortieSpriteLots } = await import('../src/painted-sorties.mjs'), { sortieRules } = await import('../src/sorties/engine.mjs');
  for (const [missionId, pilot] of Object.entries(SORTIE_PILOTS)) for (const choice of ['obey', 'defy']) {
    const rules = sortieRules(missionId), seen = new Set(), s = createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 21, campaignContext: { completed: done } });
    if (['MI15', 'MI16'].includes(missionId)) continue;
    pilot(s, { choice, observe: (g, frame) => { if (frame % 60) return; for (const part of rules.parts) for (const name of (typeof part.sprites === 'function' ? part.sprites(g) : part.sprites) || []) seen.add(name); for (const item of rules.figures || []) seen.add(item.sprite(g)); } });
    seen.delete(null);
    for (const name of seen) { assert.ok(SORTIE_SPRITES.includes(name), `${missionId} ${name}`); assert.ok(sortieSpriteLots(name).some(lot => lot === 'common' || lot === s.planetId), `${missionId} ${name} is not loaded on ${s.planetId}`); }
  }
});
