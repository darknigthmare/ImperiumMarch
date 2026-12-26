import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES, readKit, fitWalker, carryLimit, massOf } from '../src/equipment.mjs';
import { PLAYABLE_WALKERS, CAMPAIGN_MISSIONS } from '../src/content.mjs';
import { createGame, updateGame } from '../src/simulation.mjs';
import { createCampaign, beginCampaignMission, parseCampaign } from '../src/campaign.mjs';
import { GUN_CUES, SOUND_CUES, cueOf, soundCaption, renderSoundCue } from '../src/audio.mjs';
import { muzzleFlash } from '../src/combat-traces.mjs';
import { LIVERIES, liveryFor, readLiveries, repaint, plateLight, dressedSheet, wearLivery, wornLivery } from '../src/liveries.mjs';

const GUNS = MODULES.filter(item => item.slot === 'gun'), kit = id => ({ arm: null, modules: id ? [id] : [] });
const game = (id, walkerId = 'WK05') => { const s = createGame({ missionId: 'op01', walkerId, seed: 7, kit: kit(id) }); s.enemies.forEach(e => Object.assign(e, { x: 5400, timer: 99, speed: 0 })); return s; };
const target = (s, type, x, extra = {}) => { const e = s.enemies.find(item => item.type === type && item.x === 5400) || s.enemies.find(item => item.x === 5400); Object.assign(e, { type, x, hp: 9000, speed: 0, timer: 99, y: s.player.groundY - e.h / 2, ...extra }); return e; };
const fire = (s, seconds, aim) => { for (let i = 0; i < seconds * 60; i++) updateGame(s, 1 / 60, { aimX: aim.x, aimY: aim.y, fire: true, brace: true }); return s; };
/** Damage done to one unit in a given time, braced, from a cold machine. */
const dealt = (id, type, distance, seconds, extra) => { const s = game(id), e = target(s, type, s.player.x + distance, extra); fire(s, seconds, e); return 9000 - e.hp; };

test('six guns change the shot itself, from the figures of the chassis that carries them', () => {
  assert.equal(GUNS.length, 6);
  for (const gun of GUNS) for (const w of PLAYABLE_WALKERS) {
    const fitted = fitWalker(w, readKit(kit(gun.id)), 'PL01');
    assert.notEqual(fitted.damage, w.damage); assert.ok(fitted.ammo >= 2 && Number.isInteger(fitted.ammo)); assert.equal(fitted.weapon, gun.name); assert.equal(w.gun, undefined);
    if (massOf(kit(gun.id)) <= carryLimit(w)) assert.equal(createGame({ missionId: 'op01', walkerId: w.id, seed: 1, kit: kit(gun.id) }).walker.gun.id, gun.id);
  }
  assert.deepEqual(readKit({ modules: ['AR19', 'AR20'] }).modules.length, 1, 'one gun on one mount');
});

test('each gun wins somewhere and pays for it elsewhere', () => {
  const near = 260, far = 900, bare = { near: dealt(null, 'turret', near, 1.2), far: dealt(null, 'turret', far, 2) };
  assert.ok(dealt('AR21', 'turret', near, 1.2) > bare.near, 'scatter up close'); assert.equal(dealt('AR21', 'turret', far, 2), 0, 'nothing at a distance');
  assert.ok(dealt('AR22', 'turret', near, 1.2) > bare.near * 1.05, 'fire up close'); assert.equal(dealt('AR22', 'turret', 620, 2), 0);
  assert.ok(dealt('AR20', 'turret', far, .6) > 80, 'one heavy round');
  assert.ok(dealt('AR23', 'turret', 600, 2.4) > 60);
  const air = { kind: 'air', w: 60, h: 40 };
  assert.ok(dealt('AR24', 'drone', 500, 1, air) > dealt(null, 'drone', 500, 1, air) * 1.7); assert.ok(dealt('AR24', 'turret', 500, 1) < dealt(null, 'turret', 500, 1));
});

test('the heavy round goes through a line, the drop of metal hurts whoever stands near it', () => {
  let s = game('AR20'); const a = target(s, 'rifle', 800, { h: 60, w: 30 }), b = target(s, 'rifle', 900, { h: 60, w: 30 }); fire(s, .8, { x: 850, y: a.y }); assert.ok(a.hp < 9000 && b.hp < 9000);
  s = game('AR23'); const c = target(s, 'turret', 800), d = target(s, 'rifle', 828, { h: 40, w: 24 }); fire(s, 1.6, { x: c.x, y: c.y + 10 }); assert.ok(c.hp < 9000 && d.hp < 9000);
});

test('rate, magazine and heat are those of the gun, and the bare chassis keeps its own shot', () => {
  const shots = id => { const s = game(id); fire(s, 1, { x: 3000, y: s.player.y }); return [s.stats.shots, s.player.maxAmmo - s.player.ammo]; };
  assert.ok(shots('AR19')[0] > shots(null)[0] * 2); assert.ok(shots('AR20')[0] < shots(null)[0] / 2); assert.equal(shots('AR21')[0], shots('AR21')[1], 'seven fragments cost one round');
  const s = game(null); fire(s, .1, { x: 3000, y: s.player.y }); assert.ok(s.projectiles.every(shot => !shot.kind)); assert.equal('loadout' in s, false);
});

