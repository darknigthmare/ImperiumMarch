import test from 'node:test';
import assert from 'node:assert/strict';
import { ART, titleLife } from '../src/title-scene.mjs';
import { observeFeel } from '../src/combat-feel.mjs';
import { tensionOf } from '../src/soundscape.mjs';
import { createGame, updateGame } from '../src/simulation.mjs';

test('écran titre : une fonction du temps seul, bornée, posée dans la peinture', () => {
  assert.deepEqual(titleLife(12.5), titleLife(12.5)); assert.notDeepEqual(titleLife(12.5), titleLife(12.6));
  for (const t of [0, 3, 6, 40, 900]) { const discs = titleLife(t); assert.ok(discs.length > 40 && discs.length < 140); for (const [x, y, r, , a] of discs) assert.ok([x, y, r, a].every(Number.isFinite) && r > 0 && a <= 1 && x > -160 && x < ART.width + 160 && y > -60 && y < ART.height + 40); }
});
test('combat : la marque suit une vraie touche, le bord suit le côté du vrai impact', () => {
  const s = createGame({ missionId: 'op01', seed: 5 }); let marked = 0, struck = 0, false_ = 0;
  for (let i = 0; i < 60 * 45 && s.status === 'playing'; i++) {
    const target = s.enemies.find(e => !e.dead && Math.abs(e.x - s.player.x) < 1200), before = { ...s.stats };
    updateGame(s, 1 / 60, { move: target && Math.abs(target.x - s.player.x) < 600 ? 0 : 1, fire: Boolean(target), aimX: target?.x ?? s.player.x + 500, aimY: target?.y ?? s.player.y });
    const saved = JSON.stringify(s), f = observeFeel(s); if (i % 200 === 0) assert.equal(JSON.stringify(s), saved);
    if (s.stats.hits > before.hits) { assert.equal(f.hit, 1); marked++; } else if (f.hit === 1) false_++;
    if (s.stats.damageTaken > before.damageTaken) { const blow = f.blows.at(-1), hit = s.events.findLast(e => e.type === 'hit'); assert.ok(blow.level > .3); if (Math.abs(hit.x - s.player.x) >= 14) assert.equal(blow.side, Math.sign(hit.x - s.player.x)); struck++; }
  }
  assert.ok(marked > 3 && struck > 0, `${marked} ${struck}`); assert.equal(false_, 0);
});
test('combat : une reprise ne rejoue ni touche ni coup passé, et la coque basse tend la musique', () => {
  const s = createGame({ missionId: 'op01', seed: 5 }); s.stats.hits = 40; s.stats.damageTaken = 90; s.elapsed = 60; const f = observeFeel(s); assert.deepEqual([f.hit, f.kill, f.blows.length], [0, 0, 0]);
  s.enemies = [s.enemies[0]]; s.enemies[0].x = s.player.x + 200; const calm = tensionOf(s); s.player.hull = s.player.maxHull * .2; assert.ok(tensionOf(s) > calm);
});
