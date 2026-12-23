/**
 * Behaviour of the adversaries of the training grounds. No DOM, same clock and same randomness as the game.
 * A unit reads what it could see. Every threat has a sign before it and an answer that is not only a bullet.
 */
import { ADVERSARIES } from './adversaries.mjs';
import { VEHICLES } from './vehicles.mjs';
import { vehicleRules, makeParts } from './vehicle-simulation.mjs';
import { createSoil, updateSoil, soilFootfall, soilGoal, soilReport } from './soil-simulation.mjs';
import { createField, fieldRules, fieldGoal, fieldReport, FIELD } from './field-simulation.mjs';
import { createNature, updateNature, natureFootfall, natureGoal, natureReport, loudNoise, livingTargets, livingScreens, hitCreature } from './biotope-simulation.mjs';

const sign = (value, fallback = 1) => value > 0 ? 1 : value < 0 ? -1 : fallback;
const near = (a, b, r) => Math.abs(a - b) < r;
const UNITS = { ...ADVERSARIES, ...VEHICLES }, AIR_HEIGHT = { EN35: 270, VE06: 290 }, OPAQUE = ['wall', 'rock'];
const OVER = new Set(['surrendered', 'left', 'calm', 'immobilised', 'confiscated']);
export const LIMITS = Object.freeze({ work: 110, still: 6, track: 7, link: 9, count: 9, mark: 8, climb: 4, shoulder: 280 });

/** The simulations pass their whole rule; a campaign mission passes the ground it lies on (`overlay`), which counts its own losses. */
export function createEngagement(s, api, rule = s.mission.engagement) {
  const overlay = rule !== s.mission.engagement;
  s.engagement = {
    sites: rule.sites.map(site => ({ ...site, y: api.ground(s, site.x) - site.h / 2, maxHp: site.hp, destroyed: false, done: null })),
    people: (rule.people || []).flatMap((group, g) => Array.from({ length: group.n }, (_, i) => {
      const x = group.x + (group.gap || 24) * (group.role === 'aboard' ? (i - (group.n - 1) / 2) : i);
      return { id: `personne-${g + 1}-${i + 1}`, role: group.role, ...(group.deck && { deck: group.deck }), ...(group.roof && { roof: group.roof, up: 0 }), x, y: api.ground(s, x) - 17, w: 18, h: 34, hp: 50, alive: true, safe: false, fleeing: false,
        state: group.role === 'aboard' ? 'aboard' : group.deck ? 'below' : 'waiting', goalX: group.to ? group.to + i * 24 : x, when: group.when || 0 };
    })),
    rigs: [], devices: [], zones: [], clouds: [], casualties: [], alerts: {}, job: null, count: 0, noiseAt: -99, noiseX: 0, evacuated: 0, executed: 0,
    effects: { marked: -1, angle: -1, dazzled: -1, locked: -1, localUntil: -1, link: 0, track: 0, jam: false, tether: null, boarder: null, haul: null },
    ...(overlay && { overlay, lost: 0, offered: false }),
  };
  s.engagement.gates = (rule.gates || []).map(gate => ({ ...gate, open: false }));
  s.engagement.soil = rule.soil ? createSoil(rule.soil) : null;
  s.engagement.nature = rule.nature ? createNature(s, rule.nature, api) : null;
  s.engagement.field = rule.field ? createField(s, rule.field, api) : null;
  s.engagement.rigs = (rule.rigs || []).map((rig, i) => VEHICLE.createRig(s, rig, i, api));
}
/** Fields that only the training grounds give to a unit. */
export function dressUnit(s, unit, rule, api) {
  Object.assign(unit, { squad: rule.squad || null, lead: Boolean(rule.lead), cover: rule.cover || null, after: rule.after || null, when: rule.when || 0, site: rule.site || null, zone: rule.zone || null, exit: rule.exit || 0, perch: rule.perch || 0, mode: '', clock: 0, clock2: 0, v: 0, lane: null, mark: 0, steps: 0, nerve: api.random(s), alarmed: false, gaveUpAt: null, aside: false });
  unit.y = api.ground(s, unit.x) - unit.h / 2 - unit.perch;
  if (unit.kind === 'air' && UNITS[unit.type]) unit.y = api.ground(s, unit.x) - (AIR_HEIGHT[unit.type] || 150);
  if (VEHICLES[unit.type]) Object.assign(unit, { parts: makeParts(unit.parts), stage: 0, armor: unit.plating });
  if (rule.skin) unit.skin = { ...rule.skin, max: rule.skin.hp };
  if (unit.type === 'EN30') unit.armor = .4;
  return unit;
}
const siteOf = (s, id) => s.engagement.sites.find(site => site.id === id);
const hidden = e => e.type === 'EN23' && e.mode !== 'up' || e.type === 'VE11' && e.mode === 'under';
export const unitPresent = (s, e) => (!e.after || s.engagement.alerts[e.after] !== undefined) && e.mode !== 'left' && !hidden(e);
export const unitOver = (s, e) => e.dead || OVER.has(e.mode);
export const unitName = e => UNITS[e.type]?.name || e.name;
const living = (s, squad) => s.enemies.filter(e => e.squad === squad && !e.dead && !OVER.has(e.mode));

/** Opaque things between two points: walls still standing, smoke, a veil, a canopy above. */
export function sightBlocked(s, ax, ay, bx, by) {
  const g = s.engagement; if (!g) return false;
  const crosses = (x, y, w, h) => { const t0 = (x - w / 2 - ax) / (bx - ax || 1e-6), t1 = (x + w / 2 - ax) / (bx - ax || 1e-6), a = Math.max(0, Math.min(t0, t1)), b = Math.min(1, Math.max(t0, t1));
    if (a >= b) return false; const ya = ay + (by - ay) * a, yb = ay + (by - ay) * b; return Math.min(ya, yb) < y + h / 2 && Math.max(ya, yb) > y - h / 2; };
  return g.sites.some(site => OPAQUE.includes(site.kind) && !site.destroyed && crosses(site.x, site.y, site.w, site.h)) || livingScreens(s).some(a => !near(a.x, ax, 200) && !near(a.x, bx, 200) && crosses(a.x, a.y, a.w, a.h)) || g.clouds.some(cloud => crosses(cloud.x, cloud.y, cloud.w, cloud.h));
}
const seen = (s, e) => !sightBlocked(s, e.x, e.y - e.h * .3, s.player.x, s.player.y);
const roofed = s => s.engagement.sites.some(site => site.kind === 'roof' && !site.destroyed && near(site.x, s.player.x, site.w / 2 + 30));

function device(s, kind, x, more, api) { const g = s.engagement, item = { id: `engin-${++g.count}`, kind, x, y: api.ground(s, x) - 8, w: 26, h: 18, hp: 12, r: 90, damage: 40, fuse: null, site: null, ...more }; g.devices.push(item); return item; }
/** One blast for everything that stands there, whoever set it. */
function boom(s, x, y, r, damage, api) {
  loudNoise(s, x); const g = s.engagement, p = s.player, share = (tx, ty, w) => { const d = Math.hypot(tx - x, ty - y); return d < r + w / 2 ? Math.max(.25, 1 - d / (r + w / 2)) : 0; };
  api.particles(s, x, y, 'blast', 18); api.particles(s, x, y, 'smoke', 8); api.emit(s, 'explosion', '', x, y);
  s.cameraShake = Math.max(s.cameraShake, .4 * Math.max(0, 1 - Math.abs(x - p.x) / 1100));
  const foot = p.feet.reduce((a, b) => Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b), hit = Math.max(share(foot.x, foot.y, 20), share(p.x, p.y + p.height / 2, p.width));
  if (hit) api.hurt(s, damage * hit, x, p.y + p.height);
  for (const e of s.enemies) if (!e.dead && unitPresent(s, e) && share(e.x, e.y, e.w)) api.hitEnemy(s, e, damage * share(e.x, e.y, e.w), true);
  for (const site of g.sites) if (share(site.x, site.y, site.w)) hitSite(s, site, damage * share(site.x, site.y, site.w), api);
  for (const rig of g.rigs) if (!rig.destroyed && !rig.safe && share(rig.x, rig.y, rig.w * .6)) VEHICLE.hitRig(s, rig, damage * share(rig.x, rig.y, rig.w * .6), api);
  for (const a of livingTargets(s, true)) if (share(a.x, a.y, a.w)) hitCreature(s, a, damage * share(a.x, a.y, a.w), api, false);
  for (const person of g.people) if (exposed(person) && share(person.x, person.y, 18)) api.hitPerson(s, person, damage * share(person.x, person.y, 18));
}
const exposed = person => person.alive && !person.safe && !['aboard', 'loaded', 'lifted', 'gone', 'below', 'roof'].includes(person.state);
export const engagementPeople = s => s.engagement.people.filter(exposed);
function free(s, test) { for (const person of s.engagement.people) if (person.alive && !person.safe && test(person)) { person.state = 'walking'; person.goalX = person.x < s.player.x ? person.x - 620 : person.x + 620; } }

