import { readFileSync } from 'node:fs';
import { SORTIE_IDS } from '../../src/simulation.mjs';
import { parseCampaign, serializeCampaign, beginCampaignMission, checkpointCampaign, finishCampaignMission } from '../../src/campaign.mjs';
import { SORTIE_PILOTS } from './sortie-pilots.mjs';

const raw = readFileSync(new URL('../fixtures/campaign-v14-mi14.json', import.meta.url), 'utf8');
/** The historic MI14 dossier, then every shared sortie played in order by public commands up to `until` (excluded). */
export function campaignBefore(until, { choice = 'defy', walkerId = 'WK09', observe = null, pilot = {} } = {}) {
  let campaign = parseCampaign(raw);
  for (const missionId of SORTIE_IDS) {
    if (missionId === until) break;
    campaign = playInCampaign(campaign, missionId, { choice, walkerId, observe, pilot: pilot[missionId] }).campaign;
  }
  return campaign;
}
/** Deploys, saves every five simulated seconds, finishes and reloads: exactly what the interface does. */
export function playInCampaign(campaign, missionId, { choice = 'defy', walkerId = 'WK09', difficulty = 'story', seed = 1600, observe = null, pilot = {} } = {}) {
  const started = beginCampaignMission(campaign, { missionId, walkerId, difficulty, seed });
  if (!started.ok) throw new Error(`${missionId} : ${started.reason || started.error}`);
  const { game } = started; let current = started.campaign;
  SORTIE_PILOTS[missionId](game, { choice, ...pilot, observe: (s, frame) => { observe?.(s, frame); if (frame % 300 === 0 && s.status === 'playing') current = checkpointCampaign(current, s); } });
  const result = finishCampaignMission(current, game);
  return { ...result, campaign: parseCampaign(serializeCampaign(result.campaign)), before: current, game };
}
