/**
 * Two answers a pilot needs: « I hit it » at the sight, and « it came from there » at the edge of the screen.
 * Read from the simulated counters and impacts. The history stays outside the save; a machine that is not on screen is never pointed at,
 * only the place where a shot really landed on the hull.
 */
const HIT = .2, KILL = .45, BLOW = .9, memory = new WeakMap(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function observeFeel(s) {
  let m = memory.get(s); const { hits, kills, damageTaken } = s.stats;
  if (!m) { m = { hits, kills, damageTaken, last: s.eventId, hitAt: -9, killAt: -9, blows: [] }; memory.set(s, m); }
  if (hits > m.hits) m.hitAt = s.elapsed; if (kills > m.kills) m.killAt = s.elapsed;
  if (damageTaken > m.damageTaken) { const e = s.events.findLast(item => item.id > m.last && item.type === 'hit' && Number.isFinite(item.x)), dx = e ? e.x - s.player.x : 0; m.blows.push({ at: s.elapsed, side: Math.abs(dx) < 14 ? 0 : Math.sign(dx), force: clamp((damageTaken - m.damageTaken) / 30, .55, 1) }); if (m.blows.length > 6) m.blows.shift(); }
  m.hits = hits; m.kills = kills; m.damageTaken = damageTaken; m.last = s.eventId; m.blows = m.blows.filter(b => s.elapsed - b.at < BLOW);
  return { hit: clamp(1 - (s.elapsed - m.hitAt) / HIT, 0, 1), kill: clamp(1 - (s.elapsed - m.killAt) / KILL, 0, 1), blows: m.blows.map(b => ({ side: b.side, level: b.force * (1 - (s.elapsed - b.at) / BLOW) })) };
}
export function drawHitMark(c, x, y, { hit, kill }) {
  const level = Math.max(hit, kill); if (!level) return; const near = kill ? 9 + (1 - kill) * 9 : 7, far = near + (kill ? 13 : 8); c.save(); c.globalAlpha = Math.min(1, level * 1.6); c.lineCap = 'round';
  for (const [width, colour] of [[5, '#0b1416b0'], [2.4, kill ? '#ffb27a' : '#fff4dc']]) { c.lineWidth = width; c.strokeStyle = colour; c.beginPath(); for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { c.moveTo(x + sx * near, y + sy * near); c.lineTo(x + sx * far, y + sy * far); } c.stroke(); } c.restore();
}
/** A warm edge on the side of the impact, both sides when it struck the middle. Half as strong with soft flashes. */
export function drawBlows(c, blows, W, H, soft = false) {
  for (const side of [-1, 1]) { const level = blows.reduce((n, b) => b.side === side || !b.side ? Math.max(n, b.level * (b.side ? 1 : .6)) : n, 0) * (soft ? .5 : 1); if (level < .02) continue; const x = side < 0 ? 0 : W, g = c.createLinearGradient(x, 0, x - side * 230, 0); g.addColorStop(0, `rgba(214,92,54,${(.62 * level).toFixed(3)})`); g.addColorStop(.35, `rgba(190,74,44,${(.22 * level).toFixed(3)})`); g.addColorStop(1, 'rgba(190,74,44,0)'); c.fillStyle = g; c.fillRect(side < 0 ? 0 : W - 230, 0, 230, H); }
}
