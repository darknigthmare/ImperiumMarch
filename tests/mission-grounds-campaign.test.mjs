import test from 'node:test';
import assert from 'node:assert/strict';
import { serviceCampaignWalker, beginContract, finishContract, createCampaign, parseCampaign, serializeCampaign, beginCampaignMission, checkpointCampaign, finishCampaignMission } from '../src/campaign.mjs';
import { CONTRACTS } from '../src/contracts.mjs';
import { openVoyage, voyageWindow, contractStanding, buyStore, salvage, SEASONS } from '../src/voyage.mjs';
import { CONTRACT_PILOTS } from './helpers/contract-pilots.mjs';
import { GROUNDS } from '../src/mission-grounds.mjs';
import { SORTIE_PILOTS } from './helpers/sortie-pilots.mjs';
import { checkFacts } from './helpers/facts-check.mjs';

const PILOTS = { ...SORTIE_PILOTS };
for (let n = 1; n <= 14; n++) { const id = `MI${String(n).padStart(2, '0')}`; PILOTS[id] = (await import(`./helpers/${id.toLowerCase()}-driver.mjs`))[`pilot${id}`]; }

test('one walker plays the thirty-two missions and every contract on their dates, with crates and grounds, saved every ten seconds and read back after each', () => {
  let campaign = openVoyage(createCampaign()), seasons = 0; const take = result => { if (result.ok) campaign = result.campaign; };
  for (const missionId of Object.keys(PILOTS).sort()) {
    const started = beginCampaignMission(campaign, { missionId, walkerId: 'WK09', difficulty: 'story', seed: 1600, grounds: true }); assert.ok(started.ok, started.message); if (started.game.season) { assert.equal(SEASONS[started.game.season].planetId, started.game.planetId); seasons++; }
    let current = started.campaign;
    PILOTS[missionId](started.game, { choice: missionId === 'MI08' ? 'delay' : 'defy', observe: (s, frame) => { if (frame % 600 === 0 && s.status === 'playing') current = checkpointCampaign(current, s); } });
    assert.equal(started.game.status, 'won', `${missionId} : ${started.game.outcome}`);
    campaign = parseCampaign(serializeCampaign(finishCampaignMission(current, started.game).campaign));
    assert.equal('grounds' in campaign.completed[missionId], Boolean(GROUNDS[missionId]), missionId);
    for (const { id } of CONTRACTS.filter(c => !c.trial && !campaign.contracts[c.id] && contractStanding(campaign, c.id).state === 'open')) {
      const run = beginContract(campaign, { missionId: id, walkerId: 'WK09', difficulty: 'story', seed: 1600, grounds: true }); assert.ok(run.ok, run.message); CONTRACT_PILOTS[id](run.game, {});
      const filed = finishContract(campaign, run.game); assert.equal(filed.applied, true, `${id} : ${run.game.outcome} ${filed.message}`); campaign = parseCampaign(serializeCampaign(filed.campaign));
    }
    take(serviceCampaignWalker(campaign, 'WK09')); take(salvage(campaign)); if (campaign.resources.parts > 4) { take(buyStore(campaign, 'ammo')); take(buyStore(campaign, 'kit')); } campaign = parseCampaign(serializeCampaign(campaign));
  }
  assert.equal(voyageWindow(campaign), null); assert.equal(seasons, 16); assert.equal(Object.keys(campaign.contracts).length, 16); assert.ok(campaign.voyage.stops.length > 30);
  assert.ok(checkFacts(campaign).filter(fact => fact.id.includes('-terrain-')).length > 20);
});
