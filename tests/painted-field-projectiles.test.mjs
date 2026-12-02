import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { drawPaintedFieldProp, loadPaintedFieldProps } from '../src/painted-field-props.mjs';
import { loadPaintedProjectiles, drawPaintedProjectile } from '../src/painted-projectiles.mjs';
import { combatRecorder } from './helpers/combat-render-recorder.mjs';

function checkSheet(folder) {
  const base = new URL('../assets/painted/' + folder + '/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', base)));
  const file = manifest.files[0], raw = readFileSync(new URL(file.path.split('/').pop(), base));
  assert.equal(createHash('sha256').update(raw).digest('hex'), file.sha256);
  assert.deepEqual([raw.readUInt32BE(16), raw.readUInt32BE(20)], file.dimensions);
  assert.equal(raw[25], 6, 'RGBA PNG');
  assert.equal(Object.keys(manifest.frames).length, manifest.runtimeFrameCount);
  return manifest;
}

test('generic props use the four individually measured source crops and retry a failed decode', async () => {
  const manifest = checkSheet('field-props'), recorder = combatRecorder();
  assert.equal(drawPaintedFieldProp(recorder.ctx, 'relay'), false);
  const invalid = await loadPaintedFieldProps({ loadImage: () => ({ width: 1, height: 1 }) });
  assert.equal(invalid.props.state, 'failed');
  const ready = await loadPaintedFieldProps({ loadImage: () => ({ width: 1254, height: 1254 }) });
  assert.equal(ready.props.state, 'ready');
  for (const [part, frame] of Object.entries(manifest.frames)) {
    assert.equal(drawPaintedFieldProp(recorder.ctx, part), true);
    const args = recorder.calls.filter(entry => entry.method === 'drawImage').at(-1).args;
    assert.deepEqual(args.slice(1, 5), frame.source);
  }
  assert.equal(drawPaintedFieldProp(recorder.ctx, 'unknown'), false);
});

test('projectile masks retain tail/head coordinates, inherited tint and line width', async () => {
  checkSheet('projectiles');
  const recorder = combatRecorder();
  const target = { getContext: () => ({ drawImage() {}, fillRect() {} }) };
  recorder.ctx.canvas = { ownerDocument: { createElement: () => target } };
  const ready = await loadPaintedProjectiles({ loadImage: () => ({ width: 1254, height: 1254 }) });
  assert.equal(ready.projectiles.state, 'ready');
  for (const [frame, width] of [['bullet', 2.5], ['rocket', 4]]) {
    assert.equal(drawPaintedProjectile(recorder.ctx, frame, 25, 80, 22, 84, '#eb9b75', width), true);
    const stamp = recorder.calls.filter(entry => entry.method === 'drawImage').at(-1);
    assert.deepEqual(stamp.args.slice(1), [0, -width / 2, 5, width]);
    const [a, b, , , e, f] = stamp.matrix;
    assert.deepEqual([e, f], [25, 80]);
    assert.ok(Math.abs(e + a * 5 - 22) < 1e-8 && Math.abs(f + b * 5 - 84) < 1e-8);
  }
  assert.equal(drawPaintedProjectile(recorder.ctx, 'rocket', 1, 1, 1, 1, '#ffdb9a', 4), false);
  assert.ok(recorder.balanced());
});
