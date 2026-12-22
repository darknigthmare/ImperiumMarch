import { pilotSortie } from './sortie-driver.mjs';
/** Count, listen twice, load, call, agree, three clauses, answer, ramp. `skip` leaves jobs undone. */
export const pilotMI16 = (s, { listen = true, call = /^call-(hangar-3|hangar-4|hangar-6|aline|hangar-7)/, load = /^load-/, spares = /^spare-1/, skip = null, ...options } = {}) => pilotSortie(s, {
  pick(jobs) {
    const rank = [/^count/, ...(listen ? [/^listen/] : []), /^column/, load, spares, call, /^repair/, /^accord/, /^clause-1/, /^clause-2/, /^report/, /^decision/, /^ramp/];
    for (const test of rank) { const job = jobs.find(item => test.test(item.id) && !skip?.test(item.id)); if (job) return job.id; }
    return null;
  },
  approach: g => g.sortie.jobs['clause-1'].completedAt === null ? 4640 : 4900, hunt: 6000, ...options });
