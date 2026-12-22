/**
 * What the feet stand on in the grounds that declare it: slope and matter (SY06), load and fatigue of a deck (SY34),
 * and what an armoured face does with a shot (SY11). Every incident comes from one real landing or one real hit.
 */
import { landing, drainPower } from './machine-simulation.mjs';

const between = (x, zone) => x >= zone[0] && x <= zone[1];
export const MATTERS = Object.freeze({
  mud: { name: 'BOUE', traction: .58, toll: 5 }, ice: { name: 'GLACE', traction: .5, toll: 0 }, rubble: { name: 'GRAVATS', traction: .74, toll: 0, twist: 9 }, steel: { name: 'TÔLE', traction: .88, toll: 0 },
});
/** What one foot carries when the other group is in the air. */
export const footLoad = walker => Math.round(walker.weight / (walker.legs / 2) * 10) / 10;
export const DECK = Object.freeze({ step: .16, free: .8, prop: 2.1, shock: 1.35 });

export function createSoil(rule) {
  return { slope: Boolean(rule.slope), patches: rule.patches || [], decks: (rule.decks || []).map(deck => ({ ...deck, fatigue: 0, cracks: 0, broken: false, probed: false })), pulses: (rule.pulses || []).map(pulse => ({ ...pulse, at: pulse.first || 4, state: 'idle' })), marks: [] };
}
export const deckAt = (s, x) => s.engagement?.soil?.decks.find(deck => between(x, deck.zone));
export const matterAt = (s, x) => { const deck = deckAt(s, x); return deck?.broken ? 'rubble' : s.engagement?.soil?.patches.find(patch => between(x, patch.zone))?.kind || null; };
/** Traction under the hull: matter first, then the slope along the way it walks. */
export function soilTraction(s, x, ground) {
  const soil = s.engagement?.soil; if (!soil) return 1; const kind = matterAt(s, x), base = kind ? MATTERS[kind].traction : 1;
  const wide = kind === 'mud' && s.walker.wading ? .9 : base; if (!soil.slope) return wide;
  const climb = (ground(s, x - 40) - ground(s, x + 40)) / 80 * (s.player.move || s.player.facing); return Math.max(.35, Math.min(1.12, wide * (1 - climb * 1.1)));
}
const propped = (s, deck) => Boolean(deck.prop && s.engagement.sites.find(site => site.id === deck.prop)?.done);
export const deckLimit = (s, deck) => deck.limit * (propped(s, deck) ? DECK.prop : 1);
/** Wear of one landing: nothing under the margin, then more than in proportion. */
export const wearOf = (load, limit) => Math.max(0, load / limit - DECK.free) * DECK.step;

/** Said before the first step: the least that gets this chassis across in one go, from its load and its stride. */
export function crossing(walker, deck, shored = false) {
  const wear = (low, prop) => wearOf(footLoad(walker) * DECK.shock * (low ? .74 : 1), deck.limit * (prop ? DECK.prop : 1)) * walker.legs * (deck.zone[1] - deck.zone[0]) / (walker.stride * (low ? .72 : 1)) * 1.12;
  return [['tall', false, shored], ['low', true, shored], ['prop', false, true], ['both', true, true]].find(([, low, prop]) => wear(low, prop) < .88)?.[0] || 'both';
}

