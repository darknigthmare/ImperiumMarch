/**
 * QA27: every campaign mission finished by every chassis, through the public commands the pilots use.
 * node tools/test-all-chassis.mjs [--part 1/4] [--only MI05,WK12] [--out report.json]
 * A failure is a question, not a verdict: the pilot may be clumsy where a person would not be.
 */
import { writeFileSync } from 'node:fs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { createGame } from '../src/simulation.mjs';
import { beginCampaignMission, createCampaign, finishCampaignMission } from '../src/campaign.mjs';
import { SORTIE_PILOTS } from '../tests/helpers/sortie-pilots.mjs';

const arg = name => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? null : process.argv[i + 1]; };
const pilots = { ...SORTIE_PILOTS };
for (let n = 1; n <= 14; n++) { const id = `MI${String(n).padStart(2, '0')}`; pilots[id] = (await import(`../tests/helpers/${id.toLowerCase()}-driver.mjs`))[`pilot${id}`]; }
const [part, parts] = (arg('part') || '1/1').split('/').map(Number), only = arg('only')?.split(','), choiceOf = id => id === 'MI08' ? 'delay' : 'defy';
const chosen = PLAYABLE_WALKERS.filter((w, i) => i % parts === part - 1 && (!only || !only.some(x => x.startsWith('WK')) || only.includes(w.id)));
const results = []; let campaign = createCampaign();
for (const missionId of Object.keys(pilots).sort()) {
  const lead = beginCampaignMission(campaign, { missionId, walkerId: 'WK09', difficulty: 'story', seed: 1600 }), deployed = lead.game.campaign.context;
  if (!only || !only.some(x => x.startsWith('MI')) || only.includes(missionId)) for (const walker of chosen) {
    const row = { mission: missionId, walker: walker.id };
    try { const s = createGame({ missionId, walkerId: walker.id, difficulty: 'story', seed: 1600, campaignContext: structuredClone(deployed) }); pilots[missionId](s, { choice: choiceOf(missionId) }); Object.assign(row, { status: s.status, seconds: Math.round(s.elapsed), x: Math.round(s.player.x), hull: Math.round(s.player.hull), ...(s.status === 'won' ? {} : { open: s.objectives.filter(o => !o.complete).map(o => o.id), why: s.outcome || s.interaction }) }); } catch (error) { Object.assign(row, { status: 'error', why: error.message.slice(0, 300) }); }
    results.push(row); if (row.status !== 'won') console.log(JSON.stringify(row));
  }
  pilots[missionId](lead.game, { choice: choiceOf(missionId) }); campaign = finishCampaignMission(lead.campaign, lead.game).campaign;
}
const won = results.filter(r => r.status === 'won').length; console.log(`${won} / ${results.length} sorties finies`);
if (arg('out')) writeFileSync(arg('out'), `${JSON.stringify({ type: 'all-chassis-by-pilot', completed: won === results.length, date: new Date().toISOString().slice(0, 10), difficulty: 'story', results }, null, 1)}\n`);
process.exitCode = won === results.length ? 0 : 1;