export function hitSite(s, site, damage, api) {
  if (site.destroyed || !site.hp) return;
  site.hp = Math.max(0, site.hp - damage); if (site.hp > 0) return;
  site.destroyed = true; api.particles(s, site.x, site.y, 'smoke', 14); api.emit(s, 'explosion', '', site.x, site.y);
  const lost = { bridge: 'La passerelle est coupée.', stock: 'Le stock a sauté.', granary: 'Le grenier brûle. Il nourrissait les deux camps.', home: 'C’était une maison. Il y avait de la lumière.', archive: 'Il ne reste rien à lire.', pump: 'La pompe ne tournera plus.', box: 'Détonateur coupé. Les fils ne mènent plus nulle part.', wreck: 'L’épave est en morceaux. On passe.', papers: 'Le classeur a brûlé.', barge: 'La barge coule.', track: 'La piste s’est tue.', debris: 'Voie dégagée.' }[site.kind];
  if (lost) api.emit(s, 'radio', lost);
  if (site.kind === 'home') api.toll(s, 2);
  if (site.kind === 'barge') for (const person of s.engagement.people) if (person.state === 'aboard' && person.alive) { person.state = 'waiting'; api.hitPerson(s, person, 99); }
  if (site.kind === 'lever') openSorter(s, api);
  if (site.kind === 'pump') for (const e of s.enemies) if (e.type === 'EN29' && !unitOver(s, e)) { e.zone = [0, s.mission.length]; api.emit(s, 'radio', 'Le milicien n’a plus rien à garder. Il sort de son quartier.'); }
}
export function hitDevice(s, item, damage, api) {
  item.hp -= damage; if (item.hp > 0) return;
  s.engagement.devices = s.engagement.devices.filter(other => other !== item);
  if (['charge', 'satchel', 'grenade'].includes(item.kind)) boom(s, item.x, item.y, item.r * .7, item.damage * .3, api);
  else api.particles(s, item.x, item.y, 'spark', 8);
  if (item.kind === 'cable') { const e = s.enemies.find(unit => unit.id === item.owner); if (e) { e.mode = 'cut'; e.clock = 0; } api.emit(s, 'radio', 'Câble coupé.'); }
  if (item.kind === 'speaker') api.emit(s, 'radio', 'Le haut-parleur se tait. Plus personne n’appelle.');
  if (item.kind === 'barrier') { free(s, person => person.role === 'load' && person.state === 'waiting'); api.emit(s, 'radio', 'La barrière est ouverte. Ils sortent de la file.'); }
}
export const shotNoise = (s, x) => { s.engagement.noiseAt = s.elapsed; s.engagement.noiseX = x; loudNoise(s, x); };

/** Asked before any damage. Hitting someone who has given up is recorded, and it is not a kill. */
export function struckUnit(s, e, damage, api) {
  if (e.mode === 'surrendered' && VEHICLES[e.type]) return false;
  if (e.mode === 'surrendered') { if (e.aside || s.elapsed - e.gaveUpAt < .8) return false; e.dead = true; s.engagement.executed++; api.toll(s); api.emit(s, 'radio', 'Il avait posé son arme. Ça restera au rapport.'); return false; }
  if (OVER.has(e.mode) && e.mode !== 'immobilised' || e.type === 'VE16') return false;
  if (e.type === 'EN30' && e.mode !== 'immobilised' && e.hp - damage * (1 - e.armor) < e.maxHp * .35) { e.hp = e.maxHp * .3; e.mode = 'immobilised'; e.phase = 'recover'; e.telegraph = 0; api.emit(s, 'radio', 'Tess : « Les lames sont arrêtées. Laisse-la là, le moteur est bon. »'); return false; }
  if (e.mode !== undefined) e.alarmed = true; return true;
}
export function unitDown(s, e, api) {
  const g = s.engagement; if (e.mode === undefined) return; // A force of the mission, not of the ground.
  if (g.effects.tether?.id === e.id) g.effects.tether = null;
  if (g.effects.boarder === e.id) g.effects.boarder = null;
  if (g.effects.haul?.id === e.id) g.effects.haul = null;
  g.devices = g.devices.filter(item => item.owner !== e.id || item.kind !== 'cable');
  if (e.kind === 'infantry' && e.type !== 'EN06' && e.w < 40) g.casualties.push({ x: e.x, by: null, done: false });
  if (e.type === 'EN06') api.toll(s);
  const mates = e.squad ? living(s, e.squad) : [];
  if (e.lead && mates.length) { for (const mate of mates) { mate.timer = Math.max(mate.timer, 3); mate.cooldown *= 1.6; } api.emit(s, 'radio', 'Plus personne ne compte pour eux. Ils tirent quand ils peuvent.'); }
  if (e.type === 'EN36') g.zones.push({ x: e.x, r: 210, at: s.elapsed + .6, damage: 400, shots: 1 });
  if (e.type === 'EN20' && !siteOf(s, 'circuit').done && !siteOf(s, 'circuit').destroyed) { api.emit(s, 'radio', 'Sa main s’est ouverte. Le circuit était encore branché !'); g.zones.push({ x: siteOf(s, e.site).x, r: 160, at: s.elapsed + 1.6, damage: 900, shots: 1 }); }
  if (e.type === 'EN37') { g.alerts.martyr = s.elapsed; free(s, person => person.role === 'read'); api.emit(s, 'radio', 'La garnison a perdu son commissaire. Elle arrive.'); }
  if (e.type === 'EN38') for (const person of g.people) if (person.state === 'loaded') { person.state = 'waiting'; api.hitPerson(s, person, 99); }
  if (e.type === 'EN39') { const truck = s.enemies.find(unit => unit.type === 'EN38'); if (truck) truck.cooldown = 2.2; api.emit(s, 'radio', 'L’escouade a entendu. Elle charge plus vite.'); }
  if (e.type === 'EN40') openSorter(s, api);
}
function openSorter(s, api) { free(s, person => person.role === 'sort' && person.state === 'waiting'); for (const e of s.enemies) if (e.type === 'EN40' && !e.dead) { e.mode = 'calm'; e.phase = 'idle'; } api.emit(s, 'radio', 'Le tri est arrêté. Les fiches déjà parties, elles, existent toujours.'); }

/** Someone who has given up is no longer in the line of fire; feet and blasts still reach him until he has stepped aside. */
export const outOfFire = (s, e) => Boolean(s.engagement) && (e.mode === 'surrendered' || e.mode === 'calm' && e.type !== 'EN34' || e.mode === 'confiscated');
/** A bearer's plate, on the side he faces. */
export const shieldsOf = s => s.engagement ? s.enemies.filter(e => e.type === 'EN09' && !e.dead && !OVER.has(e.mode)).map(e => ({ x: e.x + e.facing * 21, y: e.y - 2, w: 12, h: 58, bearer: e })) : [];
export const solidSites = s => s.engagement.sites.filter(site => !site.destroyed && !site.hidden && !['roof', 'bridge', 'track', 'pad', 'den', 'gauge', 'prop', 'winch', 'stairs', 'stone', 'papers'].includes(site.kind));
export function strideFactor(s) { return s.engagement?.effects.tether ? .45 : s.engagement?.effects.haul ? .6 : 1; }
export const gunLocked = s => Boolean(s.engagement) && s.engagement.effects.locked > s.elapsed;
export const aimSpread = s => s.engagement && s.engagement.effects.dazzled > s.elapsed ? .16 : 0;

/** Something thrown or fired by a unit that is not a plain bullet reached the walker or the ground. */
export function enemyShotLanded(s, shot, onWalker, api) {
  const g = s.engagement;
  if (shot.kind === 'grenade') device(s, 'grenade', shot.x, { fuse: s.elapsed + 1.3, r: 95, damage: 34 }, api);
  if (!onWalker) return;
  if (shot.kind === 'barb' && !g.effects.tether) { const foot = s.player.feet.reduce((a, b) => Math.abs(a.x - shot.x) < Math.abs(b.x - shot.x) ? a : b); g.effects.tether = { id: shot.owner, foot: foot.index, braced: 0 }; api.emit(s, 'radio', 'Un câble sur la jambe. Approche-toi de lui ou ancre-toi.'); }
  if (shot.kind === 'optic') { if (g.effects.dazzled < s.elapsed) api.emit(s, 'radio', 'Optique touchée. Trois secondes de travers.'); g.effects.dazzled = s.elapsed + 3; }
}

