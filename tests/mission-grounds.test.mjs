import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, updateGame, commandGame } from '../src/simulation.mjs';
import { createCampaign, parseCampaign, serializeCampaign, beginCampaignMission, checkpointCampaign, beginContract, finishContract } from '../src/campaign.mjs';
import { GROUNDS, groundsBriefing, groundsReceipt, groundsStats, groundsFacts } from '../src/mission-grounds.mjs';
import { playableIntervals } from '../src/level-design.mjs';
import { groundLots } from '../src/streaming.mjs';
import { LIVING } from '../src/biotope.mjs';
import { MOTIONS } from '../src/painted-motions.mjs';
import { CONTRACT_PILOTS } from './helpers/contract-pilots.mjs';
import { checkFacts } from './helpers/facts-check.mjs';

const full = parseCampaign(readFileSync(new URL('./fixtures/campaign-v16-mi32.json', import.meta.url), 'utf8'));
const start = (missionId, options = {}) => createGame({ missionId, walkerId: 'WK09', difficulty: 'story', seed: 31, campaignContext: { completed: full.completed }, grounds: true, ...options });
const run = (s, seconds, input = {}) => { for (let i = 0; i < seconds * 60 && s.status === 'playing'; i++) updateGame(s, 1 / 60, input); return s; };
/** Puts the walker down somewhere else, feet included, as a pilot who walked there. */
function place(s, x) { const dx = x - s.player.x; s.player.x += dx; s.player.anchorX += dx; for (const foot of s.player.feet) for (const key of ['x', 'fromX', 'targetX']) foot[key] += dx; run(s, .2, { brace: true }); }

