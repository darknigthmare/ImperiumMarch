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
