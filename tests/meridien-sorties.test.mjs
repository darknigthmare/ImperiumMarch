import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { sortieShotHits } from '../src/sorties/engine.mjs';
import { SORTIE_PILOTS } from './helpers/sortie-pilots.mjs';

const done = { MI23: { pact: 'signed', prisoner: 'heard' }, MI24: { reach: 'worlds' }, MI25: { hungry: ['Les Briques'], figuresPosted: true }, MI26: { dry: false }, MI27: { accordKept: true } };
const play = (missionId, options = {}, deployment = {}) => SORTIE_PILOTS[missionId](createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 31, campaignContext: { completed: done }, ...deployment }), options);

for (const missionId of ['MI25', 'MI26', 'MI27', 'MI28']) test(`${missionId} is finished by public commands with the seven walkers and both decisions`, () => {
  for (const walker of PLAYABLE_WALKERS) for (const choice of ['obey', 'defy']) { const s = play(missionId, { choice }, { walkerId: walker.id, difficulty: 'normal' }); assert.equal(s.status, 'won', `${walker.id} ${choice} ${s.outcome}`); }
});
test('MI25: the silo stops the walker’s own shots and lets the battery fire over it', () => {
  const s = createGame({ missionId: 'MI25', walkerId: 'WK09', campaignContext: { completed: done } }), silo = s.sortie.parts.silo;
  assert.equal(sortieShotHits(s, silo, { team: 'player' }), true); assert.equal(sortieShotHits(s, silo, { team: 'enemy' }), false);
});
test('MI25: two portions never feed three quarters, unless the figures are posted and halved', () => {
  for (const choice of ['obey', 'defy']) { const s = play('MI25', { choice }); assert.equal(s.campaign.fed.length, 2); assert.equal(s.campaign.hungry.length, 1); assert.equal(s.campaign.militiaKilled, 0); }
  const half = play('MI25', { half: true }); assert.equal(half.campaign.shared, true); assert.deepEqual(half.campaign.fed, []);
});
test('MI26: cutting a gun also stops its pump until it is moved to the civil network', () => {
  const kept = play('MI26'), dry = play('MI26', { pump: false });
  assert.ok(kept.campaign.water < 100 && !kept.campaign.dry); assert.equal(dry.campaign.dry, true); assert.equal(kept.campaign.po02Acquired, true);
  assert.equal(play('MI26', { choice: 'obey' }).campaign.po02Acquired, false);
});
test('MI27: an escort that stays away gets its people stoned; reading the circular leads the captain to trial', () => {
  const far = play('MI27', { near: false, calm: false, stopAt: g => g.sortie.flags.stones !== null }); assert.ok(far.campaign.garrisonLost >= 4);
  const read = play('MI27'); assert.equal(read.campaign.captain, 'trial'); assert.equal(read.campaign.garrisonOut + read.campaign.garrisonLost, 12);
});
test('MI28: each lever sends one wagon, and three wagons never serve five destinations', () => {
  for (const choice of ['obey', 'defy']) { const f = play('MI28', { choice }).campaign; assert.equal(f.sectorsFed.length + f.frontWagons + f.wagonsLost, 3); }
  const fair = play('MI28', { levers: [/^lever-(briques|coteau|ecluse)/] }).campaign; assert.equal(fair.sectorsWithout.length, 0); assert.equal(fair.frontWagons, 0);
});
