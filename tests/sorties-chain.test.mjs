import test from 'node:test';
import assert from 'node:assert/strict';
import { SORTIE_IDS } from '../src/simulation.mjs';
import { shipLedger, seatsUsed, SHIP_SEATS } from '../src/sorties/ledger.mjs';
import { serializeCampaign, beginCampaignMission } from '../src/campaign.mjs';
import { sortieRules } from '../src/sorties/engine.mjs';
import { CROSSED, LOST, namesOf } from '../src/sorties/kit.mjs';
import { checkFacts } from './helpers/facts-check.mjs';
import { campaignBefore, playInCampaign } from './helpers/sortie-campaign.mjs';

const clone = value => structuredClone(value);
for (const choice of ['obey', 'defy']) test(`the shared sorties chain from the historic dossier (${choice})`, () => {
  let campaign = campaignBefore(SORTIE_IDS[0]);
  for (const missionId of SORTIE_IDS) {
    const earlier = JSON.stringify(campaign.completed), result = playInCampaign(campaign, missionId, { choice });
    assert.equal(result.game.status, 'won', `${missionId} : ${result.game.status}`); assert.equal(result.applied, true);
    const { [missionId]: receipt, ...rest } = result.campaign.completed;
    assert.equal(JSON.stringify(rest), earlier, `${missionId} rewrote an earlier report`);
    const ledger = shipLedger(result.campaign.completed, SORTIE_IDS);
    assert.deepEqual(result.campaign.ship.cargo, ledger.cargo); assert.ok(seatsUsed(ledger.cargo) <= SHIP_SEATS);
    for (const edit of [r => { r.peopleLost++; }, r => { r.partsGranted++; }, r => { r.reportTransmitted = false; }, r => { const job = Object.values(r.roster.jobs).find(item => item.completedAt > item.startedAt); job.completedAt = job.startedAt; }, r => { r.surplus = 1; }]) {
      const bad = clone(result.campaign); edit(bad.completed[missionId]); bad.lastDebrief = clone(bad.completed[missionId]); assert.throws(() => serializeCampaign(bad), /Sauvegarde invalide/, missionId);
    }
    const replay = beginCampaignMission(result.campaign, { missionId, walkerId: 'WK01', seed: 3 }); assert.equal(replay.replay, true);
    checkFacts(result.campaign); campaign = result.campaign;
  }
});
test('QA257 QA256: from the historic dossier, one road leads to each of the four endings (roads)', () => {
  const eve = campaignBefore('MI32'), seen = {};
  for (const [id, choice, pilot] of [['FI01', 'defy', {}], ['FI02', 'defy', { send: /^send-kharon/ }], ['FI03', 'obey', {}], ['FI04', 'defy', { send: /^never/ }]]) {
    const { campaign, applied } = playInCampaign(eve, 'MI32', { choice, pilot }), receipt = campaign.completed.MI32; assert.equal(applied, true); assert.equal(receipt.ending, id);
    const { places, title, cost } = sortieRules('MI32').ui.closing(receipt); assert.equal(places.length, 7); for (const { place, text } of places) { assert.ok(!Object.values(seen).flat().includes(`${place} ${text}`)); (seen[id] ||= []).push(`${place} ${text}`); }
    if (id === 'FI04') { assert.equal(title, 'Ceux qui ont traversé'); assert.match(cost, /Le programme continue ailleurs.*dans la soute/); assert.equal(receipt.depositaries.length, 0); const saved = namesOf(campaign.completed, SORTIE_IDS, CROSSED), lost = namesOf(campaign.completed, SORTIE_IDS, LOST); assert.ok(saved.includes('Nadim Noor, seize ans') && saved.includes('Tava, porteuse'), saved.join()); assert.ok(saved.every(name => !lost.includes(name))); }
  }
  assert.equal(Object.values(seen).flat().length, 28);
});
