/** Public-command pilots of the contracts. */
import { pilotSortie } from './sortie-driver.mjs';
import { first } from './ilex-drivers.mjs';
import { readingAt, truckAt } from '../../src/sorties/ct17.mjs';
import { WALL, gustAt, onWall } from '../../src/sorties/ct21.mjs';
const walkers = s => Object.values(s.sortie.people).filter(p => p.state === 'walking' && !p.destroyed);
const behind = (s, gap = 390) => { const on = walkers(s)[0]; return on ? on.x + (on.goalX > on.x ? -gap : gap) : null; };
const rolling = (s, id) => { const part = s.sortie.parts[id]; return part.departedAt !== null && part.arrivedAt === null && !part.destroyed ? part.x : null; };

const leaving = s => { const xs = s.sortie.jobs.open.completedAt === null ? [] : Object.values(s.sortie.people).filter(p => p.id !== 'hadr' && ['here', 'walking'].includes(p.state) && !p.destroyed).map(p => p.x); return xs.length ? xs : null; };

/** Waits before each watcher for the moment it looks elsewhere. */
const guet = (s, job) => {
  const p = s.player, t = s.elapsed; if (job && Math.abs(job.x - p.x) < 60 || s.sortie.flags.spotted !== null || s.sortie.jobs.titles.completedAt === null) return null;
  if (p.x > 1560 && p.x < 1720) { const truck = truckAt(t); return truck !== null && truck > p.x - 400 && truck < p.x + 100 ? 1 : 0; }
  if (p.x > 2640 && p.x < 2760) return readingAt(t) && t % 9.5 < .6 ? 1 : 0;
  return null;
};
/** Plates itself when the hold is thin, except under the overhang. */
const paroi = () => { let rest = false; return (s, job) => { const x = s.player.x, g = s.sortie.gauges.grip; if (!onWall(x) || job && Math.abs(job.x - x) < 30) return null; if (rest && x < WALL.overhang[0] && g > 94) rest = false; if (!rest && x > WALL.overhang[0] - 30 && g > 40 || x > WALL.overhang[0] && x < WALL.overhang[1] + 20) return null; if (g < 64) rest = true; if (g > 94) rest = false; return rest || gustAt(s.elapsed) && g < 80 ? 0 : null; }; };
/** First round 260 short, then the announced error is taken off; every round leaves from another pad. */
const PADS = [900, 1420, 1940, 1420], rounds = (s, kind) => [1, 2, 3, 4].filter(n => kind === 'fired' ? s.sortie.jobs[`salvo-${n}`].completedAt !== null : s.sortie.flags[`impact-${n}`] !== null);
const ranges = new WeakMap(), rangesOf = s => { if (!ranges.has(s)) ranges.set(s, {}); return ranges.get(s); }; // Kept beside the game, never in it.
const laying = (s, correct) => { const last = rounds(s, 'landed').at(-1), g = s.sortie.gauges; let bias = correct ? 260 : 0;
  if (last && correct) { const asked = rangesOf(s)[last] ?? 0; bias = g[`x-${last}`] - g[`pad-${last}`] - asked; }
  const range = 3300 - s.player.x - bias, n = rounds(s, 'fired').length + 1; rangesOf(s)[n] = range; return [s.player.x + 700, s.player.y - 420 * (range - 1000) / 1800]; };
const battery = (s, job) => { if (!job || !/^salvo/.test(job.id)) return null; const gap = PADS[rounds(s, 'fired').length] - s.player.x; return Math.abs(gap) < 60 ? null : Math.sign(gap); };
/** Backs off for a run-up, rams, then stands under the lintel. */
const porte = (s, hold) => { const p = s.player; if (s.sortie.flags['ram-3'] === null) return 1; if (!hold || s.decision.choice !== 'defy' || s.sortie.gauges.out >= 600 || s.sortie.flags.collapse !== null) return null; return Math.abs(p.x - 1900) < 60 ? 0 : Math.sign(1900 - p.x); };