export function engagementFootfall(s, foot, api) {
  const g = s.engagement; soilFootfall(s, foot, api); if (g.field) FIELD_RULES.footfall(s, foot, api);
  for (const item of [...g.devices]) if (near(item.x, foot.x, item.kind === 'charge' ? 34 : 22) && item.kind !== 'grenade') { g.devices = g.devices.filter(other => other !== item); if (item.kind === 'charge') boom(s, item.x, item.y, item.r, item.damage, api); else { g.devices.push(item); hitDevice(s, item, 99, api); } }
  for (const e of s.enemies) if (e.type === 'EN16' && !e.dead && near(e.x, foot.x, 42)) { e.dead = true; s.stats.kills++; boom(s, e.x, e.y, 84, e.damage, api); }
  for (const e of s.enemies) if (e.type === 'VE09' && !e.dead && near(e.x, foot.x, 24)) api.hitEnemy(s, e, 99, true);
  VEHICLE.rigFootfall(s, foot, api); natureFootfall(s, foot, api);
  for (const person of g.people) if (exposed(person) && ['leave', 'flee', 'bail', 'crew', 'keeper', 'warned', 'shelter', 'halt'].includes(person.role) && !(person.role === 'halt' && person.state === 'waiting') && near(person.x, foot.x, 24)) api.hitPerson(s, person, 90);
  for (const site of g.sites) if (!site.destroyed && ['wall', 'feed', 'track', 'debris'].includes(site.kind) && near(site.x, foot.x, site.w / 2 + 10)) hitSite(s, site, site.kind === 'track' ? 120 / s.player.feet.length : 60, api);
}

