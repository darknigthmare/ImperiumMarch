import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENE_MISSIONS, readingTime, scoutCamera, sequenceFor, shotCamera, tableau, weatherTime } from '../src/sequence.mjs';
import { atmosphereAt } from '../src/atmosphere-model.mjs';

const file = JSON.parse(readFileSync('tests/fixtures/campaign-v16-mi32.json', 'utf8'));

test('a scene shows the place exactly as the report left it', () => {
  for (const id of SCENE_MISSIONS) {
    const receipt = file.completed[id], before = structuredClone(receipt), state = tableau(id, receipt);
    for (const [name, was] of Object.entries(receipt.roster.people)) assert.deepEqual([state.sortie.people[name].x, state.sortie.people[name].state, state.sortie.people[name].destroyed], [was.x, was.state, was.destroyed]);
    for (const [name, was] of Object.entries(receipt.roster.parts)) assert.equal(state.sortie.parts[name].hp, was.hp);
    assert.deepEqual(state.enemies.map(e => e.dead), receipt.roster.forces.map(e => e.dead)); assert.equal(Object.keys(state.sortie.people).length, Object.keys(receipt.roster.people).length);
    assert.deepEqual(receipt, before);
  }
});
test('every line of a scene comes from the report, and every ending passes by its seven places', () => {
  for (const id of SCENE_MISSIONS) { const receipt = file.completed[id], shots = sequenceFor(receipt, file); assert.ok(shots.length >= 2); for (const shot of shots) { assert.ok(shot.text.length > 10 && shot.place, id); assert.ok(shot.seconds >= readingTime(shot.text)); } }
  const last = sequenceFor(file.completed.MI32, file); assert.equal(last.length, 10); assert.equal(new Set(last.slice(2, 9).map(s => s.place)).size, 7);
  assert.deepEqual(sequenceFor(file.completed.MI17, file), []); assert.deepEqual(sequenceFor(null), []);
});
test('a place without a report shows its land and nobody', () => {
  const shots = sequenceFor(file.completed.MI32, { completed: {}, contracts: {} });
  for (const shot of shots.slice(2, 9)) assert.deepEqual([Object.keys(shot.state.sortie.people), Object.keys(shot.state.sortie.parts), shot.state.enemies], [[], [], []]);
});
test('a kept place gets the brightest minute its sky has, a lost one the heaviest', () => {
  for (const [id, planetId] of [['CT03', 'PL02'], ['MI17', 'PL05'], ['MI25', 'PL07']]) assert.ok(atmosphereAt({ missionId: id, planetId, time: weatherTime(id, planetId, 'clear') }).sunlight >= atmosphereAt({ missionId: id, planetId, time: weatherTime(id, planetId, 'heavy') }).sunlight);
  const lost = structuredClone(file.completed.MI32); lost.sortieContext.services.nacre = false; assert.equal(sequenceFor(lost, file).find(s => s.place === 'Quai d’Aval').held, false);
});
test('the camera stays on the ground and stands still when motion is reduced', () => {
  for (const shot of sequenceFor(file.completed.MI32, file)) for (const t of [0, shot.seconds / 2, shot.seconds]) { const x = shotCamera(shot, t); assert.ok(x >= 0 && x <= shot.state.mission.length); assert.equal(shotCamera(shot, t, true), shotCamera(shot, 0, true)); }
  const { state } = sequenceFor(file.completed.MI16, file)[0]; assert.equal(scoutCamera(state, 0), 0); assert.ok(scoutCamera(state, 19) > 1000 && scoutCamera(state, 19) <= state.mission.length * .35 + 1); assert.equal(scoutCamera(state, 19, true), 0);
});
