import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { CATALOGUE_WALKERS } from '../src/chassis.mjs';
import { CHASSIS_LAYOUT } from '../src/chassis-layout.mjs';
import { ALL_MISSIONS, PLAYABLE_WALKERS } from '../src/content.mjs';
import { CONTRACTS } from '../src/contracts.mjs';
import { createGame, updateGame, commandGame, terrainAt } from '../src/simulation.mjs';
import { createCampaign, chassisOpen, beginCampaignMission } from '../src/campaign.mjs';
import { drawWalker } from '../src/renderer.mjs';
import { CHASSIS_URLS, PAINTED_WALKER_FRAME_NAMES, clearPaintedWalkers, loadPaintedChassis, setPaintedWalkerImage, isPaintedWalkerPartReady } from '../src/painted-walkers.mjs';
import { walkerRecorder } from './helpers/walker-render-recorder.mjs';

const root = new URL('../', import.meta.url), sha = path => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex');
const standIn = id => ({ walkerId: id, width: CHASSIS_LAYOUT[id].size[0], height: CHASSIS_LAYOUT[id].size[1] });

test('the catalogue holds twenty machines, each with its own record and an unlock that exists', () => {
  assert.equal(PLAYABLE_WALKERS.length, 20); assert.equal(CATALOGUE_WALKERS.length, 13);
  assert.equal(new Set(PLAYABLE_WALKERS.map(w => w.name)).size, 20);
  for (const w of CATALOGUE_WALKERS) {
    for (const key of ['name', 'designation', 'role', 'profile', 'description', 'weapon', 'secondary', 'strength', 'weakness']) assert.ok(w[key]?.trim(), `${w.id} ${key}`);
    for (const key of ['height', 'width', 'bodyHeight', 'footWidth', 'limb', 'hull', 'stride', 'stepTime', 'speed', 'cooling', 'damage', 'fireRate', 'ammo', 'rockets', 'weight']) assert.ok(w[key] > 0, `${w.id} ${key}`);
    assert.equal(w.footOffsets.length, w.legs);
    assert.ok([...ALL_MISSIONS, ...CONTRACTS].some(m => m.id === w.unlock), `${w.id} ${w.unlock}`);
  }
});

test('every catalogue chassis walks on simulated feet that rest on the ground', () => {
  for (const w of CATALOGUE_WALKERS) {
    const s = createGame({ walkerId: w.id, missionId: 'MI01' }), from = s.player.x;
    s.enemies.length = 0;
    for (let i = 0; i < 600; i++) updateGame(s, 1 / 60, { move: 1 });
    assert.ok(s.player.x - from > 150, `${w.id} advances`); assert.equal(s.player.height, w.bodyHeight);
    for (const foot of s.player.feet.filter(f => f.planted)) assert.ok(Math.abs(foot.y - terrainAt(foot.x, s.planetId)) < 1.5, `${w.id} foot on terrain`);
  }
});

test('a chassis stays locked until its report, and a locked one is refused at deployment', () => {
  const fresh = createCampaign();
  for (const w of PLAYABLE_WALKERS) assert.equal(chassisOpen(fresh, w.id), !w.unlock, w.id);
  assert.equal(chassisOpen(fresh, 'WK99'), false);
  const refused = beginCampaignMission(fresh, { missionId: 'MI01', walkerId: 'WK11' });
  assert.equal(refused.ok, false); assert.match(refused.message, /pas encore à bord/);
  assert.equal(chassisOpen({ completed: { MI20: {} }, contracts: {} }, 'WK11'), true);
  assert.equal(chassisOpen({ completed: {}, contracts: { CT17: {} } }, 'WK13'), true);
});

test('the padded Linceul is seen later while cold, and at full range once hot', () => {
  const firstShot = (walkerId, heat) => {
    const s = createGame({ walkerId, missionId: 'op01', seed: 4 }), e = s.enemies.find(item => item.type === 'rifle');
    s.enemies.splice(0, s.enemies.length, e); s.player.x = s.player.prevX = 1200; s.player.heat = heat;
    e.x = 1200 + e.range * .85; e.active = true; e.timer = 0; e.speed = 0;
    updateGame(s, 1 / 60, {}); return s.projectiles.some(p => p.team === 'enemy') || e.phase === 'attack' || e.timer > 0;
  };
  assert.equal(firstShot('WK04', 0), false); assert.equal(firstShot('WK04', 60), true); assert.equal(firstShot('WK01', 0), true);
});

test('each painted sheet keeps the sixteen measured pieces, its original PNG and its joints', () => {
  const manifest = JSON.parse(readFileSync(new URL('assets/painted/chassis/manifest.json', root)));
  assert.deepEqual(manifest.files.map(f => f.key), CATALOGUE_WALKERS.map(w => w.id));
  for (const file of manifest.files) { assert.equal(sha(file.path), file.sha256); assert.equal(sha(file.original), file.originalSha256); assert.ok(CHASSIS_URLS[file.key].endsWith(file.path.split('/').at(-1))); }
  for (const w of CATALOGUE_WALKERS) {
    const { frames, size } = CHASSIS_LAYOUT[w.id]; assert.deepEqual(Object.keys(frames).sort(), [...PAINTED_WALKER_FRAME_NAMES].sort());
    for (const [name, f] of Object.entries(frames)) {
      const [x, y, width, height] = f.source; assert.ok(x >= 0 && y >= 0 && x + width <= size[0] && y + height <= size[1], `${w.id} ${name}`);
      assert.ok(f.target.every(Number.isFinite) && f.target[2] > 0 && f.target[3] > 0);
      if (name.startsWith('foot')) assert.ok(Math.abs(f.target[1] + f.target[3]) < .001, `${w.id}: sole on the contact`);
    }
  }
});

test('painted or not, a catalogue chassis draws all its legs and never touches the game', async () => {
  for (const w of CATALOGUE_WALKERS) {
    clearPaintedWalkers();
    const s = createGame({ walkerId: w.id, missionId: 'MI01' }), before = JSON.stringify(s), plain = walkerRecorder();
    await loadPaintedChassis(w.id, { loadImage: async () => { throw new Error('no picture'); } });
    drawWalker(plain.ctx || plain.context, s.player, s.walker, 0);
    assert.equal(plain.calls.filter(c => c.method === 'drawImage').length, 0); assert.ok(plain.calls.some(c => c.method === 'fill')); assert.ok(plain.balanced());
    setPaintedWalkerImage(w.id, standIn(w.id));
    for (const part of ['hull', 'turret', 'upper', 'lower', 'hip', 'knee', 'foot', 'radiator']) assert.ok(isPaintedWalkerPartReady({ walkerId: w.id, part }));
    const drawn = walkerRecorder(); drawWalker(drawn.ctx || drawn.context, s.player, s.walker, 0);
    assert.equal(drawn.calls.filter(c => c.method === 'drawImage').length, w.legs * 5 + 2, w.id);
    assert.ok(drawn.balanced()); assert.equal(JSON.stringify(s), before);
  }
  clearPaintedWalkers();
});
