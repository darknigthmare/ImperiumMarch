import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createCampaign, parseCampaign, serializeCampaign, beginCampaignMission, checkpointCampaign, restoreCampaignGame, finishCampaignMission, nextCampaignMissionId, readCampaign, writeCampaign, CAMPAIGN_SAVE_KEY, CAMPAIGN_BACKUP_KEY, CAMPAIGN_SAVE_VERSION } from '../src/campaign.mjs';
import { pilotMI14 } from './helpers/mi14-driver.mjs';
import { pilotMI15 } from './helpers/mi15-driver.mjs';

const sources = [['campaign-v14-mi14.json', 'ee2ca11a729b122f76dfb71789916ede18542aaf791102c6169350431cd5ea63'], ['campaign-v14-mi14-repair.json', 'bcd27f251e7f308efcf741b5d32fae3d5eb4aff586391ae266d116ecf5f33850']];
const raw = sources.map(([name]) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')), old = raw.map(text => JSON.parse(text));
const clone = value => structuredClone(value);
const NEW_CREW = ['ilan', 'hela', 'kader', 'milo', 'jun'];
/** Removes exactly what v15 adds. */
function historical(save) {
  const value = clone(save);
  for (const key of ['ship', 'depots', 'journal', 'lastFailure', 'contracts']) delete value[key];
  for (const id of NEW_CREW) delete value.crew[id];
  for (const id of ['tess', 'sami']) { delete value.crew[id].alive; delete value.crew[id].state; }
  delete value.authority.defected; value.version = 14;
  return value;
}
const cache = new Map();
function playedMI15(options = {}, deployment = {}) {
  const key = JSON.stringify([options, deployment]);
  if (!cache.has(key)) {
    let { campaign, game } = beginCampaignMission(parseCampaign(raw[0]), { missionId: 'MI15', walkerId: 'WK09', difficulty: 'story', seed: 1520, ...deployment });
    pilotMI15(game, { ...options, observe: (s, frame) => { if (frame % 300 === 0 && s.status === 'playing') campaign = checkpointCampaign(campaign, s); } });
    const result = finishCampaignMission(campaign, game);
    assert.equal(result.applied, true, key);
    cache.set(key, { game, before: campaign, campaign: parseCampaign(serializeCampaign(result.campaign)), message: result.message });
  }
  return clone(cache.get(key));
}

test('the v14 fixtures are the immutable exports of the published 0.19 code', () => {
  assert.equal(CAMPAIGN_SAVE_VERSION, 16);
  sources.forEach(([name, hash], i) => { assert.equal(createHash('sha256').update(raw[i]).digest('hex'), hash, name); assert.equal(old[i].version, 14); });
  assert.equal(Object.keys(old[0].completed).length, 14); assert.equal(old[1].checkpoint.missionId, 'MI14');
  const attested = JSON.parse(readFileSync(new URL('../docs/validation/v020-historic-v14.json', import.meta.url), 'utf8'));
  assert.deepEqual(attested.fixtures.map(item => item.sha256), sources.map(([, hash]) => hash));
});
for (const [i, label] of ['a finished MI14', 'an MI14 repair in progress'].entries()) test(`v14 to v15 keeps every published value of ${label}`, () => {
  const migrated = parseCampaign(raw[i]);
  assert.equal(migrated.version, 16); assert.deepEqual(historical(migrated), old[i]);
  assert.deepEqual(migrated.ship, { places: 20, reserved: 4, cargo: [] }); assert.deepEqual(migrated.depots, { sealed: false });
  assert.deepEqual(migrated.journal, []); assert.equal(migrated.lastFailure, null); assert.equal(migrated.authority.defected, false);
  for (const id of NEW_CREW) assert.deepEqual(migrated.crew[id], { trust: 50, alive: true, state: 'indemne' });
  for (const [id, receipt] of Object.entries(old[i].completed)) assert.deepEqual(Object.keys(migrated.completed[id]), Object.keys(receipt));
  assert.equal(serializeCampaign(parseCampaign(raw[i])), serializeCampaign(migrated));
  assert.deepEqual(parseCampaign(serializeCampaign(migrated)), migrated);
  assert.equal(nextCampaignMissionId(migrated), i ? 'MI14' : 'MI15');
});
test('the interrupted v14 repair resumes, finishes and opens MI15', () => {
  const campaign = parseCampaign(raw[1]), game = restoreCampaignGame(campaign);
  assert.deepEqual(game, old[1].checkpoint);
  pilotMI14(game, { choice: 'defy' });
  const result = finishCampaignMission(campaign, game);
  assert.equal(result.applied, true); assert.equal(nextCampaignMissionId(result.campaign), 'MI15');
});
test('v14 refuses future fields and incoherent v15 values', () => {
  for (const edit of [s => { s.ship = {}; }, s => { s.depots = { sealed: false }; }, s => { s.lastFailure = null; }, s => { s.authority.defected = false; }, s => { s.crew.ilan = { trust: 50 }; }, s => { s.crew.tess.alive = true; }, s => { s.completed.MI15 = {}; }, s => { delete s.world.kharon.workshop; }]) {
    const bad = clone(old[0]); edit(bad); assert.throws(() => parseCampaign(JSON.stringify(bad)), /Sauvegarde invalide/);
  }
  for (const edit of [s => { s.authority.defected = true; }, s => { s.depots.sealed = true; }, s => { s.ship.free = 16; }, s => { s.ship.cargo.push({ id: 'pt01', kind: 'evidence', ref: 'PT01', slots: 2, since: 'MI04' }); }, s => { s.crew.ilan.alive = false; }, s => { s.journal.push('x'); }]) {
    const bad = parseCampaign(raw[0]); edit(bad); assert.throws(() => serializeCampaign(bad), /Sauvegarde invalide/);
  }
});
test('the first v15 write keeps the exact v14 text as backup, and an unknown version stays protected', () => {
  const values = new Map([[CAMPAIGN_SAVE_KEY, raw[0]]]), disk = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const read = readCampaign(disk); assert.equal(values.get(CAMPAIGN_SAVE_KEY), raw[0]);
  assert.equal(writeCampaign(disk, read.campaign).ok, true); assert.equal(values.get(CAMPAIGN_BACKUP_KEY), raw[0]);
  values.set(CAMPAIGN_SAVE_KEY, JSON.stringify({ ...read.campaign, version: 17 }));
  assert.equal(readCampaign(disk).blocked, true); assert.equal(writeCampaign(disk, read.campaign).ok, false);
});
test('MI15 is locked before MI14, then its report enters the dossier once', () => {
  assert.equal(beginCampaignMission(createCampaign(), { missionId: 'MI15' }).ok, false);
  const { campaign } = playedMI15(), start = parseCampaign(raw[0]);
  assert.equal(campaign.completed.MI15.alineState, 'aboard'); assert.equal(campaign.resources.parts, start.resources.parts + 4);
  assert.equal(campaign.authority.suspicion, start.authority.suspicion + 6); assert.equal(campaign.crew.ilan.trust, 52);
  for (const id of Object.keys(start.completed)) assert.deepEqual(campaign.completed[id], start.completed[id]);
  const replay = beginCampaignMission(campaign, { missionId: 'MI15', walkerId: 'WK01', seed: 3 }); assert.equal(replay.replay, true);
  assert.equal(finishCampaignMission(campaign, replay.game).applied, false);
});
test('a forged MI15 report or checkpoint is refused', () => {
  const { campaign, before } = playedMI15();
  const edits = [r => { r.subjectsLost = 0; r.subjectsAboard = 7; }, r => { r.roster.people['c-1147'].state = 'aboard'; }, r => { r.roster.jobs.schemas.completedAt = null; }, r => { r.roster.jobs.testimony.startedAt += 5; }, r => { r.partsGranted = 9; }, r => { r.sortieContext.pt03 = !r.sortieContext.pt03; }, r => { r.roster.alerts.purge.readyAt -= 3; }, r => { r.collateral++; }, r => { r.choice = 'obey'; }];
  for (const edit of edits) { const bad = clone(campaign); edit(bad.completed.MI15); bad.lastDebrief = clone(bad.completed.MI15); assert.throws(() => serializeCampaign(bad), /Sauvegarde invalide/, String(edit)); }
  const scenes = [s => { s.sortie.jobs['door-1'].completedAt = s.elapsed + 9; }, s => { s.sortie.people.aline.state = 'handed'; }, s => { s.sortie.parts.copier.x += 40; }, s => { s.campaign.te02Living = !s.campaign.te02Living; }, s => { s.sortie.flags.full = 4; s.sortie.extra = {}; }, s => { s.objectives[0].current = 0; }, s => { s.enemies[0].id = 'x'; }];
  for (const edit of scenes) { const bad = clone(before); edit(bad.checkpoint); assert.throws(() => serializeCampaign(bad), /Sauvegarde invalide/, String(edit)); }
});
test('a checkpoint cannot undo a dated fact of the running sortie', () => {
  const { before } = playedMI15();
  for (const edit of [s => { s.elapsed -= 40; }, s => { s.seed++; }, s => { s.sortie.flags.purge += .5; }]) {
    const forged = clone(before.checkpoint); edit(forged); assert.throws(() => checkpointCampaign(before, forged), /Sauvegarde invalide/);
  }
});
test('a lost MI15 stays lost, is recorded as a failure and only restarts explicitly', () => {
  let { campaign, game } = beginCampaignMission(parseCampaign(raw[0]), { missionId: 'MI15', walkerId: 'WK02', difficulty: 'veteran', seed: 7 });
  pilotMI15(game, { fight: false, stopAt: s => s.sortie.alerts.purge.readyAt !== null });
  pilotMI15(game, { fight: false, pick: () => null, approach: () => 3500, maxFrames: 60000 });
  assert.equal(game.status, 'lost');
  const result = finishCampaignMission(campaign, game); assert.equal(result.applied, false);
  assert.equal(result.campaign.lastFailure.missionId, 'MI15'); assert.equal(result.campaign.lastFailure.reason, 'walker-lost');
  assert.equal(result.campaign.resources.parts, campaign.resources.parts); assert.equal(result.campaign.completed.MI15, undefined);
  assert.equal(beginCampaignMission(result.campaign, { missionId: 'MI15', walkerId: 'WK09' }).ok, false);
  assert.equal(beginCampaignMission(result.campaign, { missionId: 'MI15', walkerId: 'WK09', restart: true }).ok, true);
});
