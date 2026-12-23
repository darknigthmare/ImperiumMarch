import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORLDS, basinState, paintWorld } from '../src/basin-map.mjs';
import { LINKS } from '../src/calendar.mjs';
import { CAMPAIGN_MISSIONS } from '../src/content.mjs';
import { createCampaign, parseCampaign, nextCampaignMissionId } from '../src/campaign.mjs';
import { STEMS, SPACES, SoundStage, mixOf, placeOf, renderBed, renderHum, renderRoom, renderStem, tensionOf } from '../src/soundscape.mjs';
import { MUSIC_MOTIFS, PLANET_SOUNDS } from '../src/audio.mjs';
import { createGame, updateGame } from '../src/simulation.mjs';

const fixture = id => parseCampaign(readFileSync(new URL(`fixtures/${id}.json`, import.meta.url), 'utf8'));
const finite = data => data.every(Number.isFinite), peak = data => data.reduce((n, v) => Math.max(n, Math.abs(v)), 0);

test('carte du bassin : huit mondes sur la Ligne, arcs proportionnels aux jours, sans recouvrement', () => {
  assert.deepEqual(WORLDS.map(w => w.id).sort(), ['PL01', 'PL02', 'PL03', 'PL04', 'PL05', 'PL06', 'PL07', 'PL08']);
  const angle = w => Math.atan2((w.y - 196) / 112, (w.x - 640) / 520), days = LINKS.reduce((n, l) => n + l[2], 0);
  for (const [from, to, length] of LINKS) { const [a, b] = [from, to].map(id => angle(WORLDS.find(w => w.id === id))); assert.ok(Math.abs(((b - a) / (Math.PI * 2) + 1) % 1 - length / days) < 1e-6, `${from} ${to}`); }
  for (const a of WORLDS) for (const b of WORLDS) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 24, `${a.id} ${b.id}`);
  for (const w of WORLDS) assert.ok(w.x - w.r > 0 && w.x + w.r < 1280 && w.y - w.r > 0 && w.y + w.r < 400);
});
test('carte du bassin : l’état vient des seuls rapports classés', () => {
  const fresh = basinState(createCampaign(), 'MI01'); assert.equal(fresh.find(w => w.id === 'PL01').state, 'here'); assert.ok(fresh.filter(w => w.id !== 'PL01').every(w => w.state === 'closed' && w.filed === 0));
  const half = fixture('campaign-v14-mi14'), before = JSON.stringify(half), state = basinState(half, nextCampaignMissionId(half)), of = id => state.find(w => w.id === id);
  assert.equal(of('PL01').state, 'filed'); assert.equal(of('PL04').state, 'here'); assert.equal(of('PL04').filed, 2); assert.equal(of('PL08').state, 'closed'); assert.equal(JSON.stringify(half), before);
  assert.equal(state.reduce((n, w) => n + w.total, 0), CAMPAIGN_MISSIONS.length);
});
test('carte du bassin : chaque globe est distinct, stable et sans couture', () => {
  const seen = new Set(); for (const { id } of WORLDS) { const a = paintWorld(id), b = id === 'PL01' ? paintWorld(id) : a; assert.deepEqual(a.colour, b.colour); seen.add(a.colour.slice(12000, 12300).join());
    let seam = 0, inner = 0; for (let v = 20; v < 108; v++) for (let k = 0; k < 3; k++) { const at = u => a.colour[(v * 256 + u) * 3 + k]; seam += Math.abs(at(255) - at(0)); inner += Math.abs(at(128) - at(129)) + Math.abs(at(60) - at(61)); } assert.ok(seam < inner * 1.6 + 200, `${id} ${seam} ${inner}`); }
  assert.equal(seen.size, 8);
});
test('scène sonore : côté, distance et sourdine suivent la position réelle', () => {
  const game = { player: { x: 1000 } }, near = placeOf({ x: 1000 }, game), left = placeOf({ x: 300 }, game), far = placeOf({ x: 3000 }, game);
  assert.deepEqual(near, { pan: 0, gain: 1, cutoff: 19000 }); assert.ok(left.pan < -.5); assert.ok(far.pan > .8 && far.gain < left.gain && far.cutoff < left.cutoff); assert.deepEqual(placeOf({}, game), near);
});
test('scène sonore : la musique ne trahit ni unité absente ni donnée cachée, et n’écrit rien', () => {
  const s = createGame({ missionId: 'MI14', seed: 3 }), unit = s.enemies.find(e => e.id === 'workshop-security-1'); s.enemies = [unit]; unit.x = s.player.x + 300; const before = JSON.stringify(s);
  assert.equal(tensionOf(s), 0); assert.equal(JSON.stringify(s), before); s.workshop.alert.ready = true; assert.ok(tensionOf(s) > .3); unit.dead = true; assert.equal(tensionOf(s), 0);
  assert.ok(mixOf(0).drums === 0 && mixOf(0).pulse === 0 && mixOf(1).drums > .4 && mixOf(1).theme < mixOf(.2).theme);
});
test('scène sonore : quatre voix écrites pour chaque ambiance, finies, stables et de même longueur', () => {
  for (const mood of Object.keys(MUSIC_MOTIFS)) { const lengths = new Set(); for (const stem of STEMS) { const data = renderStem(mood, stem, 'PL06', { rate: 8000 }); assert.ok(finite(data)); assert.ok(peak(data) <= .801 && peak(data) > .7); lengths.add(data.length); assert.ok(Math.abs(data[0] - data.at(-1)) < .12); } assert.equal(lengths.size, 1); }
  assert.deepEqual(renderStem('crew', 'drums', 'PL01', { rate: 8000 }), renderStem('crew', 'drums', 'PL01', { rate: 8000 })); assert.deepEqual(Object.keys(SPACES), Object.keys(PLANET_SOUNDS));
  for (const data of [renderBed('rain', 8000), renderBed('wind', 8000), renderHum(8000), ...Object.values(SPACES).map(space => renderRoom(space, 8000))]) assert.ok(finite(data) && peak(data) < 2);
});
test('scène sonore : sans nœuds modernes, l’ancien son reste entier', async () => {
  class Param { constructor() { this.value = 0; } setValueAtTime() {} linearRampToValueAtTime() {} setTargetAtTime() {} cancelScheduledValues() {} }
  const node = () => ({ gain: new Param(), connect() { return this; }, disconnect() {}, start() {}, stop() { this.onended?.(); } });
  const plain = globalThis.AudioContext; globalThis.AudioContext = class { constructor() { this.sampleRate = 8000; this.currentTime = 0; this.state = 'running'; this.destination = {}; } createGain() { return node(); } createBufferSource() { return node(); } createBuffer(n, length) { const d = new Float32Array(length); return { getChannelData: () => d }; } async close() {} };
  try { const stage = new SoundStage(), game = createGame({ missionId: 'MI01' }); stage.setScene({ planetId: 'PL01', missionId: 'MI01', mood: 'crew' }); await stage.unlock(); assert.ok(!stage.spatial); assert.equal(stage.loops.size, 2); assert.equal(stage.event({ type: 'shot', x: 10 }, game), true); assert.doesNotThrow(() => { updateGame(game, 1 / 60, {}); stage.update(game); stage.setMusic(.2); }); await stage.dispose(); }
  finally { globalThis.AudioContext = plain; }
});
