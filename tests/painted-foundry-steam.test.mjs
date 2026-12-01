import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { drawPaintedFoundrySteam, loadPaintedFoundrySteam } from '../src/painted-foundry-steam.mjs';
import { drawFoundrySite } from '../src/foundry-renderer.mjs';
import { createGame, foundrySurfaceAt } from '../src/simulation.mjs';

test('MI13 steam image matches its manifest and recovers after an invalid image', async () => {
  assert.equal(drawPaintedFoundrySteam({}, 'jet', 0, 0), false);
  assert.equal(await loadPaintedFoundrySteam({ loadImage: () => ({ width: 1, height: 1 }) }), false);
  const atlas = { width: 1536, height: 1024 };
  const manifest = JSON.parse(readFileSync(new URL('../assets/painted/foundry-steam/manifest.json', import.meta.url)));
  const loaded = await loadPaintedFoundrySteam({ loadImage: url => {
    const png = readFileSync(new URL(url));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], manifest.files[0].dimensions);
    assert.equal(createHash('sha256').update(png).digest('hex'), manifest.files[0].sha256);
    return atlas;
  } });
  assert.equal(loaded, true);

  const s = createGame({ missionId: 'MI13', walkerId: 'WK01' });
  const steam = s.foundry.bridges[0].steam;
  const ground = foundrySurfaceAt(s, steam.x).groundY;
  const calls = [], labels = [], boxes = [];
  const ctx = new Proxy({
    globalAlpha: 1,
    drawImage: (...args) => calls.push(args),
    fillRect: (...args) => boxes.push(args),
    fillText: text => labels.push(text),
  }, { get: (target, key) => target[key] ?? (() => {}) });
  const renderer = { ctx, visible: x => x === steam.x, cameraX: steam.x + 2000 };
  function render(phase, time, reducedMotion) {
    calls.length = boxes.length = labels.length = 0;
    steam.phase = phase;
    renderer.combatReducedMotion = reducedMotion;
    const before = JSON.stringify(s);
    drawFoundrySite(renderer, s, time);
    assert.equal(JSON.stringify(s), before);
  }
  for (const [phase, height] of [['warning', 45], ['jet', 196]]) {
    const frames = new Set();
    for (const time of [0, .21, .41]) {
      render(phase, time, false);
      assert.equal(calls.length, 1);
      assert.equal(calls[0][0], atlas);
      frames.add(calls[0][1]);
      assert.deepEqual(calls[0].slice(5), [steam.x - 89, ground - height, 178, height - 10]);
      assert.ok(boxes.some(([x,y,w,h]) => x === steam.x - 135 && y === ground - height && w === 270 && h === height));
      assert.ok(labels.some(text => text.includes('VAPEUR')));
    }
    assert.equal(frames.size, 3);
    render(phase, .21, true);
    assert.equal(calls[0][1], [...frames][0]);
  }
  for (const phase of ['off','rest']) {
    render(phase, .21, false);
    assert.equal(calls.length, 0);
  }
});
