import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { freeSlots } from '../src/sorties/engine.mjs';
import { SORTIE_PILOTS } from './helpers/sortie-pilots.mjs';

const done = { MI11: { te01Acquired: true }, MI18: { pt05Acquired: true }, MI19: { evacuated: 12, leakIdentified: true }, MI20: { edda: 'passage' }, MI21: { declared: true, access: 'gate' }, MI22: { restitutionSigned: true, gardensStanding: ['a', 'b'], po01Acquired: true, te04Acquired: true }, MI23: { pact: 'signed' } };
const play = (missionId, options = {}, deployment = {}) => SORTIE_PILOTS[missionId](createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 31, campaignContext: { completed: done }, ...deployment }), options);

for (const missionId of ['MI21', 'MI22', 'MI23', 'MI24']) test(`${missionId} is finished by public commands with the seven walkers and both decisions`, () => {
  for (const walker of PLAYABLE_WALKERS) for (const choice of ['obey', 'defy']) { const s = play(missionId, { choice }, { walkerId: walker.id, difficulty: 'normal' }); assert.equal(s.status, 'won', `${walker.id} ${choice} ${s.outcome}`); }
});
test('MI21: only real footfalls and gunfire agitate the ground, and a saturated ground breaks an archive', () => {
  let last = null, still = 0; const quiet = play('MI21', { observe: g => { const hum = g.sortie.gauges.hum; still = last && Math.abs(g.player.x - last.x) < .001 ? still + 1 : 0; if (still > 60 && g.player.fireCooldown <= 0) assert.ok(hum <= last.hum); last = { hum, x: g.player.x }; } });
  assert.equal(quiet.campaign.gardensAlive, 3); assert.equal(quiet.campaign.automaton, 'stopped');
  const loud = play('MI21', { careful: false, beacons: false }); assert.equal(loud.status, 'won'); assert.ok(loud.campaign.gardensLost > 0); assert.notEqual(loud.campaign.access, 'gate');
});
test('MI22: a copy needs the written restitution unless it is taken without consent', () => {
  const signed = play('MI22'), taken = play('MI22', { choice: 'obey' });
  assert.ok(signed.sortie.jobs.restitution.completedAt <= signed.sortie.jobs['copy-1'].startedAt); assert.equal(signed.campaign.te04Acquired, true);
  assert.equal(taken.campaign.te04Acquired, false); assert.equal(taken.campaign.copiesWithoutConsent, 2);
});
test('MI22: six places are shared, and the orbit erases what was not saved', () => {
  let least = 6; play('MI22', { board: /^board-/, copy: /^copy-/, observe: g => { least = Math.min(least, freeSlots(g)); } }); assert.ok(least >= 0);
  const late = play('MI22', { maxFrames: 60 * 330, stopAt: g => g.sortie.clocks.order.expiredAt !== null, board: /^none/, copy: /^none/, fight: false, approach: () => 1300, });
  assert.ok(late.campaign.po01Acquired || late.campaign.memoriesLost.length === 4 || late.status === 'lost');
});
test('MI23: the bomb, the rope and the camera all run on the simulated clock', () => {
  const blast = play('MI23', { look: false }); assert.equal(blast.campaign.bombExploded, true); assert.equal(blast.sortie.parts['crate-2'].destroyed, true);
  const hanged = play('MI23', { choice: 'obey' }); assert.equal(hanged.campaign.prisoner, 'hanged');
  const cut = play('MI23', { choice: 'obey', camera: true }); assert.equal(cut.campaign.prisoner, 'spared'); assert.equal(cut.campaign.cellKilled, 0);
  assert.equal(play('MI23').campaign.prisoner, 'heard');
});
test('MI23: the talks never advance while an armed unit is near the table', () => {
  let before = 0; play('MI23', { observe: g => { const v = g.sortie.gauges.talks; if (v > before) assert.ok(g.enemies.every(e => e.dead || !e.active || Math.abs(e.x - 2900) > 890)); before = v; } });
});
test('MI24: reach, quality and witnesses are three separate results', () => {
  const full = play('MI24'), alone = play('MI24', { relays: /^open-relay-1/, boost: false, witnesses: false });
  assert.equal(full.campaign.quality, 'verifiable'); assert.ok(full.campaign.sent > alone.campaign.sent); assert.equal(full.campaign.witnessesOut + full.campaign.witnessesInside + full.campaign.witnessesLost, 10);
  const thin = play('MI24', {}, { campaignContext: { completed: {} } }); assert.equal(thin.campaign.quality, 'deniable'); assert.equal(thin.campaign.families.length, 0);
});
