/** Support weapons and active modules. Same clock, same projectiles and same collisions as the rest of the game. */
import { armOf } from './equipment.mjs';
import { noticedAt } from './machine-simulation.mjs';
import { throwLine, salvage } from './field-simulation.mjs';

const GRAVITY = 620, MUZZLE = legs => legs === 4 ? 112 : legs === 6 ? 101 : 92;
const HOLD = 4, STUN = 5, JAM = 6, JAM_RANGE = 620, ARC_RANGE = 360, SMOKE_LIFE = 10, SMOKE_RADIUS = 190, PLATE_LIFE = 14, PLATE_HP = 420, CABLE = 720;
export const ARM_RANGES = Object.freeze({ JAM_RANGE, ARC_RANGE, CABLE });
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** How far off the hull is noticed, compared with an ordinary walker. */
export function sightFactor(s) {
  const w = s.walker, p = s.player, burnt = w.coating && p.hull < p.maxHull / 2;
  return noticedAt(s) * (w.quiet && p.heat < 35 && !burnt ? w.quiet : 1) * (w.visible || 1) * (s.loadout && s.loadout.jamUntil > s.elapsed ? 1.25 : 1);
}
/** Smoke stands between two points when the segment crosses a cloud. */
export function smoked(s, ax, ay, bx, by) {
  return Boolean(s.loadout) && s.loadout.clouds.some(cloud => {
    const dx = bx - ax, dy = by - ay, t = clamp(((cloud.x - ax) * dx + (cloud.y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(ax + dx * t - cloud.x, ay + dy * t - cloud.y) < cloud.r;
  });
}
/** A unit that cannot act: jammed drone, frozen machine, vehicle on the cable. */
export function unitHeld(s, enemy) {
  const l = s.loadout; if (!l) return false;
  return l.jamUntil > s.elapsed && enemy.kind === 'air' && Math.abs(enemy.x - s.player.x) < JAM_RANGE || l.holds.some(hold => hold.id === enemy.id && hold.until > s.elapsed);
}
export const platesOf = s => s.loadout?.plate ? [s.loadout.plate] : [];
export function hitPlate(s, damage, api) {
  const plate = s.loadout.plate; plate.hp -= damage; api.particles(s, plate.x, plate.y, 'spark', 5);
  if (plate.hp <= 0) { s.loadout.plate = null; api.emit(s, 'radio', 'La plaque est tombée.'); }
}
export function addCloud(s, x, y, api) {
  s.loadout.clouds = [...s.loadout.clouds.slice(-2), { x, y: Math.min(y, api.ground(s, x)) - 70, r: SMOKE_RADIUS, from: s.elapsed, until: s.elapsed + SMOKE_LIFE }];
  api.emit(s, 'radio', 'Écran en place.', x, y);
}
export function hookEnemy(s, enemy, api) {
  if (enemy.dead) return;
  if (enemy.kind !== 'vehicle' || enemy.w > 180) { api.emit(s, 'radio', 'Le crochet glisse. Trop lourd, ou rien à accrocher.'); return; }
  s.loadout.holds.push({ id: enemy.id, kind: 'cable', until: s.elapsed + HOLD });
}
/** The capacitor swallows one overheat, whatever caused it, then needs a minute. */
export function absorbHeat(s, api) {
  const l = s.loadout, p = s.player;
  if (!l || !s.walker.pulse || s.elapsed < l.pulseAt) return false;
  p.heat = 50; p.overheated = false; l.pulseAt = s.elapsed + s.walker.pulse;
  api.emit(s, 'radio', 'Condensateur vidé. Une minute avant le prochain.'); return true;
}
export function overheat(s, api) {
  if (!absorbHeat(s, api)) { s.player.overheated = true; api.emit(s, 'overheat', 'Surchauffe. Ventilez le réacteur.'); }
}
/** Tiles take the first blows. Returns what is left for the hull. */
export function throughTiles(s, damage) {
  if (!s.loadout?.tiles) return damage;
  const taken = Math.min(s.loadout.tiles, damage); s.loadout.tiles -= taken; return damage - taken;
}
/** Velocity that lands a shell on a point, for a flight of `time` seconds. */
const lob = (x, y, tx, ty, time) => ({ vx: (tx - x) / time, vy: (ty - y - GRAVITY * time * time / 2) / time, gravity: GRAVITY, life: time + 1.2 });

const FIRE = {
  AR02: (s, m, api) => api.shot({ ...m.ray(1150, .05), type: 'bullet', damage: 8, life: .42 }),
  AR03: (s, m, api) => { api.shot({ ...m.ray(1500, .004), type: 'rocket', damage: 240, radius: 4, blast: 45, life: 1.6 }); s.player.stability = Math.max(0, s.player.stability - 38); s.cameraShake = Math.max(s.cameraShake, .4); },
  AR04: (s, m, api) => api.shot({ ...m.ray(3200, 0), type: 'bullet', kind: 'rail', damage: 210, pierce: true, life: .9 }),
  AR05: (s, m, api) => {
    for (let i = -3; i <= 3; i++) api.shot({ ...m.ray(1100, 0, i * .07), type: 'bullet', damage: 15, air: 2.4, life: .38 });
    for (const shot of s.projectiles) if (shot.team === 'enemy' && shot.type === 'rocket' && Math.hypot(shot.x - m.x, shot.y - m.y) < 380 && Math.abs(Math.atan2(Math.sin(Math.atan2(shot.y - m.y, shot.x - m.x) - m.angle), Math.cos(Math.atan2(shot.y - m.y, shot.x - m.x) - m.angle))) < .4) { shot.life = 0; api.particles(s, shot.x, shot.y, 'spark', 8); }
  },
  AR06: (s, m, api) => {
    const target = s.enemies.filter(e => !e.dead && api.present(s, e) && ['air', 'vehicle', 'turret'].includes(e.kind) && Math.hypot(e.x - m.x, e.y - m.y) < ARC_RANGE && (e.x - s.player.x) * Math.cos(m.angle) > -40).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
    if (!target) return 'Rien de métallique à portée.';
    s.loadout.holds.push({ id: target.id, kind: 'arc', until: s.elapsed + STUN }); s.loadout.flash = { x: target.x, y: target.y, until: s.elapsed + .28 };
  },
  AR07: (s, m, api) => { const x = m.aimX(120, 720); api.shot({ x: m.x, y: m.y, ...lob(m.x, m.y, x, api.ground(s, x), .9), type: 'bullet', kind: 'smoke', damage: 0, radius: 4 }); },
  AR08: (s, m, api) => { const side = Math.cos(m.angle) < 0 ? -1 : 1, x = s.player.x + side * 120; api.shot({ x, y: api.ground(s, x) - 16, vx: side * 430, vy: 0, type: 'rocket', kind: 'torpedo', damage: 250, radius: 6, blast: 110, life: 3.2 }); },
  AR09: (s, m, api) => { if (Math.abs(s.player.aimX - m.x) < 300) return 'Trop près pour le mortier.'; const x = m.aimX(300, 1500); api.shot({ x: m.x, y: m.y, ...lob(m.x, m.y, x, api.ground(s, x), clamp(Math.abs(x - m.x) / 560, 1.1, 2.4)), type: 'rocket', kind: 'shell', damage: 190, radius: 5, blast: 150 }); },
  AR10: (s, m, api) => api.shot({ ...m.ray(1120, 0), type: 'bullet', kind: 'blade', damage: 130, pierce: true, radius: 14, life: .1 }),
  AR11: (s, m, api) => { if (Math.abs(s.player.aimX - m.x) < 500) return 'Trop près. Vous seriez dedans.'; const x = m.aimX(500, 2200); api.shot({ x: m.x, y: m.y, ...lob(m.x, m.y, x, api.ground(s, x), clamp(Math.abs(x - m.x) / 700, 1.3, 2.8)), type: 'rocket', kind: 'shell', damage: 620, radius: 8, blast: 220 }); s.cameraShake = Math.max(s.cameraShake, .8); },
  AR12: (s, m, api) => { const x = m.aimX(120, 460); api.shot({ x: m.x, y: m.y, ...lob(m.x, m.y, x, api.ground(s, x), .75), type: 'rocket', kind: 'shell', damage: 90, radius: 4, blast: 110, bounces: 1 }); },
  AR13: s => { s.loadout.jamUntil = s.elapsed + JAM; },
  AR14: (s, m, api) => api.shot({ ...m.ray(980, 0), type: 'bullet', kind: 'harpoon', damage: 18, radius: 4, life: .62 }),
  AR15: (s, m, api) => api.shot({ ...m.ray(4000, 0), type: 'bullet', kind: 'beam', damage: 10, radius: 3, life: .2 }),
  AR16: (s, m, api) => { const side = Math.cos(m.angle) < 0 ? -1 : 1, x = s.player.x + side * (s.player.width / 2 + 95); s.loadout.plate = { x, y: api.ground(s, x) - 85, w: 22, h: 170, hp: PLATE_HP, maxHp: PLATE_HP, until: s.elapsed + PLATE_LIFE }; },
  AR17: (s, m, api) => { const x = m.aimX(160, 640); api.shot({ x: m.x, y: m.y, ...lob(m.x, m.y, x, api.ground(s, x), .9), type: 'bullet', kind: 'probe', damage: 12, radius: 4 }); },
  AR18: (s, m, api) => throwLine(s, Math.cos(m.angle) < 0 ? -1 : 1, api),
};

export function updateArms(s, dt, trigger, api) {
  const l = s.loadout, p = s.player, arm = armOf(l.arm);
  l.clouds = l.clouds.filter(cloud => cloud.until > s.elapsed);
  if (l.plate && l.plate.until <= s.elapsed) l.plate = null;
  if (l.flash && l.flash.until <= s.elapsed) l.flash = null;
  l.holds = l.holds.filter(hold => {
    const enemy = s.enemies.find(item => item.id === hold.id);
    if (!enemy || enemy.dead || hold.until <= s.elapsed || hold.kind === 'cable' && Math.abs(enemy.x - p.x) > CABLE) return false;
    if (hold.kind === 'cable' && Math.abs(enemy.x - p.x) > 260) enemy.x += Math.sign(p.x - enemy.x) * 46 * dt;
    return true;
  });
  if (p.move || Math.abs(p.speed) > 3 || p.feet.some(foot => !foot.contact) || p.fireCooldown > 0) l.stillSince = s.elapsed;
  if (l.salvaged) salvage(s, api);
  if (!arm) { if (trigger) api.rocket(s); return; }
  if (!trigger) { l.charge = 0; l.held = false; return; }
  const refuse = text => { if (l.refusedAt === null || s.elapsed - l.refusedAt > 2.5) { l.refusedAt = s.elapsed; api.emit(s, 'radio', text); } l.charge = 0; };
  if (p.venting || p.overheated || p.reloadTime > 0 || p.rocketCooldown > 0) { l.charge = 0; return; }
  if (p.rockets <= 0) return refuse(`${arm.name} : plus rien à tirer.`);
  if (arm.stance && p.feet.some(foot => !foot.contact)) return refuse(`${arm.name} : tous les pieds au sol d’abord.`);
  if (arm.stance === 'braced' && !p.braced) return refuse(`${arm.name} : ancrez la machine.`);
  if (arm.energy && p.energy < arm.energy) return refuse(`${arm.name} : pas assez d’énergie.`);
  if (arm.charge) { if (l.held) return; l.charge = Math.min(1, l.charge + dt / arm.charge); if (l.charge < 1) return; l.charge = 0; l.held = true; }
  const angle = p.aimAngle, mx = p.x + 9 + Math.cos(angle) * MUZZLE(s.walker.legs), my = p.y + 8 + Math.sin(angle) * MUZZLE(s.walker.legs);
  const mount = { angle, x: mx, y: my,
    ray(speed, spread, offset = 0) { const a = angle + offset + (spread ? (api.random(s) - .5) * 2 * spread : 0); return { x: mx, y: my, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed }; },
    aimX(low, high) { const side = p.aimX < p.x ? -1 : 1; return p.x + side * clamp(Math.abs(p.aimX - p.x), low, high); } };
  const refused = FIRE[arm.id](s, mount, { ...api, shot: shot => api.shoot(s, shot) });
  if (refused) return refuse(refused);
  p.rockets--; p.rocketCooldown = arm.cooldown; p.energy = Math.max(0, p.energy - (arm.energy || 0)); p.heat = Math.min(100, p.heat + arm.heat);
  s.stats.shots++; api.emit(s, ['AR02', 'AR05', 'AR10', 'AR15'].includes(arm.id) ? 'shot' : 'rocket', '', mx, my);
  if (p.heat >= 100) overheat(s, api);
}
/** What the ground microphone hears: only when nothing moves aboard, and only what is outside the picture. */
export function heardUnits(s, present) {
  if (!s.walker.listening || !s.loadout || s.elapsed - s.loadout.stillSince < 1.5) return [];
  return s.enemies.filter(e => !e.dead && present(s, e) && e.kind !== 'air' && Math.abs(e.x - s.player.x) > 620 && Math.abs(e.x - s.player.x) < s.walker.listening).map(e => ({ side: Math.sign(e.x - s.player.x), distance: Math.abs(e.x - s.player.x), kind: e.kind }));
}
