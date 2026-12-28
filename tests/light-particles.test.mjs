import test from 'node:test';
import assert from 'node:assert/strict';
import { SUN_SOURCES, sunSlope, SHADOW_SIZE } from '../src/gpu-sun.mjs';
import { PARTICLE_SOURCES, FALL_COUNTS, SPRAY_MATTER, observeSpray } from '../src/gpu-particles.mjs';
import { CLIMATES } from '../src/atmosphere-model.mjs';
import { sceneLights } from '../src/scene-atmosphere.mjs';
import { hallLamps } from '../src/sortie-renderer.mjs';
import { createGame, updateGame } from '../src/simulation.mjs';

const walk = (s, seconds) => { for (let i = 0; i < seconds * 60; i++) updateGame(s, 1 / 60, { move: 1 }); };

test('every new pass is a complete WebGL2 program, and no GLSL reserved word is used as a name', () => {
  const texts = [...Object.values(SUN_SOURCES), ...Object.values(PARTICLE_SOURCES).flatMap(p => [p.vertex, p.fragment])];
  for (const text of texts) { assert.match(text, /^#version 300 es/); assert.match(text, /void main\s*\(\)/); assert.equal((text.match(/\{/g) || []).length, (text.match(/\}/g) || []).length); assert.doesNotMatch(text, /(float|vec\d) (cast|input|output|filter|sample|common|active)\b/); }
});

test('the sun of every world throws its shadow downwards, within the shadow map', () => {
  for (const climate of Object.values(CLIMATES)) { const [x, y] = sunSlope(climate.sun); assert.ok(y < -.8 && Math.abs(Math.hypot(x, y) - 1) < 1e-9); }
  assert.ok(SHADOW_SIZE[0] * 4 >= 1600 && SHADOW_SIZE[1] * 4 >= 900);
});

test('spray answers real steps only, stays bounded, ages out and writes nothing to the game', () => {
  const s = createGame({ missionId: 'MI01', walkerId: 'WK09', seed: 3 }); assert.deepEqual(observeSpray(s), []);
  let seen = 0, most = 0; for (let i = 0; i < 360; i++) { updateGame(s, 1 / 60, { move: 1 }); const before = JSON.stringify(s), list = observeSpray(s); assert.equal(JSON.stringify(s), before); seen = Math.max(seen, ...list.map(p => p.seed), 0); most = Math.max(most, list.length); for (const p of list) assert.ok(s.elapsed - p.at < 1.4); }
  assert.ok(seen > 3 && most <= 40); const n = observeSpray(s).length; assert.equal(observeSpray(s).length, n, 'one step, one spray');
  walk(s, 0); for (let i = 0; i < 200; i++) updateGame(s, 1 / 60, {}); assert.equal(observeSpray(s).length, 0);
});

test('every world has its ground matter and weather keeps a bounded number of instances', () => {
  assert.deepEqual(Object.keys(SPRAY_MATTER), Object.keys(CLIMATES)); for (const pair of Object.values(FALL_COUNTS)) assert.ok(pair.every(n => n >= 0 && n <= 1000));
});

test('dust is lit, it is not a lamp; the lamps drawn in a hall are', () => {
  const s = createGame({ missionId: 'MI01', walkerId: 'WK09', seed: 3 }), empty = sceneLights(s).length;
  s.particles.push({ x: 1, y: 1, life: .3, maxLife: .4, size: 3, type: 'dust' }); assert.equal(sceneLights(s).length, empty);
  s.particles.push({ x: 1, y: 1, life: .3, maxLife: .4, size: 3, type: 'blast' }); assert.equal(sceneLights(s).length, empty + 1);
  const hall = createGame({ missionId: 'MI29', walkerId: 'WK09', seed: 3 }), lamps = hallLamps(hall); assert.ok(lamps.length > 4); assert.ok(sceneLights(hall).length >= lamps.length); assert.equal(hallLamps(createGame({ missionId: 'MI19', walkerId: 'WK09', seed: 3 })).length, 0);
});
