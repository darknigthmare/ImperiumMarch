/** Public-controls pilot of OP01–OP03, shared by the unit tests and the real browser. */
import { commandGame, updateGame } from '../../src/simulation.mjs';

// Read-only aiming policy: do not destroy an unselected relay while shooting
// through it. This lets the operation exercise several real destruction orders.
function obstructedByRelay(s, target, selected) {
  const p = s.player;
  return s.relays.some(r => {
    if (r.destroyed || r === selected || r === target) return false;
    const fraction = (r.x - (p.x + 9)) / (target.x - (p.x + 9));
    if (fraction <= 0 || fraction >= 1) return false;
    const y = p.y + 8 + fraction * (target.y - (p.y + 8));
    return y > r.y - r.h / 2 - 8 && y < r.y + r.h / 2 + 8;
  });
}

export function pilotOperation(s, { choice = 'defy', relayOrder = [0, 1, 2], scan = true,
  destination = null, stopAt = null, observe = null, hz = 60, maxSeconds = 600 } = {}) {
  for (let frame = 0; frame < hz * maxSeconds && s.status === 'playing'; frame++) {
    if (stopAt?.(s)) return s;
    if (s.decision.active) { commandGame(s, 'choice', choice); continue; }
    const p = s.player;
    const selected = relayOrder.map(index => s.relays[index]).find(r => r && !r.destroyed);
    const targets = s.enemies.filter(e => !e.dead && (e.type !== 'boss' || s.bossReleased && s.decision.choice !== 'obey') && Math.abs(e.x - p.x) < 1050)
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
    let target = targets.find(item => !obstructedByRelay(s, item, selected));
    if (!target && selected && Math.abs(selected.x - p.x) < 1050 && !obstructedByRelay(s, selected, selected)) target = selected;
    const goal = destination ?? (selected ? selected.x : !s.evidence.collected ? s.evidence.x : !s.decision.resolved ? s.mission.decisionX : s.extraction.x);
    let move = Math.abs(goal - p.x) > 35 ? Math.sign(goal - p.x) : 0;
    if (target && Math.abs(target.x - p.x) < 680) move = 0;
    if (scan && !selected && !s.evidence.collected && Math.abs(p.x - s.evidence.x) < 190) {
      if (!s.evidence.scanning) commandGame(s, 'interact');
      move = 0;
    }
    if (scan && s.evidence.collected && !s.decision.resolved && Math.abs(p.x - s.mission.decisionX) < 280) {
      commandGame(s, 'interact'); move = 0;
    }
    if (s.convoy && !s.convoy.arrived && p.x > s.convoy.x + 360 && move > 0) move = 0;
    const vent = p.heat > 75 || p.overheated;
    updateGame(s, 1 / hz, { move, brace: !move, vent, fire: Boolean(target) && !vent,
      secondary: Boolean(target) && !vent && target.hp > 160, aimX: target?.x, aimY: target?.y });
    observe?.(s, frame);
  }
  return s;
}
