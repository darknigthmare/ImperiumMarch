import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createGame, CONTRACT_IDS } from '../src/simulation.mjs';
import { CONTRACTS } from '../src/contracts.mjs';
import { CAMPAIGN_MISSIONS, PLAYABLE_WALKERS } from '../src/content.mjs';
import { createCampaign, parseCampaign, serializeCampaign, beginContract, finishContract, contractOpen, beginCampaignMission } from '../src/campaign.mjs';
import { sortieRules } from '../src/sorties/engine.mjs';
import { paintedNameKnown } from '../src/painted-cells.mjs';
import { renderContracts } from '../src/contract-ui.mjs';
import { checkFacts } from './helpers/facts-check.mjs';
import { CONTRACT_PILOTS } from './helpers/contract-pilots.mjs';

const attested = JSON.parse(readFileSync(new URL('../docs/validation/v024-historic-v15.json', import.meta.url), 'utf8'));
const raw = attested.fixtures.map(item => readFileSync(new URL(`../${item.fixturePath}`, import.meta.url), 'utf8'));
const attested24 = JSON.parse(readFileSync(new URL('../docs/validation/v025-historic-v16.json', import.meta.url), 'utf8')).fixtures[0], full = readFileSync(new URL(`../${attested24.fixturePath}`, import.meta.url), 'utf8');
const early = parseCampaign(raw[0]), dossier = parseCampaign(full); // Fifteen reports, then all thirty-two.
/** A player who does nothing but these jobs. */
const only = pattern => jobs => jobs.find(job => pattern.test(job.id))?.id;
const play = (missionId, options = {}, deployment = {}) => CONTRACT_PILOTS[missionId](createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 31, campaignContext: { completed: dossier.completed }, ...deployment }), options);

