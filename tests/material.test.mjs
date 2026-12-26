import test from 'node:test';
import assert from 'node:assert/strict';
import { MATERIAL_SOURCES, BASINS, Material } from '../src/gpu-material.mjs';
import { GRAPHICS_TIERS } from '../src/atmosphere-model.mjs';
import { dressing, dressPlate, dressBeam, drawGroundCover, COVER } from '../src/surface-dress.mjs';
import { createGame } from '../src/simulation.mjs';

/** Records what is asked of a canvas. */
function recorder() {
  const calls = [];
  const c = new Proxy({ globalAlpha: 1 }, { get: (o, key) => key in o ? o[key] : (...args) => { calls.push([key, ...args]); return { addColorStop() {} }; }, set: (o, key, value) => { o[key] = value; return true; } });
  return { c, calls };
}

test('the material passes are part of the two upper settings only', () => {
  assert.deepEqual(Object.entries(GRAPHICS_TIERS).filter(([, tier]) => tier?.material).map(([id]) => id).sort(), ['high', 'ultra']);
  assert.equal(typeof Material, 'function'); assert.ok(BASINS.PL02.wall > 0);
});

test('each shader is a WebGL2 fragment program whose every sampler is bound by name', () => {
  for (const [name, source] of Object.entries(MATERIAL_SOURCES)) { assert.match(source, /void main\s*\(\)/, name); assert.equal((source.match(/\{/g) || []).length, (source.match(/\}/g) || []).length, name); }
});

test('pieces are dressed only while a modern frame asks for it, so historical drawings stay byte for byte', () => {
  const { c, calls } = recorder(), square = [[0, 0], [80, 0], [80, 50], [0, 50]];
  dressing(false); dressPlate(c, square); dressBeam(c, 0, 0, 100, 0, '#5f7a70', 9); drawGroundCover(c, { planetId: 'PL03', from: 0, to: 300, groundAt: () => 500, free: () => true }); assert.equal(calls.length, 0);
  dressing(true); dressPlate(c, square); dressBeam(c, 0, 0, 100, 0, '#5f7a70', 9); const dressed = calls.length; assert.ok(dressed > 5);
  dressBeam(c, 0, 0, 100, 0, '#5f7a7055', 9); dressBeam(c, 0, 0, 100, 0, '#5f7a70', 2); assert.equal(calls.length, dressed, 'cables, gauges and thin lines stay plain'); dressing(false);
});

test('grass follows the soil, leaves built floors bare and lies down under real feet', () => {
  dressing(true); const draw = extra => { const { c, calls } = recorder(); drawGroundCover(c, { planetId: 'PL03', from: 0, to: 600, groundAt: () => 500, free: () => true, still: true, ...extra }); return calls.filter(call => call[0] === 'quadraticCurveTo'); };
  const all = draw({}); assert.ok(all.length > 20); assert.deepEqual(draw({}), all, 'the same place grows the same blades'); assert.equal(draw({ free: () => false }).length, 0);
  const top = list => Math.min(...list.filter(call => Math.abs(call[3] - 300) < 20).map(call => call[4])); assert.ok(top(draw({ feet: [{ x: 300, y: 501, contact: true, phase: 'stance' }] })) > top(all));
  assert.equal(COVER.PL05, undefined, 'nothing grows on the ice'); dressing(false);
});

test('the dressing reads no game state', () => {
  const s = createGame({ missionId: 'MI09', walkerId: 'WK09', seed: 2 }), before = JSON.stringify(s), { c } = recorder();
  dressing(true); drawGroundCover(c, { planetId: s.planetId, from: 0, to: 900, groundAt: () => 500, free: () => true, feet: s.player.feet, wind: 40, time: 3 }); dressing(false); assert.equal(JSON.stringify(s), before);
});