// --- Shared moves -----------------------------------------------------------
function walk(s, e, goal, dt, speed = e.speed) { const gap = goal - e.x; if (Math.abs(gap) < 3) return true; e.facing = sign(gap); e.x += sign(gap) * Math.min(Math.abs(gap), speed * dt); return false; }
/** Announces, waits its own delay, then fires. The point aimed at is fixed when the sign appears. */
function aim(e, dt, x, y, windup, fire) {
  if (e.phase !== 'attack') { e.phase = 'attack'; e.telegraph = 0; e.targetX = x; e.targetY = y; return false; }
  e.telegraph = Math.min(1, e.telegraph + dt / windup); if (e.telegraph < 1) return false;
  e.phase = 'recover'; e.telegraph = 0; e.timer = e.cooldown; fire(); return true;
}
const rest = e => { e.phase = 'idle'; e.telegraph = 0; };
function shoot(s, e, api, { x = e.targetX, y = e.targetY, damage = e.damage, speed = e.projectileSpeed, kind = null, from = [e.x + e.facing * e.w * .5, e.y - e.h * .25], lob = 0 } = {}) {
  const [fx, fy] = from, angle = Math.atan2(y - fy, x - fx), khelt = ['EN25', 'EN26'].includes(e.type) && s.engagement.effects.angle > s.elapsed ? 1.5 : 1;
  const v = lob ? { vx: (x - fx) / lob, vy: (y - fy - 310 * lob * lob) / lob, gravity: 620 } : { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
  api.shot(s, { x: fx, y: fy, ...v, damage: damage * khelt, kind, owner: e.id, life: 4 });
}
function leave(s, e, dt, speed = e.speed * 1.3) { e.phase = 'recover'; e.telegraph = 0; walk(s, e, e.x + sign(e.x - s.player.x) * 400, dt, speed); if (Math.abs(e.x - s.player.x) > 900 || e.x < 90 || e.x > s.mission.length - 60) e.mode = 'left'; }
const YIELDS = ['Il pose son arme. Laisse-lui la place.', 'Celui-là a les mains vides. Il s’écarte.', 'Il a jeté son fusil dans le fossé.', 'Il s’assoit. C’est fini pour lui.'];
function surrender(s, e, api, text) { e.mode = 'surrendered'; e.gaveUpAt = s.elapsed; e.aside = false; rest(e); if (s.engagement.effects.tether?.id === e.id) s.engagement.effects.tether = null; api.emit(s, 'radio', text || YIELDS[s.engagement.count++ % YIELDS.length]); }

const BRAINS = {
  EN03(s, e, dt, k, api) {
    const mine = s.engagement.devices.filter(item => item.owner === e.id);
    if (e.mode === 'dig') { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 2.2); e.targetX = e.x; e.targetY = api.ground(s, e.x) - 6; if (e.clock >= 2.2) { device(s, 'charge', e.x, { owner: e.id }, api); e.mark++; e.mode = 'back'; e.clock = 0; } return; }
    if (e.mode === 'back') { rest(e); e.clock += dt; walk(s, e, e.x + sign(e.x - k.p.x) * 300, dt, e.speed * 1.6); if (e.clock > 2.4) e.mode = e.mark >= 3 ? 'flee' : ''; return; }
    if (e.mode === 'flee') return leave(s, e, dt);
    if (k.d > e.range) return rest(e);
    const away = sign(e.x - k.p.x); let spot = k.p.x + away * 330; while (mine.some(item => near(item.x, spot, 90))) spot += away * 110;
    if (walk(s, e, spot, dt) || k.d < 340) { e.mode = 'dig'; e.clock = 0; }
  },
  EN04(s, e, dt, k, api) {
    if (e.mode === 'move') { rest(e); e.clock += dt; walk(s, e, e.mark, dt); if (e.clock > 4) { e.mode = ''; e.timer = 1.5; } return; }
    if (e.phase === 'attack' && !k.see) { rest(e); e.timer = 1.5; api.emit(s, 'radio', 'Il ne vous voit plus. Désignation annulée.'); return; }
    e.timer -= dt; if (e.phase !== 'attack' && (e.timer > 0 || !k.see || k.d > e.range)) return rest(e);
    aim(e, dt, k.p.x + k.p.speed * .6, api.ground(s, k.p.x), 2.4, () => { s.engagement.zones.push({ x: e.targetX, r: 130, at: s.elapsed + 2.6, damage: 30, shots: 3 }); e.mode = 'move'; e.clock = 0; e.mark = e.x + (e.x > k.p.x ? 1 : -1) * 170; });
  },
  EN05(s, e, dt, k, api) {
    e.timer -= dt; if (e.phase !== 'attack') { if (k.d > e.range || e.timer > 0) { if (k.d > 430 && k.d < 1000) walk(s, e, k.p.x, dt); return e.phase = 'recover'; } }
    const foot = k.p.feet.reduce((a, b) => Math.abs(a.x - e.x) < Math.abs(b.x - e.x) ? a : b);
    aim(e, dt, foot.x, foot.y, .8, () => shoot(s, e, api, { damage: 0, kind: 'grenade', lob: .95 }));
  },
  EN06(s, e, dt, k, api) {
    const g = s.engagement, load = g.casualties.find(item => item.by === e.id && !item.done);
    if (load) { rest(e); if (e.mode === 'lift') { e.clock += dt; if (e.clock > 3) e.mode = 'carry'; return; } if (walk(s, e, e.spawnX, dt, 38)) { load.done = true; g.evacuated++; e.mode = ''; } return; }
    const next = g.casualties.filter(item => !item.by).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
    if (next) { rest(e); if (walk(s, e, next.x, dt)) { next.by = e.id; e.mode = 'lift'; e.clock = 0; } return; }
    e.timer -= dt; if (e.phase !== 'attack' && (k.d > e.range || e.timer > 0)) return rest(e);
    aim(e, dt, k.p.x, k.p.y, .8, () => shoot(s, e, api));
  },
  EN07(s, e, dt, k, api) {
    if (e.mode === 'move') { rest(e); if (walk(s, e, e.mark, dt)) e.mode = ''; return; }
    const p = k.p, open = p.reloadTime > 0 || p.venting || p.overheated;
    if (e.phase === 'attack' && !open && e.telegraph < .6) return rest(e);
    e.timer -= dt; if (e.phase !== 'attack' && (!open || !k.see || k.d > e.range || e.timer > 0)) return rest(e);
    aim(e, dt, p.x - p.facing * (p.width / 2 + 6), p.y, e.windup, () => { shoot(s, e, api); e.mode = 'move'; e.mark = e.spawnX + (e.mark > e.spawnX ? -110 : 110); });
  },
  EN08(s, e, dt, k, api) {
    const men = [e, ...living(s, e.squad).filter(mate => mate !== e)];
    if (e.mode === 'salvo') {
      if (!k.see) { e.mode = ''; rest(e); e.timer = 2; return; }
      const before = e.clock; e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock % 1.2 / 1.2);
      const aimFoot = group => { const foot = k.p.feet.find(item => item.group === group); e.targetX = foot.x; e.targetY = foot.y - 12; };
      for (const [at, group] of [[1.2, 0], [2.4, 1]]) if (before < at && e.clock >= at) { for (const mate of men) if (near(mate.x, k.p.x, 900)) shoot(s, mate, api, { x: e.targetX, y: e.targetY, damage: 9, speed: 720 }); if (!group) aimFoot(1); }
      if (e.clock >= 2.4) { e.mode = ''; rest(e); e.timer = e.cooldown; } return;
    }
    e.timer -= dt; if (k.d > 520) walk(s, e, k.p.x, dt);
    if (e.timer > 0 || !k.see || k.d > e.range) return rest(e);
    e.mode = 'salvo'; e.clock = 0; const foot = k.p.feet.find(item => item.group === 0); e.targetX = foot.x; e.targetY = foot.y - 12; api.emit(s, 'radio', 'Fréquence ennemie : « Arrière. Puis avant. »');
  },
  EN09(s, e, dt, k) {
    rest(e); const facing = sign(k.p.x - e.x, e.facing);
    if (facing !== e.facing) { e.clock += dt; if (e.clock > 1.6) { e.facing = facing; e.clock = 0; } } else { e.clock = 0; if (k.d > 300 && k.d < 1000) e.x += facing * e.speed * dt; }
    for (const mate of living(s, e.squad)) if (mate !== e) { mate.speed = 0; mate.x += Math.max(-60 * dt, Math.min(60 * dt, e.x - e.facing * 46 - mate.x)); }
  },
  EN11(s, e, dt, k, api) {
    const floor = api.ground(s, e.x);
    if (e.mode === 'stunned') { e.clock += dt; e.y = Math.min(floor - 22, e.y + 220 * dt); rest(e); if (e.clock > 2.6) e.mode = ''; return; }
    const foot = e.mode === 'grip' ? k.p.feet[e.mark] : k.p.feet.reduce((a, b) => Math.abs(a.x - e.x) < Math.abs(b.x - e.x) ? a : b);
    if (e.mode === 'grip') { e.x = foot.x; e.y = foot.y - 46; e.phase = 'recover'; foot.health = Math.max(10, foot.health - 8 * dt); if (s.stats.steps - e.steps >= 3) { e.mode = 'stunned'; e.clock = 0; e.x += 60; api.hitEnemy(s, e, 30, true); if (!e.dead) api.emit(s, 'radio', 'Il a lâché. Il est au sol.'); } return; }
    if (k.d > e.range) { e.y += (floor - 150 - e.y) * dt * 2; return rest(e); }
    e.phase = 'attack'; e.targetX = foot.x; e.targetY = foot.y - 30; e.telegraph = Math.max(0, 1 - Math.abs(foot.x - e.x) / 400);
    walk(s, e, foot.x, dt); e.y += Math.max(-70 * dt, Math.min(70 * dt, foot.y - 46 - e.y - Math.min(90, Math.abs(foot.x - e.x) * .5)));
    if (near(e.x, foot.x, 12) && near(e.y, foot.y - 46, 26)) { e.mode = 'grip'; e.mark = foot.index; e.steps = s.stats.steps; api.emit(s, 'radio', 'Il soude la cheville ! Marche, secoue-le.'); }
  },
  EN12(s, e, dt, k, api) {
    const g = s.engagement, gun = s.enemies.find(unit => unit.squad === e.squad && unit.type === 'turret'), cable = g.devices.find(item => item.owner === e.id && item.kind === 'cable'); rest(e);
    if (k.d < 230) { g.devices = g.devices.filter(item => item !== cable); return surrender(s, e, api, 'Technicien : « Je répare, c’est tout. Je répare. »'); }
    if (e.mode === 'cut') { e.clock += dt; if (e.clock > 6) e.mode = ''; return; }
    const need = gun.dead || gun.hp < gun.maxHp;
    if (!need || !walk(s, e, gun.x + 74, dt)) { if (cable && !need) g.devices = g.devices.filter(item => item !== cable); return; }
    e.facing = -1; if (!cable) device(s, 'cable', gun.x + 48, { owner: e.id, w: 40, h: 14, hp: 10 }, api);
    if (gun.dead) { e.mark += dt; if (e.mark >= 9) { gun.dead = false; gun.hp = gun.maxHp * .5; gun.timer = 2; e.mark = 0; api.emit(s, 'radio', 'La tourelle s’est relevée. Regarde le câble.'); } } else gun.hp = Math.min(gun.maxHp, gun.hp + 22 * dt);
  },
  EN14(s, e) { rest(e); },
  EN15(s, e, dt, k, api) {
    const fx = s.engagement.effects;
    if (e.mode === 'beacon') { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 1.4); e.targetX = k.p.x; e.targetY = k.p.y; if (e.clock >= 1.4) { fx.marked = s.elapsed + LIMITS.mark; e.mode = 'loop'; e.clock = 0; e.mark = k.p.x + e.facing * 420; api.emit(s, 'radio', 'Vous êtes marqué. Tout ce qui vole le sait.'); } return; }
    rest(e); if (e.mode === 'loop') { e.clock += dt; walk(s, e, e.mark, dt, 90); if (e.clock > 7) e.mode = ''; return; }
    if (k.d < e.range && walk(s, e, k.p.x, dt)) { e.mode = 'beacon'; e.clock = 0; }
  },
  EN16(s, e, dt, k, api) {
    if (k.d > e.range) return rest(e); e.phase = 'recover';
    const swing = k.p.feet.find(foot => foot.phase === 'swing'), goal = swing ? swing.targetX : k.p.feet.reduce((a, b) => Math.abs(a.x - e.x) < Math.abs(b.x - e.x) ? a : b).x + sign(e.x - k.p.x) * s.walker.stride * .5;
    walk(s, e, goal, dt); const close = k.p.feet.some(foot => foot.contact && near(foot.x, e.x, 30)); e.clock = close ? e.clock + dt : 0; e.phase = close ? 'attack' : 'recover'; e.telegraph = Math.min(1, e.clock / 1.6); e.targetX = e.x; e.targetY = e.y;
    if (e.clock > 1.6) { e.dead = true; boom(s, e.x, e.y, 84, e.damage, api); }
  },
  EN17(s, e, dt, k, api) {
    const line = s.engagement.effects.tether; if (line?.id === e.id) return e.phase = 'recover';
    e.timer -= dt; if (e.phase !== 'attack') { if (k.d > e.range * .8 && k.d < 1000) walk(s, e, k.p.x, dt); if (e.timer > 0 || k.d > e.range || k.d < 240 || !k.see || line) return rest(e); }
    const foot = k.p.feet.reduce((a, b) => Math.abs(a.x - e.x) < Math.abs(b.x - e.x) ? a : b); aim(e, dt, foot.x, foot.y - 40, 1, () => shoot(s, e, api, { kind: 'barb' }));
  },
  EN18(s, e, dt, k, api) {
    const fx = s.engagement.effects, p = k.p; e.clock += dt;
    if (e.mode === 'dazed') { rest(e); e.y = Math.min(api.ground(s, e.x) - e.h / 2, e.y + 380 * dt); if (e.clock > 3) e.mode = 'flee'; return; }
    if (e.mode === 'flee') return leave(s, e, dt);
    if (['throw', 'climb', 'plant'].includes(e.mode)) {
      e.phase = 'attack'; e.targetX = p.x + e.mark * p.width * .4; e.targetY = p.y - p.height / 2;
      if (e.mode === 'throw') { e.telegraph = Math.min(1, e.clock / 1.1); if (e.clock >= 1.1) { if (k.d > e.range + 80) { e.mode = ''; return rest(e); } e.mode = 'climb'; e.clock = 0; e.steps = s.stats.steps; fx.boarder = e.id; api.emit(s, 'radio', 'Quelqu’un monte sur la coque. Marche !'); } return; }
      if (s.stats.steps - e.steps >= LIMITS.climb) { e.mode = 'dazed'; e.clock = 0; fx.boarder = null; rest(e); api.hitEnemy(s, e, 50, true); return; }
      const t = e.mode === 'climb' ? Math.min(1, e.clock / 2.2) : 1; e.x = p.x + e.mark * (p.width * .4 + 90 * (1 - t)); e.y = p.y - p.height / 2 - 10 + (1 - t) * (s.walker.height + p.height / 2 - 10); e.telegraph = t;
      if (e.mode === 'climb' && t === 1) { e.mode = 'plant'; e.clock = 0; } else if (e.mode === 'plant') { e.telegraph = e.clock / 5; if (e.clock >= 5) { fx.boarder = null; e.mode = 'dazed'; e.clock = 0; rest(e); api.particles(s, p.x, p.y - 30, 'blast', 16); api.hurt(s, e.damage, p.x, p.y, true); } } return;
    }
    rest(e); if (k.d < 1000) walk(s, e, p.x, dt); if (k.d < e.range && !fx.boarder && !s.enemies.some(other => other !== e && other.type === 'EN18' && other.mode === 'throw')) { e.mode = 'throw'; e.clock = 0; e.mark = sign(e.x - p.x); }
  },
  EN19(s, e, dt, k, api) {
    e.timer -= dt; const open = e.phase === 'attack' || e.mode === 'burst'; e.armor = open ? 0 : .8;
    if (e.mode === 'burst') { e.clock += dt; if (e.clock > .16) { e.clock = 0; shoot(s, e, api, { kind: 'optic' }); if (++e.steps >= 3) { e.mode = ''; e.steps = 0; e.phase = 'recover'; e.timer = e.cooldown; e.mark = e.mark ? 0 : 1; e.x = e.spawnX + e.mark * 130; e.perch = e.mark ? 150 : 92; } } return; }
    if (e.phase !== 'attack' && (e.timer > 0 || k.d > e.range || !k.see)) return rest(e);
    aim(e, dt, k.p.x + k.p.facing * 24, k.p.y - 18, e.windup, () => { e.mode = 'burst'; e.clock = .16; e.steps = 0; });
  },
  EN20(s, e, dt, k, api) {
    const circuit = siteOf(s, 'circuit'), barge = siteOf(s, e.site); rest(e); e.facing = -1;
    if (circuit.done || circuit.destroyed) return surrender(s, e, api, 'Détonateur : « D’accord. D’accord. Je sors, et vous me laissez sortir. »');
    if (barge.destroyed) return leave(s, e, dt); if (k.d > 620) { e.clock = Math.max(0, e.clock - dt); return; }
    if (!e.mark) { e.mark = 1; api.emit(s, 'radio', 'Détonateur : « Un pas de plus et la barge saute ! » — Sami : « Il compte quand tu bouges. Arrête-toi, laisse-le souffler. »'); }
    e.clock = Math.abs(k.p.speed) > LIMITS.still || k.p.feet.some(foot => !foot.contact) ? e.clock + dt : Math.max(0, e.clock - dt * 1.6);
    e.phase = 'attack'; e.telegraph = e.clock / LIMITS.count; e.targetX = barge.x; e.targetY = barge.y; if (e.clock >= LIMITS.count) { boom(s, barge.x, barge.y, 160, 900, api); rest(e); }
  },
  EN21(s, e, dt, k, api) {
    const g = s.engagement; if (g.alerts.signal !== undefined || siteOf(s, 'relais')?.done) return leave(s, e, dt);
    if (k.d > e.range || !k.see) { e.clock = 0; return rest(e); } e.clock += dt; if (e.clock < 6) return rest(e);
    e.phase = 'attack'; e.telegraph = Math.min(1, (e.clock - 6) / 3); e.targetX = e.x; e.targetY = e.y - 40; if (e.clock >= 9) { g.alerts.signal = s.elapsed; rest(e); api.emit(s, 'radio', 'Le miroir a répondu. Trois hommes sortent du talus.'); }
  },
  EN22(s, e, dt, k, api) {
    const site = siteOf(s, e.site); rest(e); if (e.mode === 'flee' || site.destroyed) return leave(s, e, dt); if (k.p.x < e.when) return;
    if (e.mode === 'plant') { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 3); e.targetX = site.x; e.targetY = site.y; if (e.clock >= 3) { device(s, 'satchel', e.x, { owner: e.id, fuse: s.elapsed + 9, r: 130, damage: 420, site: site.id, hp: 16 }, api); e.mode = 'flee'; api.emit(s, 'radio', 'Charge posée au stock, neuf secondes. Tire-la de loin.'); } return; }
    if (walk(s, e, site.x + sign(k.p.x - site.x) * (site.w / 2 + 24), dt)) { e.mode = 'plant'; e.clock = 0; } // Chalk side up, facing whoever can still stop it.
  },
  EN23(s, e, dt, k, api) {
    e.clock += dt; if (e.mode !== 'up') { rest(e); if (e.clock > 4.5 && k.d < e.range) { e.mode = 'up'; e.clock = 0; } return; }
    if (e.phase !== 'attack' && !k.see) { e.mode = ''; e.clock = 2; return; }
    aim(e, dt, k.p.x + k.p.speed * .3, k.p.y, e.windup, () => { shoot(s, e, api); api.particles(s, e.x, e.y + 20, 'dust', 8); e.mode = ''; e.clock = 0; e.mark = e.mark ? 0 : 1; e.x = e.spawnX + e.mark * 170; });
  },
  EN24(s, e, dt, k, api) {
    const site = siteOf(s, e.site); rest(e); if (site.destroyed) return leave(s, e, dt); if (k.p.x < e.when) return;
    if (!e.mark) { e.mark = 1; api.emit(s, 'radio', 'Rada Moll : « Celui-là n’est pas à nous. Il va au grenier. Arrête-le, je te le demande. »'); }
    if (e.mode === 'plant') { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 4); e.targetX = site.x; e.targetY = site.y; if (e.clock >= 4) boom(s, site.x, site.y, 120, 700, api); return; }
    if (walk(s, e, site.x + 70, dt)) { e.mode = 'plant'; e.clock = 0; }
  },
  EN25(s, e, dt, k, api) {
    const p = k.p, inside = p.x > e.zone[0] && p.x < e.zone[1]; e.timer -= dt;
    if (siteOf(s, 'borne')?.done) { e.mode = 'calm'; return rest(e); }
    if (!inside) { e.clock = Math.max(0, e.clock - dt * 2); if (p.x > e.zone[1] && !e.alarmed) { e.mode = 'calm'; api.emit(s, 'radio', 'La note s’arrête. Vous êtes passé.'); } return rest(e); }
    if (!e.clock) api.emit(s, 'radio', 'Une note longue. Ça veut dire : pas ici.'); e.clock += dt;
    if (e.clock < 5) { e.phase = 'attack'; e.telegraph = e.clock / 5; e.targetX = (e.zone[0] + e.zone[1]) / 2; e.targetY = api.ground(s, e.targetX) - 4; return; }
    if (e.mode !== 'hostile') { e.mode = 'hostile'; rest(e); } if (e.phase !== 'attack' && e.timer > 0) return; aim(e, dt, p.x, p.groundY - 60, .9, () => shoot(s, e, api));
  },
  EN26(s, e, dt, k, api) {
    if (e.steps !== s.stats.steps || k.d > e.range) { e.steps = s.stats.steps; e.clock = 0; return rest(e); } e.clock += dt; if (e.clock < 4) return rest(e);
    const foot = k.p.feet[e.mark % k.p.feet.length];
    aim(e, dt, foot.x, foot.y, e.windup, () => { foot.health = Math.max(10, foot.health - 26 * (s.engagement.effects.angle > s.elapsed ? 1.5 : 1)); k.p.stability = Math.max(0, k.p.stability - 40); api.particles(s, foot.x, foot.y, 'dust', 14); api.emit(s, 'hit', '', foot.x, foot.y); e.clock = 1.5; e.mark++; });
  },
  EN27(s, e, dt, k, api) {
    const p = k.p, still = p.feet.every(foot => foot.contact) && Math.abs(p.speed) < 3; e.clock = still ? e.clock + dt : 0; e.timer -= dt; e.cloak = !(e.clock > 1.5 || e.mode === 'move' || e.phase === 'attack');
    if (e.mode === 'move') { rest(e); if (walk(s, e, e.mark, dt)) e.mode = ''; return; }
    if (e.phase !== 'attack' && (e.timer > 0 || k.d > e.range || !k.see)) return rest(e);
    aim(e, dt, p.x, p.y + p.height / 2, e.windup, () => { s.engagement.effects.angle = s.elapsed + 6; e.timer = 6; e.mode = 'move'; e.mark = e.spawnX + (e.x > e.spawnX ? -90 : 90); });
  },
  EN28(s, e, dt, k, api) {
    const g = s.engagement, people = g.people.filter(person => person.role === 'leave'); rest(e); e.facing = -1;
    if (k.p.x < e.when) return; if (!e.mark) { e.mark = 1; g.clouds.push({ kind: 'veil', owner: e.id, x: e.x + 60, y: api.ground(s, e.x) - 75, w: 260, h: 190, until: Infinity }); api.emit(s, 'radio', 'Sami : « Il y a des gens derrière. Ils s’en vont. On attend. »'); }
    if (people.every(person => !person.alive || person.safe)) { g.clouds = g.clouds.filter(cloud => cloud.owner !== e.id); e.mode = 'calm'; api.emit(s, 'radio', 'Le voile retombe. La voie est libre.'); }
  },
  EN29(s, e, dt, k, api) {
    const pump = siteOf(s, e.site), zone = e.zone || [pump.x - 380, pump.x + 380]; e.timer -= dt;
    if (pump.done) { e.mode = 'calm'; return rest(e); } if (k.p.x > zone[1] && !e.alarmed) { e.mode = 'calm'; return rest(e); }
    const inside = k.p.x > zone[0] && k.p.x < zone[1]; if (e.phase !== 'attack' && (!inside && !e.alarmed || k.d > e.range || e.timer > 0 || !k.see)) return rest(e);
    aim(e, dt, k.p.x, k.p.y, .7, () => shoot(s, e, api));
  },
  EN30(s, e, dt, k, api) {
    if (e.mode === 'immobilised') return rest(e); rest(e); if (k.d > e.range) return; const reach = k.p.width / 2 + 62;
    if (k.d > reach) { walk(s, e, k.p.x, dt); e.clock = 0; return; } e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / .8); const foot = k.p.feet.reduce((a, b) => Math.abs(a.x - e.x) < Math.abs(b.x - e.x) ? a : b); e.targetX = foot.x; e.targetY = foot.y - 14;
    if (e.clock >= .8) { e.clock = 0; foot.health = Math.max(10, foot.health - 14); api.hurt(s, e.damage, foot.x, foot.y); }
  },
  EN31(s, e, dt, k, api) {
    const site = siteOf(s, e.site); rest(e);
    if (e.mode === 'exit') { if (k.p.x > e.x + 60) return surrender(s, e, api, 'Agent : « Il n’y a plus de sortie de ce côté. Prenez le reste. »'); if (walk(s, e, e.exit, dt, 46)) e.mode = 'left'; return; }
    if (k.p.x > e.x + 60) return surrender(s, e, api, 'Agent : « Vous êtes derrière moi. Prenez ce qui reste. »'); if (k.d > e.range) return;
    if (!site.docs || site.destroyed) { e.mode = 'exit'; return; } if (k.d < 230) { e.clock = Math.max(0, e.clock - dt); return; }
    e.clock += dt; e.phase = 'attack'; e.telegraph = e.clock / 4.5; e.targetX = site.x; e.targetY = site.y; e.facing = sign(site.x - e.x); if (e.clock >= 4.5) { e.clock = 0; site.docs--; api.particles(s, site.x, site.y - 20, 'smoke', 6); }
  },
  EN32(s, e, dt, k, api) {
    const g = s.engagement; e.timer -= dt;
    if (e.mode === 'false') { rest(e); if (k.d < LIMITS.shoulder) { e.mode = 'fight'; e.timer = 0; e.steps = 3; api.emit(s, 'radio', 'Ils tirent ! Les armes n’avaient pas quitté l’épaule.'); return; } e.clock += dt; if (e.clock > 6) surrender(s, e, api, 'Cette fois les armes sont au sol. Trois hommes, les mains vides.'); return; }
    if (e.mode !== 'fight' && e.hp < e.maxHp * .45) { e.mode = 'false'; e.clock = 0; rest(e); api.emit(s, 'radio', 'Ils lèvent les mains. Regarde les armes : elles sont encore à la bretelle.'); return; }
    if (e.timer > 0 && e.phase !== 'attack') { if (!e.mark && k.d < 760) { e.mark = 1; g.clouds.push({ kind: 'smoke', owner: e.id, x: e.x - 70, y: api.ground(s, e.x) - 70, w: 150, h: 150, until: s.elapsed + 5 }); e.timer = 2; } return e.phase = 'recover'; }
    if (e.phase !== 'attack' && (k.d > e.range || !k.see)) return rest(e);
    aim(e, dt, k.p.x + k.p.speed * .2, k.p.y, e.steps ? .35 : e.windup, () => { for (const dy of [-14, 14]) shoot(s, e, api, { y: e.targetY + dy }); if (e.steps) { e.steps--; e.timer = .3; } });
  },
  EN33(s, e, dt, k, api) {
    const fx = s.engagement.effects; rest(e); if (k.d > e.range || !k.see || fx.localUntil > s.elapsed || fx.locked > s.elapsed) return;
    e.phase = 'attack'; e.targetX = k.p.x; e.targetY = k.p.y; e.telegraph = fx.link; if (!fx.link) api.emit(s, 'radio', 'Quelqu’un interroge votre calculateur. E pour passer en mode local.'); fx.link = Math.min(1, fx.link + dt / LIMITS.link); fx.linked = s.elapsed;
    if (fx.link >= 1) { fx.link = 0; fx.locked = s.elapsed + 6; api.emit(s, 'radio', 'Calculateur : « Titre révoqué. Tir suspendu. » Six secondes.'); }
  },
  EN34(s, e, dt, k, api) {
    if (siteOf(s, 'alimentation').destroyed) { e.mode = 'calm'; api.emit(s, 'radio', 'L’obturateur est retombé. La terrasse est aveugle.'); return rest(e); }
    e.timer -= dt; e.armor = e.phase === 'attack' ? .1 : .85; if (e.phase !== 'attack' && (e.timer > 0 || k.d > e.range || !k.see)) return rest(e); aim(e, dt, k.p.x + k.p.speed * .5, k.p.y - 10, e.windup, () => shoot(s, e, api));
  },
  EN35(s, e, dt, k, api) {
    const fx = s.engagement.effects; e.clock += dt; const loop = e.clock * .5 % 4, reach = 300; rest(e); e.facing = loop < 2 ? 1 : -1; e.x = e.spawnX + (loop < 2 ? -reach + loop * reach : reach - (loop - 2) * reach); e.y = api.ground(s, e.x) - 270 - (Math.floor(loop) % 2) * 46;
    const lit = near(e.x, k.p.x, 330) && !roofed(s) && !sightBlocked(s, e.x, e.y, k.p.x, k.p.y); fx.track = Math.max(0, Math.min(1, fx.track + (lit ? dt / LIMITS.track : -dt / 14))); if (lit) { e.phase = 'attack'; e.telegraph = fx.track; e.targetX = k.p.x; e.targetY = k.p.y; }
    if (fx.track >= 1) { s.engagement.alerts.track = s.elapsed; e.mode = 'left'; fx.track = 0; api.emit(s, 'radio', 'Route transmise. Deux drones armés arrivent.'); } else if (k.p.x > e.spawnX + 700) e.mode = 'left';
  },
  EN36(s, e, dt, k, api) {
    const site = siteOf(s, e.site); rest(e); e.facing = -1; if (k.p.x < e.when) return; if (site.destroyed) { e.mode = 'left'; return; }
    if (e.mode === 'arm') { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 5); e.targetX = site.x; e.targetY = site.y; if (e.clock >= 5) { e.dead = true; boom(s, site.x, site.y, 210, e.damage, api); } return; }
    if (walk(s, e, site.x + 90, dt)) { e.mode = 'arm'; e.clock = 0; }
  },
  EN37(s, e, dt, k, api) {
    const line = s.engagement.people.filter(person => person.role === 'read' && person.alive && person.state === 'waiting'); rest(e); e.facing = -1;
    if (k.d > e.range) return; if (!line.length) return leave(s, e, dt, 24); if (k.d < 260 || s.elapsed - s.engagement.noiseAt < 2) { e.clock = Math.max(0, e.clock - dt); return; }
    e.clock += dt; e.phase = 'attack'; e.telegraph = e.clock / 5; e.targetX = line[0].x; e.targetY = line[0].y; if (e.clock >= 5) { e.clock = 0; line[0].state = 'revoked'; line[0].goalX = e.x + 160; api.emit(s, 'radio', 'Un numéro. Un tampon. Une personne change de file.'); }
  },
  EN38(s, e, dt, k, api) {
    const g = s.engagement, line = g.people.filter(person => person.role === 'load' && person.alive && person.state === 'waiting'), aboard = g.people.filter(person => person.state === 'loaded'); rest(e); e.facing = 1; if (k.d > e.range) return;
    if (!e.mark) { e.mark = 1; for (const [kind, dx] of [['speaker', 52], ['barrier', -108]]) device(s, kind, e.x + dx, { owner: e.id, hp: 24, w: 30, h: 40, y: api.ground(s, e.x + dx) - (kind === 'speaker' ? 96 : 20) }, api); }
    const talking = g.devices.some(item => item.owner === e.id && item.kind === 'speaker');
    if (e.mode !== 'drive') { if (talking && line.length) { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / (e.cooldown + 2)); e.targetX = line[0].x; e.targetY = line[0].y; if (e.clock >= e.cooldown + 2) { e.clock = 0; line[0].state = 'loaded'; } return; } if (!aboard.length) { free(s, person => person.role === 'load'); return surrender(s, e, api, 'L’escouade n’a plus personne à charger. Elle descend du camion.'); } e.mode = 'drive'; e.clock = 0; g.devices = g.devices.filter(item => item.owner !== e.id); api.emit(s, 'radio', `Le camion part avec ${aboard.length} personne${aboard.length > 1 ? 's' : ''}. Mets-toi devant.`); }
    if (k.p.x > e.x && k.d < 320) { e.clock += dt; if (e.clock > 5) { for (const person of aboard) { person.state = 'walking'; person.x = e.x - 90; person.goalX = e.x - 700; } surrender(s, e, api, 'Le moteur s’arrête. Les ridelles descendent.'); } return; }
    e.x += e.speed * dt * (k.p.x < e.x ? 1 : 1.2); if (e.x > s.mission.length - 60) { for (const person of aboard) person.state = 'gone'; e.mode = 'left'; }
  },
  EN39(s, e, dt, k, api) {
    const g = s.engagement, prey = g.people.find(person => person.role === 'flee' && exposed(person)); rest(e); if (siteOf(s, 'bracelets').done || !prey) { e.mode = 'calm'; return; } if (k.p.x < e.when) return;
    if (s.elapsed - g.noiseAt < 2.5 && Math.abs(g.noiseX - e.x) < 620) { e.clock = 0; e.phase = 'recover'; return; }
    walk(s, e, prey.x - sign(prey.x - e.x) * 40, dt); if (Math.abs(prey.x - e.x) > 70) return; e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 5); e.targetX = prey.x; e.targetY = prey.y; if (e.clock >= 5) { prey.state = 'gone'; e.mode = 'calm'; api.emit(s, 'radio', 'Il a signalé la position. Ils l’ont emmenée.'); }
  },
  EN40(s, e, dt, k, api) {
    const g = s.engagement, line = g.people.filter(person => person.role === 'sort' && person.alive && person.state === 'waiting'); rest(e); e.facing = -1; if (k.d > e.range) return; if (siteOf(s, 'aiguillage').done) return openSorter(s, api); if (!line.length) { e.mode = 'calm'; return; }
    e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 4.5); e.targetX = line[0].x; e.targetY = line[0].y; if (e.clock >= 4.5) { e.clock = 0; const way = ['column', 'workshop', 'infirmary'][e.mark++ % 3]; line[0].way = way; line[0].state = way === 'column' ? 'gone' : 'walking'; line[0].goalX = e.x + 420; if (way === 'column') api.emit(s, 'radio', 'L’aiguillage a tourné vers la colonne.'); }
  },
};
export const ADVERSARY_BRAINS = Object.freeze(Object.keys(BRAINS));
const FIELD_RULES = fieldRules({ boom });
export const landProbe = FIELD_RULES.probe;
const VEHICLE = vehicleRules({ walk, aim, rest, shoot, leave, surrender, device, boom, living, exposed, siteOf });
Object.assign(BRAINS, VEHICLE.BRAINS);
export const hitRig = VEHICLE.hitRig;
export const targetLife = (s, blast) => livingTargets(s, blast);
export const hitLife = (s, a, damage, api, byWalker) => hitCreature(s, a, damage, api, byWalker);
export const breakPart = VEHICLE.breakPart;
export const VEHICLE_BRAINS = Object.freeze(Object.keys(VEHICLE.BRAINS));
export const targetRigs = s => s.engagement.rigs.filter(rig => !rig.destroyed && !rig.safe && !['left', 'away'].includes(rig.mode));
export const screensOf = s => s.engagement.clouds.filter(cloud => cloud.screen);

