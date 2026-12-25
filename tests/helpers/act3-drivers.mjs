/** Public-command pilots of the four Sereis sorties. `rank` lists jobs by preference; anything absent is left undone. */
import { pilotSortie } from './sortie-driver.mjs';
const ranked = (s, rank, options) => pilotSortie(s, { pick(jobs) { for (const test of rank) { const job = jobs.find(item => test.test(item.id)); if (job) return job.id; } return null; }, ...options });

export const pilotMI17 = (s, { crest = false, probe = true, board = /^board-(n1190|n1191|n1184|n1207|n1220)/, drop = /^drop-/, tarp = true, ...options } = {}) => pilotSortie(s, {
  pick(jobs) {
    const wanted = Object.entries(s.sortie.people).some(([id, p]) => board.test(`board-${id}`) && p.state === 'here' && !p.destroyed);
    const rank = [/^station/, ...(crest ? [/^crest/] : probe ? [/^probe-/] : []), /^decision/, board, ...(wanted ? [drop] : []), ...(tarp ? [/^tarp/] : []), /^terms/, /^settle/, /^report/];
    for (const test of rank) { const job = jobs.find(item => test.test(item.id)); if (job) return job.id; }
    return null;
  },
  approach: () => 4300, patient: false, hunt: 620, ...options });
export const pilotMI18 = (s, { volumes = /^vol-/, couple = true, ...options } = {}) => ranked(s,
  [/^antenna/, ...(couple ? [/^couple/] : []), volumes, /^notebooks/, /^pit/, /^decision/, /^broadcast/, /^seal/, /^report/], { approach: () => 2900, ...options });
/** Calls the families from the far end, then follows the convoy at a distance: feet and shared plates kill. */
export const pilotMI19 = (s, { cut = true, horn = false, call = /^call-(ansgar|maas|orr|hale)/, ...options } = {}) => pilotSortie(s, {
  pick(jobs) {
    const get = test => jobs.find(item => test.test(item.id))?.id;
    if (get(/^message/)) return 'message';
    if (horn && get(/^horn/)) return 'horn';
    const next = jobs.filter(item => call.test(item.id)).sort((a, b) => b.x - a.x)[0];
    if (next) return cut && get(new RegExp(`^cut-${next.id.slice(5)}`)) || next.id;
    if (Object.values(s.sortie.people).some(p => p.state === 'walking' && !p.destroyed)) return null;
    return get(/^decision/) || get(/^gate/) || get(/^report/) || null;
  },
  approach: g => { const on = Object.values(g.sortie.people).filter(p => p.state === 'walking' && !p.destroyed); return on.length ? Math.min(...on.map(p => p.x)) - 380 : 4690; },
  hunt: 640, ...options });
export const pilotMI20 = (s, { talk = true, covers = true, tape = true, ...options } = {}) => ranked(s,
  [/^listen/, ...(covers ? [/^covers/] : []), ...(tape ? [/^tape/] : []), /^decision/, ...(talk ? [/^hail/, /^treat-/] : []), /^open/, /^seal/, /^capture/, /^report/], { approach: g => talk ? 3340 : g.enemies.some(e => !e.dead) ? 3900 : 5080, fight: !talk, hunt: 900, ...options });
