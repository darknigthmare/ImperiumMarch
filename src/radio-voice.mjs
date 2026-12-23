/**
 * Who is speaking on the radio, and with what face. The name comes from the line itself; the face from what the
 * mission has just simulated. Nothing is saved and nothing is guessed: an unknown voice keeps its name and shows no face.
 */
import { alertReady, alertCleared } from './sorties/engine.mjs';

export const MOODS = Object.freeze({ calm: 0, tense: 1, eased: 2, grief: 3 });
/** Position of each portrait in the character sheet (PN01 is 0). */
const PORTRAITS = { Sera: 0, 'Sera Vey': 0, Tess: 1, 'Tess Ardan': 1, Holt: 2, 'Major Holt': 2, Nima: 3, 'Nima Sol': 3, Ilan: 4, 'Ilan Rusk': 4, Leth: 5, Mara: 6, 'Mara Eren': 6, Vann: 7, 'Vann Ostre': 7, Aline: 8, 'Aline Serrat': 8, Norn: 9, 'Préfète Norn': 9, Jo: 10, 'Jo Aster': 10, Hadr: 11, Edda: 12, 'Edda Renn': 12, Sami: 13, 'Sami Pell': 13 };
/** Holt and Norn never mourn on an open channel. */
const HARD = new Set([2, 9]), GRIEF_FOR = 25, EASED_FOR = 12;
const memory = new WeakMap(), LINE = /^([A-ZÉÈ][\p{L}\d’'. -]{0,30}?)(?:, ([^:«»]{1,34}))? : (?=«)/u;

/** Splits a line. A line with two speakers, or none, is left whole. */
export function speakerOf(text) {
  const found = LINE.exec(text || ''); if (!found || / : «/.test(text.slice(found[0].length))) return { name: null, aside: '', words: text || '', portrait: null };
  return { name: found[1], aside: found[2] || '', words: text.slice(found[0].length), portrait: Object.hasOwn(PORTRAITS, found[1]) ? PORTRAITS[found[1]] : null };
}
const lossesOf = s => (s.stats?.collateral || 0) + (s.civilians || []).filter(c => !c.alive).length + Object.values(s.sortie?.people || {}).filter(p => p.destroyed).length;
const under = s => s.player.hull / s.player.maxHull < .4 || s.enemies.some(e => !e.dead && e.active && Math.abs(e.x - s.player.x) < 900) || Object.keys(s.sortie?.alerts || {}).some(id => alertReady(s, id) && !alertCleared(s, id));
/** Reads the scene at each simulated instant; grief and relief fade with simulated time. */
export function moodOf(s, portrait = null) {
  let m = memory.get(s); const lost = lossesOf(s), pressed = under(s);
  if (!m) memory.set(s, m = { lost, grief: -99, eased: -99, pressed });
  if (lost > m.lost) m.grief = s.elapsed; if (m.pressed && !pressed) m.eased = s.elapsed;
  m.lost = lost; m.pressed = pressed;
  if (s.elapsed - m.grief < GRIEF_FOR) return HARD.has(portrait) ? MOODS.tense : MOODS.grief;
  return pressed ? MOODS.tense : s.elapsed - m.eased < EASED_FOR ? MOODS.eased : MOODS.calm;
}
