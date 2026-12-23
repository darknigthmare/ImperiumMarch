import test from 'node:test';
import assert from 'node:assert/strict';
import { atmosphereAt, lightningAt, skyMask, GraphicsGovernor, ResolutionGovernor, GRAPHICS_TIERS, CLIMATES } from '../src/atmosphere-model.mjs';
import { skyReference, GpuAtmosphere } from '../src/gpu-atmosphere.mjs';
import { sceneLights } from '../src/scene-atmosphere.mjs';
import { PLANET_LOTS, streamPlanet, streamingStatus } from '../src/streaming.mjs';
import { MISSIONS, CAMPAIGN_MISSIONS } from '../src/content.mjs';
import { createGame, updateGame } from '../src/simulation.mjs';

const missions = [...MISSIONS, ...CAMPAIGN_MISSIONS];

test('every playable mission has bounded, reproducible weather and streamed lots', () => {
  for (const { id: missionId, planetId } of missions) {
    assert.ok(PLANET_LOTS[planetId], planetId);
    for (let time = 0; time < 900; time += 7.3) {
      const a = atmosphereAt({ missionId, planetId, time });
      assert.deepEqual(a, atmosphereAt({ missionId, planetId, time }));
      for (const key of ['cover', 'rain', 'wet', 'fog', 'sunlight', 'lightning']) assert.ok(a[key] >= 0 && a[key] <= 1.5, `${missionId} ${key} ${a[key]}`);
      if (a.rain > 0) assert.ok(a.cover > .55, 'rain requires cloud');
    }
  }
  assert.equal(atmosphereAt({ missionId: 'x', planetId: 'PL99' }), null);
});

test('cloud travel follows mean wind and reduced motion freezes weather and lightning', () => {
  const at = (time, reducedMotion) => atmosphereAt({ missionId: 'MI08', planetId: 'PL02', time, reducedMotion });
  for (let t = 1; t < 200; t++) assert.ok(at(t).drift < at(t - 1).drift, 'west wind never reverses the clouds');
  assert.deepEqual(at(300, true), at(20, true));
  let flashes = 0, previous = 0;
  for (let t = 0; t < 600; t += .02) { const v = lightningAt(12, t); if (v > .5 && previous <= .5) flashes++; previous = v; }
  assert.ok(flashes > 3 && flashes <= 600 / 17 + 1, `${flashes} flashes in ten minutes`);
  assert.equal(atmosphereAt({ missionId: 'MI05', planetId: 'PL02', time: 60 }).lightning, 0);
});

test('sky segmentation stops at reliefs and absorbs detached specks', () => {
  const w = 24, h = 20, pixels = new Uint8ClampedArray(w * h * 4);
  const paint = (x, y, v) => pixels.fill(v, (y * w + x) * 4, (y * w + x) * 4 + 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) paint(x, y, y > 11 || (x > 9 && x < 13 && y > 5) ? 40 : 160 + y);
  paint(4, 4, 250); paint(5, 4, 250);
  const mask = skyMask(pixels, w, h, { threshold: 7, limit: .9 }), at = (x, y) => mask[y * w + x];
  assert.equal(at(0, 0), 255); assert.equal(at(20, 11), 255); assert.equal(at(4, 4), 255, 'star');
  assert.equal(at(11, 8), 0, 'chimney'); assert.equal(at(3, 14), 0, 'ground');
});

test('automatic quality ignores one hitch, steps down under load and never below 2D weather', () => {
  const g = new GraphicsGovernor(), run = (ms, n) => { for (let i = 0; i < n; i++) g.sample(ms); return g.tier; };
  assert.equal(run(16.7, 600), 'high');
  g.sample(1400); assert.equal(run(16.7, 200), 'high');
  assert.equal(run(30, 60), 'medium'); assert.equal(run(16.7, 600), 'medium');
  assert.equal(run(30, 600), 'low'); g.reset(); assert.equal(g.tier, 'high');
  assert.equal(run(900, 4), 'low', 'software rendering drops at once');
  assert.ok(GRAPHICS_TIERS[g.tier]);
});

test('light sources come from simulated shots and effects without changing the game', () => {
  const game = createGame({ missionId: 'op01', walkerId: 'WK01', difficulty: 'normal', assist: true });
  assert.deepEqual(sceneLights(game), []);
  for (let i = 0; i < 40; i++) updateGame(game, 1 / 60, { fire: true, aimX: game.player.x + 800, aimY: game.player.y });
  const before = structuredClone(game), lights = sceneLights(game);
  assert.ok(lights.length > 0); assert.ok(lights.flat().every(Number.isFinite)); assert.deepEqual(game, before);
  for (const climate of Object.values(CLIMATES)) {
    const light = { sunC: climate.sunColor, topC: climate.skyTop, groundC: climate.ground, sun2: [0, -1], sunlight: 1 };
    assert.ok(skyReference(light).every(v => v > .1 && v < 3));
  }
});

test('missing WebGL2 leaves the 2D renderer in charge', () => {
  assert.equal(new GpuAtmosphere({ getContext: () => null }).available, false);
  assert.equal(new GpuAtmosphere({ getContext: () => ({ getExtension: () => null }) }).available, false);
});

test('deployment releases other planets and a return trip loads them again', async () => {
  const requests = [], loadImage = async url => { requests.push(url); throw new Error('not decoded in this test'); };
  await streamPlanet('PL01', { loadImage }); await streamPlanet('PL02', { loadImage });
  assert.deepEqual(streamingStatus(), [...PLANET_LOTS.PL01, ...PLANET_LOTS.PL02].sort());
  await streamPlanet('PL02', { exclusive: true, loadImage });
  assert.deepEqual(streamingStatus(), [...PLANET_LOTS.PL02].sort());
  const count = requests.length; await streamPlanet('PL02', { loadImage }); assert.equal(requests.length, count);
  await streamPlanet('PL04', { exclusive: true, loadImage }); await streamPlanet('PL01', { exclusive: true, loadImage });
  assert.ok(requests.length > count); assert.ok(streamingStatus().includes('vesper')); assert.ok(!streamingStatus().includes('nacre'));
});

test('la netteté baisse par paliers, remonte au calme et n’oscille pas', () => {
  const g = new ResolutionGovernor(), run = (ms, seconds) => { for (let t = 0; t < seconds * 1000; t += ms) g.sample(ms); return g.scale; };
  assert.equal(run(16.7, 30), 1); assert.equal(run(33.3, 30), 1); g.reset(); assert.equal(run(60, 1.6), .85); assert.equal(run(60, 10), .55); // Never smaller.
  assert.equal(run(16.7, 11), .55); assert.equal(run(16.7, 3), .7); run(60, 2); assert.equal(g.scale, .55); assert.equal(run(16.7, 20), .55); assert.equal(run(16.7, 6), .7);
  g.sample(9000); assert.equal(g.scale, .7); g.reset(); assert.equal(g.scale, 1); for (let i = 0; i < 400; i++) g.sample(i % 40 ? 16.7 : 300); assert.equal(g.scale, 1); // A decoding hitch is not a slow machine.
});
