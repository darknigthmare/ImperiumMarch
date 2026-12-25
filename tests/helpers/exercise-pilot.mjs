/** Public-command pilot of the training grounds. Its notes stay beside the game, never in it. */
import { updateGame, commandGame } from '../../src/simulation.mjs';
import { unitPresent, unitOver } from '../../src/engagement-simulation.mjs';
import { partOpen, partBox } from '../../src/vehicle-simulation.mjs';
import { crossing } from '../../src/soil-simulation.mjs';
import { postureFor } from '../../src/machine-simulation.mjs';
import { fieldReach } from '../../src/field-simulation.mjs';
import { groundUnder } from '../../src/simulation.mjs';
const notes = new WeakMap();
/** The part worth shooting now, or nothing while none is within reach. */
function aimPart(e, p) { const skip = e.type === 'VE13' ? ['transmission'] : []; return e.parts.filter(part => partOpen(e, part) && !skip.includes(part.id) && (!part.rear || (e.x - p.x) * e.facing > 0)).map(part => partBox(e, part))[0]; }
const DEFAULTS = { talk: true, spare: ['EN06', 'EN25', 'EN26', 'EN27', 'EN28', 'EN29', 'EN37', 'EN38', 'EN39', 'EN40', 'EN31', 'EN20', 'EN12'] };
/** A winch or a set of props is only used by the machine that needs it. */
function needed(s, site) { const gate = s.engagement.gates.find(item => item.site === site.id), deck = s.engagement.soil?.decks.find(item => item.prop === site.id); return site.kind === 'stairs' ? s.loadout?.arm !== 'AR18' : gate ? postureFor(s.walker, gate) === null : deck ? ['prop', 'both'].includes(crossing(s.walker, deck)) : true; }
export function pilotExercise(s, options = {}) {
  const o = { ...DEFAULTS, ...options }, dt = 1 / 60;
  while (s.status === 'playing' && s.elapsed < (o.limit || 420)) {
    const p = s.player, g = s.engagement, note = notes.get(s) || notes.set(s, { until: 0, tried: 0 }).get(s), input = { move: p.x > s.extraction.x + 60 ? -1 : 1, aimX: p.x + 600, aimY: p.y };
    const alive = s.enemies.filter(e => unitPresent(s, e) && !unitOver(s, e));
    if (/^E · Mode/.test(s.interaction)) commandGame(s, 'interact');
    const site = o.talk && g.sites.find(item => item.work && !item.done && !item.destroyed && Math.abs(item.x - p.x) < 60 && needed(s, item) && !(item.kind === 'parley' && s.stats.shots));
    const clerk = o.talk && alive.find(e => e.type === 'EN37' && Math.abs(e.x - p.x) < 165);
    if ((site || clerk) && s.elapsed > note.until) { input.move = 0; input.brace = true; if (!g.job && Math.abs(p.speed) < 3 && p.feet.every(f => f.contact)) commandGame(s, 'interact'); if (note.site !== (site || clerk).id) { note.site = (site || clerk).id; note.tried = 0; } note.tried += dt; if (note.tried > Math.max(8, (site?.work || 0) + 5)) { note.until = s.elapsed + 6; note.tried = 0; } }
    const bomber = alive.find(e => e.type === 'EN20' && e.phase === 'attack'); if (bomber && bomber.clock > (note.hold ? .3 : 5)) { note.hold = true; input.move = 0; } else note.hold = false;
    if (alive.some(e => e.type === 'EN28' && e.mark) || alive.some(e => e.mode === 'false' && Math.abs(e.x - p.x) < 420)) input.move = 0;
    const target = g.devices.filter(d => ['charge', 'satchel', 'cable', 'speaker', 'barrier'].includes(d.kind) && Math.abs(d.x - p.x) < 640 && d.x > p.x).sort((a, b) => a.x - b.x)[0]
      || g.sites.find(item => item.kind === 'feed' && !item.destroyed && Math.abs(item.x - p.x) < 640)
      || alive.filter(e => !o.spare.includes(e.type) && !['false', 'grip', 'climb', 'plant'].includes(e.mode) && Math.abs(e.x - p.x) < 720).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (target) { input.aimX = target.x; input.aimY = target.y; input.fire = !p.overheated && p.heat < 82 && !(target.type === 'EN09'); input.secondary = target.type === 'EN09' || target.type === 'EN36' || target.maxHp > 200;
      if (!g.effects.tether && !g.effects.boarder && Math.abs(target.x - p.x) < 420 && !site && !alive.some(e => e.mode === 'grip')) input.move = o.hold === false ? 1 : 0; }
    if (target?.parts) { const box = aimPart(target, p); if (box) { input.aimX = box.x; input.aimY = box.y; } else if (target.type === 'VE16') input.fire = false; }
    const rigs = g.rigs.filter(rig => !rig.destroyed && !rig.safe && !rig.over), ward = rigs.find(rig => rig.type !== 'VE18' && rig.mode !== 'wait'), lift = rigs.find(rig => rig.type === 'VE18'), rubble = g.sites.find(site => site.kind === 'debris' && !site.destroyed && Math.abs(site.x - p.x) < 640);
    if (!target && rubble) { input.aimX = rubble.x; input.aimY = rubble.y; input.fire = !p.overheated && p.heat < 82; if (Math.abs(rubble.x - p.x) < 420) input.move = 0; }
    if (ward && !target) { const front = Math.max(...rigs.filter(rig => rig.type !== 'VE18').map(rig => rig.mode === 'left' ? Math.max(...g.people.filter(person => person.rig === rig.id).map(person => person.x)) : rig.x)); if (p.x > front + 560) input.move = 0; }
    if (lift && !target && p.x > lift.goalX - 420) input.move = p.x > lift.goalX - 300 ? -1 : 0;
    if (g.effects.haul && !target) input.brace = true;
    const digger = alive.find(e => e.type === 'VE11' && e.mode === 'rise'); if (digger) input.move = p.x < digger.x ? -1 : 1;
    const giant = alive.find(e => e.type === 'VE16' && e.stage === 1 && e.phase === 'attack'); if (giant) { input.brace = true; input.move = 0; }
    if (g.people.some(person => person.role === 'crew' && person.alive && !person.safe)) input.move = 0;
    const ring = g.zones.find(zone => Math.abs(zone.x - p.x) < zone.r + 60); if (ring && !g.effects.haul) input.move = p.x < ring.x ? -1 : 1;
    if (g.nature && !target) { // Stops near what it has not written down, lets the herds and the crab go, never stands long on ice.
      const n = g.nature, ice = n.hazards.find(item => item.kind === 'ice' && p.x > item.zone[0] - 40 && p.x < item.zone[1] + 40), here = n.creatures.filter(a => a.alive && a.mode !== 'gone' && Math.abs(a.x - p.x) < 400);
      const wait = here.some(a => ['FU02', 'FU05', 'FU14'].includes(a.type) && !['done'].includes(a.mode) && a.x > p.x - 150) || here.some(a => !n.notes[a.type]) && !(ice && n.stillFor > 2.2);
      if (ice && n.stillFor > 2.2) note.go = s.elapsed + .8; const steam = n.hazards.some(item => item.kind === 'steam' && Math.abs(item.x - p.x) < 260 && Math.abs(item.x - p.x) > 90 && item.x > p.x && item.state !== 'idle');
      if ((wait || steam || g.people.some(person => person.alive && !person.safe && person.state === 'walking' && person.x > p.x - 60 && person.x < p.x + 340)) && !(note.go > s.elapsed)) input.move = 0; if (n.creatures.some(a => a.mode === 'rise' && Math.abs(a.x - p.x) < 150)) input.move = 1;
    }
    const halts = g.people.filter(person => person.role === 'halt' && person.alive && !person.safe && person.state === 'walking' && person.x > p.x - 120 && person.x < p.x + 330); if (halts.length) input.move = 0;
    if (g.field) { // Stops to listen in the lane, lifts what it knows, waits for the people it came for.
      const f = g.field, reach = fieldReach(s), known = f.mines.find(mine => mine.known && !mine.end && mine.x > p.x - reach && mine.x < p.x + reach - 12), wire = f.mines.some(mine => mine.kind === 'wired' && !mine.end) && g.sites.find(item => item.id === f.box && !item.destroyed);
      if (f.lane && f.mines.some(mine => !mine.end) && p.x > f.lane[0] - 460 && p.x < f.lane[1] + 100 && !note.wait) { if (note.listen === undefined || Math.abs(p.x - note.listen) > 190) { note.listen = p.x; note.pause = s.elapsed + 2.6; } if (s.elapsed < note.pause) input.move = 0; }
      if (known) { input.move = 0; if (!g.job && f.still > .2) commandGame(s, 'interact'); }
      if (wire && !target && wire.x - p.x < 660) { input.aimX = wire.x; input.aimY = groundUnder(s, wire.x) - 22; input.fire = !p.overheated && p.heat < 82; input.move = 0; }
      const roof = f.roofs.find(item => p.x > item.x - 60 && g.people.some(person => person.roof === item.id && person.alive && ['roof', 'descending'].includes(person.state))); if (roof && g.sites.find(item => item.id === roof.stairs)?.done || f.line) input.move = 0;
      if (s.loadout?.arm === 'AR18' && !target && f.roofs.some(item => Math.abs(item.x - p.x) < 400 && g.people.some(person => person.roof === item.id && person.alive && ['roof', 'descending'].includes(person.state)))) { const item = f.roofs.find(other => Math.abs(other.x - p.x) < 400 && g.people.some(person => person.roof === other.id && person.alive && ['roof', 'descending'].includes(person.state))); input.move = 0; if (!f.line) { input.aimX = item.x; input.aimY = p.y - 60; input.secondary = true; } }
      const hurt = g.people.filter(person => person.role === 'wounded' && person.alive && !person.safe); if (hurt.length && !target && hurt.some(person => Math.abs(person.x - p.x) < (s.walker.nacelle ? 150 : 240))) input.move = 0;
    }
    if (g.gates.length || g.soil) { // Reads the same announcement as the hangar, sets the posture, opens or shores what it must.
      const gate = g.gates.find(item => !item.open && item.x + item.w / 2 + p.width / 2 + 20 > p.x), deck = g.soil?.decks.find(item => !item.broken && item.zone[1] + p.width / 2 > p.x), how = deck && crossing(s.walker, deck);
      const goal = gate ? postureFor(s.walker, gate) ?? (gate.kind === 'lintel' ? -1 : 1) : ['low', 'both'].includes(how) ? -1 : 0, at = s.trim?.goal || 0; if (goal !== at) commandGame(s, goal > at ? 'high' : 'low');
      if (gate && gate.x - p.x < 330 && s.trim && s.trim.level !== s.trim.goal) input.move = 0;
      const mast = g.sites.find(item => item.kind === 'emitter' && !item.destroyed && Math.abs(item.x - p.x) < 640); if (mast && !target) { input.aimX = mast.x; input.aimY = groundUnder(s, mast.x) - 60; input.fire = !p.overheated && p.heat < 82; if (Math.abs(mast.x - p.x) < 420) input.move = 0; }
      const wall = gate?.kind === 'hurdle' && postureFor(s.walker, gate) === null && Math.abs(gate.x - p.x) < 640; if (wall && !target) { input.aimX = gate.x; input.aimY = groundUnder(s, gate.x) - 26; input.fire = !p.overheated && p.heat < 82; }
      const plate = target?.skin && target.skin.hp > 0; if (plate) { const flat = g.soil.marks.some(mark => mark.word === 'RICOCHET'); input.secondary = p.rockets > 0; if (flat || note.close) { note.close = true; input.move = Math.abs(target.x - p.x) > 90 ? 1 : 0; } } else note.close = false;
    }
    if (alive.some(e => ['grip', 'climb', 'plant'].includes(e.mode)) && !note.hold) input.move = 1;
    if (target?.type === 'EN09') input.move = 1;
    input.vent = p.overheated || p.heat > 82;
    o.each?.(s, input);
    updateGame(s, dt, input);
  }
  return s;
}