test('a ground is only there when asked for, and keeps clear of what the mission put down', () => {
  assert.ok(Object.keys(GROUNDS).length >= 40); for (const id of ['MI02', 'MI09', 'CT21']) assert.equal(GROUNDS[id], undefined);
  for (const [id, rule] of Object.entries(GROUNDS)) {
    assert.equal('engagement' in start(id, { grounds: false }), false, id);
    const g = start(id).engagement, taken = playableIntervals(id), clear = (x, half, what) => assert.ok(taken.every(([from, to]) => x + half <= from || x - half >= to), `${id} : ${what} à ${x}`);
    assert.equal(g.overlay, true); g.sites.forEach(o => clear(o.x, o.w / 2, o.id)); g.field?.mines.forEach(o => clear(o.x, 20, o.id)); g.nature?.creatures.forEach(o => clear(o.x, 8, o.type)); g.people.forEach(o => clear(o.x, 5, o.role));
    for (const { zone } of [...(g.soil?.decks || []), ...(g.soil?.patches || [])]) clear((zone[0] + zone[1]) / 2, (zone[1] - zone[0]) / 2, 'sol');
    assert.ok(/^MI(0\d|1[0-4])$/.test(id) ? rule.units.length === 0 : true, `${id} : pas d’adversaire ajouté avant les sorties communes`);
    for (const type of [...(g.nature?.creatures || []), ...g.rigs, ...rule.units].map(item => item.type)) assert.ok(LIVING[type]?.cell || MOTIONS.includes(type.toLowerCase()), `${id} ${type}`);
    assert.ok(groundsBriefing(id).length > 10, id); assert.ok(groundLots(id).length || !rule.rigs.length && (g.nature?.creatures || []).every(o => LIVING[o.type].cell), id);
  }
});
test('the ground never closes a mission, and its losses stay out of the mission tally', () => {
  const s = start('MI01'), before = createGame({ missionId: 'MI01', walkerId: 'WK09', difficulty: 'story', seed: 31 });
  assert.deepEqual(s.objectives.map(o => o.id), before.objectives.map(o => o.id)); assert.deepEqual(s.enemies.map(e => e.id), before.enemies.map(e => e.id));
  const beast = s.engagement.nature.creatures.find(a => a.type === 'FU02'); place(s, beast.x - 340);
  for (let i = 0; i < 900 && beast.alive; i++) updateGame(s, 1 / 60, { brace: true, fire: s.player.heat < 70, aimX: beast.x, aimY: beast.y });
  assert.ok(s.engagement.nature.harmed > 0); assert.equal(s.stats.collateral, 0); assert.equal(s.status, 'playing');
});
test('the mission speaks first; the ground offers its own work where nothing else is offered', () => {
  const s = start('MI03'), mine = s.engagement.field.mines[2]; place(s, mine.x - 90); mine.known = true; run(s, .3, { brace: true });
  assert.match(s.interaction, /^E · /); assert.equal(s.engagement.offered, true, 'a reminder of the mission gives way'); assert.ok(commandGame(s, 'interact')); run(s, 12, { brace: true });
  assert.equal(s.engagement.field.mines.filter(m => m.end === 'lifted').length, 1); assert.equal(groundsReceipt(s).lifted, 1);
  const m = start('MI03'); place(m, m.engagement.field.mines[0].x - 90); m.engagement.field.mines[0].known = true; run(m, .3, { brace: true });
  assert.match(m.interaction, /terminal/); assert.equal(m.engagement.offered, false, 'the terminal in reach keeps the key');
});
test('a running sortie with its ground is saved, read back and resumed; a forged ground is refused', () => {
  const begun = beginCampaignMission(createCampaign(), { missionId: 'MI01', walkerId: 'WK09', difficulty: 'story', seed: 4, grounds: true });
  run(begun.game, 8, { move: 1 }); const saved = checkpointCampaign(begun.campaign, begun.game), text = serializeCampaign(saved);
  assert.deepEqual(JSON.parse(serializeCampaign(parseCampaign(text))).checkpoint.engagement, JSON.parse(JSON.stringify(begun.game.engagement)));
  const forge = change => { const value = JSON.parse(text); change(value.checkpoint.engagement, value.checkpoint); return () => parseCampaign(JSON.stringify(value)); };
  for (const change of [g => { g.nature.creatures.pop(); }, g => { g.nature.creatures[0].type = 'FU24'; }, g => { g.nature.harmed = 3; }, g => { g.nature.notes.FU24 = 1; }, g => { g.nature.creatures[4].hp = 9999; }, g => { g.lost = -1; }, g => { g.overlay = false; }, g => { g.gift = 1; }, (g, s) => { delete s.engagement.nature; }, g => { g.noiseAt = 1e6; }, g => { g.people.push({ id: 'x', x: 1, hp: 50, alive: true }); }]) assert.throws(forge(change), /Sauvegarde invalide/, String(change));
  const dead = JSON.parse(JSON.stringify(begun.game)); const beast = dead.engagement.nature.creatures.find(a => a.type === 'FU02'); beast.alive = false; beast.hp = 0; dead.engagement.nature.harmed = 1;
  assert.throws(() => checkpointCampaign(checkpointCampaign(saved, dead), begun.game), /ranimée/);
  // A sortie begun before the grounds existed stays without them.
  const old = beginCampaignMission(createCampaign(), { missionId: 'MI01', walkerId: 'WK09', difficulty: 'story', seed: 4 }); assert.ok(parseCampaign(serializeCampaign(old.campaign))); const grafted = JSON.parse(JSON.stringify(old.game)); grafted.engagement = JSON.parse(JSON.stringify(begun.game.engagement)); grafted.elapsed = begun.game.elapsed;
  assert.throws(() => checkpointCampaign(old.campaign, grafted), /Sauvegarde invalide/);
});
test('contracts with a ground file it in their report, the journal reads it, and a forged report is refused', () => {
  let dossier = full;
  for (const id of Object.keys(GROUNDS).filter(id => id.startsWith('CT'))) {
    const started = beginContract(dossier, { missionId: id, walkerId: 'WK09', difficulty: 'story', seed: 31, grounds: true }); assert.ok(started.ok, id); CONTRACT_PILOTS[id](started.game, {});
    assert.equal(started.game.status, 'won', `${id} : ${started.game.outcome}`); const filed = finishContract(dossier, started.game); assert.ok(filed.applied && filed.receipt.grounds, id); dossier = parseCampaign(serializeCampaign(filed.campaign));
  }
  const facts = checkFacts(dossier); assert.ok(facts.some(fact => fact.id === 'CT12-terrain-mines-restantes' || fact.report === 'CT12')); assert.ok(facts.some(fact => /-terrain-especes$/.test(fact.id)));
  for (const change of [r => { r.lifted = 9; }, r => { r.noted = ['FU24']; }, r => { r.extra = 1; }, r => { r.rigs = []; }]) { const value = JSON.parse(serializeCampaign(dossier)); change(value.contracts.CT01.grounds); assert.throws(() => parseCampaign(JSON.stringify(value)), /Sauvegarde invalide/, String(change)); }
});
test('the report says in words what was noted, lifted, broken and lost', () => {
  const r = { noted: ['FU01'], harmed: 1, mines: 3, lifted: 2, blown: 0, decks: 1, broken: ['passerelle'], rigs: [], lost: 2, units: [] };
  assert.deepEqual(groundsStats(r).map(row => row[0]), ['ESPÈCES RELEVÉES', 'BÊTES PERDUES', 'MINES RETIRÉES', 'PLANCHER', 'PASSANTS PERDUS']);
  assert.deepEqual(groundsFacts('MI12', r).map(row => row[0]), ['especes', 'mines', 'mines-restantes', 'plancher-passerelle', 'passants']);
});
