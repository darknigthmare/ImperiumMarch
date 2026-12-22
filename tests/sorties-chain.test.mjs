import test from 'node:test';
import assert from 'node:assert/strict';
import { SORTIE_IDS } from '../src/simulation.mjs';
import { shipLedger, seatsUsed, SHIP_SEATS } from '../src/sorties/ledger.mjs';
import { serializeCampaign, beginCampaignMission } from '../src/campaign.mjs';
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
