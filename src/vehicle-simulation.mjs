/** Behaviour of the vehicles of the training grounds. Receives the shared moves so that a hull and a soldier follow the same rules. */
import { FRIENDS } from './vehicles.mjs';

const sign = (value, fallback = 1) => value > 0 ? 1 : value < 0 ? -1 : fallback;
const near = (a, b, r) => Math.abs(a - b) < r;
export const VEHICLE_LIMITS = Object.freeze({ turn: 2.6, repair: 6, motif: 5, pad: 520, blast: 190, trips: 3, seats: 3, fuel: 14 });

// --- Parts ------------------------------------------------------------------
export const makeParts = list => (list || []).map(part => ({ ...part, maxHp: part.hp, broken: false }));
export const partBox = (e, part) => ({ x: e.x + (e.facing || 1) * part.dx, y: e.y + part.dy, w: part.w, h: part.h });
const intact = (e, id) => e.parts.some(part => part.id === id && !part.broken);
export const partOpen = (e, part) => !part.broken && (part.stage === undefined || part.stage === e.stage) && (!part.mode || part.mode === e.mode);
/** The part on the line of a shot, nearest first. A rear part only answers to a shot that comes from behind. */
export function partOnLine(e, shot, segment) {
  let best = null, at = Infinity;
  for (const part of e.parts || []) if (partOpen(e, part) && (!part.rear || Math.sign(shot.vx) === e.facing)) {
    const box = partBox(e, part), t = segment(shot.prevX, shot.prevY, shot.prevX + shot.vx * .6, shot.prevY + shot.vy * .6, box.x, box.y, box.w, box.h, 3); if (t !== null && t < at) { at = t; best = part; }
  }
  return best;
}

