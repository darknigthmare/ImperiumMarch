import { pilotSortie } from './sortie-driver.mjs';
/** Level by level: gas, room, stretchers aboard, others to the hatch, then sources and Aline. */
export const pilotMI15 = (s, { all = true, skip = [], ...options } = {}) => pilotSortie(s, {
  pick(jobs) {
    const rank = [/^valve-1/, /^door-1/, /^walk-1/, /^number-1/, /^valve-2/, /^instruction/, /^door-2/, /^board-c-1160/, /^walk-2/, /^number-2/, /^valve-3/, /^schemas/, /^door-aline/, /^testimony/, /^board-aline/, /^door-3/, /^board-c-1188/, /^walk-3/, /^decision/, /^operate/, /^report/];
    for (const test of rank) { const job = jobs.find(item => test.test(item.id) && !skip.some(name => item.id.startsWith(name))); if (job) return job.id; }
    return null;
  },
  approach: g => g.sortie.flags.purge === null ? 1420 : 5250, ...options });
