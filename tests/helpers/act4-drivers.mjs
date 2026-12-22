/** Public-command pilots of the last eight sorties. */
import { pilotSortie } from './sortie-driver.mjs';
import { first } from './ilex-drivers.mjs';
const walkers = s => Object.values(s.sortie.people).filter(p => p.state === 'walking' && !p.destroyed);
const behind = (s, gap = 390) => { const on = walkers(s)[0]; return on ? on.x + (on.goalX > on.x ? -gap : gap) : null; };

export const pilotMI25 = (s, { pass = true, machines = true, feed = true, half = false, pours = /^pour-/, ...options } = {}) => pilotSortie(s, {
  pick: jobs => first(jobs, [...(pass ? [/^pass/] : []), ...(machines ? [/^harvester/] : []), ...(feed ? [/^feed/] : []), /^decision/, ...(half ? [/^half/] : []), pours, /^report/]),
  spare: (e, g) => e.type === 'turret' && g.player.x < 4060 || e.id.includes('-sillon-') && pass,
  approach: g => g.sortie.alerts.requisition.readyAt !== null && g.sortie.alerts.requisition.clearedAt === null ? 1500 : g.sortie.alerts.battery.readyAt !== null && !feed ? 4300 : 3200, ...options });
export const pilotMI26 = (s, { pump = true, copies = /^copy-[12]/, board = /^board-oda/, ...options } = {}) => pilotSortie(s, {
  pick: jobs => first(jobs, [...(pump ? [/^pump/] : []), /^feed-1/, /^read/, /^decision/, copies, /^sign/, board, /^burn/, /^feed-2/, /^report/]), approach: () => 3000, ...options });
export const pilotMI27 = (s, { calm = true, vouch = true, near = true, ...options } = {}) => pilotSortie(s, {
  pick(jobs) { if (walkers(s).length) return null; return first(jobs, [/^ask/, /^decision/, /^stack/, /^read/, /^gate/, ...(vouch ? [/^vouch/] : []), ...(calm ? [/^calm/] : []), /^out/, /^orsk/, /^late/, /^report/]); },
  approach: g => (near ? behind(g) : 1200) ?? 3000, ...options });
export const pilotMI28 = (s, { levers = [/^lever-briques/, /^lever-coteau/, /^lever-front/, /^lever/], ...options } = {}) => pilotSortie(s, {
  pick: jobs => first(jobs, [/^talk/, /^uncouple/, /^cut/, /^decision/, ...levers, /^report/]), approach: () => 3100, ...options });
export const pilotMI29 = (s, options = {}) => pilotSortie(s, { pick: jobs => first(jobs, [/^tag/, /^talk/, /^numbers/, /^decision/, /^show/, /^wreck/, /^lift/, /^report/]), approach: g => behind(g) ?? 3400, ...options });
export const pilotMI30 = (s, { guides = true, ...options } = {}) => pilotSortie(s, { pick: jobs => walkers(s).length ? null : first(jobs, [/^renn/, /^gan/, /^force/, /^decision/, /^copy/, /^break/, /^orders/, ...(guides ? [/^guide/] : []), /^report/]), approach: () => behind(s) ?? 2400, ...options });
export const pilotMI31 = (s, { talk = true, ...options } = {}) => pilotSortie(s, {
  pick: (jobs, g) => walkers(g).length ? null : first(jobs, [/^order/, /^decision/, /^pull/, ...(g.decision.choice === 'obey' && !g.enemies.find(e => e.type === 'boss')?.dead ? [] : [/^gate/, ...(talk ? [/^hail/] : []), /^go/, /^report/])]),
  spare: (e, g) => e.type === 'boss' && g.decision.choice === 'defy' && talk, approach: g => behind(g) ?? (g.decision.choice === 'obey' ? 3700 : 3000), ...options });
export const pilotMI32 = (s, { stop = /^isolate/, send = /^send/, nell = true, wait = 0, ...options } = {}) => {
  const waiting = g => g.sortie.jobs.ramp.completedAt !== null && !g.sortie.parts.ramp.destroyed && g.sortie.gauges.evacuated < wait; // Stay beside the ramp while people come down.
  return pilotSortie(s, {
    pick: (jobs, g) => first(jobs, [/^norn/, /^decision/, /^accept/, ...(stop ? [stop] : []), send, /^ramp/, ...(nell ? [/^guardian/, /^nell/] : []), ...(waiting(g) ? [] : [/^report/])]), approach: g => waiting(g) ? 4960 : 4600, ...options });
};