test('v15 to v16 adds an empty registry and changes nothing else', () => raw.forEach((text, i) => {
  assert.equal(createHash('sha256').update(text).digest('hex'), attested.fixtures[i].sha256);
  const old = JSON.parse(text), now = JSON.parse(JSON.stringify(parseCampaign(text)));
  assert.equal(old.version, 15); assert.equal(now.version, 16); assert.deepEqual(now.contracts, {});
  delete now.contracts; now.version = 15; assert.deepEqual(now, old);
  assert.throws(() => parseCampaign(JSON.stringify({ ...old, contracts: {} })), /futur/);
}));
test('the v16 dossier of 0.24 is read and written back unchanged', () => {
  assert.equal(createHash('sha256').update(full).digest('hex'), attested24.sha256); assert.equal(serializeCampaign(dossier), full); assert.equal(contractOpen(early, 'CT09'), false); assert.equal(contractOpen(dossier, 'CT16'), true);
});
test('every contract has its content, its requester, its opening report and known drawings', () => {
  assert.deepEqual(CONTRACTS.map(c => c.id), [...CONTRACT_IDS]);
  for (const c of CONTRACTS) {
    const rules = sortieRules(c.id), source = readFileSync(new URL(`../src/sorties/${c.id.toLowerCase()}.mjs`, import.meta.url), 'utf8');
    assert.ok(CAMPAIGN_MISSIONS.some(m => m.id === rules.after), c.id); assert.ok(c.requester.length > 3 && c.contract);
    for (const [, name] of source.matchAll(/'([a-z-]+\/[a-z-]+\/[a-z0-9-]+|(?:mi|pt|te)\d+(?:-\d)?)'/g)) assert.ok(paintedNameKnown(name), `${c.id} ${name}`);
  }
});
for (const id of CONTRACT_IDS) test(`${id} is finished by public commands with every walker and both decisions, and files a valid receipt once`, () => {
  const loan = CONTRACTS.find(c => c.id === id).walkerId; // A trial is only ever walked in the machine it lends.
  for (const walker of PLAYABLE_WALKERS.filter(w => !loan || w.id === loan)) for (const choice of ['obey', 'defy']) { const s = play(id, { choice }, { walkerId: walker.id, difficulty: 'normal' }); assert.equal(s.status, 'won', `${walker.id} ${choice} ${s.outcome}`); }
  for (const choice of ['obey', 'defy']) {
    const started = beginContract(dossier, { missionId: id, walkerId: 'WK09', difficulty: 'story', seed: 9 }); assert.equal(started.ok, true, started.message);
    CONTRACT_PILOTS[id](started.game, { choice });
    const filed = finishContract(started.campaign, started.game); assert.equal(filed.applied, true, filed.message);
    const saved = parseCampaign(serializeCampaign(filed.campaign)); assert.equal(saved.contracts[id].choice, choice); checkFacts(saved);
    assert.deepEqual(saved.completed, dossier.completed); assert.equal(saved.resources.parts, dossier.resources.parts + filed.receipt.partsGranted);
    const again = finishContract(saved, started.game); assert.equal(again.applied, false); assert.deepEqual(again.campaign, saved);
    const html = renderContracts(saved); assert.match(html, /REMPLI/); assert.doesNotMatch(html, /undefined|NaN|\[object/);
  }
});
test('a contract waits for its report, and never touches the running mission', () => {
  const fresh = createCampaign();
  for (const id of CONTRACT_IDS) { assert.equal(contractOpen(fresh, id), false); assert.equal(beginContract(fresh, { missionId: id }).ok, false); }
  const running = beginCampaignMission(early, { missionId: 'MI16', walkerId: 'WK09', difficulty: 'story' }).campaign, started = beginContract(running, { missionId: 'CT01', walkerId: 'WK09', difficulty: 'story' });
  CONTRACT_PILOTS.CT01(started.game, {}); const filed = finishContract(running, started.game).campaign;
  assert.deepEqual(filed.checkpoint, running.checkpoint); assert.equal(filed.activeMissionId, 'MI16');
});
test('a forged contract is refused', () => {
  const started = beginContract(dossier, { missionId: 'CT01', walkerId: 'WK09', difficulty: 'story', seed: 9 }); CONTRACT_PILOTS.CT01(started.game, {});
  const saved = JSON.parse(serializeCampaign(finishContract(dossier, started.game).campaign));
  const forge = change => { const next = structuredClone(saved); change(next); return () => parseCampaign(JSON.stringify(next)); };
  assert.throws(forge(c => { c.contracts.CT01.floors = 11; })); assert.throws(forge(c => { c.contracts.CT01.minersOut = 1; })); assert.throws(forge(c => { c.contracts.CT99 = c.contracts.CT01; }));
  assert.throws(forge(c => { c.resources.parts = 999; }));
});
test('CT01: an unshored roof falls on whoever is still inside', () => {
  const s = play('CT01', { choice: 'obey', maxFrames: 60 * 200, pick: only(/^(talk|decision|pull)/), approach: g => 1900 });
  assert.equal(s.sortie.people.beck.destroyed, true); assert.equal(s.campaign.galleryShored, false);
});
test('CT02: a wrong seal calls the guards, and filters are never created', () => {
  const guess = play('CT02', { guess: true }), read = play('CT02', { cabin: false });
  assert.equal(guess.campaign.wrongWagon, true); assert.ok(guess.sortie.alerts.guards.triggeredAt < guess.sortie.jobs['open-c'].completedAt); assert.equal(read.campaign.wrongWagon, false);
  assert.ok(read.campaign.filtersClinic + read.campaign.filtersDormitories <= 12); assert.ok(guess.campaign.filtersClinic + guess.campaign.filtersDormitories <= 15);
});
test('CT03: the light leads one group at a time, the bell calls everyone and brings a second raid', () => {
  const light = play('CT03', { choice: 'obey' }), bell = play('CT03');
  assert.equal(new Set(Object.values(light.sortie.people).map(p => p.departedAt)).size, 3); assert.equal(light.sortie.alerts.second.triggeredAt, null);
  assert.equal(new Set(Object.values(bell.sortie.people).map(p => p.departedAt)).size, 1); assert.notEqual(bell.sortie.alerts.second.triggeredAt, null);
});
test('CT04: the hold is silent until someone listens', () => {
  const deaf = play('CT04', { choice: 'obey', listen: false, bargain: false }); assert.equal(deaf.status, 'won'); assert.equal(deaf.campaign.hiddenHeard, false); assert.equal(deaf.campaign.hiddenLost, 5);
  const heard = play('CT04'); assert.equal(heard.campaign.hiddenSaved, 5); assert.equal(heard.campaign.engineState, 'marked');
});
test('CT05: gunfire stops the herd, the horn spares the hunters', () => {
  const horn = play('CT05', { choice: 'obey' }); assert.equal(horn.campaign.hunters, 'calmed'); assert.ok(horn.enemies.filter(e => e.type === 'fauna').every(e => !e.dead));
  const guns = play('CT05', { choice: 'obey', horn: false }); assert.equal(guns.campaign.hunters, 'killed'); assert.ok(horn.campaign.harvestKept === false);
});
test('CT06: the works start on time, and what is still inside is lost', () => {
  const s = play('CT06', { maxFrames: 60 * 240, pick: only(/^(notice|decision|letters)/), approach: () => 1700 });
  assert.equal(s.campaign.houseStands, false); assert.equal(s.campaign.saved, 1); assert.equal(s.campaign.passageMap, false);
});
test('CT07: without the cold the gallery kills, and a stopped line repairs sooner', () => {
  const s = play('CT07', { maxFrames: 60 * 120, pick: only(/^read/), approach: () => 1200 }); assert.equal(s.campaign.crewLost, 6);
  assert.ok(play('CT07').elapsed < play('CT07', { choice: 'obey' }).elapsed);
});
test('CT08: without a wedge the machine reaches the smelter', () => {
  const s = play('CT08', { pick: only(/^(talk|wreck|report)/), approach: () => 1700 });
  assert.equal(s.campaign.machineSaved, false); assert.equal(s.sortie.parts.machine.destroyed, true); assert.equal(s.status, 'won');
});
test('CT09: the cold takes the three under the sled when nobody digs', () => {
  const s = play('CT09', { maxFrames: 60 * 220, pick: only(/^(read|decision)/), approach: () => 1300, fight: false }); assert.equal(s.sortie.clocks.cold.expiredAt !== null, true); assert.equal(s.campaign.peopleLost, 3);
  assert.equal(play('CT09', { choice: 'obey' }).campaign.beaconDark, true);
});
test('CT10: an iced bridge falls under the whole column, holds one vehicle at a time', () => {
  const fall = play('CT10', { choice: 'obey', ice: false, wedge: false }); assert.equal(fall.campaign.bridgeStanding, false); assert.ok(fall.campaign.vehiclesAcross < 3);
  const slow = play('CT10', { ice: false, wedge: false }); assert.equal(slow.campaign.vehiclesAcross, 3); assert.equal(slow.campaign.bridgeStanding, true);
});
test('CT11: removing the masts in a row splits the voices', () => {
  assert.ok(play('CT11', { choice: 'obey', careful: false }).campaign.voicesKept < 3); assert.equal(play('CT11', { choice: 'obey' }).campaign.voicesKept, 3);
});
test('CT12: listening to the families stops the shooting without a death, and the threshold remembers', () => {
  const heard = play('CT12'); assert.equal(heard.campaign.familiesKilled, 0); assert.equal(heard.campaign.namesHeard, true); assert.equal(heard.campaign.captivesOut, 4); assert.equal(heard.campaign.trespass, false);
  const rough = play('CT12', { polite: false, listen: false }); assert.equal(rough.campaign.trespass, true); assert.equal(rough.campaign.familiesKilled, 3);
});
test('CT13: a common rule needs both delegates, an imposed one needs neither', () => {
  const shared = play('CT13'); assert.equal(shared.campaign.rule, 'shared'); assert.equal(shared.campaign.delegatesSeated, 2);
  const meter = play('CT13', { choice: 'obey' }); assert.equal(meter.campaign.rule, 'imposed'); assert.ok(meter.elapsed < shared.elapsed);
});
test('CT14: six legs trample the seed that two legs spare', () => {
  assert.equal(play('CT14', {}, { walkerId: 'WK01' }).campaign.seedsKept, 3); assert.ok(play('CT14', {}, { walkerId: 'WK10' }).campaign.seedsKept < 3);
});
test('CT15: the armoured workshop stays open, the emptied one does not', () => {
  assert.equal(play('CT15').campaign.workshopOpen, true); const shut = play('CT15', { choice: 'obey' }); assert.equal(shut.campaign.workshopOpen, false); assert.equal(shut.campaign.latheSaved, true);
});
test('CT16: the purge burns what is still on the shelves', () => {
  const s = play('CT16', { pick: only(/^(gate|decision|copy|report)/) }); assert.equal(s.campaign.purgeHalted, false); assert.ok(s.campaign.homesProven < 687);
  assert.equal(play('CT16').campaign.homesProven, 687);
});
