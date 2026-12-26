/** Draws what the support weapons really put in the world. Reads the state, writes nothing. */
import { armOf } from './equipment.mjs';
import { ARM_RANGES } from './arms-simulation.mjs';
import { listenGround } from './simulation.mjs';

function stroke(c, points, color, width) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
function jagged(x1, y1, x2, y2, time, still) {
  return Array.from({ length: 8 }, (_, i) => { const t = i / 7, k = i && i < 7 ? Math.sin(i * 12.9 + (still ? 0 : Math.floor(time * 24)) * 7.3) * 16 : 0; return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + k]; });
}
// Barrels, length, calibre and housing of each mount, in world units.
const MOUNTS = { AR02: [2, 44, 4, 26], AR03: [1, 84, 13, 40], AR04: [2, 96, 5, 34], AR05: [3, 30, 7, 30], AR06: [1, 46, 6, 34, 'coil'], AR07: [3, 24, 11, 24], AR08: [2, 62, 15, 30], AR09: [1, 48, 20, 34], AR10: [1, 58, 9, 24, 'blade'], AR11: [1, 122, 19, 52], AR12: [1, 38, 14, 32], AR13: [0, 0, 0, 30, 'dish'], AR17: [1, 40, 12, 28], AR18: [1, 60, 8, 34, 'hook'], AR14: [1, 66, 7, 34, 'hook'], AR15: [1, 40, 18, 36, 'lens'], AR16: [0, 0, 0, 34, 'plate'] };
/** The support weapon on its rear bracket. It follows the same aim as the main gun and never replaces its muzzle. */
export function drawMountedArm(c, p, arm) {
  const mount = MOUNTS[arm]; if (!mount) return;
  const [count, length, calibre, body, extra] = mount, left = Math.cos(p.aimAngle) < 0;
  c.save(); c.translate(p.x - (p.facing || 1) * p.width * .2, p.y - p.height / 2 - 12);
  stroke(c, [[0, 26], [0, 0]], '#141c1c', 15); stroke(c, [[0, 26], [0, 0]], '#59645c', 8);
  c.rotate(p.aimAngle); if (left) c.scale(1, -1);
  const metal = (y, h) => { const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, '#9b9c86'); g.addColorStop(.35, '#6c7265'); g.addColorStop(1, '#2d3533'); return g; };
  for (let i = 0; i < count; i++) { const y = (i - (count - 1) / 2) * (calibre + 3); c.fillStyle = '#141c1c'; c.fillRect(0, y - calibre / 2 - 2, length + 2, calibre + 4); c.fillStyle = metal(y, calibre); c.fillRect(0, y - calibre / 2, length, calibre); c.fillStyle = '#101616'; c.fillRect(length - 4, y - calibre / 2, 4, calibre); }
  c.fillStyle = '#141c1c'; c.fillRect(-body * .6 - 2, -15, body + 4, 30); c.fillStyle = metal(0, 26); c.fillRect(-body * .6, -13, body, 26); c.fillStyle = '#a8743f'; c.fillRect(-body * .6 + 4, -13, 5, 26);
  if (extra === 'coil') for (let i = 0; i < 4; i++) stroke(c, [[12 + i * 9, -11], [12 + i * 9, 11]], '#8fb7ba', 3);
  if (extra === 'blade') { c.fillStyle = '#c9c4a8'; c.beginPath(); c.moveTo(40, -15); c.lineTo(76, -3); c.lineTo(52, 0); c.lineTo(76, 6); c.lineTo(40, 17); c.fill(); }
  if (extra === 'dish') { c.strokeStyle = '#141c1c'; c.lineWidth = 10; c.beginPath(); c.arc(38, 0, 25, 1.9, 4.38); c.stroke(); c.strokeStyle = '#9aa693'; c.lineWidth = 5; c.stroke(); stroke(c, [[12, 0], [40, 0]], '#9aa693', 3); }
  if (extra === 'hook') stroke(c, [[62, -10], [76, 0], [62, 10]], '#d5cfb4', 4);
  if (extra === 'lens') { c.fillStyle = '#f3d79a'; c.fillRect(38, -8, 5, 16); }
  if (extra === 'plate') for (let i = 0; i < 3; i++) { c.fillStyle = '#141c1c'; c.fillRect(-14 + i * 11, -30, 9, 46); c.fillStyle = i ? '#7c8579' : '#a8743f'; c.fillRect(-12 + i * 11, -28, 5, 42); }
  c.restore();
}
// Barrels, extra length past the painted muzzle, calibre and what makes the silhouette different.
const GUNS = { AR19: [6, 30, 4, 'cluster'], AR20: [1, 62, 9, 'long'], AR21: [2, 16, 13, 'wide'], AR22: [1, 24, 10, 'flame'], AR23: [1, 26, 20, 'forge'], AR24: [2, 34, 7, 'radar'] };
/** The alternative main gun sleeves the painted one: same pivot, same axis, same recoil. The simulated muzzle does not move. */
export function drawMountedGun(c, p, walker, { x, y, time = 0, still = false }) {
  const look = GUNS[walker.gun?.id]; if (!look) return;
  const [count, extra, calibre, style] = look, angle = p.aimAngle || 0, end = walker.legs === 4 ? 112 : walker.legs === 6 ? 101 : 92, from = end * .42, to = end + extra * .35;
  c.save(); c.translate(x, y); c.rotate(angle); if (Math.cos(angle) < 0) c.scale(1, -1);
  const steel = (y0, h, warm) => { const g = c.createLinearGradient(0, y0 - h / 2, 0, y0 + h / 2); g.addColorStop(0, warm ? '#c9a878' : '#aeb1a2'); g.addColorStop(.3, warm ? '#8c6b45' : '#767d74'); g.addColorStop(.75, '#39423f'); g.addColorStop(1, '#1b2324'); return g; };
  const tube = (a, b, y0, h, warm) => { c.fillStyle = '#0d1415'; c.beginPath(); c.roundRect(a - 1.5, y0 - h / 2 - 1.5, b - a + 3, h + 3, 2); c.fill(); c.fillStyle = steel(y0, h, warm); c.beginPath(); c.roundRect(a, y0 - h / 2, b - a, h, 1.5); c.fill(); };
  if (style === 'cluster') {
    const turn = still ? 0 : (p.fireCooldown > 0 ? time * 26 : 0);
    for (let i = 0; i < count; i++) { const a = turn + i / count * Math.PI * 2, depth = Math.cos(a); if (depth > -.2) tube(from + 6, to, Math.sin(a) * 7, calibre + depth); }
    tube(from, from + 13, 0, 25); tube(to - 12, to - 5, 0, 21, true);
  } else if (style === 'long') { tube(from, to, 0, calibre); tube(from, from + 26, 0, calibre + 9); tube(to - 15, to, 0, calibre + 7, true); for (let k = 0; k < 3; k++) { c.fillStyle = '#0a1011'; c.fillRect(to - 13 + k * 4.5, -calibre / 2 - 4, 2, calibre + 8); } tube(from + 4, from + 34, -14, 6); }
  else if (style === 'wide') { for (const side of [-1, 1]) tube(from, to, side * 8, calibre); tube(from, from + 16, 0, 34); tube(to - 7, to, 0, 32, true); }
  else if (style === 'flame') { tube(from, to, 0, calibre); tube(from - 8, from + 30, 13, 13, true); tube(to - 14, to, 0, calibre + 10); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(to + 4, 8, still ? 3 : 2.6 + Math.sin(time * 31) * .8, 0, 7); c.fill(); }
  else if (style === 'forge') { tube(from, to, 0, calibre); const hot = Math.min(1, .35 + (p.fireCooldown || 0) * .8 + p.heat / 160); for (let k = 0; k < 4; k++) { c.fillStyle = `rgba(255,${Math.round(110 + hot * 90)},58,${hot.toFixed(2)})`; c.fillRect(from + 10 + k * 13, -calibre / 2 + 3, 5, calibre - 6); } tube(to - 8, to, 0, calibre + 6, true); }
  else { for (const side of [-1, 1]) tube(from, to, side * 5.5, calibre); tube(from, from + 20, 0, 24); c.strokeStyle = '#0d1415'; c.lineWidth = 5; c.beginPath(); c.arc(from + 8, -20, 11, .2, 2.94); c.stroke(); c.strokeStyle = '#a9b7ab'; c.lineWidth = 2.6; c.stroke(); }
  c.restore();
}
/** Behind the shots: plate, cable, arc and jamming field. */
export function drawArmsWorld(view, s, time) {
  const l = s.loadout; if (!l) return;
  const c = view.ctx, p = s.player, still = view.combatReducedMotion;
  if (l.plate) {
    const { x, y, w, h, hp, maxHp } = l.plate, side = Math.sign(x - p.x) || 1, share = hp / maxHp;
    c.save(); c.translate(x, y);
    stroke(c, [[-side * 4, -h * .2], [-side * 62, h / 2]], '#2c3634', 9); stroke(c, [[-side * 4, -h * .2], [-side * 62, h / 2]], '#6d7a72', 3);
    const steel = c.createLinearGradient(-w / 2, 0, w / 2, 0); steel.addColorStop(0, side > 0 ? '#3d4a47' : '#93a097'); steel.addColorStop(1, side > 0 ? '#93a097' : '#3d4a47');
    c.fillStyle = '#1f2827'; c.fillRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6); c.fillStyle = steel; c.fillRect(-w / 2, -h / 2, w, h);
    for (let i = 1; i < 4; i++) stroke(c, [[-w / 2, -h / 2 + h * i / 4], [w / 2, -h / 2 + h * i / 4]], '#1f2827aa', 2);
    c.fillStyle = '#c79a5b'; c.fillRect(-w / 2, -h / 2 + 10, w, 5);
    for (let i = 0; i < Math.round((1 - share) * 9); i++) { c.fillStyle = '#12191988'; c.beginPath(); c.arc(((i * 37) % 13) - 6, -h / 2 + 22 + (i * 53) % (h - 40), 4 + i % 3, 0, 7); c.fill(); }
    c.restore();
  }
  for (const hold of l.holds) {
    const e = s.enemies.find(item => item.id === hold.id); if (!e) continue;
    if (hold.kind === 'cable') { c.strokeStyle = '#20282a'; c.lineWidth = 5; const mid = (p.x + e.x) / 2, sag = Math.max(p.y, e.y) + 18; for (const [color, width] of [['#20282a', 5], ['#a9a58c', 2]]) { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(p.x + 9, p.y + 8); c.quadraticCurveTo(mid, sag, e.x, e.y); c.stroke(); } }
    else for (let i = 0; i < 3; i++) stroke(c, jagged(e.x - e.w / 2, e.y - e.h * (.4 - i * .4), e.x + e.w / 2, e.y - e.h * (.2 - i * .3), time + i, still), '#a9d8e0aa', 2);
  }
  if (l.flash) { const path = jagged(p.x + 9, p.y + 8, l.flash.x, l.flash.y, time, still); stroke(c, path, '#8fd0dd55', 12); stroke(c, path, '#eefbf5', 3); }
  if (l.jamUntil > s.elapsed) {
    c.save(); for (let i = 0; i < 3; i++) { const k = still ? (i + 1) / 3 : (time * .5 + i / 3) % 1; c.globalAlpha = (1 - k) * .5 + (still ? .15 : 0); c.strokeStyle = '#9fc7c0'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 60 + k * (ARM_RANGES.JAM_RANGE - 60), Math.PI, 0); c.stroke(); } c.restore();
  }
}
/** Smoke stands in front of everyone. It is as wide as the rule says: what it hides, it hides. */
export function drawArmsSmoke(view, s, time) {
  if (!s.loadout) return;
  const c = view.ctx, still = view.combatReducedMotion;
  for (const cloud of s.loadout.clouds) {
    const age = s.elapsed - cloud.from, grow = Math.min(1, .35 + age * 1.3), fade = Math.min(1, (cloud.until - s.elapsed) / 2.5);
    c.save(); c.globalAlpha = fade;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, d = cloud.r * .58 * Math.sqrt(i / 11) * grow, sway = still ? 0 : Math.sin(time * .5 + i * 1.7) * 9;
      const x = cloud.x + Math.cos(a) * d + sway, y = cloud.y + Math.sin(a) * d * .72, r = cloud.r * .5 * grow;
      const g = c.createRadialGradient(x, y - r * .25, r * .1, x, y, r); g.addColorStop(0, '#c3c6bccc'); g.addColorStop(.6, '#8d9691a8'); g.addColorStop(1, '#6b767400');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    c.restore();
  }
}
/** Rounds that do not look like a cannon shell. Returns false when the ordinary drawing applies. */
export function drawArmShot(c, shot) {
  const speed = Math.hypot(shot.vx, shot.vy) || 1, ux = shot.vx / speed, uy = shot.vy / speed, { x, y } = shot;
  if (shot.kind === 'needle') { stroke(c, [[x - ux * 46, y - uy * 46], [x, y]], '#ffdc8a40', 4); stroke(c, [[x - ux * 24, y - uy * 24], [x, y]], '#fff0c4', 1.8); return true; }
  if (shot.kind === 'slug') { stroke(c, [[x - ux * 230, y - uy * 230], [x, y]], '#ffce8a26', 11); stroke(c, [[x - ux * 120, y - uy * 120], [x, y]], '#ffe2ad99', 5); stroke(c, [[x - ux * 40, y - uy * 40], [x, y]], '#fffbea', 3.4); return true; }
  if (shot.kind === 'pellet') { stroke(c, [[x - ux * 30, y - uy * 30], [x, y]], '#ffb45a55', 4); stroke(c, [[x - ux * 11, y - uy * 11], [x, y]], '#ffe9bd', 2.6); return true; }
  if (shot.kind === 'burst') { stroke(c, [[x - ux * 60, y - uy * 60], [x, y]], '#9fdcdc44', 6); stroke(c, [[x - ux * 22, y - uy * 22], [x, y]], '#e6fffb', 3); return true; }
  if (shot.kind === 'flame') {
    // The jet opens and cools as it flies: white at the nozzle, then orange, then dark smoke.
    const age = 1 - shot.life / .46, r = 9 + age * 30, g = c.createRadialGradient(x, y, 0, x, y, r), hot = age < .3 ? '#fff6d0' : age < .65 ? '#ffb347' : '#c4502a';
    g.addColorStop(0, hot); g.addColorStop(.45, age < .65 ? '#ff8a2ebb' : '#7a3422aa'); g.addColorStop(1, '#40201800'); c.save(); c.globalAlpha *= 1 - age * .6; c.translate(x, y); c.rotate(Math.atan2(uy, ux)); c.scale(1 + 34 / r, 1); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); return true;
  }
  if (shot.kind === 'plasma') {
    const g = c.createRadialGradient(x, y, 0, x, y, 24); g.addColorStop(0, '#ffffff'); g.addColorStop(.28, '#ffe9a8'); g.addColorStop(.55, '#ff8b3ccc'); g.addColorStop(1, '#ff5a1a00');
    for (let i = 0; i < shot.trail.length; i++) { const point = shot.trail[i]; c.fillStyle = `rgba(255,${120 + i * 14},60,${(i / shot.trail.length * .4).toFixed(2)})`; c.beginPath(); c.arc(point.x, point.y, 3 + i * .9, 0, 7); c.fill(); }
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 24, 0, 7); c.fill(); return true;
  }
  if (shot.kind === 'beam') { const back = Math.min(420, (.2 - shot.life) * speed), from = [x - ux * back, y - uy * back]; stroke(c, [from, [x, y]], '#ffd9a02e', 14); stroke(c, [from, [x, y]], '#fff3d6', 3); return true; }
  if (shot.kind === 'rail') { stroke(c, [[x - ux * 260, y - uy * 260], [x, y]], '#bfe4e633', 9); stroke(c, [[x - ux * 170, y - uy * 170], [x, y]], '#effcf8', 2.5); return true; }
  if (shot.kind === 'blade') { c.strokeStyle = '#e9dfc0'; c.lineWidth = 5; c.beginPath(); c.arc(x - ux * 26, y - uy * 26, 30, Math.atan2(uy, ux) - .9, Math.atan2(uy, ux) + .9); c.stroke(); return true; }
  if (shot.kind === 'harpoon') { stroke(c, [[x - ux * 34, y - uy * 34], [x, y]], '#d5cfb4', 5); stroke(c, [[x - ux * 10 - uy * 8, y - uy * 10 + ux * 8], [x, y], [x - ux * 10 + uy * 8, y - uy * 10 - ux * 8]], '#d5cfb4', 3); return true; }
  if (['shell', 'smoke', 'torpedo', 'probe'].includes(shot.kind)) { const long = shot.kind === 'torpedo' ? 26 : 9 + shot.radius; stroke(c, [[x - ux * long, y - uy * long], [x, y]], '#1c2424', shot.radius * 2 + 4); stroke(c, [[x - ux * long, y - uy * long], [x, y]], ['smoke', 'probe'].includes(shot.kind) ? '#9aa39b' : '#c4a26c', shot.radius * 2); return shot.kind !== 'torpedo'; }
  return false;
}
const side = value => value < 0 ? -1 : 1;
/** Screen space: charge ring, and the arrows of the ground microphone at the edges of the picture. */
export function drawArmsHud(view, s, W) {
  const l = s.loadout; if (!l) return;
  const c = view.ctx, x = s.player.x - view.cameraX, arm = armOf(l.arm);
  if (arm?.charge && l.charge > 0) { c.strokeStyle = '#14201fcc'; c.lineWidth = 8; c.beginPath(); c.arc(x, s.player.y - 90, 22, 0, 7); c.stroke(); c.strokeStyle = '#f0d49a'; c.lineWidth = 4; c.beginPath(); c.arc(x, s.player.y - 90, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * l.charge); c.stroke(); }
  const heard = listenGround(s).filter(unit => { const at = unit.side * unit.distance + x; return at < 0 || at > W; });
  for (const edge of [-1, 1]) {
    const near = heard.filter(unit => side(unit.side) === edge).sort((a, b) => a.distance - b.distance); if (!near.length) continue;
    const ex = edge < 0 ? 26 : W - 26, y = 470;
    c.fillStyle = '#101b1cd0'; c.fillRect(edge < 0 ? 12 : W - 132, y - 24, 120, 48);
    stroke(c, [[ex - edge * 9, y - 12], [ex, y], [ex - edge * 9, y + 12]], '#a7cdbf', 4);
    c.fillStyle = '#dce6d6'; c.font = '600 18px "Barlow Condensed", "Arial Narrow", sans-serif'; c.textAlign = edge < 0 ? 'left' : 'right';
    c.fillText(`${near.length} · ${Math.round(near[0].distance / 10)} m`, edge < 0 ? 42 : W - 42, y + 6); c.textAlign = 'left';
  }
}
