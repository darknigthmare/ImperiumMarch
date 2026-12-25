/**
 * Habitat, perception, reaction and return to calm of the living things of the observation grounds. No DOM.
 * Every sense has a range, every creature a home it goes back to, and none follows the walker to the end of the map.
 */
import { LIVING } from './biotope.mjs';

export const NATURE_LIMITS = Object.freeze({ see: 430, still: 3, quiet: 2.5, note: 1.6, steps: 5, ice: 3.6, wind: 26, halt: 115, filter: 26, hear: 720, masked: 1.4 });
const L = NATURE_LIMITS, near = (a, b, r) => Math.abs(a - b) <= r, side = v => v < 0 ? -1 : 1;
const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));

export function createNature(s, rule, api) {
  const n = { creatures: [], hazards: (rule.hazards || []).map(item => ({ ...item, start: null, state: 'idle', k: 0 })), notes: {}, looking: null, loudAt: -99, loudX: 0, stepX: [], clog: 0, harmed: 0, count: 0 };
  for (const item of rule.life) {
    const def = LIVING[item.type];
    for (let i = 0; i < (item.n || 1); i++) {
      const x = item.x + i * (item.gap ?? def.sheet * .9);
      n.creatures.push({ id: `vie-${++n.count}`, life: true, type: item.type, name: def.name, x, y: 0, w: def.w, h: def.h, hp: def.hp, maxHp: def.hp, up: item.up ?? def.up, home: x, homeUp: item.up ?? def.up, index: i, alive: true, mode: '', clock: 0, timer: 2 + i * .3, facing: -1,
        zone: item.zone || null, goal: item.to !== undefined ? item.to + i * (item.gap ?? def.sheet * .9) : null, link: item.link || null, sign: 0, seen: false });
    }
  }
  for (const a of n.creatures) { settle(s, a, api); if (a.type === 'FL08') a.worn = 0; if (a.type === 'FL09') Object.assign(a, { heard: null, side: 0 }); }
  if (n.creatures.some(a => a.type === 'FL09')) n.steps = {};
  return n;
}
function settle(s, a, api) { const def = LIVING[a.type]; a.y = api.ground(s, a.x) - (def.water ? -8 : a.h / 2) - a.up; }
export const underGround = a => Boolean(LIVING[a.type].hides) && !['out', 'rise'].includes(a.mode);
export const creaturePresent = a => a.alive && a.mode !== 'gone';
/** Bodies a shot or a blast can reach. Grass lets bullets through; a trunk does not. */
export const livingTargets = (s, blast = false) => s.engagement?.nature ? s.engagement.nature.creatures.filter(a => creaturePresent(a) && a.mode !== 'rise' && !underGround(a) && (!LIVING[a.type].plant || blast || LIVING[a.type].shot)) : [];
export const livingScreens = s => s.engagement?.nature ? s.engagement.nature.creatures.filter(a => a.alive && LIVING[a.type].screen) : [];
const plantAt = (n, type, x, extra = 0) => n.creatures.some(a => a.type === type && a.alive && near(a.x, x, a.w / 2 + extra));
const siteOf = (s, id) => s.engagement.sites.find(site => site.id === id);
const say = (s, api, key, text) => { const n = s.engagement.nature; if (n[key]) return; n[key] = true; api.emit(s, 'radio', text); };

export function loudNoise(s, x) { const n = s.engagement.nature; if (n && !plantAt(n, 'FL11', x)) { n.loudAt = s.elapsed; n.loudX = x; } }
/** Under a vine that still filters, the air is good for people and machine alike. */
const airAt = (n, x) => n.creatures.find(a => a.type === 'FL08' && a.alive && a.worn < 1 && near(a.x, x, L.halt));
function cloud(s, kind, x, r, seconds, api) { s.engagement.clouds.push({ kind, x, y: api.ground(s, x) - 60, w: r * 2, h: 130, until: s.elapsed + seconds }); }

export function hitCreature(s, a, damage, api, byWalker = true) {
  if (!creaturePresent(a)) return;
  a.hp -= damage; a.flash = .08; if (a.hp > 0) return;
  const n = s.engagement.nature, def = LIVING[a.type]; a.alive = false; a.mode = 'gone'; a.lostAt = s.elapsed; api.particles(s, a.x, a.y, def.plant ? 'dust' : 'smoke', 6);
  if (!def.plant) { n.harmed++; if (byWalker && !s.engagement.overlay) s.stats.collateral++; if (n.harmed === 1) api.emit(s, 'radio', 'Il n’avait rien contre nous. Je le note quand même.'); }
  if (a.type === 'FL01') { cloud(s, 'dust', a.x, 130, 10, api); say(s, api, 'saidDust', 'Le lichen tenait la poussière. On n’y voit plus.'); }
  if (a.type === 'FL02') { cloud(s, 'toxic', a.x, 120, 9, api); say(s, api, 'saidSoot', 'Tout ce que les roseaux avaient filtré est dans l’air.'); }
  if (a.type === 'FL12') { cloud(s, 'toxic', a.x, 100, 8, api); say(s, api, 'saidSulphur', 'Soufre. Le nuage part avec le vent.'); }
  if (a.type === 'FL08') say(s, api, 'saidVine', 'La vigne est perdue. Là-dessous, l’air pique comme ailleurs.');
  if (a.type === 'FL03') { sink(s, a.x, 150, 14, api); say(s, api, 'saidRoot', 'La racine a cassé. Le talus descend.'); }
  if (a.link) { const site = siteOf(s, a.link); if (site && !site.destroyed) api.hitSite(s, site, 9999); }
}
function sink(s, x, r, damage, api) { let hit = false; for (const foot of s.player.feet) if (foot.contact && near(foot.x, x, r)) { foot.health = Math.max(10, foot.health - damage); hit = true; } api.particles(s, x, api.ground(s, x), 'dust', 14); return hit; }

