/** The far legs are darkened once per cell, at the size they are shown, and keep the old filter where no second surface exists. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { shadedSprite } from '../src/painted-tint.mjs';

test('a far cell is painted once, small, thirty per cent darker, and only where its own picture is opaque', () => {
  const made = [], keep = globalThis.OffscreenCanvas; globalThis.OffscreenCanvas = class { constructor(width, height) { Object.assign(this, { width, height, calls: [] }); made.push(this); } getContext() { const list = this.calls; return { drawImage: (...a) => list.push(['image', ...a.slice(1)]), fillRect(...a) { list.push([this.globalCompositeOperation, this.fillStyle, ...a]); } }; } };
  try {
    const image = {}, first = shadedSprite({}, image, [10, 20, 300, 200], [-50, -30, 100, 60]);
    assert.deepEqual([first.width, first.height], [150, 90]); assert.deepEqual(first.calls, [['image', 10, 20, 300, 200, 0, 0, 150, 90], ['source-atop', 'rgba(0,0,0,.3)', 0, 0, 150, 90]]);
    assert.equal(shadedSprite({}, image, [10, 20, 300, 200], [-50, -30, 100, 60]), first); assert.equal(made.length, 1);
    assert.deepEqual([shadedSprite({}, image, [0, 0, 40, 40], [0, 0, 100, 100])].map(s => [s.width, s.height]), [[40, 40]], 'never enlarged');
  } finally { globalThis.OffscreenCanvas = keep; }
  assert.equal(shadedSprite({}, {}, [0, 0, 10, 10], [0, 0, 10, 10]), null, 'the caller keeps its filter');
});
