import { commandGame, updateGame } from '../../src/simulation.mjs';

/** Opens the passage, escorts Sami's truck, reads the archive, then decides: public commands only. */
export function pilotMI01(s, { choice = 'defy', maxFrames = 40000, observe = null } = {}) {
  for (let frame = 0; frame < maxFrames && s.status === 'playing'; frame++) {
    if (s.decision.active) { commandGame(s, 'choice', choice); continue; }
    const p = s.player, c = s.campaign, foe = s.enemies.filter(e => !e.dead && e.active && Math.abs(e.x - p.x) < 1050).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    const goal = !c.passageSecured ? s.mission.passage.stationX : !s.evidence.collected ? s.evidence.x : !s.decision.resolved ? s.mission.decisionX : s.extraction.x;
    let move = Math.abs(goal - p.x) > 35 ? Math.sign(goal - p.x) : 0; const act = () => { commandGame(s, 'interact'); move = 0; };
    if (!c.passageSecured && Math.abs(p.x - goal) < 70) act();
    if (foe && Math.abs(foe.x - p.x) < 680) move = 0;
    if (c.filtersDelivered && !s.evidence.collected && Math.abs(p.x - s.evidence.x) < 190) { move = 0; if (!s.evidence.scanning) commandGame(s, 'interact'); }
    if (s.evidence.collected && !s.decision.resolved && Math.abs(p.x - s.mission.decisionX) < 280) act();
    if (p.x > s.convoy.x + 360 && move > 0 && !s.convoy.arrived) move = 0;
    const vent = p.heat > 75 || p.overheated;
    updateGame(s, 1 / 60, { move, brace: !move, vent, fire: Boolean(foe) && !vent, secondary: Boolean(foe) && !vent && foe.hp > 160, aimX: foe?.x, aimY: foe?.y });
    observe?.(s, frame);
  }
  return s;
}
