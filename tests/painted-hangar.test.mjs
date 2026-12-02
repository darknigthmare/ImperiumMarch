import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { Renderer } from '../src/renderer.mjs';
import { loadPaintedHangar } from '../src/painted-hangar.mjs';
import { walkerRecorder } from './helpers/walker-render-recorder.mjs';

test('an unavailable crew image restores just the silhouette and preserves chassis labels', async () => {
  const status = await loadPaintedHangar({ loadImage: async (url, key) => {
    if (key === 'crew') throw new Error('unavailable');
    const png = readFileSync(new URL(url));
    return { key, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
  } });
  assert.equal(status.crew.state, 'failed');
  for (const walker of PLAYABLE_WALKERS) {
    const record = walkerRecorder();
    const renderer = Object.create(Renderer.prototype);
    renderer.ctx = record.ctx;
    renderer.prepare = () => {};
    let human;
    renderer.drawHuman = person => { human = person; };
    renderer.renderHangar(walker, 0);
    assert.deepEqual(record.calls.filter(call => call.method === 'drawImage').map(call => call.args[0].key),
      ['bay', 'chest', 'stand']);
    assert.deepEqual([human.x, human.y, human.h], [796, 394, 34]);
    assert.ok(record.calls.some(call => call.method === 'fillText' && call.args[0].includes(walker.profile.toUpperCase())));
    assert.ok(record.balanced());
  }
});
