import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, updateGame } from '../src/simulation.mjs';
import { CONTRACTS } from '../src/contracts.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { parseCampaign, serializeCampaign, beginContract, finishContract, chassisOpen } from '../src/campaign.mjs';
import { sortieRules } from '../src/sorties/engine.mjs';
import { paintedNameKnown, paintedNameLot } from '../src/painted-cells.mjs';
import { sortieSpriteLots } from '../src/painted-sorties.mjs';
import { contractLots } from '../src/streaming.mjs';
import { Renderer } from '../src/renderer.mjs';
import { trialTilt, tiltAnchor } from '../src/trial-renderer.mjs';
import { WALL, holdAt } from '../src/sorties/ct21.mjs';
import { bedAt, waterLevel, QUAY } from '../src/sorties/ct24.mjs';
import { CONTRACT_PILOTS } from './helpers/contract-pilots.mjs';

const TRIALS = CONTRACTS.filter(c => c.trial), dossier = parseCampaign(readFileSync(new URL(`../${JSON.parse(readFileSync(new URL('../docs/validation/v025-historic-v16.json', import.meta.url), 'utf8')).fixtures[0].fixturePath}`, import.meta.url), 'utf8'));
const play = (id, options = {}, more = {}) => CONTRACT_PILOTS[id](createGame({ missionId: id, walkerId: TRIALS.find(c => c.id === id).walkerId, difficulty: 'normal', seed: 21, campaignContext: { completed: dossier.completed }, ...more }), options);

test('eight trials lend eight different machines, and a first success leaves the lent one aboard', () => {
  assert.deepEqual(TRIALS.map(c => c.id), ['CT17', 'CT18', 'CT19', 'CT20', 'CT21', 'CT22', 'CT23', 'CT24']);
  assert.equal(new Set(TRIALS.map(c => c.walkerId)).size, 8);
  for (const trial of TRIALS) {
    const started = beginContract(dossier, { missionId: trial.id, walkerId: 'WK01', difficulty: 'story', seed: 9 }); assert.equal(started.ok, true, started.message);
    assert.equal(started.game.walkerId, trial.walkerId); CONTRACT_PILOTS[trial.id](started.game, {});
    const filed = finishContract(started.campaign, started.game); assert.equal(filed.applied, true, filed.message);
    const saved = parseCampaign(serializeCampaign(filed.campaign)); assert.equal(chassisOpen(saved, trial.walkerId), true, trial.id);
    if (PLAYABLE_WALKERS.find(w => w.id === trial.walkerId).unlock === trial.id) assert.equal(chassisOpen(dossier, trial.walkerId), false, trial.id);
  }
});
test('every drawing of a trial exists and belongs to a lot that its planet loads', () => {
  for (const trial of TRIALS) for (const choice of ['obey', 'defy']) {
    const lots = contractLots(trial.planetId), names = new Set();
    play(trial.id, { choice, observe: g => { for (const part of sortieRules(trial.id).parts) for (const name of (typeof part.sprites === 'function' ? part.sprites(g) : part.sprites) || []) names.add(name); } });
    for (const name of names) {
      assert.ok(paintedNameKnown(name), `${trial.id} ${name}`);
      assert.ok(paintedNameLot(name) ? lots.includes(paintedNameLot(name)) : sortieSpriteLots(name).some(lot => lots.includes(`sortie-${lot}`)), `${trial.id}: ${name} is not loaded`);
    }
  }
});
test('CT17: a careless Chacal is seen, a patient one is not', () => {
  assert.equal(play('CT17').campaign.spotted, false); assert.equal(play('CT17', { careful: false }).campaign.spotted, true);
});
test('CT19: the long glass changes nothing on the road, the marks do', () => {
  const s = play('CT19', { choice: 'obey' }); assert.ok(s.campaign.columnLost > 0); const spared = play('CT19', { choice: 'defy' }); assert.equal(spared.campaign.columnLost, 0);
});
test('CT20: a hold that is never opened kills the people in it', () => {
  assert.equal(play('CT20').campaign.deadCount, 0); assert.ok(play('CT20', { vent: false }).campaign.deadCount > 0);
});
test('CT21: rushing costs falls, resting on firm holds does not, and the overhang is never a trap', () => {
  assert.ok(play('CT21').campaign.metresFallen < 30); assert.ok(play('CT21', { careful: false }).campaign.metresFallen > 60);
  for (let x = WALL.overhang[0] + 1; x < WALL.overhang[1]; x += 7) assert.notEqual(holdAt(x), 0);
});
test('CT22: a first shell aimed on the map alone goes long', () => {
  const blind = play('CT22', { correct: false }), learned = play('CT22'); assert.equal(learned.campaign.stationDestroyed, true); assert.equal(learned.campaign.homesHit, 0);
  assert.ok(!blind.campaign.stationDestroyed || blind.campaign.homesHit > 0 || blind.campaign.shells > learned.campaign.shells);
});
test('CT24: twelve places are not enough for the pumps and everyone in one trip, and the water stops below the quay', () => {
  assert.ok(play('CT24').campaign.upCount >= 9); assert.equal(play('CT24', { choice: 'defy' }).campaign.leftBelow, 0);
  assert.ok(waterLevel(1e4) < bedAt(QUAY.edge - 50)); assert.ok(waterLevel(1e4) > bedAt(QUAY.foot)); assert.equal(waterLevel(0), 0);
});
test('the wall of CT21 turns the picture, never the game, and the pointer follows it exactly', () => {
  const s = createGame({ missionId: 'CT21', walkerId: 'WK17', seed: 4 }), r = Object.assign(Object.create(Renderer.prototype), { cameraX: 300 });
  assert.equal(trialTilt(s), null); const before = JSON.stringify(s);
  s.player.x = 1500; const tilt = trialTilt(s); assert.equal(tilt.k, 1); assert.ok(Math.abs(tilt.angle + Math.PI / 2) < 1e-9);
  [tilt.sx, tilt.sy] = tiltAnchor(tilt, 300); r.tilt = tilt;
  const [ax, ay] = r.toScreen(1500, s.player.groundY), [, by] = r.toScreen(1600, s.player.groundY); assert.ok(by < ay - 90, 'ahead is up'); assert.ok(Math.abs(ax - tilt.sx) < 1e-9);
  for (const [x, y] of [[1500, 500], [1720, 610], [1290, 340]]) { const back = r.fromScreen(...r.toScreen(x, y)); assert.ok(Math.abs(back.x - x) < 1e-6 && Math.abs(back.y - y) < 1e-6); }
  s.player.x = JSON.parse(before).player.x; assert.equal(JSON.stringify(s), before); updateGame(s, 1 / 60, {});
});
