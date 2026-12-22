import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { SORTIE_PILOTS } from './helpers/sortie-pilots.mjs';
import { ENDINGS, dossierOf, endingAxes, endingId, epilogues } from '../src/sorties/endings.mjs';

const done = {
  MI06: { pumpsOnline: true, residentsLost: 0 }, MI09: { homesHabitable: 2 }, MI10: { waterRestored: true }, MI13: { pt03Acquired: true }, MI14: { coolerRepaired: true, workersLost: 0, mechanicsCooperating: true, strikePreserved: true },
  MI15: { te02Living: true }, MI16: { defected: true, proofsArrived: ['pt01', 'pt03', 'te01', 'po04'] }, MI17: { sheltered: [1, 2, 3, 4] }, MI18: { pt05Acquired: true, published: true }, MI20: { edda: 'passage' }, MI22: { po01Acquired: true, te04Acquired: true, gardensStanding: [1, 2] },
  MI23: { pact: 'signed' }, MI24: { witnessesLost: 0 }, MI26: { po02Acquired: true, dry: false }, MI27: { accordKept: true }, MI28: { sectorsFed: [1, 2], frontWagons: 1, battery: 'gone' }, MI29: { workersJoined: true, liftCrewed: true }, MI30: { po03Acquired: true, wall: 'copied', witnessesLost: 0 }, MI31: { holt: 'yielded' },
};
const play = (missionId, options = {}, deployment = {}) => SORTIE_PILOTS[missionId](createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 31, campaignContext: { completed: done }, ...deployment }), options);

for (const missionId of ['MI29', 'MI30', 'MI31', 'MI32']) test(`${missionId} is finished by public commands with the seven walkers and both decisions`, () => {
  for (const walker of PLAYABLE_WALKERS) for (const choice of ['obey', 'defy']) { const s = play(missionId, { choice }, { walkerId: walker.id, difficulty: 'normal' }); assert.equal(s.status, 'won', `${walker.id} ${choice} ${s.outcome}`); }
});
test('MI29: a shown room makes witnesses and allies; a destroyed one makes neither', () => {
  const shown = play('MI29').campaign, gone = play('MI29', { choice: 'obey' }).campaign;
  assert.equal(shown.delegatesShown, 6); assert.equal(shown.workersJoined, true); assert.equal(shown.liftCrewed, true);
  assert.equal(gone.chamber, 'destroyed'); assert.equal(gone.workersJoined, false); assert.equal(gone.liftCrewed, false);
});
test('MI29: the battery that left Méridien is met here, and nowhere else', () => {
  const met = completed => SORTIE_PILOTS.MI29(createGame({ missionId: 'MI29', walkerId: 'WK09', difficulty: 'story', seed: 4, campaignContext: { completed } })).sortie.alerts.gone.readyAt !== null;
  assert.equal(met(done), true); assert.equal(met({ ...done, MI28: { battery: 'destroyed' } }), false);
});
test('MI30: signatures without a living signatory are not PO03', () => {
  assert.equal(play('MI30').campaign.po03Acquired, true);
  const alone = play('MI30', { guides: false }).campaign; assert.equal(alone.ordersTaken, true); assert.equal(alone.po03Acquired, false); assert.equal(alone.ganState, 'counter');
});
test('MI31: Holt yields to a first group that arrives alive, never to the choice alone', () => {
  const early = play('MI31', { stopAt: g => g.sortie.jobs.gate.completedAt !== null }); assert.equal(early.campaign.holt === 'yielded', false);
  const held = play('MI31').campaign; assert.equal(held.holt, 'yielded'); assert.equal(held.peopleThrough, 15); assert.equal(play('MI31', { choice: 'obey' }).campaign.holt, 'captured');
});
test('MI32: the four endings are reached by what is done, with the same dossier or a poorer one', () => {
  assert.equal(play('MI32').campaign.ending, 'FI01');
  assert.equal(play('MI32', { stop: /^cut/ }).campaign.ending, 'FI02');
  assert.equal(play('MI32', { choice: 'obey' }).campaign.ending, 'FI03');
  assert.equal(play('MI32', { send: /^none/ }).campaign.ending, 'FI04');
  const thin = SORTIE_PILOTS.MI32(createGame({ missionId: 'MI32', walkerId: 'WK09', difficulty: 'story', seed: 2, campaignContext: { completed: {} } })); assert.equal(thin.campaign.ending, 'FI03');
});
test('MI32: the ramp empties the station over time, and only while it stands', () => {
  const quick = play('MI32').campaign, long = play('MI32', { wait: 4000 }).campaign;
  assert.ok(quick.evacuated > 0 && quick.evacuated < 4000); assert.equal(long.evacuated, 4000); assert.equal(long.left, 0);
});
test('no epilogue makes a dead person speak, work or arrive late', () => {
  const lost = dossierOf({ ...done, MI18: { oveAlive: false }, MI22: { ...done.MI22, bearersLost: ['sull'] }, MI25: { roster: { people: { jo: { destroyed: true } } } } });
  for (const id of Object.keys(ENDINGS)) { const text = epilogues(id, lost, { network: true }).map(e => e.text).join(' '); assert.doesNotMatch(text, /Ove (note|a |de )|Sull enseigne|Jo (a |l’a|préside)|demandé à Ove/, id); }
});
test('endings are a pure reading: seven places each, and a lost place is never described as standing', () => {
  const full = dossierOf(done), empty = dossierOf({}), last = { deposits: 3, nell: true, erased: false, network: true, evacuated: 900 };
  assert.equal(endingId(endingAxes(full, last)), 'FI01'); assert.equal(endingId(endingAxes(full, { ...last, deposits: 1 })), 'FI02'); assert.equal(endingId(endingAxes({ ...full, witnessesLost: 9 }, last)), 'FI02');
  for (const id of Object.keys(ENDINGS)) { const good = epilogues(id, full, last), bad = epilogues(id, empty, last); assert.equal(good.length, 7); assert.equal(new Set(good.map(e => e.place)).size, 7); for (let i = 0; i < 6; i++) assert.notEqual(good[i].text, bad[i].text); }
});
