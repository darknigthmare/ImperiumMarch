/** Public-command pilots of the four Ilex sorties. */
import { pilotSortie } from './sortie-driver.mjs';
export const first = (jobs, rank) => { for (const test of rank) { const job = jobs.find(item => test.test(item.id)); if (job) return job.id; } return null; };
const walkers = s => Object.values(s.sortie.people).filter(p => p.state === 'walking' && !p.destroyed);

/** Walks, then stands still until the ground has settled. */
export const pilotMI21 = (s, { beacons = true, cut = true, careful = true, ...options } = {}) => pilotSortie(s, {
  pick: jobs => first(jobs, [...(beacons ? [/^beacon/] : []), ...(cut ? [/^feed/] : []), /^listen/, /^decision/, /^plate/, /^mask/, /^report/]),
  approach: () => 4760, hold: g => careful && g.sortie.gauges.hum > 72, fight: !cut, ...options });
export const pilotMI22 = (s, { board = /^board-(tava|oru|mei)/, copy = /^copy-[12]/, ...options } = {}) => pilotSortie(s, {
  pick: jobs => first(jobs, [/^decision/, /^widow/, /^restitution/, board, copy, /^jam/, /^order/, /^report/]), approach: () => 3700, patient: false, hunt: 900, ...options });
export const pilotMI23 = (s, { look = true, camera = false, guard = true, terms = true, ...options } = {}) => pilotSortie(s, {
  pick(jobs) {
    if (walkers(s).length) return null;
    return first(jobs, [/^decision/, /^verdict/, ...(guard ? [/^guard/] : []), ...(camera ? [/^camera/] : []), /^hadr/, ...(look ? [/^look-2/, /^defuse/] : []), /^league/, /^autonomy/, ...(terms ? [/^return/] : []), /^report/]);
  },
  approach: g => { const on = walkers(g)[0]; return on ? on.x + (on.goalX > on.x ? -390 : 390) : g.sortie.people.hadr.state === 'here' ? 4080 : 2900; }, hunt: 700, settle: 90, ...options });
export const pilotMI24 = (s, { boost = true, witnesses = true, relays = /^open-relay-[123]/, ...options } = {}) => pilotSortie(s, {
  pick(jobs) { const out = witnesses && first(jobs, [/^move-w-khelt/, /^move-w-reeve/, /^move-w-aline/]); return first(jobs, [/^decision/]) || out || (walkers(s).length ? null : first(jobs, [relays, ...(boost ? [/^boost/] : []), /^close/, /^report/])); },
  approach: g => { const on = walkers(g); return on.length ? Math.min(...on.map(p => p.x)) - 400 : 3400; }, hunt: 900, ...options });
