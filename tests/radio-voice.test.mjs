import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createGame } from '../src/simulation.mjs';
import { FACES } from '../src/codex.mjs';
import { MOODS, moodOf, speakerOf } from '../src/radio-voice.mjs';

const root = new URL('../', import.meta.url), bible = JSON.parse(readFileSync(new URL('data/bible.json', root), 'utf8')).sheets.flatMap(s => s.rows);
test('each of the fourteen portraits answers to its own name', () => {
  const first = ['Sera', 'Tess', 'Holt', 'Nima', 'Ilan', 'Leth', 'Mara', 'Vann', 'Aline', 'Norn', 'Jo', 'Hadr', 'Edda', 'Sami'];
  first.forEach((name, i) => { assert.match(bible.find(r => r.id === `PN${String(i + 1).padStart(2, '0')}`).name, new RegExp(name)); assert.equal(speakerOf(`${name} : « Oui. »`).portrait, i); assert.match(FACES[i], new RegExp(`pn${String(i + 1).padStart(2, '0')}\\.webp$`)); });
});
test('a line gives its speaker once, and keeps everything that was said', () => {
  assert.deepEqual(speakerOf('Mara, par radio : « Il en manque un. »'), { name: 'Mara', aside: 'par radio', words: '« Il en manque un. »', portrait: 6 });
  assert.deepEqual(speakerOf('Commissaire Rehn : « Papiers. »'), { name: 'Commissaire Rehn', aside: '', words: '« Papiers. »', portrait: null });
  const two = 'Tess : « On y va. » Sami : « Attends. »'; assert.equal(speakerOf(two).words, two); assert.equal(speakerOf(two).name, null);
  for (const plain of ['Température nominale. Armement disponible.', 'Liaison rétablie. Ordre : tenir.', '', undefined]) { const line = speakerOf(plain); assert.equal(line.name, null); assert.equal(line.words, plain || ''); }
});
test('no written line of the game loses a word or takes a sentence for a name', () => {
  const files = ['src/', 'src/sorties/'].flatMap(dir => readdirSync(new URL(dir, root)).filter(f => f.endsWith('.mjs')).map(f => readFileSync(new URL(dir + f, root), 'utf8'))); let named = 0;
  for (const text of files) for (const [, line] of text.matchAll(/['`]([A-ZÉ][^'`\n]{3,400}?»)['`]/g)) { const { name, aside, words } = speakerOf(line); if (!name) continue; named++; assert.ok(line.startsWith(name) && line.endsWith(words) && words.startsWith('«')); assert.ok(name.split(' ').length <= 5, name); assert.equal(line.length, name.length + (aside ? aside.length + 2 : 0) + 3 + words.length); }
  assert.ok(named > 500, String(named));
});
test('the face follows the scene: calm, then pressed, then relieved, and grief when someone has just died', () => {
  const s = createGame({ missionId: 'OP01', walkerId: 'WK01', difficulty: 'story', seed: 2 }); for (const e of s.enemies) e.active = false; assert.equal(moodOf(s), MOODS.calm);
  s.enemies[0].active = true; s.enemies[0].x = s.player.x + 300; s.elapsed = 5; assert.equal(moodOf(s), MOODS.tense); s.enemies[0].dead = true; s.elapsed = 6; assert.equal(moodOf(s), MOODS.eased); s.elapsed = 20; assert.equal(moodOf(s), MOODS.calm);
  s.stats.collateral = 1; const text = JSON.stringify(s); assert.equal(moodOf(s), MOODS.grief); assert.equal(moodOf(s, 2), MOODS.tense, 'Holt'); assert.equal(moodOf(s), MOODS.grief, 'a pause keeps it'); assert.equal(JSON.stringify(s), text); s.elapsed = 46; assert.equal(moodOf(s), MOODS.calm);
});
