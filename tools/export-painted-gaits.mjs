/** Export game poses at physical step phases, keeping the simulation as the only authority for contacts. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLAYABLE_WALKERS } from '../src/content.mjs';
import { createGame, updateGame } from '../src/simulation.mjs';
import { drawWalker, Renderer } from '../src/renderer.mjs';
import { loadPaintedWalkers } from '../src/painted-walkers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destination = resolve(process.argv[2] || resolve(root, 'assets/production/marches-peintes'));
const require = createRequire(import.meta.url);
let canvasApi;
try { canvasApi = require('@napi-rs/canvas'); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  canvasApi = require(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
const { createCanvas, loadImage } = canvasApi;
const readiness = await loadPaintedWalkers({ loadImage: url => loadImage(fileURLToPath(url)) });
assert.ok(Object.values(readiness).every(entry => entry.state === 'ready'));
mkdirSync(destination, { recursive: true });
const width = 448, height = 360, samplesPerStep = 6;
const origin = [width / 2, height - 38];
const report = { id: 'marches-peintes', source: 'MI01', seed: 1533, stepSeconds: 1 / 120, frameSize: [width, height], origin, atlases: [] };
for (const walker of PLAYABLE_WALKERS.filter(w => !w.unlock)) {
  const sheet = createCanvas(width * samplesPerStep, height * 4);
  const ctx = sheet.getContext('2d');
  const renderer = Object.create(Renderer.prototype);
  renderer.ctx = ctx;
  const frames = [];
  for (const direction of [1, -1]) {
    const state = createGame({ walkerId: walker.id, missionId: 'MI01', difficulty: 'story', seed: report.seed });
    let selected = 0;
    for (let tick = 0; tick < 600 && selected < 12; tick++) {
      const player = state.player;
      updateGame(state, report.stepSeconds, { move: direction, aimX: player.x + 600, aimY: player.y + 8 });
      const foot = player.feet.find(part => !part.contact);
      const step = Math.floor(selected / samplesPerStep) + 1, phase = selected % samplesPerStep / samplesPerStep;
      if (state.stats.steps !== step || !foot || foot.progress < phase) continue;
      const col = selected % samplesPerStep, row = Math.floor(selected / samplesPerStep) + (direction === 1 ? 0 : 2);
      const x = col * width, y = row * height;
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, width, height); ctx.clip();
      ctx.translate(x + origin[0] - player.x, y + origin[1] - player.groundY);
      drawWalker(ctx, player, walker, state.elapsed);
      renderer.drawRadiator(state, state.elapsed);
      ctx.restore();
      const pixels = ctx.getImageData(x, y, width, height).data;
      let opaque = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 32) continue;
        const k = (i - 3) / 4, px = k % width, py = Math.floor(k / width);
        assert.ok(px > 1 && px < width - 2 && py > 1 && py < height - 2, walker.id + ' clipped');
        opaque++;
      }
      assert.ok(opaque > 250);
      frames.push({ id: (direction === 1 ? 'avant-' : 'arriere-') + String(selected + 1).padStart(2, '0'), rect: [x, y, width, height],
        time: state.elapsed, group: player.lastGroup, progress: foot.progress, contacts: player.feet.map(f => f.contact) });
      selected++;
    }
    assert.equal(selected, 12, walker.id + ' must cover both physical support groups');
  }
  const file = walker.id.toLowerCase() + '.png', bytes = sheet.toBuffer('image/png');
  writeFileSync(resolve(destination, file), bytes);
  report.atlases.push({ walker: walker.id, name: walker.name, file, sha256: createHash('sha256').update(bytes).digest('hex'), frames });
}
writeFileSync(resolve(destination, 'manifest.json'), JSON.stringify(report, null, 2) + '\n');
console.log(report.atlases.length + ' châssis, ' + report.atlases.flatMap(a => a.frames).length + ' poses de marche.');

