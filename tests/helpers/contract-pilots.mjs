/** Public-command pilots of the contracts. */
import { pilotSortie } from './sortie-driver.mjs';
import { first } from './ilex-drivers.mjs';
const walkers = s => Object.values(s.sortie.people).filter(p => p.state === 'walking' && !p.destroyed);
const behind = (s, gap = 390) => { const on = walkers(s)[0]; return on ? on.x + (on.goalX > on.x ? -gap : gap) : null; };
const rolling = (s, id) => { const part = s.sortie.parts[id]; return part.departedAt !== null && part.arrivedAt === null && !part.destroyed ? part.x : null; };

const leaving = s => { const xs = s.sortie.jobs.open.completedAt === null ? [] : Object.values(s.sortie.people).filter(p => p.id !== 'hadr' && ['here', 'walking'].includes(p.state) && !p.destroyed).map(p => p.x); return xs.length ? xs : null; };

export const CONTRACT_PILOTS = {
  CT01: (s, options = {}) => pilotSortie(s, { patient: false, pick: (jobs, g) => first(jobs, [/^talk/, /^decision/, /^prop/, /^pull/, /^lift/, ...(rolling(g, 'compressor') ? [] : [/^report/])]), approach: g => rolling(g, 'compressor') ?? 2500, ...options }),
  CT02: (s, { guess = false, cabin = true, ...options } = {}) => pilotSortie(s, { pick: (jobs, g) => first(jobs, [/^manifest/, ...(guess ? [/^open-a/] : []), /^open-c/, /^decision/, /^coupling/, /^unload/, ...(cabin ? [/^cabin/] : []), /^report/]), approach: g => rolling(g, 'wagon-c') ?? 2700, ...options }),
  CT03: (s, options = {}) => pilotSortie(s, { pick: (jobs, g) => walkers(g).length ? null : first(jobs, [/^glass/, /^motor/, /^decision/, /^start/, /^lead-g3/, /^lead-g2/, /^lead-g1/, /^report/]), approach: g => behind(g) ?? 2600, ...options }),
  CT04: (s, { listen = true, bargain = true, ...options } = {}) => pilotSortie(s, { patient: false, pick: (jobs, g) => rolling(g, 'engine') && !jobs.some(j => /^(hatch|lift)/.test(j.id)) ? null : first(jobs, [/^survey/, ...(listen ? [/^listen/] : []), ...(bargain ? [/^bargain/] : []), /^decision/, /^cut/, /^hatch/, /^lift/, /^mark/, /^tow/, /^report/]), approach: g => rolling(g, 'engine') ?? behind(g) ?? 2700, ...options }),
  CT05: (s, { horn = true, ...options } = {}) => pilotSortie(s, { hunt: 620, spare: (e, g) => e.type === 'fauna' && horn || e.type === 'turret' && g.player.x < 2700,
    pick: (jobs, g) => first(jobs, [/^talk/, /^decision/, ...(horn ? [/^horn/] : []), ...(g.decision.choice === 'defy' ? [/^eye/] : []), /^lead/, /^report/]), approach: g => g.sortie.jobs.lead.completedAt === null ? 1480 : 3420, ...options }),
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
};