/** Returns true when the unit has been entirely handled here; the seven historical types keep their own update. */
export function updateAdversary(s, e, dt, api) {
  if (e.mode === undefined) return false;
  if (!unitPresent(s, e) && !hidden(e)) { e.active = false; e.phase = 'idle'; return true; }
  const p = s.player, d = Math.abs(e.x - p.x), brain = BRAINS[e.type], grounded = e.kind !== 'air' && !['climb', 'plant', 'dazed'].includes(e.mode);
  if (['surrendered', 'calm', 'confiscated', 'immobilised'].includes(e.mode)) {
    e.active = false; rest(e); if (e.mode === 'surrendered') { if (e.w < 100 && !e.aside) walk(s, e, e.x + sign(e.x - p.x) * 200, dt, 30); if (s.elapsed - e.gaveUpAt > 2.5) e.aside = true; }
    const floor = api.ground(s, e.x) - e.h / 2 - e.perch; e.y = e.kind === 'air' ? Math.min(floor, e.y + 260 * dt) : floor; return true;
  }
  e.active = true;
  // Someone alone, badly hurt or the last of his squad, may stop. Never the ones who came for that.
  if (e.kind === 'infantry' && e.w < 40 && !['EN24', 'EN20', 'EN18', 'EN23', 'EN31'].includes(e.type) && d < 620 && e.alarmed && (e.nerve < .45 && e.hp < e.maxHp * .45 || e.squad && living(s, e.squad).length === 1 && s.enemies.filter(unit => unit.squad === e.squad).length > 2)) { surrender(s, e, api); return true; }
  if (api.held(s, e)) { rest(e); e.timer = Math.max(e.timer, .4); return true; }
  if (!brain) {
    if (e.kind === 'air' && s.engagement.effects.marked > s.elapsed) e.timer -= dt * .8;
    const wall = e.cover && siteOf(s, e.cover); if (wall && !wall.destroyed) { e.speed = 0; const out = e.phase === 'attack' || e.timer < .8; const goal = wall.x + sign(p.x - wall.x) * (out ? wall.w / 2 + 18 : -(wall.w / 2 + 16)); e.x += Math.max(-70 * dt, Math.min(70 * dt, goal - e.x)); }
    return false;
  }
  if (!VEHICLES[e.type]) e.facing = sign(p.x - e.x) === e.facing || e.type === 'EN09' ? e.facing : sign(p.x - e.x);
  brain(s, e, dt, { p, d, see: seen(s, e) }, api);
  if (!e.dead && grounded && !['climb', 'plant'].includes(e.mode)) e.y = api.ground(s, e.x) - e.h / 2 - e.perch;
  return true;
}

