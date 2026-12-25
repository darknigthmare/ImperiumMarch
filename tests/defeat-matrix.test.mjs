import test from 'node:test';
import assert from 'node:assert/strict';
import { commandGame, createGame, updateGame } from '../src/simulation.mjs';
import { beginCampaignMission, createCampaign, finishCampaignMission, parseCampaign, serializeCampaign } from '../src/campaign.mjs';
import { SORTIE_PILOTS } from './helpers/sortie-pilots.mjs';

const PILOTS = { ...SORTIE_PILOTS };
for (let n = 1; n <= 14; n++) { const id = `MI${String(n).padStart(2, '0')}`; PILOTS[id] = (await import(`./helpers/${id.toLowerCase()}-driver.mjs`))[`pilot${id}`]; }

test('QA15: the walker lost under each objective of the thirty-two missions stops the sortie, says so, and starts again clean', () => {
  let campaign = createCampaign(), tried = 0;
  for (const missionId of Object.keys(PILOTS).sort()) {
    const options = { missionId, walkerId: 'WK09', difficulty: 'story', seed: 1600 }, started = beginCampaignMission(campaign, options); assert.ok(started.ok, started.message);
    const fresh = JSON.stringify(started.game), under = new Map();
    PILOTS[missionId](started.game, { choice: missionId === 'MI08' ? 'delay' : 'defy', observe: s => { if (s.status !== 'playing' || s.decision.active) return; const goal = s.objectives.find(o => !o.complete); if (!goal) return; const seen = under.get(goal.id) || { frames: 0 }; seen.frames++; if (seen.frames === 1 || seen.frames === 45) seen.state = structuredClone(s); under.set(goal.id, seen); } });
    assert.equal(started.game.status, 'won', `${missionId} : ${started.game.outcome}`); assert.ok(under.size >= 2, missionId);
    for (const [id, { state }] of under) {
      const where = `${missionId} ${id}`; state.player.hull = 0; updateGame(state, 1 / 60, {}); assert.equal(state.status, 'lost', where); assert.match(state.outcome, /\S.{12,}/, where);
      const after = JSON.stringify(state); for (let i = 0; i < 30; i++) updateGame(state, 1 / 60, { move: 1, fire: true }); commandGame(state, 'interact'); commandGame(state, 'choice', 'obey'); assert.equal(JSON.stringify(state), after, `${where} : le temps continue`);
      const closed = finishCampaignMission(started.campaign, state), saved = parseCampaign(serializeCampaign(closed.campaign)); assert.equal(saved.completed[missionId], undefined, where); assert.deepEqual(saved.completed, campaign.completed, where); 
      const spent = state.campaign.fuelSpent || 0; assert.deepEqual(saved.resources, { ...started.campaign.resources, fuel: started.campaign.resources.fuel - spent }, where); // Fuel really poured into a pump does not come back (MI06).
      const again = beginCampaignMission(saved, { ...options, restart: true }); assert.ok(again.ok, `${where} : ${again.message}`); assert.equal(again.game.elapsed, 0, where); assert.equal(again.game.status, 'playing', where); if (!spent) assert.equal(JSON.stringify(again.game), fresh, `${where} : la reprise n’est pas neuve`); tried++;
    }
    campaign = parseCampaign(serializeCampaign(finishCampaignMission(started.campaign, started.game).campaign));
  }
  assert.ok(tried > 130, `${tried} défaites`);
});
test('QA15: the three operations lose the walker under each of their objectives, from prepared states', () => {
  const steps = { relays: s => s.relays.forEach(r => { r.destroyed = true; r.hp = 0; }), escort: s => { s.convoy.arrived = true; }, evidence: s => { s.evidence.collected = true; }, order: s => { s.decision.resolved = true; s.decision.choice = 'defy'; }, boss: s => s.enemies.forEach(e => { e.dead = true; }) }; let tried = 0;
  for (const missionId of ['OP01', 'OP02', 'OP03']) {
    const base = createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 5 }), fresh = JSON.stringify(base); updateGame(base, 1 / 60, {});
    for (;;) { const goal = base.objectives.find(o => !o.complete), s = structuredClone(base); s.player.hull = 0; updateGame(s, 1 / 60, {}); assert.equal(s.status, 'lost', `${missionId} ${goal.id}`); const after = JSON.stringify(s); updateGame(s, 1 / 60, { move: 1, fire: true }); commandGame(s, 'choice', 'obey'); assert.equal(JSON.stringify(s), after); tried++; if (goal.id === 'extract') break; steps[goal.id](base); updateGame(base, 1 / 60, {}); assert.notEqual(base.objectives.find(o => !o.complete).id, goal.id); }
    assert.equal(JSON.stringify(createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 5 })), fresh);
  }
  assert.ok(tried >= 11, `${tried}`);
});
