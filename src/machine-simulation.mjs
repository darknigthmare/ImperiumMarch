/**
 * What the pilot sets on the machine itself: how high it rides (SY04, SY35) and where its power goes (SY13).
 * `state.trim` exists only once the pilot has touched one of the two: a machine left alone is the historical one.
 */
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const POSTURES = Object.freeze({
  '-1': { name: 'BASSE', effect: 'Passe sous un linteau, tient mieux, repéré de 18 % moins loin.', cost: 'Foulée plus courte de 28 %. L’énergie revient 15 % moins vite.' },
  0: { name: 'NORMALE', effect: 'La marche pour laquelle la machine est faite.', cost: '' },
  1: { name: 'HAUTE', effect: 'Voit plus loin devant, passe par-dessus un muret.', cost: 'Moins stable. Repéré de 18 % plus loin. Les jambes prennent 35 % de plus.' },
});
export const POWERS = Object.freeze({
  even: { name: 'ÉQUILIBRE', effect: 'Rien n’est privé.', cost: '' },
  legs: { name: 'JAMBES', effect: 'L’énergie de marche revient 35 % plus vite.', cost: 'Cadence de tir réduite d’un quart.' },
  guns: { name: 'ARMES', effect: 'Cadence de tir augmentée de 15 %.', cost: 'L’énergie de marche revient 40 % moins vite.' },
  eyes: { name: 'CAPTEURS', effect: 'Dispersion réduite de moitié, vue plus longue.', cost: 'L’énergie de marche revient 20 % moins vite.' },
});
export const POWER_ORDER = Object.freeze(Object.keys(POWERS));
export const POSTURE_TIME = 1.1;
export const TRIP_TIME = 2.5;
export const newTrim = () => ({ level: 0, goal: 0, power: 'even', tripUntil: 0 });
const trimOf = s => s.trim || (s.trim = newTrim());

/** Mechanical range of a chassis, in ground units. */
export const rideRange = walker => ({ low: Math.round(walker.height * (walker.legs === 2 ? .34 : .26)), high: Math.round(walker.height * (walker.legs === 2 ? .1 : .14)) });
export const rideAt = (walker, level) => walker.height + level * (level > 0 ? rideRange(walker).high : rideRange(walker).low);
export const rideHeight = s => s.trim ? rideAt(s.walker, s.trim.level) : s.walker.height;
const bodyOf = walker => walker.bodyHeight || (walker.legs === 2 ? 70 : 62);

/** A passage declares its free height. A lintel is passed under, a hurdle is passed over. */
export const fits = (walker, level, gate) => gate.kind === 'lintel' ? rideAt(walker, level) + bodyOf(walker) / 2 <= gate.clear : rideAt(walker, level) - bodyOf(walker) / 2 >= gate.clear;
/** Told before departure: the posture that passes, or `null` when the machine must open the way first. */
export const postureFor = (walker, gate) => [0, -1, 1].find(level => fits(walker, level, gate)) ?? null;
const gatesOf = s => s.engagement?.gates || [];
const overlaps = (s, gate) => Math.abs(s.player.x - gate.x) < (s.player.width + gate.w) / 2;
/** The passage that stops the next step, if any. */
export function gateAhead(s, direction, stride) {
  const front = s.player.x + direction * s.player.width / 2;
  return gatesOf(s).find(gate => { if (gate.open) return false; const edge = gate.x - direction * gate.w / 2, room = (edge - front) * direction; return room > -gate.w && room < stride && !fits(s.walker, s.trim?.level || 0, gate); });
}

export function setPosture(s, change, api) {
  const trim = trimOf(s), goal = clamp(trim.goal + change, -1, 1); if (goal === trim.goal) return false;
  trim.goal = goal; api.emit(s, 'posture', ''); return true;
}
export function cyclePower(s, api, to = null) {
  const trim = trimOf(s); trim.power = to && POWERS[to] ? to : POWER_ORDER[(POWER_ORDER.indexOf(trim.power) + 1) % POWER_ORDER.length]; api.emit(s, 'power', ''); return true;
}
/** Takes energy from outside. An empty reserve trips the breaker: a short stop, then a restart with something to walk on. */
export function drainPower(s, amount, api) {
  const trim = trimOf(s), p = s.player; if (trim.tripUntil > s.elapsed) return;
  p.energy = Math.max(0, p.energy - amount); if (p.energy > 1) return;
  trim.tripUntil = s.elapsed + TRIP_TIME; p.energy = 0; api.emit(s, 'overheat', 'Disjoncteur ouvert. Deux secondes et demie sans marcher ni tirer.');
}
export const tripped = s => Boolean(s.trim) && s.trim.tripUntil > s.elapsed;

export function updateMachine(s, dt, api) {
  const trim = s.trim; if (!trim) return;
  if (trim.tripUntil && trim.tripUntil <= s.elapsed) { trim.tripUntil = 0; s.player.energy = Math.max(s.player.energy, 40); api.emit(s, 'radio', 'Tess : « Ça repart. Quarante pour cent, pas plus. »'); }
  const gap = trim.goal - trim.level; if (!gap) return;
  const next = trim.level + clamp(gap, -dt / POSTURE_TIME, dt / POSTURE_TIME);
  const held = gatesOf(s).find(gate => !gate.open && overlaps(s, gate) && !fits(s.walker, next, gate));
  if (held) { trim.goal = held.kind === 'lintel' ? Math.floor(trim.level) : Math.ceil(trim.level); api.emit(s, 'radio', held.kind === 'lintel' ? 'Tess : « Pas ici. Tu as une poutre sur le toit. »' : 'Tess : « Pas ici. Tu as un muret sous le ventre. »'); return; }
  trim.level = Math.abs(gap) < dt / POSTURE_TIME ? trim.goal : next;
}
const low = s => Math.max(0, -(s.trim?.level || 0)), high = s => Math.max(0, s.trim?.level || 0), power = s => s.trim?.power || 'even';
export const strideOf = s => 1 - .28 * low(s) + .04 * high(s);
export const rechargeOf = s => tripped(s) ? 0 : (1 - .15 * low(s)) * { even: 1, legs: 1.35, guns: .6, eyes: .8 }[power(s)];
export const cadenceOf = s => ({ even: 1, legs: 1.25, guns: .85, eyes: 1 })[power(s)];
export const spreadOf = s => power(s) === 'eyes' ? .5 : 1;
export const steadiness = s => 8 * low(s) - 16 * high(s);
export const noticedAt = s => 1 - .18 * low(s) + .18 * high(s);
export const legExposure = s => 1 - .2 * low(s) + .35 * high(s);
/** Extra view ahead, in ground units. */
export const lookAhead = s => 110 * high(s) + (power(s) === 'eyes' ? 110 : 0);
/** How hard a foot lands, compared with an ordinary step. */
export const landing = s => 1 - .26 * low(s) + .1 * high(s);
export function validateTrim(trim, elapsed, number, require) {
  number(trim.level, -1, 1, 'posture'); require([-1, 0, 1].includes(trim.goal), 'posture demandée'); require(Object.hasOwn(POWERS, trim.power), 'priorité d’énergie'); number(trim.tripUntil, 0, elapsed + TRIP_TIME, 'disjoncteur');
}
