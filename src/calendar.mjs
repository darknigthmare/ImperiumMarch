/** The EC calendar (NA140, SY141): ten months of 36 days, then five days of relève that belong to no month. */
export const MONTHS = Object.freeze(['Semaille', 'Pluie', 'Compte', 'Poids', 'Veille', 'Cendre', 'Relève', 'Sel', 'Fonte', 'Sceau']);
export const MONTH_DAYS = 36;
export const YEAR_DAYS = 365;
const whole = (value, low, high, name) => { if (!Number.isInteger(value) || value < low || value > high) throw new RangeError(`Date EC invalide : ${name}`); return value; };
/** Day of the year, 1 to 365. An impossible date is refused, never corrected. */
export function dayOf(day, month) {
  if (month === null) return MONTHS.length * MONTH_DAYS + whole(day, 1, 5, 'jour de relève');
  const index = MONTHS.indexOf(month); if (index < 0) throw new RangeError('Date EC invalide : mois');
  return index * MONTH_DAYS + whole(day, 1, MONTH_DAYS, 'jour');
}
export function formatDay(value, year = 61) {
  whole(value, 1, YEAR_DAYS, 'jour de l’année'); whole(year, 0, 9999, 'année');
  const month = Math.floor((value - 1) / MONTH_DAYS), day = (value - 1) % MONTH_DAYS + 1;
  return month < MONTHS.length ? `${day} ${MONTHS[month]} EC ${year}` : `${day}${day === 1 ? 'er' : 'e'} jour de relève EC ${year}`;
}

/** The Line is a ring; a longer way round passes through Orthe. */
export const LINKS = Object.freeze([['PL08', 'PL07', 4], ['PL07', 'PL01', 7], ['PL01', 'PL02', 9], ['PL02', 'PL03', 14], ['PL03', 'PL04', 6], ['PL04', 'PL05', 21], ['PL05', 'PL06', 11], ['PL06', 'PL08', 12]]);
const RING = LINKS.map(([from]) => from);
export function transitDays(from, to) {
  if (!RING.includes(from) || !RING.includes(to)) throw new RangeError('Monde hors de la Ligne');
  if (from === to) return 0;
  const direct = LINKS.find(([a, b]) => a === from && b === to || a === to && b === from);
  if (direct) return direct[2];
  const toCentre = id => { const at = RING.indexOf(id), before = LINKS.slice(0, at).reduce((n, link) => n + link[2], 0); return Math.min(before, 84 - before); };
  return toCentre(from) + toCentre(to);
}

const DAYS = Object.freeze({
  MI01: 84, MI02: 87, MI03: 91, MI04: 95, MI05: 104, MI06: 106, MI07: 109, MI08: 112,
  MI09: 128, MI10: 133, MI11: 139, MI12: 146, MI13: 154, MI14: 163, MI15: 176, MI16: 189,
  MI17: 213, MI18: 218, MI19: 222, MI20: 227, MI21: 238, MI22: 243, MI23: 249, MI24: 255,
  MI25: 275, MI26: 279, MI27: 284, MI28: 289, MI29: 296, MI30: 300, MI31: 305, MI32: 309,
});
export const missionDay = id => DAYS[id] ?? null;
/** Days on the Line since the mission before, zero when it is the same world. */
export const missionTransit = (id, missions) => { const at = missions.findIndex(item => item.id === id); return at > 0 && missions[at - 1].planetId !== missions[at].planetId ? transitDays(missions[at - 1].planetId, missions[at].planetId) : 0; };
export const missionDate = id => DAYS[id] ? formatDay(DAYS[id]) : null;