export function updateEngagement(s, dt, api) {
  const g = s.engagement, fx = g.effects, p = s.player;
  for (const zone of [...g.zones]) if (s.elapsed >= zone.at) { boom(s, zone.x + (zone.shots > 1 ? (zone.shots - 2) * 60 : 0), api.ground(s, zone.x) - 12, zone.r, zone.damage, api); if (--zone.shots > 0) zone.at = s.elapsed + .22; else g.zones = g.zones.filter(item => item !== zone); }
  for (const item of [...g.devices]) if (item.fuse && s.elapsed >= item.fuse) { g.devices = g.devices.filter(other => other !== item); boom(s, item.x, item.y, item.r, item.damage, api); }
  g.clouds = g.clouds.filter(cloud => cloud.until > s.elapsed);
  updateSoil(s, api);
  updateNature(s, dt, api); VEHICLE.updateRigs(s, dt, api); VEHICLE.updateHaul(s, dt, api);
  fx.jam = s.enemies.some(e => e.type === 'EN14' && !e.dead && Math.abs(e.x - p.x) < e.range);
  if (!(fx.linked > s.elapsed - .1)) fx.link = Math.max(0, fx.link - dt / 5);
  if (fx.tether) {
    const e = s.enemies.find(unit => unit.id === fx.tether.id), foot = p.feet[fx.tether.foot]; fx.tether.braced = p.braced && Math.abs(p.speed) < 3 ? fx.tether.braced + dt : 0; foot.health = Math.max(10, foot.health - 3 * dt);
    if (!e || unitOver(s, e) || Math.abs(e.x - p.x) < 230 || fx.tether.braced > 3) { fx.tether = null; if (e) e.timer = 5; api.emit(s, 'radio', 'Le câble est tombé.'); }
  }
  for (const person of g.people) {
    if (!person.alive || person.safe) continue;
    if (['leave', 'flee'].includes(person.role) && person.state === 'waiting' && p.x > person.when) person.state = 'walking';
    if (!['walking', 'revoked'].includes(person.state)) continue;
    const gap = person.goalX - person.x; if (Math.abs(gap) > 3) person.x += sign(gap) * Math.min(Math.abs(gap), 34 * dt); else if (person.state === 'walking' && (person.end === undefined || person.goalX === person.end)) person.safe = true;
    person.y = api.ground(s, person.x) - 17; if (person.state === 'walking' && !person.safe && !person.rig && person.role !== 'halt' && Math.abs(person.x - p.x) > 900) person.safe = true;
  }
  if (g.field) FIELD_RULES.update(s, dt, api);
  const job = g.job; if (job) {
    const at = job.kind === 'unit' ? s.enemies.find(e => e.id === job.id) : job.kind === 'mine' ? FIELD_RULES.target(s, job.id) : siteOf(s, job.id);
    if (!at || at.destroyed || at.dead || !near(at.x, p.x, job.reach) || Math.abs(p.speed) > LIMITS.still) { g.job = null; api.emit(s, 'radio', 'Interrompu.'); }
    else { job.progress = Math.min(1, job.progress + dt / job.time); if (job.progress >= 1) { g.job = null; complete(s, at, job.kind, api); } }
  }
  for (const gate of g.gates) { const site = siteOf(s, gate.site); gate.open = Boolean(site?.done || site?.destroyed); }
}
const COMPLETED = { brush: 'Le feu est étouffé. Il ne fume plus.', stairs: 'L’escalier est debout. Ils descendent un par un.', wreck: 'L’épave est sortie de la voie.', papers: 'Copie à bord. L’original reste où il est.', winch: 'Le portique est levé. Passez comme vous voulez.', prop: 'Étais serrés. Ça porte le double.', gauge: 'Plancher sondé.', parley: 'Guetteur : « Vous n’avez pas tiré. Alors je n’ai rien vu. »', marker: 'La borne répond, plus bas. Vous pouvez passer.', pump: 'Milicien : « Elle tourne. Alors passez. »', circuit: 'Circuit isolé. Il peut lever la main, il ne tient plus rien.', bracelets: 'Les bracelets sont muets.', lever: 'Aiguillage bloqué.', valve: 'Vanne fermée. L’eau va s’éclaircir.', conduit: 'Conduite fermée. Il redescend.', cooler: 'Le bac se remplit. Elles descendent vers le froid.', leak: 'Courant coupé. L’eau s’éteint.', generator: 'Générateur arrêté. Quelqu’un viendra demander pourquoi.' };
function complete(s, at, kind, api) {
  const g = s.engagement;
  if (kind === 'unit') { at.mode = 'confiscated'; free(s, person => person.role === 'read'); for (const person of s.engagement.people) if (person.state === 'revoked' && person.alive) { person.state = 'walking'; person.goalX = person.x - 620; } api.emit(s, 'objective', 'Registre saisi. Les numéros n’appellent plus personne.'); return; }
  if (kind === 'mine') return FIELD_RULES.lifted(s, at, api);
  at.done = s.elapsed; if (at.kind !== 'stone') api.emit(s, 'objective', COMPLETED[at.kind]); if (g.field) FIELD_RULES.worked(s, at, api);
}
function workNearby(s) {
  const g = s.engagement, p = s.player, clerk = s.enemies.find(e => e.type === 'EN37' && !unitOver(s, e) && near(e.x, p.x, 170));
  if (clerk) return { kind: 'unit', id: clerk.id, time: 2.5, reach: 190, prompt: 'Prendre le registre' };
  const mine = g.field && FIELD_RULES.work(s); if (mine) return mine;
  const site = g.sites.filter(item => item.work && !item.done && !item.destroyed && !item.hidden && near(item.x, p.x, LIMITS.work)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  if (!site || site.kind === 'parley' && (g.alerts.signal !== undefined || s.stats.shots > 0)) return null;
  return { kind: 'site', id: site.id, time: s.walker.winch && ['winch', 'prop', 'wreck'].includes(site.kind) ? Math.round(site.work * FIELD.winch * 10) / 10 : site.work, reach: LIMITS.work + 20, prompt: site.prompt };
}
export function engagementInteraction(s) {
  const g = s.engagement, fx = g.effects;
  if (fx.link > .12) return `E · Mode local (liaison ${Math.round(fx.link * 100)} %)`;
  if (g.job) return `${g.job.prompt} ${Math.round(g.job.progress * 100)} % · ne bougez pas`;
  const work = workNearby(s); if (work) return `E · ${work.prompt} (${String(work.time).replace('.', ',')} s, à l’arrêt)`;
  return !g.overlay && Math.abs(s.player.x - s.extraction.x) < 250 && !s.extraction.active ? 'Sortie fermée · objectifs incomplets' : '';
}
export function interactEngagement(s, api) {
  const g = s.engagement, fx = g.effects;
  if (fx.link > .12) { fx.link = 0; fx.localUntil = s.elapsed + 10; fx.locked = s.elapsed + 1.2; api.emit(s, 'radio', 'Mode local. Le calculateur n’écoute plus que vous.'); return true; }
  if (g.job) return false; const work = workNearby(s); if (!work) return false;
  if (Math.abs(s.player.speed) > LIMITS.still) { api.emit(s, 'radio', 'À l’arrêt d’abord.'); return false; }
  g.job = { ...work, progress: 0 }; return true;
}

export function engagementObjectives(s) {
  const goals = s.mission.engagement.goals.map(goal => {
    if (goal.life || goal.notes) return natureGoal(s, goal);
    if (goal.gate || goal.deck) return soilGoal(s, goal);
    if (goal.lane || goal.papers) return fieldGoal(s, goal);
    const site = goal.site && siteOf(s, goal.site), units = s.enemies.filter(e => goal.units.includes(e.type)), lost = site?.destroyed;
    const rig = goal.rig && s.engagement.rigs.find(item => item.type === goal.rig); if (rig) { const wrecked = rig.destroyed || rig.over, done = wrecked || rig.safe; return { id: goal.id, label: wrecked ? `${goal.label} : perdu` : goal.label, current: done ? 1 : 0, target: 1, complete: done, lost: Boolean(wrecked) }; }
    if (goal.role) { const crew = s.engagement.people.filter(person => person.role === goal.role), out = crew.length > 0 && crew.every(person => !person.alive || person.safe), dead = crew.filter(person => !person.alive).length; return { id: goal.id, label: dead ? `${goal.label} : ${dead} mort${dead > 1 ? 's' : ''}` : goal.label, current: out ? 1 : 0, target: 1, complete: out, lost: dead > 0 }; }
    const complete = lost || units.every(e => unitOver(s, e) || !goal.site && s.player.x - e.x > 800);
    return { id: goal.id, label: lost ? `${goal.label} : perdu` : goal.label, current: complete ? 1 : 0, target: 1, complete, lost: Boolean(lost) };
  });
  s.extraction.active = goals.every(goal => goal.complete);
  goals.push({ id: 'extract', label: 'Rejoindre la sortie', current: s.status === 'won' ? 1 : 0, target: 1, complete: s.status === 'won' });
  return goals;
}
const ENDINGS = { surrendered: 'rendu', left: 'parti', calm: 'apaisé', immobilised: 'immobilisé', confiscated: 'désarmé' };
/** What became of each adversary and of the people around: the debrief reads only this. */
export function engagementReport(s) {
  const g = s.engagement, units = s.enemies.filter(e => unitPresent(s, e) || hidden(e) || e.dead || e.mode === 'left').map(e => ({ type: e.type, name: unitName(e), end: e.dead ? 'neutralisé' : ENDINGS[e.mode] || 'laissé derrière' }));
  return { units, down: units.filter(u => u.end === 'neutralisé').length, spared: units.filter(u => ['rendu', 'parti', 'apaisé', 'immobilisé', 'désarmé'].includes(u.end)).length, people: g.people.length,
    lost: g.people.filter(person => !person.alive || person.state === 'gone').length, sites: g.sites.filter(site => site.destroyed && !['wall', 'feed', 'lever', 'debris', 'rock', 'brush', 'leak', 'generator', 'valve', 'cooler', 'conduit', 'winch', 'prop', 'gauge', 'emitter', 'box', 'wreck'].includes(site.kind)).map(site => site.label || site.id), nature: natureReport(s), soil: soilReport(s), field: fieldReport(s), evacuated: g.evacuated, executed: g.executed, docs: g.sites.find(site => site.docs !== undefined)?.docs ?? null,
    rigs: g.rigs.map(rig => ({ type: rig.type, name: rig.name, end: rig.destroyed ? 'perdu' : rig.safe ? 'arrivé' : 'laissé derrière', load: rig.load && rig.safe ? rig.load : 0, of: rig.load, unit: rig.unit })), sowing: s.enemies.some(e => e.type === 'VE13') ? g.alerts.harvest === undefined : null };
}
export function engagementOutcome(s) {
  const r = engagementReport(s), bits = r.nature && !r.units.length ? [] : [`${r.down} adversaire${r.down > 1 ? 's' : ''} neutralisé${r.down > 1 ? 's' : ''}, ${r.spared} qui ${r.spared > 1 ? 'ont' : 'a'} cessé sans mourir.`];
  if (r.nature) { bits.unshift(`${r.nature.seen} espèce${r.nature.seen > 1 ? 's' : ''} relevée${r.nature.seen > 1 ? 's' : ''} sur ${r.nature.species}.`); if (r.nature.harmed) bits.push(`${r.nature.harmed} ${r.nature.harmed > 1 ? 'bêtes perdues' : 'bête perdue'}.`); }
  if (r.soil) for (const deck of r.soil.decks) bits.push(`${deck.name.replace(/^./, c => c.toUpperCase())} ${deck.broken ? 's’est effondré.' : `tient encore, usé à ${deck.fatigue} %.`}`);
  if (r.field?.mines) bits.push(`${r.field.lifted} mine${r.field.lifted > 1 ? 's' : ''} retirée${r.field.lifted > 1 ? 's' : ''} sur ${r.field.mines}${r.field.blown ? `, ${r.field.blown} sautée${r.field.blown > 1 ? 's' : ''} sous vous` : ''}.`);
  if (r.field?.papers) bits.push(`${r.field.kept} copie${r.field.kept > 1 ? 's' : ''} sur ${r.field.papers}${r.field.sent ? `, dont ${r.field.sent} déjà transmise${r.field.sent > 1 ? 's' : ''}` : ''}.`);
  if (r.people) bits.push(r.lost ? `${r.lost} personne${r.lost > 1 ? 's' : ''} perdue${r.lost > 1 ? 's' : ''} sur ${r.people}.` : `Les ${r.people} personnes sont vivantes.`);
  for (const rig of r.rigs) bits.push(`${rig.name} : ${rig.end}.`); if (r.sowing === false) bits.push('Le Sillon ne sèmera pas cette saison.');
  if (r.sites.length) bits.push(`Perdu : ${r.sites.join(', ').toLowerCase()}.`); if (r.executed) bits.push(`${r.executed} homme${r.executed > 1 ? 's' : ''} touché${r.executed > 1 ? 's' : ''} après reddition.`); if (r.docs !== null) bits.push(`${r.docs} dossier${r.docs > 1 ? 's' : ''} sur 6 à lire.`);
  return bits.join(' ');
}
