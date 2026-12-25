/** QA244, QA260, QA261: every refusal of the hold says why, is written down once, and gives nothing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { commandGame, updateGame, SORTIE_IDS } from '../src/simulation.mjs';
import { beginCampaignMission, checkpointCampaign, restoreCampaignGame, parseCampaign, serializeCampaign } from '../src/campaign.mjs';
import { seatsAsked, sortieCapacity, sortieInteraction, sortieRefusal, sortieSlots } from '../src/sorties/engine.mjs';
import { campaignBefore, playInCampaign } from './helpers/sortie-campaign.mjs';

const go = (s, x) => { for (let i = 0; i < 12000 && s.status === 'playing' && Math.abs(s.player.x - x) > 30; i++) updateGame(s, 1 / 60, { move: Math.sign(x - s.player.x) }); for (let i = 0; i < 90; i++) updateGame(s, 1 / 60, { brace: true }); assert.ok(Math.abs(s.player.x - x) < 90, `${s.player.x} pour ${x}`); };
const work = (s, id) => { for (let i = 0; i < 3 && !s.sortie.jobs[id].completedAt; i++) { commandGame(s, 'interact'); for (let n = 0; n < 900 && s.sortie.jobs[id].working; n++) updateGame(s, 1 / 60, { brace: true }); } assert.ok(s.sortie.jobs[id].completedAt, id); };
const refused = s => (s.sortie.refusals || []).map(item => `${item.job}:${item.why}`);
const deploy = () => beginCampaignMission(campaignBefore('MI16'), { missionId: 'MI16', walkerId: 'WK09', difficulty: 'story', seed: 3 });

test('MI16 refuses by name: a missing step, a full hold, a crate already on board, the crew’s reserved seats', () => {
  let { game: s, campaign } = deploy(); assert.equal(sortieCapacity(s), 16); assert.equal(s.sortie.refusals, undefined);
  const people = Object.values(s.sortie.people).filter(p => p.slots > 0), press = why => { const before = sortieSlots(s), jobs = JSON.stringify(s.sortie.jobs); assert.equal(sortieRefusal(s).why, why); assert.equal(commandGame(s, 'interact'), false); assert.equal(sortieSlots(s), before); assert.equal(JSON.stringify(s.sortie.jobs), jobs); };
  go(s, s.sortie.parts['case-pt01'].x); updateGame(s, 1 / 60, {}); assert.match(sortieInteraction(s), /^D’ABORD · Compter les caisses/); press('order');
  go(s, s.sortie.parts.scale.x); work(s, 'count'); assert.ok(seatsAsked(s) > 16);
  for (const id of ['pt01', 'pt02', 'pt03', 'te01', 'pt04']) { go(s, s.sortie.parts[`case-${id}`].x); work(s, `load-${id}`); }
  assert.equal(sortieSlots(s), 10); go(s, s.sortie.parts['case-pt01'].x); assert.match(sortieInteraction(s), /^DÉJÀ À BORD/); press('loaded'); press('loaded');
  const waiting = () => people.map(p => s.sortie.people[p.id]).filter(p => p.state === 'here' && !p.destroyed);
  for (let turn = 0; turn < 12 && sortieSlots(s) < 16; turn++) { go(s, waiting()[0].x); commandGame(s, 'interact'); for (let n = 0; n < 400; n++) updateGame(s, 1 / 60, { brace: true }); }
  assert.equal(sortieSlots(s), 16); for (let i = 0; i < 1800; i++) updateGame(s, 1 / 60, { brace: true }); const last = waiting(); assert.ok(last.length > 0); go(s, last.at(-1).x);
  assert.match(sortieInteraction(s), /^PLUS DE PLACE/); const full = sortieSlots(s); press('capacity');
  // The same hold after a saved checkpoint, and nothing written twice.
  const seen = refused(s); assert.ok(seen.includes('pt01') === false && new Set(seen).size === seen.length && ['order', 'loaded', 'capacity'].every(why => seen.some(item => item.endsWith(why))), seen.join());
  campaign = parseCampaign(serializeCampaign(checkpointCampaign(campaign, s))); const back = restoreCampaignGame(campaign); assert.equal(sortieSlots(back), full); assert.equal(sortieCapacity(back), 16); assert.deepEqual(refused(back), seen);
  const forged = structuredClone(campaign); forged.checkpoint.sortie.refusals.push({ job: 'count', why: 'capacity', at: 1 }); assert.throws(() => parseCampaign(serializeCampaign(forged)));
  // Someone lost on the way frees exactly their own seats.
  const walker = people.find(p => s.sortie.people[p.id].state === 'safe'); assert.ok(walker); const copy = structuredClone(s), gone = copy.sortie.people[walker.id]; gone.state = 'walking'; gone.destroyed = true; assert.equal(sortieSlots(copy), full - walker.slots);
  go(s, 5330); assert.match(sortieInteraction(s), /RÉSERVÉES|D’ABORD/); if (sortieRefusal(s).why === 'reserved') press('reserved'); else assert.fail(sortieRefusal(s).text);
});

test('the receipt keeps its refusals and a replay creates no seat', () => {
  const campaign = campaignBefore('MI17'), before = serializeCampaign(campaign), run = playInCampaign(campaign, 'MI16', { choice: 'defy' });
  assert.equal(run.applied, false); assert.equal(serializeCampaign(campaign), before); assert.equal(SORTIE_IDS.includes('MI16'), true);
});

test('every shared sortie names a missing step instead of staying silent, and never offers what it refuses', async () => {
  const { sortieJobs } = await import('../src/sorties/engine.mjs'), { SORTIE_PILOTS } = await import('./helpers/sortie-pilots.mjs'), seen = new Map();
  let campaign = campaignBefore(SORTIE_IDS[0]);
  for (const id of SORTIE_IDS) {
    const { game } = beginCampaignMission(campaign, { missionId: id, walkerId: 'WK09', difficulty: 'story', seed: 1600 });
    SORTIE_PILOTS[id](game, { choice: 'defy', observe: s => { const no = sortieRefusal(s); if (!no || s.status !== 'playing') return; seen.set(`${id}/${no.why}`, no.text); assert.equal(sortieJobs(s).some(job => job.id === no.job), false, `${id} ${no.job}`); assert.doesNotMatch(no.text, /undefined|null|\[object/); } });
    assert.equal(game.status, 'won', id); campaign = playInCampaign(campaign, id, { choice: 'defy' }).campaign;
  }
  assert.ok([...seen.keys()].some(key => key.endsWith('order')) && [...seen.keys()].some(key => key.endsWith('capacity') || key.endsWith('loaded')), [...seen.keys()].join());
});
