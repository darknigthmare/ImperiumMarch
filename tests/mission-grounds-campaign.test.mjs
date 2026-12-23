import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign, parseCampaign, serializeCampaign, beginCampaignMission, checkpointCampaign, finishCampaignMission } from '../src/campaign.mjs';
import { GROUNDS } from '../src/mission-grounds.mjs';
import { SORTIE_PILOTS } from './helpers/sortie-pilots.mjs';
import { checkFacts } from './helpers/facts-check.mjs';

const PILOTS = { ...SORTIE_PILOTS };
for (let n = 1; n <= 14; n++) { const id = `MI${String(n).padStart(2, '0')}`; PILOTS[id] = (await import(`./helpers/${id.toLowerCase()}-driver.mjs`))[`pilot${id}`]; }

test('one walker plays the thirty-two missions on their grounds, saved every ten seconds and read back after each', () => {
  let campaign = createCampaign();
  for (const missionId of Object.keys(PILOTS).sort()) {
    const started = beginCampaignMission(campaign, { missionId, walkerId: 'WK09', difficulty: 'story', seed: 1600, grounds: true }); assert.ok(started.ok, started.message);
    let current = started.campaign;
    PILOTS[missionId](started.game, { choice: missionId === 'MI08' ? 'delay' : 'defy', observe: (s, frame) => { if (frame % 600 === 0 && s.status === 'playing') current = checkpointCampaign(current, s); } });
    assert.equal(started.game.status, 'won', `${missionId} : ${started.game.outcome}`);
    campaign = parseCampaign(serializeCampaign(finishCampaignMission(current, started.game).campaign));
    assert.equal('grounds' in campaign.completed[missionId], Boolean(GROUNDS[missionId]), missionId);
  }
  assert.ok(checkFacts(campaign).filter(fact => fact.id.includes('-terrain-')).length > 20);
});