export function natureFootfall(s, foot, api) {
  const n = s.engagement.nature; if (!n) return;
  n.stepX.push({ x: foot.x, at: s.elapsed }); n.stepX = n.stepX.filter(step => s.elapsed - step.at < 7);
  for (const a of n.creatures) {
    if (!creaturePresent(a)) continue; const def = LIVING[a.type];
    if (def.plant ? def.foot && near(a.x, foot.x, a.w * .17) : a.up < 20 && !underGround(a) && !['cling', 'rise'].includes(a.mode) && near(a.x, foot.x, a.w * .26 + 4) && !(a.mode === 'done' && a.maxHp > 100)) hitCreature(s, a, def.plant && a.maxHp > 100 ? 34 : a.maxHp > 100 ? 40 : 99, api);
    else if (a.type === 'FU17' && a.mode !== 'shut') {
      if (near(a.x, foot.x, 74)) { a.mode = 'shut'; a.clock = 0; }
      else if (near(a.x, foot.x, 300) && n.lastStep && s.elapsed - n.lastStep < .5 && !plantAt(n, 'FL16', foot.x, 60)) { a.sign = 1; s.engagement.noiseAt = s.elapsed; s.engagement.noiseX = a.x; for (const e of s.enemies) if (!e.dead && near(e.x, a.x, 900)) e.timer = Math.min(e.timer, .3); say(s, api, 'saidEcho', 'Elles répètent vos pas. Tout le ravin sait où vous êtes.'); }
    }
    else if (a.type === 'FL11' && near(a.x, foot.x, a.w / 2)) { a.clock++; if (a.clock === 4) { sink(s, a.x, 80, 12, api); a.hp = 0; a.alive = false; a.mode = 'gone'; api.emit(s, 'radio', 'La croûte a cédé sous la mousse.'); } }
    else if (a.type === 'FL13' && near(a.x, foot.x, 90)) { foot.health = Math.max(10, foot.health - 5); api.particles(s, foot.x, foot.y, 'dust', 5); }
  }
  for (const hazard of n.hazards) if (hazard.kind === 'ice' && foot.x > hazard.zone[0] && foot.x < hazard.zone[1] && hazard.broken) foot.health = Math.max(10, foot.health - 4);
  n.lastStep = s.elapsed;
}

