import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, SORTIE_IDS } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { serializeCampaign, parseCampaign, beginCampaignMission, finishCampaignMission } from '../src/campaign.mjs';
import { seatsUsed } from '../src/sorties/ledger.mjs';
import { freeSlots } from '../src/sorties/engine.mjs';
import { pilotMI16 } from './helpers/mi16-driver.mjs';
import { campaignBefore, playInCampaign } from './helpers/sortie-campaign.mjs';

const all = { proofs: { pt01: true, pt02: true, pt03: true, te01: true, pt04: true }, guests: [{ id: 'aline', name: 'Aline Serrat', slots: 1 }] };
const play = (options = {}, deployment = {}) => { const s = createGame({ missionId: 'MI16', walkerId: 'WK09', difficulty: 'story', seed: 16, campaignContext: all, ...deployment }); return pilotMI16(s, options); };

for (const walker of PLAYABLE_WALKERS) test(`${walker.id} leaves the quay by public commands`, () => {
  const s = play({}, { walkerId: walker.id });
  assert.equal(s.status, 'won'); assert.equal(s.campaign.defected, true); assert.ok(s.campaign.slotsUsed <= 16); assert.equal(s.campaign.proofsArrived.length, 6);
});
test('sixteen seats cannot hold everything, and a called person holds the seat while walking', () => {
  let least = 16, walkingSeats = false;
  const s = play({ call: /^call-/, spares: /^none/, observe: g => { least = Math.min(least, freeSlots(g)); if (Object.values(g.sortie.people).some(p => p.state === 'walking')) walkingSeats = true; } });
  assert.equal(s.status, 'won'); assert.equal(walkingSeats, true); assert.ok(least >= 0); assert.ok(s.campaign.leftOnQuay.length > 0);
});
test('the cohort is absent until twelve seconds after the second listening', () => {
  let first = null;
  play({ observe: g => { const a = g.sortie.alerts.cohort; if (a.readyAt === null) assert.ok(g.enemies.every(e => !e.active && e.hp === e.maxHp)); else first ??= a.readyAt - a.triggeredAt; } });
  assert.ok(Math.abs(first - 12) < .05);
  const quiet = play({ listen: false, choice: 'obey' });
  assert.equal(quiet.status, 'won'); assert.equal(quiet.campaign.cohortTriggered, false); assert.equal(quiet.campaign.po04Certified, false); assert.equal(quiet.campaign.handedOver, true);
});
test('a charge reaching the ramp opens the hull, wounds the crew and costs a spare crate', () => {
  const s = play({ fight: false, spares: /^none/, stopAt: g => g.sortie.flags.breach !== null }, { walkerId: 'WK06' });
  assert.equal(s.sortie.gauges.hull, 40); pilotMI16(s, { spares: /^none/ });
  assert.equal(s.status, 'won'); assert.equal(s.campaign.breached, true); assert.equal(s.campaign.repairUsed, true); assert.equal(s.campaign.shuttleHull, 60); assert.equal(s.campaign.crewStates.kader, 'blessé');
});
test('proofs that were never found cannot be loaded', () => {
  const s = play({}, { campaignContext: { proofs: { pt01: false, pt02: false, pt03: false, te01: false, pt04: false }, guests: [] } });
  assert.deepEqual(s.campaign.proofsBoarded, ['po04']);
});
test('the break with the Empire is written in the dossier, and only by leaving', () => {
  const start = campaignBefore('MI16'), left = playInCampaign(start, 'MI16', { choice: 'defy' }).campaign, stayed = playInCampaign(start, 'MI16', { choice: 'obey' }).campaign;
  assert.equal(left.authority.defected, true); assert.equal(left.depots.sealed, true); assert.ok(left.ship.cargo.length > 0); assert.ok(seatsUsed(left.ship.cargo) <= 16);
  assert.equal(stayed.authority.defected, false); assert.equal(stayed.depots.sealed, false); assert.deepEqual(stayed.ship.cargo, []); assert.equal(stayed.resources.parts, start.resources.parts + 4);
  for (const edit of [c => { c.ship.cargo = []; }, c => { c.authority.defected = false; }, c => { c.crew.kader.state = 'mort'; }, c => { c.ship.cargo[0].slots = 1; }]) { const bad = structuredClone(left); edit(bad); assert.throws(() => serializeCampaign(bad), /Sauvegarde invalide/); }
});
test('a lost quay is recorded with its motive', () => {
  const { campaign, game } = beginCampaignMission(campaignBefore('MI16'), { missionId: 'MI16', walkerId: 'WK06', difficulty: 'story', seed: 9 });
  pilotMI16(game, { fight: false, skip: /^clause-1/, maxFrames: 60000 });
  assert.equal(game.status, 'lost');
  const failed = parseCampaign(serializeCampaign(finishCampaignMission(campaign, game).campaign));
  assert.ok(['overrun', 'walker-lost', 'shuttle-lost'].includes(failed.lastFailure.reason)); assert.equal(failed.completed.MI16, undefined);
});
assert.ok(SORTIE_IDS.includes('MI16'));