export function soilFootfall(s, foot, api) {
  const soil = s.engagement.soil; if (!soil) return; const kind = matterAt(s, foot.x), p = s.player;
  if (kind) { const matter = MATTERS[kind]; if (matter.toll && !s.walker.wading) p.energy = Math.max(0, p.energy - matter.toll); if (matter.twist) p.stability = Math.max(0, p.stability - matter.twist * landing(s)); }
  const deck = deckAt(s, foot.x); if (!deck || deck.broken) return;
  deck.fatigue = Math.min(1, deck.fatigue + wearOf(footLoad(s.walker) * DECK.shock * landing(s), deckLimit(s, deck)));
  const stage = deck.fatigue >= 1 ? 3 : deck.fatigue >= .66 ? 2 : deck.fatigue >= .3 ? 1 : 0; if (stage <= deck.cracks) return; deck.cracks = stage;
  api.particles(s, foot.x, foot.y, 'dust', 6 + stage * 5);
  if (stage < 3) { api.emit(s, 'radio', stage === 1 ? `Ça craque sous ${deck.name}. Accroupi, on pose moins fort.` : `${deck.name.replace(/^./, c => c.toUpperCase())} va lâcher. Encore deux ou trois appuis.`); return; }
  deck.broken = true; for (const item of p.feet) if (item.contact && between(item.x, deck.zone)) item.health = Math.max(10, item.health - 22); p.stability = Math.max(0, p.stability - 35); s.cameraShake = Math.max(s.cameraShake, .5); api.emit(s, 'explosion', '', foot.x, foot.y);
  const below = s.engagement.people.filter(person => person.state === 'below' && person.deck === deck.id && person.alive); for (const person of below) { person.hp = 0; person.alive = false; s.stats.collateral++; } // One sentence for the six, not six sentences.
  api.emit(s, 'radio', below.length ? `${deck.name.replace(/^./, c => c.toUpperCase())} est passé au travers. Il y avait ${below.length} personnes dessous.` : `${deck.name.replace(/^./, c => c.toUpperCase())} est passé au travers. Le vide n’était pas profond.`);
}
export function updateSoil(s, api) {
  const soil = s.engagement.soil; if (!soil) return; const p = s.player;
  soil.marks = soil.marks.filter(mark => mark.until > s.elapsed);
  for (const deck of soil.decks) if (deck.probe && !deck.probed && s.engagement.sites.find(site => site.id === deck.probe)?.done) { deck.probed = true; const load = footLoad(s.walker), how = crossing(s.walker, deck, propped(s, deck)); api.emit(s, 'radio', `Tess : « ${String(deck.limit).replace('.', ',')} tonnes par appui. Toi, ${String(load).replace('.', ',')}. ${{ tall: 'Vas-y debout.', low: 'Baisse-toi et ça passe.', prop: 'Il faut l’étayer.', both: 'Il faut l’étayer, et passer baissé.' }[how]} »`); }
  for (const pulse of soil.pulses) {
    const site = s.engagement.sites.find(item => item.id === pulse.site); if (site.destroyed || site.done) { pulse.state = 'off'; continue; }
    pulse.state = pulse.at - s.elapsed < 1.6 ? 'sign' : 'idle'; if (s.elapsed < pulse.at) continue; pulse.at = s.elapsed + pulse.period; pulse.fired = s.elapsed;
    if (Math.abs(site.x - p.x) < pulse.range) drainPower(s, pulse.drain * (s.trim?.power === 'legs' ? .5 : 1), api);
  }
}

/** Penetration of what the walker fires. A hollow charge does not care about speed, a dart slides on steel. */
const bite = shot => shot.kind === 'beam' ? 200 : shot.type === 'rocket' ? Math.min(130, shot.damage * .7) : shot.pierce ? 160 : shot.air ? 4 : shot.damage;
/**
 * One shot against an armoured face. `skin` is { hp, grade, tilt }: thickness, and how far the plate leans back in degrees.
 * Returns the share of damage that reaches the machine, and the word that says why.
 */
export function strikeSkin(unit, shot) {
  const skin = unit.skin, front = shot.vx * unit.facing < 0; if (skin.hp <= 0) return { share: 1, word: null };
  const lean = front ? skin.tilt * Math.PI / 180 : 0, speed = Math.hypot(shot.vx, shot.vy) || 1, nx = (front ? unit.facing : -unit.facing) * Math.cos(lean), ny = -Math.sin(lean);
  const square = Math.max(0, -(shot.vx * nx + shot.vy * ny) / speed), grade = front ? skin.grade : skin.grade * .4, power = bite(shot);
  if (power >= grade / Math.max(.2, square)) return { share: 1, word: 'PERCÉ', square };
  if (square < .52) return { share: 0, word: 'RICOCHET', square };
  skin.hp = Math.max(0, skin.hp - shot.damage * square); return skin.hp > 0 ? { share: .1, word: 'BLINDAGE ENTAMÉ', square } : { share: .5, word: 'PLAQUE ARRACHÉE', square };
}
export function markHit(s, x, y, word) { const soil = s.engagement.soil; if (!word || !soil) return; const last = soil.marks.find(mark => mark.word === word && Math.abs(mark.x - x) < 90); if (last) { last.until = s.elapsed + 1.1; return; } soil.marks = [...soil.marks.slice(-5), { x, y, word, until: s.elapsed + 1.1 }]; }
export function soilGoal(s, goal) {
  if (goal.gate) { const gate = s.engagement.gates.find(item => item.id === goal.gate), done = s.player.x - s.player.width / 2 > gate.x + gate.w / 2; return { id: goal.id, label: goal.label, current: done ? 1 : 0, target: 1, complete: done, lost: false }; }
  const deck = s.engagement.soil.decks.find(item => item.id === goal.deck), done = deck.broken || s.player.feet.every(foot => foot.x > deck.zone[1]);
  return { id: goal.id, label: deck.broken ? `${goal.label} : effondré` : goal.label, current: done ? 1 : 0, target: 1, complete: done, lost: deck.broken };
}
export const soilReport = s => s.engagement.soil ? { decks: s.engagement.soil.decks.map(deck => ({ name: deck.name, broken: deck.broken, fatigue: Math.round(deck.fatigue * 100), propped: propped(s, deck) })), gates: s.engagement.gates.map(gate => ({ name: gate.name, opened: gate.open })) } : null;