test('a campaign mission saved with an alternative gun and its shots in the air reads back', () => {
  const started = beginCampaignMission(createCampaign(), { missionId: 'MI01', walkerId: 'WK01', seed: 3 });
  for (const gun of GUNS) {
    const s = createGame({ missionId: 'MI01', walkerId: 'WK01', seed: 3, kit: kit(gun.id) }); fire(s, .3, { x: 3000, y: s.player.y - 200 }); assert.ok(s.projectiles.some(shot => shot.kind === s.walker.gun.kind), gun.id);
    const file = structuredClone(started.campaign); file.checkpoint = structuredClone(s); parseCampaign(JSON.stringify(file));
    file.checkpoint.walker.gun.speed = 1; assert.throws(() => parseCampaign(JSON.stringify(file)), gun.id);
  }
});

test('every gun has its own report, left out of the captions and of the published library', () => {
  for (const gun of GUNS) { const s = game(gun.id); fire(s, .1, { x: 3000, y: s.player.y }); const event = s.events.find(item => item.type === 'shot'), id = cueOf(event, s); assert.ok(GUN_CUES[id] && !SOUND_CUES[id], id); assert.equal(soundCaption(event, s), null); const wave = renderSoundCue(id, { sampleRate: 22050 }); assert.ok(wave.some(v => Math.abs(v) > .05) && wave.every(v => Math.abs(v) < .9)); }
});

test('sixteen liveries have a story, a filed report and their own colours', () => {
  const ids = CAMPAIGN_MISSIONS.map(m => m.id); assert.equal(new Set(LIVERIES.map(l => l.id)).size, 16);
  const looks = new Set();
  for (const livery of LIVERIES) {
    assert.ok(livery.name && livery.line && (livery.unlock === null || ids.includes(livery.unlock)), livery.id);
    const data = new Uint8ClampedArray(96 * 96 * 4); for (let i = 0; i < data.length; i += 4) data.set([150, 146, 130, 255], i);
    repaint(data, 96, 96, livery, { plate: { light: 146, vivid: .13 } }); let sum = 0; for (let i = 0; i < data.length; i += 4) { assert.equal(data[i + 3], 255); sum = (sum * 31 + data[i] + data[i + 1] * 3 + data[i + 2] * 7) % 1e9; } looks.add(sum);
  }
  assert.equal(looks.size, 16);
});

test('a livery keeps the painted light: glass, holes and dark joints stay what they were', () => {
  const livery = LIVERIES.find(l => l.id === 'dernier-pas'), data = Uint8ClampedArray.from([0, 0, 0, 0, 200, 120, 20, 255, 12, 12, 12, 255, 150, 146, 130, 255]), before = [...data];
  repaint(data, 4, 1, livery, { plate: { light: 146, vivid: .13 } });
  assert.deepEqual([...data.slice(0, 4)], before.slice(0, 4), 'transparent'); assert.ok(Math.abs(data[4] - 200) < 6 && Math.abs(data[6] - 20) < 6, 'glass'); assert.ok(data[8] < 60, 'joint'); assert.ok(data[12] > 200, 'plate');
  const grey = new Uint8ClampedArray(4000); for (let i = 0; i < 4000; i += 4) grey.set([90, 90, 90, 255], i); assert.ok(Math.abs(plateLight(grey).light - 90) < 3); assert.equal(plateLight(grey).vivid, 0);
  const orange = Uint8ClampedArray.from([200, 128, 60, 255]); repaint(orange, 1, 1, LIVERIES.find(l => l.id === 'dernier-pas'), { plate: { light: 142, vivid: .7 } }); assert.ok(orange[2] > 170, 'a chassis painted orange at the works takes the new paint too');
});

test('a livery is a setting: unknown names drop, a closed report takes it off, and without a surface the painted sheet stays', () => {
  assert.deepEqual(readLiveries({ WK01: 'nacre', WK02: 'nope', XX: 'nacre' }, ['WK01', 'WK02']), { WK01: 'nacre' });
  assert.equal(liveryFor({ WK01: 'nacre' }, 'WK01', () => false), null); assert.equal(liveryFor({ WK01: 'nacre' }, 'WK01', () => true), 'nacre'); assert.equal(liveryFor({ WK01: 'cendre' }, 'WK01', () => false), 'cendre');
  const sheet = { width: 4, height: 4 }; assert.equal(dressedSheet(sheet, 'WK01'), sheet); wearLivery('WK01', 'nacre'); assert.equal(wornLivery('WK01'), 'nacre'); assert.equal(dressedSheet(sheet, 'WK01'), sheet); wearLivery('WK01', 'nope'); assert.equal(wornLivery('WK01'), null);
});

test('the flash of a gun lasts as long at one round a second as at twenty, and a flame has none', () => {
  const walker = (id, rate) => ({ fireRate: rate, gun: { kind: id } }), at = (rate, since) => muzzleFlash({ fireCooldown: rate - since }, walker('slug', rate));
  assert.ok(at(1, .02) > .5 && at(.1, .02) > .5); assert.ok(at(1, .09) <= 0); assert.equal(muzzleFlash({ fireCooldown: .1 }, walker('flame', .1)), 0);
  assert.equal(muzzleFlash({ fireCooldown: .12 }, { fireRate: .18 }), 1); assert.equal(muzzleFlash({ fireCooldown: .1 }, { fireRate: .18 }), 0);
});