export function vehicleRules({ walk, aim, rest, shoot, leave, surrender, device, boom, living, exposed, siteOf }) {
  const turn = (e, k, dt) => { const facing = sign(k.p.x - e.x, e.facing); if (facing === e.facing) { e.clock2 = 0; return true; } e.clock2 = (e.clock2 || 0) + dt; if (e.clock2 > VEHICLE_LIMITS.turn) { e.facing = facing; e.clock2 = 0; } return false; };
  const stop = (s, e, api, text) => { e.mode = 'immobilised'; rest(e); if (s.engagement.effects.tether?.id === e.id) s.engagement.effects.tether = null; if (s.engagement.effects.haul?.id === e.id) s.engagement.effects.haul = null; if (text) api.emit(s, 'radio', text); };
  const alert = (s, name) => { s.engagement.alerts[name] = s.elapsed; };
  const nearestFoot = (k, x) => k.p.feet.reduce((a, b) => Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b);

  const BREAK = {
    VE03(s, e, part, api) { if (part.id === 'moteur') stop(s, e, api, 'Le moteur a calé. L’équipage sort par la trappe arrière.'); else api.emit(s, 'radio', 'Tess : « Chenilles au sol. Il ne tournera plus. Passe derrière. »'); },
    VE04(s, e, part, api) { stop(s, e, api, 'Un vérin a lâché. Le lanceur s’est couché sur le côté.'); },
    VE05(s, e, part, api) {
      const early = s.engagement.alerts.ramp === undefined; alert(s, 'ramp'); stop(s, e, api, early ? null : 'Le transport ne bougera plus.');
      if (early) { let i = 0; for (const mate of living(s, e.squad)) if (mate !== e) { mate.x = e.x - 60 + i++ * 34; surrender(s, mate, api, 'La rampe s’ouvre. Ils sortent les mains vides.'); } }
    },
    VE06(s, e, part, api) { e.mode = 'home'; api.emit(s, 'radio', 'Il ne voit plus rien. Il rentre.'); },
    VE07(s, e, part, api) { stop(s, e, api, 'La jupe est crevée. Le patin s’est posé.'); },
    VE08(s, e, part, api) { const haul = s.engagement.effects.haul; if (haul?.id === e.id) haul.lines = haul.lines.filter(id => id !== part.id); if (e.parts.every(item => item.broken)) stop(s, e, api, 'Plus de treuil. La barge coupe ses moteurs.'); else api.emit(s, 'radio', 'Un câble de moins.'); },
    VE10(s, e, part, api) { if (part.id === 'trappe') { e.mode = ''; return api.emit(s, 'radio', 'La trappe est tordue. Il ne lancera plus rien.'); } for (const mate of living(s, e.squad)) if (mate !== e) { mate.mode = 'calm'; mate.phase = 'idle'; mate.telegraph = 0; } stop(s, e, api, 'Générateur coupé. Les drones se posent où ils sont.'); },
    VE11(s, e, part, api) { stop(s, e, api, 'La tête a fendu. La foreuse reste au soleil.'); },
    VE13(s, e, part, api) { if (part.id === 'transmission') { alert(s, 'harvest'); api.emit(s, 'radio', 'Tess : « Ça, c’était la transmission. Ils n’en ont pas d’autre pour les semis. »'); } else if (part.id === 'pompe') api.emit(s, 'radio', 'Les lames s’arrêtent.'); else surrender(s, e, api, 'Cabine : « On coupe tout. On était là pour garder le chemin, c’est tout. »'); },
    VE16(s, e, part, api) {
      if (e.parts.some(item => item.stage === e.stage && !item.broken)) return; e.stage++; e.mode = ''; e.clock = 0; e.timer = 2; rest(e); s.cameraShake = Math.max(s.cameraShake, .6);
      if (e.stage === 1) return api.emit(s, 'radio', 'Sera : « Il n’a plus de canons. Il va marcher sur nous. »'); if (e.stage === 2) return api.emit(s, 'radio', 'Le croiseur s’est affaissé. Il appelle encore, écoute le relais.');
      for (let i = 0; i < 8; i++) { const x = e.x + 60 + i * 22; s.engagement.people.push({ id: `equipage-${i + 1}`, role: 'crew', x, y: api.ground(s, x) - 17, w: 18, h: 34, hp: 50, alive: true, safe: false, fleeing: false, state: 'walking', goalX: x + 210, when: 0 }); }
      surrender(s, e, api, 'Commandant du Décret : « Huit personnes sortent par l’arrière. Vous tirez, ou vous comptez ? »');
    },
  };

  const BRAINS = {
    VE03(s, e, dt, k, api) {
      const mobile = intact(e, 'chenilles'), front = mobile ? turn(e, k, dt) : sign(k.p.x - e.x, e.facing) === e.facing; e.timer -= dt;
      if (!front || k.d > e.range) return rest(e); if (e.phase !== 'attack') { if (mobile && k.d > 520) e.x += e.facing * e.speed * dt; if (e.timer > 0 || !k.see) return rest(e); }
      aim(e, dt, k.p.x + k.p.speed * .3, k.p.y + 10, e.windup, () => { shoot(s, e, api, { from: [e.x + e.facing * 108, e.y - 24] }); api.particles(s, e.x + e.facing * 110, e.y - 24, 'smoke', 5); });
    },
    VE04(s, e, dt, k, api) {
      e.clock += dt; if (e.mode === 'move') { rest(e); walk(s, e, e.mark, dt, 46); e.facing = sign(k.p.x - e.x); if (e.clock > 4.5) { e.mode = ''; e.clock = 0; } return; }
      if (e.mode !== 'set') { rest(e); if (k.d > e.range || !k.see) { e.clock = 0; return; } e.facing = sign(k.p.x - e.x); if (e.clock > 1) { e.mode = 'set'; e.clock = 0; e.steps = 0; } return; }
      e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 2.6); e.targetX = k.p.x; e.targetY = api.ground(s, k.p.x) - 6;
      if (e.clock < 2.6) return; if (e.steps < 3) { if (e.clock > 2.6 + e.steps * .5) { s.engagement.zones.push({ x: k.p.x + (e.steps - 1) * 90 + k.p.speed, r: 105, at: s.elapsed + 2.2, damage: 24, shots: 1 }); api.particles(s, e.x - e.facing * 40, e.y - 50, 'smoke', 8); e.steps++; } return; }
      if (e.clock > 6) { rest(e); e.mode = 'move'; e.clock = 0; e.mark = e.x + (e.x > k.p.x ? 1 : -1) * 190; if (e.mark > s.mission.length - 120) e.mark = e.x - 190; }
    },
    VE05(s, e, dt, k, api) {
      const g = s.engagement, squad = living(s, e.squad).filter(mate => mate !== e); rest(e); if (k.p.x < e.when) return;
      if (e.mode === 'leave') { e.facing = 1; return leave(s, e, dt, 80); }
      if (e.mode === 'open') { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 2); e.targetX = e.x - e.facing * 90; e.targetY = api.ground(s, e.targetX) - 6; if (e.clock >= 2) { alert(s, 'ramp'); squad.forEach((mate, i) => { mate.x = e.x + e.facing * (30 + i * 40); mate.timer = 1 + i * .4; }); e.mode = 'wait'; e.clock = 0; api.emit(s, 'radio', 'Rampe ouverte. Trois hommes.'); } return; }
      if (e.mode === 'wait') { if (squad.length > 1) return; e.clock += dt; if (e.clock > 3) { for (const item of g.casualties) if (!item.done && near(item.x, e.x, 420)) { item.done = true; g.evacuated++; } e.mode = 'leave'; api.emit(s, 'radio', 'Le transport charge ses blessés et recule. Laisse-le partir.'); } return; }
      if (k.d > 1100) return; e.facing = sign(k.p.x - e.x); if (k.d > 520) e.x += e.facing * e.speed * dt; else { e.mode = 'open'; e.clock = 0; }
    },
    VE06(s, e, dt, k, api) {
      const p = k.p, height = api.ground(s, e.x) - 290; e.clock += dt; e.y += (height - e.y) * Math.min(1, dt * 2); if (e.mode === 'home') { e.y -= 60 * dt; return leave(s, e, dt, 260); }
      if (p.x < e.when) return rest(e);
      if (e.mode === 'pass') { e.phase = 'recover'; e.x += e.facing * e.speed * dt; if (near(e.x, e.lane[0], e.lane[1]) && Math.abs(e.x - e.mark) > 115) { e.mark = e.x; s.engagement.zones.push({ x: e.x + e.facing * 30, r: 78, at: s.elapsed + .35, damage: e.damage, shots: 1 }); } if ((e.x - e.lane[0]) * e.facing > 700) { e.mode = 'out'; e.clock = 0; e.lane = null; } return; }
      const side = p.x + (e.x > p.x ? 1 : -1) * 640; if (e.mode !== 'mark') { rest(e); walk(s, e, side, dt, 260); if (e.clock > 3 && near(e.x, side, 60)) { e.mode = 'mark'; e.clock = 0; e.lane = [p.x + p.speed * .6, 300]; e.facing = sign(p.x - e.x); } return; }
      e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 1.7); e.targetX = e.lane[0]; e.targetY = api.ground(s, e.lane[0]) - 6; if (e.clock > 1.7) { e.mode = 'pass'; e.mark = -999; }
    },
    VE07(s, e, dt, k, api) {
      const tied = s.engagement.effects.tether?.id === e.id, home = e.spawnX; e.v ||= 0; e.timer -= dt; const goal = tied || e.timer > 0 || e.mode === 'back' ? home : k.p.x + (e.x > k.p.x ? 1 : -1) * (k.see ? 340 : 265);
      if (k.p.x < e.when || k.d > e.range + 200) return rest(e);
      const want = Math.max(-1, Math.min(1, (goal - e.x) / 160)) * e.speed; e.v += Math.max(-240 * dt, Math.min(240 * dt, want - e.v)); e.x += e.v * dt * (tied ? .25 : 1); e.facing = tied ? sign(k.p.x - e.x) : sign(e.v, e.facing);
      if (e.mode === 'back') { rest(e); if (near(e.x, home, 40)) { e.mode = ''; e.timer = Math.max(e.timer, 2.5); } return; }
      if (e.phase !== 'attack' && (tied || e.timer > 0 || k.d > 470 || k.d < 240 || !k.see)) return rest(e);
      e.facing = sign(k.p.x - e.x); const foot = nearestFoot(k, e.x); aim(e, dt, foot.x, foot.y - 40, .9, () => { shoot(s, e, api, { kind: 'barb', speed: 800 }); e.mode = 'back'; });
    },
    VE08(s, e, dt, k, api) {
      const fx = s.engagement.effects, free = e.parts.filter(item => !item.broken && !fx.haul?.lines.includes(item.id)); e.facing = -1; e.x = e.spawnX + Math.sin(s.elapsed * .35) * 60; e.timer -= dt;
      if (fx.haul && k.d > e.range + 160) { fx.haul = null; api.emit(s, 'radio', 'Trop loin : les câbles ont cassé.'); }
      if (e.phase !== 'attack' && (e.timer > 0 || k.d > e.range || !k.see || !free.length)) return rest(e);
      const foot = nearestFoot(k, e.x), winch = partBox(e, free[0] || e.parts[0]);
      aim(e, dt, foot.x, foot.y - 30, 1.5, () => { if (!free.length || k.d > e.range) return; (fx.haul ||= { id: e.id, lines: [], braced: 0 }).lines.push(free[0].id); api.particles(s, winch.x, winch.y, 'dust', 6); api.emit(s, 'radio', fx.haul.lines.length > 1 ? 'Deux câbles ! Il nous tire vers l’eau.' : 'Un câble sur la jambe. Il en reste un.'); });
    },
    VE09(s, e, dt, k) {
      const g = s.engagement; if (k.p.x < e.when || k.d > e.range) return rest(e); e.mark ||= 1;
      const goal = k.p.x + e.mark * 270, rock = g.sites.find(site => site.kind === 'rock' && !site.destroyed && (site.x - e.x) * sign(goal - e.x) > 0 && Math.abs(site.x - e.x) < site.w / 2 + e.w / 2 + 12);
      if (rock || walk(null, e, goal, dt)) e.mark *= -1; if (rock) e.clock = 0; e.timer -= dt; e.clock = k.see && k.d < 330 ? e.clock + dt : Math.max(0, e.clock - dt);
      if (e.clock < 2.6 || e.timer > 0) return rest(e); e.phase = 'attack'; e.telegraph = Math.min(1, (e.clock - 2.6) / 1.2); e.targetX = k.p.x; e.targetY = k.p.y;
      if (e.telegraph >= 1) { g.zones.push({ x: k.p.x + k.p.speed * .8, r: 110, at: s.elapsed + 2.2, damage: 22, shots: 1 }); e.clock = 0; e.timer = e.cooldown; rest(e); }
    },
    VE10(s, e, dt, k, api) {
      const g = s.engagement, drones = living(s, e.squad).filter(mate => mate !== e), stock = drones.filter(mate => g.alerts[mate.after] === undefined); e.facing = sign(k.p.x - e.x); e.timer -= dt; if (k.d > e.range) return rest(e);
      for (const mate of drones) if (g.alerts[mate.after] !== undefined && near(mate.x, e.x, 240) && mate.hp < mate.maxHp) mate.hp = Math.min(mate.maxHp, mate.hp + 10 * dt);
      if (e.mode === 'launch') { e.clock += dt; e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 1.6); e.targetX = e.x; e.targetY = e.y - 120; if (e.clock >= 1.6) { const mate = stock[0]; if (mate) { alert(s, mate.after); mate.x = e.x; mate.y = e.y - 60; } e.mode = ''; e.timer = 7; rest(e); } return; }
      rest(e); if (stock.length && intact(e, 'trappe')) { if (e.timer <= 0) { e.mode = 'launch'; e.clock = 0; } } else if (!drones.length || !stock.length && drones.length === 0) return leave(s, e, dt, 60); if (k.d < 380 && e.x < s.mission.length - 500) e.x += (e.x > k.p.x ? 1 : -1) * e.speed * dt;
    },
    VE11(s, e, dt, k, api) {
      const feed = siteOf(s, e.site); if (feed?.destroyed) { e.mode = 'out'; return stop(s, e, api, 'Plus de courant. La foreuse s’est arrêtée à mi-corps.'); } if (k.p.x < e.when || k.d > e.range && e.mode !== 'out') return rest(e); e.clock += dt;
      if (e.mode === '') { e.mode = 'under'; e.clock = 0; api.emit(s, 'radio', 'Quelque chose creuse. Regarde le sol.'); }
      if (e.mode === 'under') { rest(e); walk(s, e, k.p.x + k.p.speed * .9, dt); if (e.clock > 2.2 && near(e.x, k.p.x + k.p.speed * .9, 60)) { e.mode = 'rise'; e.clock = 0; } return; }
      if (e.mode === 'rise') { e.phase = 'attack'; e.telegraph = Math.min(1, e.clock / 1.7); e.targetX = e.x; e.targetY = api.ground(s, e.x) - 4; if (e.clock < 1.7) return; e.mode = 'out'; e.clock = 0; e.phase = 'recover'; e.telegraph = 0; e.facing = sign(k.p.x - e.x); api.particles(s, e.x, api.ground(s, e.x), 'dust', 26); api.emit(s, 'explosion', '', e.x, e.y); s.cameraShake = Math.max(s.cameraShake, .4);
        const struck = k.p.feet.filter(foot => near(foot.x, e.x, 100)); for (const foot of struck) foot.health = Math.max(10, foot.health - 24); if (struck.length) { k.p.stability = Math.max(0, k.p.stability - 40); api.hurt(s, e.damage, e.x, api.ground(s, e.x)); } return; }
      rest(e); if (e.clock > 4.5) { e.mode = 'under'; e.clock = 0; }
    },
    VE13(s, e, dt, k, api) {
      e.facing = -1; if (k.d > 620 || k.p.x > e.x + 150) return rest(e); if (!e.steps) { e.steps = 1; api.emit(s, 'radio', 'Haut-parleur du Sillon : « La récolte passe avant la colonne. Reculez. »'); }
      if (!intact(e, 'pompe')) return rest(e); e.phase = 'attack'; e.telegraph = .3 + .3 * Math.sin(s.elapsed * 6) ** 2; const front = e.x - 100, foot = nearestFoot(k, front); e.targetX = foot.x; e.targetY = foot.y - 10; if (k.d < 480 && e.x > e.spawnX - 180) e.x -= e.speed * dt;
      e.clock += dt; if (e.clock > .7 && near(foot.x, front, 46)) { e.clock = 0; foot.health = Math.max(10, foot.health - 11); api.hurt(s, e.damage, foot.x, foot.y); }
    },
    VE16(s, e, dt, k, api) {
      const p = k.p, g = s.engagement; e.facing = -1; e.timer -= dt; if (k.d > e.range) return rest(e); if (!e.seenYou) { e.seenYou = true; api.emit(s, 'radio', 'Un croiseur. Six jambes, deux canons, une voix.'); }
      if (e.stage === 0) { const guns = e.parts.filter(item => item.stage === 0 && !item.broken); if (e.phase !== 'attack' && e.timer > 0) return rest(e); const gun = guns[e.steps % guns.length], box = partBox(e, gun); aim(e, dt, p.x + p.speed * .25, p.y, e.windup, () => { for (const dy of [-10, 14]) shoot(s, e, api, { from: [box.x - 50, box.y], y: e.targetY + dy }); e.steps++; e.timer = guns.length > 1 ? 2 : 1.5; }); return; }
      if (e.stage === 1) { if (e.phase !== 'attack') { if (k.d > 300) e.x -= sign(e.x - p.x) * e.speed * dt; if (e.timer > 0 || k.d > 640) return rest(e); } aim(e, dt, e.x - 120, api.ground(s, e.x - 120) - 4, 1.6, () => { e.timer = 3.4; s.cameraShake = Math.max(s.cameraShake, .55); api.particles(s, e.x - 120, api.ground(s, e.x - 120), 'dust', 24); api.emit(s, 'explosion', '', e.x - 120, e.y); if (p.braced || Math.abs(e.x - p.x) > 700) return; for (const foot of p.feet) if (foot.contact) foot.health = Math.max(10, foot.health - 9); p.stability = Math.max(0, p.stability - 45); api.hurt(s, 13, p.x, p.groundY); }); return; }
      if (e.phase !== 'attack' && e.timer > 0) return rest(e); aim(e, dt, p.x + p.speed * .7, api.ground(s, p.x) - 4, 1.4, () => { g.zones.push({ x: e.targetX, r: 135, at: s.elapsed + 2, damage: 26, shots: 1 }); e.timer = 3.2; });
    },
  };

  // --- Friendly vehicles ----------------------------------------------------
  function bail(s, rig, api, goal) { for (let i = 0; i < rig.crew; i++) { const x = rig.x - 20 + i * 26; s.engagement.people.push({ id: `${rig.id}-equipage-${i + 1}`, role: 'bail', x, y: api.ground(s, x) - 17, w: 18, h: 34, hp: 50, alive: true, safe: false, fleeing: false, state: 'walking', goalX: goal ?? x - 420, when: 0, rig: goal ? rig.id : null }); } rig.crew = 0; }
  function hitRig(s, rig, damage, api, byPlayer = false) {
    if (rig.destroyed || rig.safe || rig.mode === 'left' || rig.mode === 'away') return; rig.hp = Math.max(0, rig.hp - damage); rig.hitAt = s.elapsed; api.particles(s, rig.x, rig.y, 'spark', 3); if (byPlayer && !rig.warned) { rig.warned = true; api.emit(s, 'radio', `${rig.name} : « C’est nous, ça ! »`); }
    if (rig.hp > 0) return; rig.destroyed = true; api.particles(s, rig.x, rig.y, 'blast', 14); api.particles(s, rig.x, rig.y, 'smoke', 12); api.emit(s, 'explosion', '', rig.x, rig.y); s.engagement.clouds = s.engagement.clouds.filter(cloud => cloud.owner !== rig.id); bail(s, rig, api);
    api.emit(s, 'radio', rig.load ? `${rig.name} : véhicule perdu, ${rig.load} ${rig.unit} avec. L’équipage est dehors.` : `${rig.name} : véhicule perdu. L’équipage est dehors.`);
  }
  const hostile = s => s.enemies.filter(e => !e.dead && e.active && !['surrendered', 'left', 'calm', 'immobilised', 'confiscated'].includes(e.mode));
  const RIGS = {
    VE01(s, rig, dt, api) {
      if (s.player.x < rig.when) return; if (rig.mode === 'wait') { rig.mode = 'drive'; api.emit(s, 'radio', 'Fourgon : « Douze filtres. On suit, tu ouvres. »'); }
      if (rig.mode === 'drive' && rig.hp < rig.maxHp * .45 && !rig.repaired) { rig.mode = 'stalled'; rig.clock = 0; api.emit(s, 'radio', 'Fourgon : « Réservoir percé ! Couvre-nous, six secondes. »'); }
      if (rig.mode === 'stalled') { if (s.elapsed - rig.hitAt > 2) rig.clock += dt; if (rig.clock > VEHICLE_LIMITS.repair) { rig.mode = 'drive'; rig.repaired = true; rig.hp = Math.round(rig.maxHp * .65); api.emit(s, 'radio', 'Fourgon : « Colmaté. On roule. »'); } return; }
      const wall = [...s.engagement.sites.filter(site => site.kind === 'debris' && !site.destroyed), ...s.enemies.filter(e => e.type === 'VE13' && !e.dead && !['surrendered', 'immobilised'].includes(e.mode))].find(item => item.x > rig.x && item.x - rig.x < rig.w / 2 + item.w / 2 + 40);
      rig.blocked = Boolean(wall); if (wall) { if (rig.told !== wall.id) { rig.told = wall.id; api.emit(s, 'radio', 'Fourgon : « C’est bouché devant. »'); } return; }
      rig.x += rig.speed * dt; if (rig.x >= rig.goalX) { rig.safe = true; api.emit(s, 'objective', `Le fourgon est passé. ${rig.load} filtres.`); }
    },
    VE14(s, rig, dt, api) {
      if (rig.mode === 'left') { if (rig.saved === undefined) { const walkers = s.engagement.people.filter(person => person.rig === rig.id); if (walkers.some(person => person.safe && near(person.x, person.goalX, 5))) { rig.saved = true; rig.safe = true; api.emit(s, 'objective', 'Les supports sont arrivés à pied.'); } else if (walkers.every(person => !person.alive)) { rig.saved = false; rig.destroyed = true; } } return; }
      if (s.player.x < rig.when) return; if (rig.mode === 'wait') { rig.mode = 'drive'; api.emit(s, 'radio', 'Skiff : « Nous glissons. Passez au-dessus des pistes, pas dessus. »'); }
      const broken = s.engagement.sites.find(site => site.kind === 'track' && site.destroyed && site.x > rig.x - 20 && site.x - rig.x < rig.w / 2 + 30); if (broken) { rig.mode = 'left'; bail(s, rig, api, rig.goalX); api.emit(s, 'radio', 'Skiff : « La piste est muette. Nous portons le reste. »'); return; }
      if (hostile(s).some(e => e.x > rig.x && e.x - rig.x < 420)) { rig.blocked = true; return; } rig.blocked = false; rig.x += rig.speed * dt; if (rig.x >= rig.goalX) { rig.safe = true; api.emit(s, 'objective', 'Le skiff est à l’abri avec ses six supports.'); }
    },
    VE15(s, rig, dt, api) {
      const g = s.engagement, ward = g.rigs.find(item => item.type === 'VE14'), screen = g.clouds.find(cloud => cloud.owner === rig.id); if (rig.mode === 'broken') return; rig.motif = Math.max(0, (rig.motif || 0) - dt * .7);
      if (ward && !ward.safe && ward.mode === 'drive' && rig.x < ward.x + 190) rig.x += Math.min(rig.speed * 1.2 * dt, ward.x + 190 - rig.x); rig.safe = Boolean(ward?.safe); rig.timer = (rig.timer || 0) - dt;
      if (screen) { screen.x = rig.x + 130; return; } if (!rig.safe && rig.timer <= 0 && s.enemies.some(e => !e.dead && e.active && e.phase === 'attack' && near(e.x, rig.x, 760))) { g.clouds.push({ kind: 'veil', screen: true, owner: rig.id, x: rig.x + 130, y: api.ground(s, rig.x) - 105, w: 70, h: 240, until: s.elapsed + 4.5 }); rig.timer = 7; }
    },
    VE18(s, rig, dt, api) {
      const g = s.engagement, pad = rig.goalX, line = g.people.filter(person => person.role === 'lift' && person.alive && !person.safe), floor = api.ground(s, pad) - rig.h / 2; rig.clock += dt; if (s.player.x < rig.when) { rig.mode = 'away'; rig.clock = 0; return; }
      if (rig.mode === 'wait') rig.mode = 'away'; const clear = !hostile(s).some(e => near(e.x, pad, VEHICLE_LIMITS.pad)) && !near(s.player.x, pad, VEHICLE_LIMITS.blast);
      if (rig.mode === 'away') { if (!line.length) { rig.safe = true; return; } if (rig.trips >= VEHICLE_LIMITS.trips) { rig.over = true; return; } if (rig.clock > (rig.trips ? 8 : 1)) { rig.mode = 'hover'; rig.clock = 0; rig.x = pad; rig.y = floor - 260; rig.trips++; rig.seats = VEHICLE_LIMITS.seats; } return; }
      if (rig.mode === 'hover') { rig.y += (floor - (clear ? 60 : 170) - rig.y) * Math.min(1, dt * 1.4); if (clear && rig.y > floor - 74) { rig.mode = 'land'; rig.clock = 0; } else if (!clear && rig.clock > 3 && rig.told !== rig.trips) { rig.told = rig.trips; api.emit(s, 'radio', near(s.player.x, pad, VEHICLE_LIMITS.blast) ? 'Nacelle : « Recule, tu es sous mes rotors. »' : 'Nacelle : « On me tire dessus. Je ne pose pas. »'); } if (rig.clock > VEHICLE_LIMITS.fuel) { rig.mode = 'climb'; rig.clock = 0; } return; }
      if (rig.mode === 'land') { rig.y = Math.min(floor, rig.y + 60 * dt); if (rig.y < floor) { rig.clock = 0; return; } if (near(s.player.x, pad, 120)) { rig.mode = 'climb'; rig.clock = 0; return; } if (rig.clock > 1.8) { const next = line[0]; if (next && rig.seats) { next.state = 'lifted'; next.safe = true; rig.seats--; rig.clock = 0; } if (!rig.seats || !next) { rig.mode = 'climb'; rig.clock = 0; } } return; }
      rig.y -= 130 * dt; rig.x += 60 * dt; if (rig.clock > 3) { rig.mode = 'away'; rig.clock = 0; }
    },
  };
  /** A step close to the Khelt platform disturbs its gait; a step on a hull is a blow. */
  function rigFootfall(s, foot, api) {
    for (const rig of s.engagement.rigs) if (!rig.destroyed && !rig.safe && rig.mode !== 'left' && rig.mode !== 'away') {
      if (near(rig.x, foot.x, rig.w * .3) && rig.y + rig.h / 2 > foot.y - 30) hitRig(s, rig, 26, api, true);
      if (rig.type === 'VE15' && rig.mode !== 'broken' && near(rig.x, foot.x, 230)) { rig.motif = (rig.motif || 0) + 1; if (rig.motif >= VEHICLE_LIMITS.motif) { rig.mode = 'broken'; s.engagement.clouds = s.engagement.clouds.filter(cloud => cloud.owner !== rig.id); api.emit(s, 'radio', 'Porte-arche : « Votre pas a couvert le nôtre. » Ses appuis se sont figés.'); } }
    }
  }
  const createRig = (s, rule, i, api) => { const def = FRIENDS[rule.type]; return { ...def, ...rule, id: `engin-ami-${i + 1}`, y: api.ground(s, rule.x) - def.h / 2, maxHp: def.hp, goalX: rule.to, when: rule.when || 0, mode: 'wait', clock: 0, trips: 0, hitAt: -99, safe: false, destroyed: false, blocked: false }; };
  function updateRigs(s, dt, api) { for (const rig of s.engagement.rigs) if (!rig.destroyed && !rig.safe) { RIGS[rig.type](s, rig, dt, api); if (rig.type !== 'VE18') rig.y = api.ground(s, rig.x) - rig.h / 2; } }
  function breakPart(s, e, part, damage, api) {
    part.hp = Math.max(0, part.hp - damage); part.flash = s.elapsed; if (part.hp > 0) return; part.broken = true; const box = partBox(e, part);
    api.particles(s, box.x, box.y, 'blast', 10); api.particles(s, box.x, box.y, 'smoke', 8); api.emit(s, 'explosion', '', box.x, box.y); e.alarmed = true; BREAK[e.type]?.(s, e, part, api);
  }
  /** What the two winches of the barge do to a leg. Bracing holds; four seconds of it snaps one line. */
  function updateHaul(s, dt, api) {
    const fx = s.engagement.effects, haul = fx.haul, p = s.player; if (!haul) return; const e = s.enemies.find(unit => unit.id === haul.id); if (!e || e.dead || e.mode || !haul.lines.length) { fx.haul = null; return; }
    if (p.braced && Math.abs(p.speed) < 3) { haul.braced += dt; if (haul.braced > 4) { haul.braced = 0; haul.lines.pop(); e.timer = 4; api.emit(s, 'radio', 'Un câble a cassé net.'); } return; } haul.braced = 0;
    const foot = p.feet.reduce((a, b) => Math.abs(a.x - e.x) < Math.abs(b.x - e.x) ? a : b); foot.health = Math.max(10, foot.health - 3 * haul.lines.length * dt); p.stability = Math.max(0, p.stability - 26 * haul.lines.length * dt); haul.pull = (haul.pull || 0) + dt; if (haul.pull > 1) { haul.pull = 0; api.hurt(s, 3 * haul.lines.length, foot.x, foot.y, true); }
  }
  return { BRAINS, BREAK, RIGS, hitRig, createRig, updateRigs, rigFootfall, breakPart, updateHaul };
}
