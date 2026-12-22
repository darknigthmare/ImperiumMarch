import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, updateGame, groundUnder, terrainAt } from '../src/simulation.mjs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { sortieFacts, sortieForcePresent, sortieSummary } from '../src/sorties/engine.mjs';
import { pilotMI15 } from './helpers/mi15-driver.mjs';

const SEATS = { 2: 4, 4: 6, 6: 8 };
const play = (options = {}, deployment = {}) => { const s = createGame({ missionId: 'MI15', walkerId: 'WK09', difficulty: 'story', seed: 15, ...deployment }); pilotMI15(s, options); return s; };

for (const walker of PLAYABLE_WALKERS) for (const choice of ['obey', 'defy']) test(`${walker.id} finishes MI15 by public commands after ${choice}`, () => {
  let most = 0;
  const s = play({ choice, observe: g => { most = Math.max(most, g.campaign.slotsUsed); } }, { walkerId: walker.id }), f = s.campaign;
  assert.equal(s.status, 'won'); assert.equal(f.slotsTotal, SEATS[walker.legs]); assert.ok(most <= f.slotsTotal);
  assert.equal(f.subjectsAboard + f.subjectsSafe + f.subjectsLost + f.subjectsLeft, 7); assert.equal(f.subjectsLost, 0);
  assert.equal(f.reportTransmitted, true); assert.equal(f.publicReleased, false); assert.equal(f.defected, false);
  if (choice === 'obey') { assert.equal(f.alineState, 'handed'); assert.equal(f.pt04Kept, false); assert.equal(s.sortie.alerts.delegation.triggeredAt, null); }
  else { assert.equal(f.alineState, 'aboard'); assert.equal(f.pt04Kept, true); assert.equal(f.delegationNeutralized, true); }
});
test('the same seed and commands give the same sortie', () => assert.deepEqual(play({ choice: 'defy' }), play({ choice: 'defy' })));
test('guards neither exist, move nor take damage before the end of their delay', () => {
  let checked = 0; const start = createGame({ missionId: 'MI15', seed: 15 }).enemies.map(e => e.x);
  play({ observe: g => {
    g.enemies.forEach((unit, i) => { if (!sortieForcePresent(g, unit)) { checked++; assert.equal(unit.x, start[i]); assert.equal(unit.hp, unit.maxHp); assert.equal(unit.active, false); } });
  } });
  assert.ok(checked > 1000);
});
test('a level that is not shut in time kills those still inside, and only them', () => {
  const s = createGame({ missionId: 'MI15', walkerId: 'WK09', difficulty: 'story', seed: 15 });
  pilotMI15(s, { stopAt: g => g.sortie.flags.purge !== null });
  for (let i = 0; i < 60 * 90 && s.status === 'playing' && s.sortie.clocks['gas-1'].expiredAt === null; i++) { s.player.hull = s.player.maxHull; updateGame(s, 1 / 60, {}); }
  assert.equal(s.campaign.levelsPurged, 1); assert.equal(s.sortie.people['c-1147'].destroyed, true); assert.equal(s.sortie.people['c-1152'].destroyed, true);
  assert.equal(s.sortie.people['c-1160'].destroyed, false); assert.equal(s.stats.collateral, 2);
  assert.ok(Math.abs(s.sortie.clocks['gas-1'].expiredAt - s.sortie.clocks['gas-1'].startedAt - 85) < .1);
});
test('a stored cassette survives its reader; a reader lost first gives nothing', () => {
  const kept = play({ choice: 'defy', stopAt: g => g.sortie.loads.schemas.at !== null });
  kept.sortie.parts.copier.hp = 0; kept.sortie.parts.copier.destroyed = true; assert.equal(sortieFacts(kept).pt04Kept, true);
  const none = play({ choice: 'defy', skip: ['schemas'] }); assert.equal(none.status, 'won'); assert.equal(none.campaign.pt04Copied, false); assert.equal(none.campaign.pt04Kept, false);
});
test('refusing to board or to listen is recorded as it happened', () => {
  const s = play({ choice: 'defy', skip: ['board-aline', 'testimony', 'number'] }), f = s.campaign;
  assert.equal(s.status, 'won'); assert.equal(f.alineState, 'left'); assert.equal(f.te02Recorded, false); assert.equal(f.te02Living, false); assert.equal(f.numbersRecorded, 0);
});
test('the raised floor carries feet, people, crates and fittings alike', () => {
  const s = createGame({ missionId: 'MI15' });
  assert.equal(groundUnder(s, 1800), terrainAt(1800, 'PL04') - 110); assert.equal(groundUnder(s, 500), terrainAt(500, 'PL04'));
  for (const body of [...Object.values(s.sortie.parts), ...Object.values(s.sortie.people)]) assert.ok(Math.abs(body.y + body.h / 2 - groundUnder(s, body.x)) < 1e-6, body.id);
  for (const crate of s.pickups) assert.ok(Math.abs(crate.y + 20 - groundUnder(s, crate.x)) < 1e-6);
  play({ observe: g => { for (const foot of g.player.feet) if (foot.contact) assert.ok(Math.abs(foot.y - groundUnder(g, foot.x)) < 1e-6); } });
});
test('the dashboard repeats the simulated clocks and seats', () => {
  const s = play({ stopAt: g => g.sortie.clocks['gas-1'].startedAt !== null }), v = sortieSummary(s);
  assert.equal(v.urgent, true); assert.match(v.lines.join(' '), /0 \/ 8 PLACES OCCUPÉES/); assert.match(v.lines.join(' '), /GAZ NIVEAU 1 8[45] S/);
});