export const CONTRACT_PILOTS = {
  CT01: (s, options = {}) => pilotSortie(s, { patient: false, pick: (jobs, g) => first(jobs, [/^talk/, /^decision/, /^prop/, /^pull/, /^lift/, ...(rolling(g, 'compressor') ? [] : [/^report/])]), approach: g => rolling(g, 'compressor') ?? 2500, ...options }),
  CT02: (s, { guess = false, cabin = true, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^manifest/, ...(guess ? [/^open-a/] : []), /^open-c/, /^decision/, /^coupling/, /^unload/, ...(cabin ? [/^cabin/] : []), /^report/]), approach: g => rolling(g, 'wagon-c') ?? 2700, ...options }),
  CT03: (s, options = {}) => pilotSortie(s, { pick: (jobs, g) => walkers(g).length ? null : first(jobs, [/^glass/, /^motor/, /^decision/, /^start/, /^lead-g3/, /^lead-g2/, /^lead-g1/, /^report/]), approach: g => behind(g) ?? 2600, ...options }),
  CT04: (s, { listen = true, bargain = true, ...options } = {}) => pilotSortie(s, { patient: false, pick: (jobs, g) => rolling(g, 'engine') && !jobs.some(j => /^(hatch|lift)/.test(j.id)) ? null : first(jobs, [/^survey/, ...(listen ? [/^listen/] : []), ...(bargain ? [/^bargain/] : []), /^decision/, /^cut/, /^hatch/, /^lift/, /^mark/, /^tow/, /^report/]), approach: g => rolling(g, 'engine') ?? behind(g) ?? 2700, ...options }),
  CT05: (s, { horn = true, ...options } = {}) => pilotSortie(s, { hunt: 620, spare: (e, g) => e.type === 'fauna' && horn || e.type === 'turret' && g.player.x < 2700,
    pick: (jobs, g) => first(jobs, [/^talk/, /^decision/, ...(horn ? [/^horn/] : []), ...(g.decision.choice === 'defy' ? [/^eye/] : []), /^lead/, /^report/]), approach: g => g.sortie.jobs.lead.completedAt === null ? 1480 : g.walker.speed < 55 ? 3780 : 3420, ...options }),
  CT06: (s, options = {}) => pilotSortie(s, { pick: jobs => first(jobs, [/^talk/, /^notice/, /^decision/, /^letters/, /^photos/, /^map/, /^report/]), approach: () => 2000, ...options }),
  CT07: (s, { stop = true, vent = false, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^read/, /^link/, /^decision/, ...(stop ? [/^stop/] : []), ...(vent || g.sortie.gauges.heat > 85 ? [/^vent/] : []), /^report/]), approach: () => 1700, ...options }),
  CT08: (s, options = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^talk/, /^wedge-1/, /^wedge-2/, /^hail/, /^lock/, /^decision/, /^wreck/, /^give/, /^report/]), approach: g => 2140, ...options }),
  CT09: (s, options = {}) => pilotSortie(s, { pick: jobs => first(jobs, [/^read/, /^decision/, /^cut/, /^probe/, /^dig/, /^lift/, /^notebook/, /^report/]), approach: () => 2900, ...options }),
  CT10: (s, { ice = true, wedge = true, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^read/, ...(ice ? [/^ice/] : []), ...(wedge ? [/^wedge/] : []), /^decision/, /^column/, ...(g.sortie.gauges.strain < 20 ? [/^send/] : []), /^report/]), approach: () => 2220, ...options }),
  CT11: (s, { careful = true, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^tune/, /^decision/, ...(careful && g.sortie.gauges.ring > (g.decision.choice === 'defy' ? 45 : 20) ? [] : [/^pull/]), /^listen/, /^report/, /^alone/]), approach: g => g.player.x, hold: g => careful && g.sortie.gauges.ring > 70, ...options }),
  CT12: (s, { polite = true, listen = true, ...options } = {}) => pilotSortie(s, { patient: false, fight: !listen, pick: (jobs, g) => leaving(g) ? null : first(jobs, [...(polite ? [/^name/] : []), /^seen/, ...(listen ? [/^parley/] : []), /^decision/, /^open/, /^report/]), approach: g => { const xs = leaving(g); return !xs ? 3030 : g.decision.choice === 'defy' ? Math.max(...xs) + 420 : Math.min(...xs) - 420; }, ...options }),
  CT13: (s, options = {}) => pilotSortie(s, { pick: jobs => first(jobs, [/^fit/, /^prime/, /^decision/, /^call/, /^post/, /^report/]), approach: () => 2360, ...options }),
  CT14: (s, { jam = true, ...options } = {}) => pilotSortie(s, { pick: jobs => first(jobs, [/^talk/, ...(jam ? [/^jam/] : []), /^engine-1/, /^engine-2/, /^engine-3/, /^decision/, /^engine-4/, /^note/, /^report/]), approach: () => 3100, ...options }),
  CT15: (s, options = {}) => pilotSortie(s, { patient: false, pick: (jobs, g) => walkers(g).length ? null : first(jobs, [/^talk/, /^decision/, /^gift/, /^strip/, /^keep/, /^out-children/, /^out-shift/, /^out-lathe/, /^report/]), approach: g => behind(g) ?? 2100, ...options }),
  CT16: (s, { clerk = true, ...options } = {}) => pilotSortie(s, { pick: jobs => first(jobs, [/^talk/, /^gate/, /^decision/, ...(clerk ? [/^clerk/] : []), /^halt/, /^(quay|stairs|yards|copy)/, /^report/]), approach: () => 2400, ...options }),
  CT17: (s, { careful = true, ...options } = {}) => pilotSortie(s, { hunt: 620, pick: (jobs, g) => first(jobs, [/^titles/, ...(careful ? [/^wire/] : []), /^decision/, /^deliver/, /^burn/, /^report/]), approach: () => 3300, steer: careful ? guet : null, ...options }),
  CT18: (s, { copy = true, air = true, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^talk/, ...(copy ? [/^copy/] : []), /^decision/, /^check/, /^hold/, /^open/, /^report/]), approach: () => 1420, ...(air ? {} : { patient: false }), ...options }),
  CT19: (s, { look = true, target = null, ...options } = {}) => pilotSortie(s, { pick: jobs => first(jobs, [...(look ? [/^look/] : []), /^decision/, /^mark/, /^copy/, /^report/]), approach: () => 1100,
    aim: g => [target ? target(g) : g.decision.choice === 'obey' ? g.sortie.parts['column-2'].x + 26 * 5 : 320, 430], ...options }),
  CT20: (s, { vent = true, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => vent && g.sortie.gauges.hold > 70 && jobs.find(j => /^vent/.test(j.id))?.id || first(jobs, [/^copy/, /^decision/, /^open/, /^deliver/, /^report/]), approach: () => 2700, ...options }),
  CT21: (s, { careful = true, bearers = true, ...options } = {}) => pilotSortie(s, { pick: jobs => first(jobs, [...(bearers ? [/^ora/, /^senn/] : []), /^decision/, /^drill/, /^reseal/, /^report/]), approach: () => 3700, steer: careful ? paroi() : null, ...options }),
  CT22: (s, { correct = true, ...options } = {}) => pilotSortie(s, { pick: jobs => first(jobs, [/^talk/, /^decision/, /^warn/, /^salvo/, /^report/]), aim: g => laying(g, correct), steer: battery, ...options }),
  CT23: (s, { hold = true, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^decision/, /^close/, /^copy/, /^report/]), approach: () => 1900, steer: g => porte(g, hold), ...options }),
  CT24: (s, { trips = 2, gear = true, ...options } = {}) => pilotSortie(s, { patient: false, pick: (jobs, g) => first(jobs, [/^read/, /^decision/, /^board-(family|kids|stretcher|sisters|teller|crew)/, ...(gear ? [/^gear/] : []), ...(g.sortie.gauges && Object.values(g.sortie.people).some(p => p.state === 'aboard') ? [/^drop/] : []), /^drop/, /^report/]), approach: () => 3400, ...options }),
};