// --- Routines ---------------------------------------------------------------
function go(a, x, dt, speed = LIVING[a.type].speed) { const gap = x - a.x; if (Math.abs(gap) < 3) return true; a.facing = side(gap); a.x += side(gap) * Math.min(Math.abs(gap), speed * dt); return false; }
const rise = (a, up, dt, speed = 120) => { a.up += clampTo(up - a.up, -speed * dt, speed * dt); };
/** Announces from the ground, comes out, and goes back down. Returns 'hit' once, at the end of the announcement. */
function emerge(a, dt, lead, stay) {
  a.clock += dt;
  if (a.mode === 'rise') { a.sign = Math.min(1, a.clock / lead); if (a.clock >= lead) { a.mode = 'out'; a.clock = 0; return 'hit'; } }
  else if (a.mode === 'out' && a.clock > stay) { a.mode = ''; a.clock = 0; a.sign = 0; }
  return a.mode;
}
const ROUTINES = {
  FU01(s, a, dt, k) {
    if (k.loud(260)) { a.mode = 'flee'; a.clock = 0; }
    if (a.mode === 'flee') { a.clock += dt; rise(a, 0, dt); go(a, a.home + (a.goal !== null ? a.goal - a.home : 500), dt, 150); if (a.clock > 6) a.mode = ''; return; }
    if (a.mode === 'cling') { a.x = k.p.x - k.p.facing * (26 + a.index * 5); a.up = k.floor - k.p.y - 8 + a.index % 3 * 11; if (k.p.heat < 26 && k.still || k.p.venting && a.index % 2 === 0) { a.mode = 'leave'; a.clock = 0; } return; }
    if (a.mode === 'leave') { a.clock += dt; rise(a, 0, dt); go(a, a.home, dt); if (a.clock > 5) a.mode = ''; return; }
    rise(a, 0, dt); if (k.p.heat > 45 && k.d < 380) { if (go(a, k.p.x - k.p.facing * 30, dt, 130)) a.mode = 'cling'; } else go(a, a.home + Math.sin(s.elapsed * .6 + a.index) * 26, dt, 22);
  },
  FU02(s, a, dt, k, api) {
    if (a.mode === 'gone' || a.mode === 'done') return;
    if (a.mode === 'cross') { if (go(a, a.goal, dt)) a.mode = 'done'; return; }
    if (k.d < 260 && !k.still || k.loud(700)) { a.mode = 'cross'; say(s, api, 'saidBolt', 'Ils ont pris peur. Ils passent sous nous !'); return; }
    if (k.d < 640 + a.index * 80) { a.facing = side(k.p.x - a.x); a.clock = k.still ? a.clock + dt : 0; a.sign = Math.min(1, a.clock / 1.4); if (a.clock > 1.4 + a.index * .45) a.mode = 'cross'; } else go(a, a.home + Math.sin(s.elapsed * .4 + a.index * 2) * 20, dt, 26);
  },
  FU03(s, a, dt, k, api) {
    if (a.mode) { if (emerge(a, dt, 2.2, 2.6) === 'hit' && sink(s, a.x, 95, 16, api)) api.emit(s, 'radio', 'Le sol s’est ouvert sous l’appui.'); return; }
    a.timer -= dt; const steps = k.n.stepX.filter(step => near(step.x, k.p.x, 130) && near(step.x, a.home, 420));
    if (a.timer <= 0 && steps.length >= L.steps && !plantAt(k.n, 'FL03', k.p.x, 60)) { a.x = steps.at(-1).x; a.mode = 'rise'; a.clock = 0; a.timer = 10; say(s, api, 'saidBurrow', 'Ça creuse sous nous. Trop de pas au même endroit.'); }
  },
  FU04(s, a, dt, k) {
    const bank = k.n.hazards.find(item => item.kind === 'fog'), heat = k.p.heat > 40 && k.d < 420; a.facing = Math.cos(s.elapsed * .3 + a.index * 2) > 0 ? 1 : -1;
    go(a, (heat ? k.p.x - 60 : bank ? bank.x : a.home) + Math.sin(s.elapsed * .3 + a.index * 2.1) * 130, dt, heat ? 70 : LIVING.FU04.speed); rise(a, a.homeUp + Math.sin(s.elapsed * .7 + a.index) * 16, dt, 30);
  },
  FU05(s, a, dt, k, api) {
    if (a.mode === 'done') return; if (a.mode === 'leave') { if (go(a, a.goal, dt)) { a.mode = 'done'; } return; }
    a.timer -= dt; a.facing = side(k.p.x - a.x);
    if (k.d < 190) { a.clock = 0; a.sign = Math.min(1, a.sign + dt / 1.1); if (a.sign >= 1 && a.timer <= 0) { const foot = k.p.feet.reduce((p, q) => Math.abs(p.x - a.x) < Math.abs(q.x - a.x) ? p : q); foot.health = Math.max(10, foot.health - 11); a.timer = 2.4; a.sign = .2; say(s, api, 'saidPinch', 'Il tient la cheville. Recule, il ne demande que ça.'); } return; }
    a.sign = Math.max(0, a.sign - dt); if (k.d < 520 && k.still && !k.loud(500)) { a.clock += dt; if (a.clock > 2.6) { a.mode = 'leave'; api.emit(s, 'radio', 'Il déplace sa porte. La route est libre.'); } }
  },
  FU06(s, a, dt, k, api) {
    const leak = siteOf(s, a.link), live = leak && !leak.done && !leak.destroyed, feet = k.p.feet.filter(foot => foot.contact && foot.x > a.zone[0] && foot.x < a.zone[1]);
    a.timer -= dt; a.chase = Boolean(live && feet.length); if (!a.chase) { a.sign = Math.max(0, a.sign - dt); go(a, clampTo(live ? leak.x + a.index * 34 : a.home + Math.sin(s.elapsed * .3 + a.index) * 90, ...a.zone), dt, 40); return; }
    const foot = feet.reduce((p, q) => Math.abs(p.x - a.x) < Math.abs(q.x - a.x) ? p : q); go(a, foot.x + (a.index - .5) * 26, dt);
    if (near(a.x, foot.x, 46) && a.timer <= 0) { a.sign += dt / .9; if (a.sign >= 1) { foot.health = Math.max(10, foot.health - 10); k.p.heat = Math.min(100, k.p.heat + 7); a.sign = 0; a.timer = 2; api.particles(s, foot.x, foot.y, 'spark', 8); say(s, api, 'saidEel', 'Décharge dans la jambe. Elles suivent la fuite, pas nous.'); } }
  },
  FU10(s, a, dt, k, api) {
    const tray = siteOf(s, a.link); if (tray?.done) { rise(a, 0, dt, 200); a.mode = go(a, tray.x + (a.index - .5) * 40, dt, 120) ? 'done' : 'leave'; return; }
    if (a.mode === 'cling') { a.x = k.p.x - k.p.facing * 34; a.up = k.floor - k.p.y - 2; k.p.radiator.health = Math.max(k.p.radiator.maxHealth * .35, k.p.radiator.health - 2 * dt); if (k.p.venting || s.stats.steps - a.clock >= 4) { a.mode = ''; a.timer = 9; api.emit(s, 'radio', 'Elle est redescendue.'); } return; }
    rise(a, 0, dt, 260); a.timer -= dt; const tempted = a.timer <= 0 && k.stillFor > 3 && k.p.heat > 14 && k.d < 520; if (tempted) { if (go(a, k.p.x - k.p.facing * 34, dt, 150)) { a.mode = 'cling'; a.clock = s.stats.steps; say(s, api, 'saidMantis', 'Une mante sur le radiateur. Elle a chaud, c’est tout. Marche.'); } } else go(a, a.home + Math.sin(s.elapsed * .5 + a.index) * 30, dt, 20);
  },
  FU11(s, a, dt, k, api) {
    const leak = siteOf(s, a.link); if (leak?.done || leak?.destroyed) { if (a.mode === 'out' || a.mode === 'rise') emerge(a, dt, 9, .4); else a.mode = 'done'; return; }
    if (['rise', 'out'].includes(a.mode)) { if (emerge(a, dt, 1.9, 2.2) === 'hit' && sink(s, a.x, 80, 13, api)) api.emit(s, 'radio', 'Il cherche la chaleur de la conduite. Ferme-la.'); return; }
    a.timer -= dt; if (a.timer <= 0 && k.p.x > a.zone[0] && k.p.x < a.zone[1]) { a.x = clampTo(k.p.x + k.p.facing * 70, ...a.zone); a.mode = 'rise'; a.clock = 0; a.timer = 9; }
  },
  FU12(s, a, dt, k) { const jet = k.hazard('steam', a.home), away = jet && jet.state !== 'idle'; a.sign = away ? 1 : 0; go(a, away ? a.home + 210 : a.home + Math.sin(s.elapsed + a.index) * 40, dt, away ? 170 : 50); rise(a, a.homeUp + (away ? 60 : 0) + Math.sin(s.elapsed * 2) * 8, dt); },
  FU13(s, a, dt, k, api) {
    if (['rise', 'out'].includes(a.mode)) { if (a.mode === 'rise' && !k.still) { a.mode = ''; a.sign = 0; a.timer = 3; return; } if (emerge(a, dt, 1.5, .9) === 'hit' && sink(s, a.x, 70, 17, api)) api.emit(s, 'radio', 'Quelque chose a frappé sous la glace. On ne reste pas.'); return; }
    const inside = k.p.x > a.zone[0] && k.p.x < a.zone[1]; a.timer -= dt; go(a, inside ? k.p.x : a.home, dt, inside ? 150 : 50);
    if (inside && a.timer <= 0 && k.stillFor > L.ice - 1.5 && k.p.heat > 18 && near(a.x, k.p.x, 60)) { a.x = k.p.feet[0].x; a.mode = 'rise'; a.clock = 0; }
  },
  FU14(s, a, dt, k, api) {
    if (a.mode === 'done') return; a.timer -= dt;
    if (a.mode === 'panic') { if (go(a, a.goal, dt, 170)) a.mode = 'done'; const ice = k.n.hazards.find(item => item.kind === 'ice'); if (ice && !ice.broken && a.x > ice.zone[0] && a.x < ice.zone[1]) { ice.broken = true; api.emit(s, 'radio', 'Ils ont cassé la glace en courant. Elle ne porte plus.'); } return; }
    if (k.loud(620)) { if (a.mode === 'freeze' && a.clock > 1) { a.mode = 'panic'; return; } if (a.mode !== 'freeze') { a.mode = 'freeze'; a.clock = 0; } }
    if (a.mode === 'freeze') { a.clock += dt; a.sign = Math.max(0, 1 - a.clock / 5); if (a.clock > 5) a.mode = ''; return; }
    if (a.mode === 'walk') { if (k.d < 90 && !k.still) { a.mode = 'freeze'; a.clock = 0; return; } if (go(a, a.goal, dt)) a.mode = 'done'; return; }
    if (k.d < 560 + a.index * 110) a.mode = 'walk'; else go(a, a.home + Math.sin(s.elapsed * .2 + a.index) * 20, dt, 10);
  },
  FU15(s, a, dt, k) { const t = s.elapsed * 1.3 + a.index * 1.7, scared = k.loud(240); go(a, a.home - a.index * LIVING.FU15.sheet * .9 + Math.cos(t) * (46 + a.index * 5), dt, scared ? 160 : 60); rise(a, scared ? 190 : a.homeUp + Math.sin(t * 1.6) * 34, dt, 60); },
  FU16(s, a, dt, k) {
    if (a.mode === 'hop') { a.up = Math.abs(Math.sin(a.clock * 9)) * 16; a.clock += dt; if (go(a, a.goalX, dt)) { a.mode = ''; a.up = 0; } return; }
    a.sign = k.d < 420 && !k.still || k.loud(500) ? 1 : 0; if (k.d < 105) { a.mode = 'hop'; a.clock = 0; a.goalX = clampTo(a.x + side(a.x - k.p.x) * 170, a.home - 60, a.home + 420); }
  },
  FU17(s, a, dt) { a.sign = Math.max(0, a.sign - dt); if (a.mode === 'shut') { a.clock += dt; if (a.clock > 4) a.mode = ''; } },
  FU18(s, a, dt, k, api) {
    const bright = s.elapsed - s.engagement.noiseAt < 4 && near(s.engagement.noiseX, k.p.x, 80) && !k.roofed, circle = [clampTo(k.p.x, a.home - 520, a.home + 520) + Math.cos(s.elapsed * .5) * 220, a.homeUp + Math.sin(s.elapsed) * 18];
    if (a.mode === 'dive') { a.clock += dt; const hit = go(a, k.p.x + k.p.facing * 30, dt); rise(a, k.floor - k.p.y, dt, 260); if (hit && near(a.up, k.floor - k.p.y, 30) || a.clock > 2.4) { if (hit && !k.roofed) { s.engagement.effects.dazzled = s.elapsed + 2.5; say(s, api, 'saidMirror', 'Elle a pris l’optique pour une proie. Cesse le feu, elle s’en ira.'); } a.mode = ''; a.timer = 5; a.sign = 0; } return; }
    a.timer -= dt; go(a, circle[0], dt, 120); rise(a, circle[1], dt); a.sign = bright && a.timer <= 0 && k.d < 620 ? a.sign + dt / 1.4 : 0; if (a.sign >= 1) { a.mode = 'dive'; a.clock = 0; }
  },
  FU19(s, a, dt, k, api) {
    const keeper = s.engagement.people.find(person => person.role === 'keeper'); if (a.mode === 'done') return;
    if (k.loud(560)) { if (a.mode !== 'fear') api.emit(s, 'radio', 'Gardienne : « Doucement ! Il ne redescendra pas, sinon. »'); a.mode = 'fear'; a.clock = 0; }
    if (a.mode === 'fear') { a.clock += dt; go(a, a.home, dt, 70); if (a.clock > 6) a.mode = ''; } else if (k.p.x > a.home - 760 && go(a, a.goal, dt)) { a.mode = 'done'; api.emit(s, 'radio', 'Le canal est propre jusqu’à la vanne.'); }
    if (keeper?.alive) { keeper.x += clampTo(a.x - 92 - keeper.x, -60 * dt, 60 * dt); keeper.y = api.ground(s, keeper.x) - 17; if (a.mode === 'done') keeper.safe = true; }
  },
  FU20(s, a, dt, k, api) {
    const machine = s.enemies.find(e => !e.dead && ['vehicle', 'drone'].includes(e.kind) && near(e.x, a.home, 620) && Math.abs(e.x - k.p.x) < 1500), scare = k.loud(380);
    if (!a.mode && (scare || machine && k.d < 760)) { a.mode = 'fly'; a.clock = 0; a.goalX = scare ? k.p.x - k.p.facing * 700 : k.p.x - 620; if (!scare) say(s, api, 'saidFlock', 'La nuée quitte le silo. Quelque chose de gros arrive.'); }
    if (a.mode === 'fly') { a.clock += dt; go(a, a.goalX, dt); rise(a, 150 + a.index % 4 * 22 + Math.sin(s.elapsed * 9 + a.index) * 8, dt, 160); if (near(a.x, k.p.x, 60) && k.n.loudAt > s.elapsed - 3) s.engagement.effects.dazzled = Math.max(s.engagement.effects.dazzled, s.elapsed + 1.2); if (a.clock > 9) a.mode = 'back'; return; }
    if (a.mode === 'back') { const home = go(a, a.home, dt); rise(a, a.homeUp, dt); if (home && near(a.up, a.homeUp, 2) && !machine) a.mode = ''; }
  },
  FU21(s, a, dt, k) { const wave = k.n.hazards.find(item => item.kind === 'surge'); if (wave?.start != null) { a.sign = 1; if (go(a, a.goal, dt, 90 + a.index * 9)) a.mode = 'done'; } else go(a, a.home + Math.sin(s.elapsed * 1.1 + a.index * 2) * 18, dt, 30); },
  FU22(s, a, dt, k) {
    const gun = s.enemies.find(e => e.type === 'EN34' && !e.dead && e.active), alarm = gun && (gun.phase === 'attack' || gun.timer < 1.3) && near(gun.x, k.p.x, gun.range);
    if (alarm || k.loud(300)) { a.mode = 'fly'; a.clock = 0; a.sign = 1; } if (a.mode === 'fly') { a.clock += dt; go(a, a.home + Math.cos(s.elapsed * 1.5 + a.index) * 180, dt); rise(a, a.homeUp + 90 + a.index * 14, dt, 170); if (a.clock > 3.5) { a.mode = ''; a.sign = 0; } } else { go(a, a.home, dt); rise(a, a.homeUp, dt); }
  },
  FU23(s, a, dt, k, api) { const heat = siteOf(s, a.link); if (heat && !heat.done && !heat.destroyed && k.d < 620 && !a.mode) { a.mode = 'leave'; heat.hidden = false; api.emit(s, 'radio', 'Une martre sort du mur en plein jour. Il fait trop chaud là-dedans.'); } if (a.mode === 'leave' && go(a, a.goal, dt)) a.mode = 'done'; },
  FU24(s, a, dt, k) { const purge = k.n.hazards.find(item => item.kind === 'purge'), sick = purge?.state === 'on' ? clampTo(purge.k * 1.25 - a.index * .05, 0, 1) : 0; a.sign = Math.max(sick, a.sign - dt * .1); if (sick >= 1) { a.alive = false; a.mode = 'gone'; a.lostAt = s.elapsed; k.n.harmed++; return; } go(a, clampTo(a.home + Math.sin(s.elapsed * .35 + a.index * 1.9) * 80, ...a.zone), dt, LIVING.FU24.speed * (1 - sick * .8)); },
};
export const CREATURE_ROUTINES = Object.freeze(Object.keys(ROUTINES));

