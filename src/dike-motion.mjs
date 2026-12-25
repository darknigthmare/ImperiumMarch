/**
 * The dike of MI06 under load: a needle, jets that lengthen with the pressure, a panel that trembles before it breaks,
 * water that rises against the houses, a tool in the hands of whoever is working and a door that lights for whoever arrives.
 * Presentation only: pressure, fatigue, levels and people are read, never written; no general fluid is simulated.
 */
const memory = new WeakMap(), clamp = n => Math.max(0, Math.min(1, n)), noise = n => { const x = Math.sin(n * 91.7 + 12.3) * 43758.5453; return x - Math.floor(x); }, BREAK = 1.6;

export function dikeMotion(s, { reducedMotion = false } = {}) {
  const { panel, valve, waterLevel, residents, pressure } = s.dike, { elapsed } = s; let m = memory.get(s.dike);
  if (!m || elapsed < m.at) { m = { broke: panel.destroyed ? -99 : null, level: waterLevel, rising: false }; memory.set(s.dike, m); }
  else if (elapsed > m.at) { m.rising = waterLevel > m.level; m.level = waterLevel; }
  m.at = elapsed; if (!panel.destroyed) m.broke = null; else m.broke ??= elapsed;
  const shelter = s.mission.dike.shelterX, near = residents.filter(r => r.alive && !r.safe && r.phase === 'evacuating').map(r => Math.abs(r.x - shelter));
  return {
    time: reducedMotion ? 0 : elapsed, still: reducedMotion, load: panel.destroyed ? 0 : clamp(pressure / 100), warn: !panel.destroyed && panel.fatigue >= 65,
    shake: reducedMotion || panel.destroyed || panel.fatigue < 65 ? 0 : Math.sin(elapsed * 47) * (.4 + 1.6 * clamp((panel.fatigue - 65) / 35)),
    burst: m.broke === null ? null : reducedMotion ? 1 : clamp((elapsed - m.broke) / BREAK), rising: m.rising,
    flow: !valve.completed ? 0 : s.campaign.circuit === 'diversion' ? -1 : 1, door: near.length ? clamp(1 - Math.min(...near) / 260) : 0,
  };
}
/** Jets at the seams: how many and how far follow the pressure read on the needle. */
export function panelJets(panel, load, warn) {
  if (load <= .32) return []; const count = 1 + Math.round(clamp((load - .32) / .6) * 3) + (warn ? 2 : 0);
  return Array.from({ length: count }, (_, i) => ({ x: panel.x + (i % 2 ? 1 : -1) * panel.w * (.3 + .16 * noise(i)), y: panel.y - panel.h * .34 + panel.h * .7 * ((i * .37 + .12) % 1), side: i % 2 ? 1 : -1, reach: (18 + 52 * load) * (.75 + .5 * noise(i + 9)) }));
}
const curve = (c, from, control, to, color, width, alpha) => { c.globalAlpha = alpha; c.beginPath(); c.moveTo(...from); c.quadraticCurveTo(...control, ...to); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke(); };
const mist = (c, x, y, r, alpha) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#dcefe8'); g.addColorStop(1, '#dcefe800'); c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

