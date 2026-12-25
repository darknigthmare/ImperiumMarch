import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { decimal, percent } from '../src/locale.mjs';

test('numbers are written the French way', () => {
  assert.equal(decimal(1.25), '1,3'); assert.equal(decimal(4), '4,0'); assert.equal(percent(99.6), '100 %');
});
test('no screen glues a percent sign or prints a decimal point', () => {
  for (const file of readdirSync('src').filter(name => name === 'main.mjs' || name.endsWith('-ui.mjs'))) for (const [i, line] of readFileSync(`src/${file}`, 'utf8').split('\n').entries()) {
    assert.doesNotMatch(line, /\.toFixed\(/, `${file}:${i + 1}`); assert.doesNotMatch(line, /textContent = [^;]*\}%/, `${file}:${i + 1}`);
  }
});
test('no style asks for text under eleven pixels', () => {
  for (const file of ['src/ui.css', 'src/style.css']) for (const [rule] of readFileSync(file, 'utf8').matchAll(/font(?:-size)?:[^;}]+/g)) { const size = rule.match(/(?:clamp\(|[: ])(\d*\.?\d+)px/); if (size) assert.ok(+size[1] >= 11, `${file} ${rule}`); }
});