function updateHazards(s, n, dt, api) {
  const p = s.player;
  for (const item of n.hazards) {
    if (item.kind === 'steam') {
      const t = (s.elapsed + (item.offset || 0)) % item.period; item.state = t > item.period - 1.7 ? 'on' : t > item.period - 4.2 ? 'sign' : 'idle'; const shut = item.site && siteOf(s, item.site).done; if (shut) item.state = 'idle';
      if (item.state === 'on' && near(p.x, item.x, 80)) { p.heat = Math.min(98, p.heat + 26 * dt); if (!item.told) { item.told = true; api.emit(s, 'radio', 'Vapeur ! Le voilier était parti avant.'); } }
    }
    if (item.kind === 'surge') {
      if (item.start === null && p.x > item.when) { item.start = s.elapsed + 10; api.emit(s, 'radio', 'Les rats quittent la conduite. Tous.'); }
      if (item.start !== null) { const held = plantAt(n, 'FL21', item.tree, 20), t = s.elapsed - item.start; item.state = t < 0 ? 'sign' : t < 7 ? 'on' : 'over'; item.k = t < 0 ? 1 + t / 10 : 1; item.reach = [item.zone[0], item.zone[1] + (held ? 0 : 260)];
        if (item.state === 'on') { for (const foot of p.feet) if (foot.contact && foot.x > item.reach[0] && foot.x < item.reach[1]) foot.health = Math.max(10, foot.health - 4 * dt); for (const person of s.engagement.people) if (person.alive && !person.safe && person.x > item.reach[0] && person.x < item.reach[1]) api.hitPerson(s, person, 26 * dt); } }
    }
    if (item.kind === 'purge') { const site = siteOf(s, item.site); if (item.start === null && p.x > item.when) { item.start = s.elapsed; api.emit(s, 'radio', 'La lentille brunit. Quelqu’un purge la citerne.'); } item.state = site.done || site.destroyed ? 'over' : item.start !== null ? 'on' : 'idle'; if (item.state === 'on') item.k = Math.min(1, item.k + dt / item.time); }
    if (item.kind === 'smoke') { // Burning brush. Put out it stops; blown up it gives everything at once.
      const site = siteOf(s, item.site); if (site.destroyed && item.state !== 'over') { cloud(s, 'toxic', item.x, 170, 20, api); say(s, api, 'saidBrush', 'Le tas a éclaté. Tout ce qu’il restait part d’un coup.'); }
      item.state = site.done || site.destroyed ? 'over' : 'on'; if (item.state === 'on' && s.elapsed >= (item.next ?? item.first ?? 2)) { cloud(s, 'toxic', item.x, 95, 17, api); item.next = s.elapsed + item.period; }
    }
    if (item.kind === 'fog') { item.x = item.home + Math.sin(s.elapsed * .11) * item.drift; const bank = s.engagement.clouds.find(c => c.kind === 'mist') || s.engagement.clouds[s.engagement.clouds.push({ kind: 'mist', w: 330, h: 190, until: Infinity }) - 1]; bank.x = item.x; bank.y = api.ground(s, item.x) - 80; }
  }
  for (const c of s.engagement.clouds) if (c.kind === 'toxic' || c.kind === 'dust') { c.x += L.wind * dt * (c.kind === 'toxic' ? 1 : .3); if (c.kind === 'toxic') { if (near(c.x, p.x, c.w / 2) && !airAt(n, p.x)) p.heat = Math.min(98, p.heat + 9 * dt); for (const person of s.engagement.people) if (person.alive && !person.safe && near(person.x, c.x, c.w / 2) && !airAt(n, person.x)) api.hitPerson(s, person, 7 * dt); } }
}
/** A foot coming down is seen: small and quick animals leave its shadow. The heavy ones cannot. */
function dodge(s, a, def, dt) {
  if (def.fixed || def.hides || a.maxHp > 100 || a.up > 20 || a.mode === 'cling') return false;
  const foot = s.player.feet.find(item => item.phase === 'swing' && near(item.targetX, a.x, a.w * .3 + 34)); if (!foot) return false;
  a.facing = side(a.x - foot.targetX || a.index % 2 - .5); a.x += a.facing * Math.max(170, def.speed) * dt; return true;
}
export function updateNature(s, dt, api) {
  const g = s.engagement, n = g.nature; if (!n) return; const p = s.player, still = Math.abs(p.speed) < L.still; n.stillFor = still ? (n.stillFor || 0) + dt : 0;
  updateHazards(s, n, dt, api);
  const base = { n, p, still, stillFor: n.stillFor, roofed: g.sites.some(site => site.kind === 'roof' && !site.destroyed && near(site.x, p.x, site.w / 2 + 30)), hazard: (kind, x) => n.hazards.find(item => item.kind === kind && near(item.x, x, 260)) };
  for (const a of n.creatures) {
    if (!creaturePresent(a)) continue; if (a.flash) a.flash = Math.max(0, a.flash - dt); const def = LIVING[a.type];
    if (def.plant) { growPlant(s, a, n, dt); continue; }
    if (dodge(s, a, def, dt)) { settle(s, a, api); continue; }
    ROUTINES[a.type](s, a, dt, { ...base, d: Math.abs(a.x - p.x), floor: api.ground(s, a.x), loud: r => s.elapsed - n.loudAt < .5 && near(n.loudX, a.x, r) }, api);
    if (creaturePresent(a)) settle(s, a, api);
  }
  n.clog = n.creatures.filter(a => a.type === 'FU01' && a.alive && a.mode === 'cling').length; if (n.clog) p.heat = Math.min(80, p.heat + n.clog * .9 * dt);
  // People who read the same sign, or whom the walker reached in time.
  for (const person of g.people) if (person.role === 'warned' && person.state === 'waiting' && (n.notes.FU21 && n.hazards.some(item => item.kind === 'surge' && item.start !== null) || near(person.x, p.x, 210))) { person.state = 'walking'; say(s, api, 'saidWarned', 'Ils vous ont vus. Ils remontent sur la digue.'); }
  for (const person of g.people) if (person.role === 'shelter' && person.state === 'waiting' && n.notes.FU15) { person.state = 'walking'; say(s, api, 'saidShelter', 'Air tiède sous la roche. Ils y vont.'); }
  haltWalk(s, n, api); if (n.steps) for (const [id, x] of movers(s)) n.steps[id] = x;
  watch(s, n, dt, api);
}
/** People who cross the smoke from vine to vine: they leave a halt when no cloud would catch them before the next one. */
function haltWalk(s, n, api) {
  const smokes = n.hazards.filter(item => item.kind === 'smoke'), group = s.engagement.people.filter(person => person.role === 'halt' && person.alive && !person.safe); if (!group.length) return;
  const clouds = [...s.engagement.clouds.filter(c => c.kind === 'toxic').map(c => ({ x: c.x, r: c.w / 2, from: 0, to: c.until - s.elapsed })), ...smokes.filter(item => item.state === 'on').flatMap(item => [0, 1, 2].map(i => { const from = (item.next ?? 0) - s.elapsed + i * item.period; return { x: item.x, r: 95, from, to: from + 17 }; }))];
  for (const person of group) {
    if (person.end === undefined) { if (s.player.x < person.when) continue; person.end = person.goalX; person.goalX = person.x; }
    if (person.state === 'walking' && !near(person.x, person.goalX, 4)) continue;
    const next = n.creatures.filter(a => a.type === 'FL08' && a.alive && a.worn < 1 && a.x > person.x + L.halt && a.x < person.end - 60).sort((a, b) => a.x - b.x)[0], goal = next ? next.x - 40 + (person.hp * 7 + Number(person.id.split('-').at(-1)) * 17) % 80 : person.end, time = (goal - person.x) / 34;
    const caught = clouds.some(c => { for (let t = Math.max(0, c.from); t <= Math.min(time, c.to); t += .5) { const x = person.x + 34 * t; if (near(c.x + L.wind * (t - Math.max(0, c.from)) , x, c.r + 14) && !airAt(n, x)) return true; } return false; });
    if (caught) { person.state = 'waiting'; continue; }
    person.goalX = goal; person.state = 'walking'; say(s, api, 'saidHalt', 'Ils partent. Ils s’arrêteront à la prochaine vigne.');
  }
}
/** What makes the ground move, other than us. Wings do not. */
const movers = s => [...s.enemies.filter(e => !e.dead && e.kind !== 'air' && e.mode !== 'left').map(e => [e.id, e.x, e.w > 60 ? 'ROUES' : 'PAS']), ...s.engagement.people.filter(person => person.alive && !person.safe).map(person => [person.id, person.x, 'PAS']), ...s.engagement.rigs.filter(rig => !rig.destroyed && !rig.safe).map(rig => [rig.id, rig.x, 'ROUES'])];
function growPlant(s, a, n, dt) {
  if (a.type === 'FL08') { const load = s.engagement.clouds.filter(c => c.kind === 'toxic' && near(c.x, a.x, c.w / 2)).length; if (a.worn < 1) a.worn = clampTo(a.worn + dt * (load ? load / L.filter : -.008), 0, 1); a.sign = (Math.sin(s.elapsed * 1.6 + a.index) + 1) / 2; return; }
  if (a.type === 'FL09') { // Our own steps drown everything else.
    const own = n.lastStep !== undefined && s.elapsed - n.lastStep < L.masked && near(s.player.x, a.x, 520), near1 = own ? null : movers(s).filter(([id, x]) => n.steps[id] !== undefined && Math.abs(x - n.steps[id]) > dt * 6 && near(x, a.x, L.hear)).sort((b, c) => Math.abs(b[1] - a.x) - Math.abs(c[1] - a.x))[0];
    a.masked = own; a.heard = near1 ? near1[2] : null; a.side = near1 ? side(near1[1] - a.x) : 0; const goal = own ? Math.sin(s.elapsed * 9 + a.index) * .4 : a.side; a.sign += clampTo(goal - a.sign, -dt * 3, dt * 3); return;
  }
  const ease = target => { a.sign += clampTo(target - a.sign, -dt * 1.5, dt * 1.5); };
  if (a.type === 'FL05') ease(n.creatures.some(b => b.type === 'FU06' && b.alive && near(b.x, a.x, 130)) || s.player.feet.some(foot => foot.phase === 'swing' && near(foot.x, a.x, 90)) ? 1 : 0);
  if (a.type === 'FL06') { const leak = siteOf(s, a.link || ''); ease(leak && !leak.done && !leak.destroyed ? 1 : 0); }
  if (a.type === 'FL10') ease(n.hazards.some(item => item.kind === 'steam' && near(item.x, a.x, 220) && item.state !== 'idle') ? 1 : 0);
  if (a.type === 'FL14') ease(s.player.heat > 30 && near(a.x, s.player.x, 300) ? .55 : 1);
  if (a.type === 'FL20') ease(n.hazards.some(item => item.kind === 'surge' && ['sign', 'on'].includes(item.state)) ? 1 : 0);
  if (a.type === 'FL24') { const purge = n.hazards.find(item => item.kind === 'purge'); if (purge?.state === 'on') ease(Math.min(1, purge.k * 2)); else a.sign = Math.max(0, a.sign - dt * .04); }
}
/** Standing still, without noise, writes down what is close. Several species are read one after the other. */
function watch(s, n, dt, api) {
  const p = s.player, able = Math.abs(p.speed) < L.still && s.elapsed - n.loudAt > L.quiet && s.elapsed - s.engagement.noiseAt > L.quiet;
  const next = able && n.creatures.filter(a => (creaturePresent(a) || a.mode === 'done') && !n.notes[a.type] && near(a.x, p.x, L.see)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  if (!next) { n.looking = null; return; }
  if (n.looking?.type !== next.type) n.looking = { type: next.type, k: 0 }; n.looking.k += dt / L.note;
  if (n.looking.k >= 1) { n.notes[next.type] = s.elapsed; n.looking = null; api.emit(s, 'objective', `Relevé : ${LIVING[next.type].name}.`); }
}

const species = n => [...new Set(n.creatures.map(a => a.type))];
export function natureReport(s) {
  const n = s.engagement.nature; if (!n) return null; const all = species(n), of = type => n.creatures.filter(a => a.type === type);
  return { species: all.length, seen: all.filter(type => n.notes[type]).length, harmed: n.harmed, broken: n.creatures.filter(a => !a.alive && LIVING[a.type].plant).length,
    list: all.map(type => ({ type, name: LIVING[type].name, seen: Boolean(n.notes[type]), lost: of(type).filter(a => !a.alive).length, of: of(type).length })) };
}
/** Goals written on living things. A loss closes a goal as lost; it never blocks the way out. */
export function natureGoal(s, goal) {
  const n = s.engagement.nature, of = n.creatures.filter(a => a.type === goal.life), dead = of.filter(a => !a.alive).length;
  if (goal.notes) { const all = species(n), seen = all.filter(type => n.notes[type]).length, open = all.filter(type => !n.notes[type] && n.creatures.some(a => a.type === type && (creaturePresent(a) || a.mode === 'done') && s.player.x - a.x < 800)); return { id: goal.id, label: goal.label, current: seen, target: all.length, complete: !open.length, lost: !open.length && seen < all.length }; }
  if (goal.keep) { const ok = of.length - dead >= goal.keep, passed = of.every(a => s.player.x - a.x > 200); return { id: goal.id, label: ok ? goal.label : `${goal.label} : perdu`, current: of.length - dead, target: goal.keep, complete: passed || !ok, lost: !ok }; }
  const closed = goal.site && siteOf(s, goal.site), done = closed ? closed.done || closed.destroyed : of.every(a => !a.alive || a.mode === 'done');
  return { id: goal.id, label: dead ? `${goal.label} : ${dead} perdu${dead > 1 ? 's' : ''}` : goal.label, current: done ? 1 : 0, target: 1, complete: Boolean(done) || of.length > 0 && dead === of.length, lost: dead > 0 };
}