export function drawPanelLoad(c, s, m) {
  const { panel } = s.dike, ground = panel.y + panel.h / 2, { time } = m; c.save();
  for (const [i, jet] of panelJets(panel, m.load, m.warn).entries()) {
    const beat = 1 + (m.still ? 0 : .12 * Math.sin(time * (7 + i) + i)), end = [jet.x + jet.side * jet.reach * beat, Math.min(ground, jet.y + 26 + jet.reach * .8)];
    curve(c, [jet.x, jet.y], [jet.x + jet.side * jet.reach * .7 * beat, jet.y - 3], end, '#cfeae6', 2.6, .75); curve(c, [jet.x, jet.y], [jet.x + jet.side * jet.reach * .55 * beat, jet.y + 1], [end[0] - jet.side * 8, end[1]], '#8fc4c4', 1.6, .6); mist(c, end[0], end[1], 11 + m.load * 9, .5);
  }
  if (m.warn) { c.globalAlpha = 1; for (let i = 0; i < 3; i++) { let x = panel.x - panel.w * .3 + i * panel.w * .28, y = panel.y - panel.h * .3 + i * 14; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (noise(i * 7 + k) - .5) * 18; y += 9 + noise(i * 5 + k) * 8; c.lineTo(x, y); } c.strokeStyle = '#122a2e'; c.lineWidth = 2; c.stroke(); } }
  if (m.burst !== null) {
    const k = 1 - (1 - m.burst) ** 2, high = panel.h * (1 - .72 * k), left = panel.x - panel.w / 2 - 20 - 150 * k, g = c.createLinearGradient(0, ground - high, 0, ground); g.addColorStop(0, '#a9d3d099'); g.addColorStop(1, '#3f7c86cc');
    c.globalAlpha = .85; c.beginPath(); c.moveTo(panel.x + panel.w / 2 + 70 * k, ground); c.quadraticCurveTo(panel.x + panel.w / 2 + 8, ground - high * .5, panel.x + panel.w / 2, ground - high); c.bezierCurveTo(panel.x - 10, ground - high, panel.x - 40, ground - 14, left, ground); c.closePath(); c.fillStyle = g; c.fill();
    for (let i = 0; i < 6; i++) mist(c, left + i * 30 + (m.still ? 0 : (time * 40 + i * 13) % 26), ground - 4 - noise(i) * 10, 13 + noise(i + 3) * 14, .5 * (1.25 - k * .6));
  }
  // The needle: the same pressure the crew talks about, readable without sound.
  if (panel.loaded) {
    const x = panel.x + panel.w / 2 + 20, y = panel.y - panel.h / 2 + 6, at = v => Math.PI * (.8 + 1.4 * v), arc = (a, b, color) => { c.beginPath(); c.arc(x, y, 12, at(a), at(b)); c.strokeStyle = color; c.lineWidth = 3; c.stroke(); };
    c.globalAlpha = 1; c.fillStyle = '#53685f'; c.fillRect(x - 2, y + 14, 4, ground - y - 14); c.beginPath(); c.arc(x, y, 17, 0, Math.PI * 2); c.fillStyle = '#14272c'; c.fill(); c.strokeStyle = '#a9b99c'; c.lineWidth = 2; c.stroke();
    arc(0, .5, '#8fcfae'); arc(.5, .75, '#e2bf7e'); arc(.75, 1, '#e0785c'); const a = at(m.load) + (m.still ? 0 : Math.sin(time * 19) * .05 * m.load); c.beginPath(); c.moveTo(x - Math.cos(a) * 4, y - Math.sin(a) * 4); c.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11); c.strokeStyle = '#f2ecd2'; c.lineWidth = 2; c.stroke();
  }
  c.restore();
}
/** The surface against a house moves while the level climbs and settles when it stops. */
export function drawBasinSurface(c, s, house, m) {
  const half = house.w / 2 + 8, ground = house.y + house.h / 2, y = ground - 126 * s.dike.waterLevel, high = m.still ? 0 : m.rising ? 3.2 : 1; c.save(); c.beginPath();
  for (let i = 0; i <= 24; i++) { const x = house.x - half + i / 24 * half * 2, w = y + Math.sin(x * .07 + m.time * 2.1) * high + Math.sin(x * .16 - m.time * 3.3) * high * .4; i ? c.lineTo(x, w) : c.moveTo(x, w); }
  c.strokeStyle = '#d5efe9'; c.lineWidth = 2.4; c.stroke();
  if (m.rising) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) mist(c, house.x + side * (house.w / 2 - i * 9), y - 1, 8 + 3 * Math.sin(m.time * 5 + i * 2), .5);
  c.restore();
}
/** Water runs only in the branch that was really opened. */
export function drawPipeFlow(c, s, m) {
  if (!m.flow) return; const { valve } = s.dike, y = valve.y + valve.h / 2 - 15; c.save(); c.setLineDash([9, 13]); c.lineDashOffset = m.still ? 0 : -(m.time * 46) % 22; c.beginPath(); c.moveTo(valve.x + m.flow * 20, y); c.lineTo(valve.x + m.flow * 114, y); c.strokeStyle = '#e4f7ef'; c.lineWidth = 3; c.stroke(); c.setLineDash([]); mist(c, valve.x + m.flow * 118, y + 5, 15, .55); c.restore();
}
/** Whoever holds the bolt or the valve is seen working it; whoever waits or takes cover is not. */
export function drawWorkGesture(c, s, person, m) {
  const { panel, valve } = s.dike, bolt = person.phase === 'locking' && panel.latchProgress > 0 && !panel.locked; if (!person.alive || person.covering || !bolt && !(person.phase === 'onsite' && valve.working)) return false;
  const side = Math.sign((bolt ? panel.x : valve.x) - person.x) || 1, swing = m.still ? .2 : Math.sin(m.time * 6 + (person.id.endsWith('2') ? 1.6 : 0)) * .55, x = person.x + side * 5, y = person.y - 4, a = -.35 + swing, tip = [x + side * Math.cos(a) * 19, y + Math.sin(a) * 19];
  c.save(); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(...tip); c.strokeStyle = '#d9d2b0'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(...tip, 3.4, 0, Math.PI * 2); c.strokeStyle = '#a9b3a0'; c.lineWidth = 2.4; c.stroke();
  if (bolt && !m.still && swing > .3) for (let i = 0; i < 4; i++) { c.globalAlpha = .8; c.beginPath(); c.moveTo(...tip); c.lineTo(tip[0] + side * (4 + noise(i + Math.floor(m.time * 9)) * 13), tip[1] - 6 + noise(i * 3 + Math.floor(m.time * 9)) * 15); c.strokeStyle = '#ffd38c'; c.lineWidth = 1.3; c.stroke(); }
  c.restore(); return true;
}
export function drawShelterDoor(c, x, ground, m) {
  if (!m.door) return; c.save(); const g = c.createRadialGradient(x, ground - 30, 4, x, ground - 30, 92); g.addColorStop(0, '#ffdf9e'); g.addColorStop(1, '#ffdf9e00'); c.globalAlpha = .75 * m.door; c.fillStyle = g; c.fillRect(x - 92, ground - 122, 184, 126); c.restore();
}
