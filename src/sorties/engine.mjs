/**
 * Shared physical domain of the later campaign sorties (MI15 onwards).
 * A mission file declares bodies, people, jobs, alerts, clocks and consequences;
 * this engine is the only writer of positions, dates, losses and capacity.
 * No DOM, no random draw. Declarations are never saved: only the scene is.
 */
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const REGISTRY = new Map();
export function registerSorties(list) { for (const rules of list) REGISTRY.set(rules.id, rules); }
export const sortieRules = missionId => REGISTRY.get(missionId) || null;

const newJob = () => ({ working: false, progress: 0, startedAt: null, completedAt: null });
const anchored = s => s.player.braced && !s.player.move && Math.abs(s.player.speed) < 3 && s.player.feet.every(foot => foot.contact);
const rulesOf = s => REGISTRY.get(s.missionId);

/** Height of a built floor above the natural ground, from the mission's fixed profile. */
export function floorRise(mission, x) {
  const profile = mission.sortie?.floor;
  if (!profile || x <= profile[0][0] || x >= profile.at(-1)[0]) return 0;
  const i = profile.findIndex(([at]) => at >= x), [x0, y0] = profile[i - 1], [x1, y1] = profile[i];
  return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
}
export function sortieSurface(s, x, groundY) {
  const special = rulesOf(s).surface?.(s, x);
  return { groundY: groundY - floorRise(s.mission, x) - (special?.rise || 0), traction: special?.traction ?? 1 };
}
const groundOf = (s, x, runtime) => sortieSurface(s, x, runtime.terrainAt(x, s.planetId)).groundY;

/** `previous` is a finished context (campaign, save template) or nothing for a standalone game. */
export function createSortie(s, previous, runtime) {
  const rules = rulesOf(s), context = previous && !previous.completed ? structuredClone(previous) : rules.context(previous || {}), at = x => runtime.terrainAt(x, s.planetId) - floorRise(s.mission, x);
  const scene = { parts: {}, people: {}, jobs: {}, alerts: {}, clocks: {}, flags: {}, loads: {}, gauges: {} };
  s.sortie = scene;
  s.campaign = { missionId: s.missionId, phase: 'active', context, tutorial: { stepped: false, braced: false } };
  for (const crate of s.pickups) crate.y -= floorRise(s.mission, crate.x);
  for (const part of rules.parts) scene.parts[part.id] = { id: part.id, x: part.x, y: at(part.x) - part.h / 2 - (part.lift || 0), w: part.w, h: part.h,
    hp: part.hp, maxHp: part.hp, destroyed: false, destroyedAt: null, flash: 0, lastStep: -1, goalX: null, departedAt: null, arrivedAt: null };
  for (const person of rules.people(context)) scene.people[person.id] = { id: person.id, x: person.x, y: at(person.x) - 19, w: 22, h: 38, hp: person.hp || 75, maxHp: person.hp || 75,
    destroyed: false, destroyedAt: null, flash: 0, lastStep: -1, state: person.state || 'held', slots: person.slots ?? 1, startX: person.x, goalX: null, freedAt: ['here', 'aboard'].includes(person.state) ? 0 : null,
    departedAt: null, arrivedAt: null, boardedAt: person.state === 'aboard' ? 0 : null };
  for (const id of jobIds(rules, context)) scene.jobs[id] = newJob();
  for (const alert of rules.alerts || []) scene.alerts[alert.id] = { triggeredAt: null, readyAt: null, clearedAt: null, reason: 'none' };
  for (const clock of rules.clocks || []) scene.clocks[clock.id] = { startedAt: null, stoppedAt: null, expiredAt: null };
  for (const flag of rules.flags || []) scene.flags[flag] = null;
  for (const load of rules.loads || []) scene.loads[load.id] = { at: load.carried ? 0 : null, leftAt: null };
  for (const [id, gauge] of Object.entries(rules.gauges || {})) scene.gauges[id] = gauge.start;
  Object.assign(s.campaign, sortieFacts(s));
  s.evidence.scanning = false;
}
/** Dormant slots exist from the start so that a save never gains or loses a unit. */
export function sortieForces(s, makeEnemy) {
  const out = [];
  for (const alert of rulesOf(s).alerts || []) for (const [i, [type, x]] of alert.units.entries()) {
    const unit = makeEnemy(type, x, out.length); unit.id = `sortie-${alert.id}-${i + 1}`; out.push(unit);
  }
  return out;
}
export const sortieForceAlert = (s, unitId) => (rulesOf(s).alerts || []).find(alert => unitId.startsWith(`sortie-${alert.id}-`)) || null;
export function sortieForcePresent(s, unit) {
  const alert = sortieForceAlert(s, unit.id);
  return !alert || s.sortie.alerts[alert.id].readyAt !== null;
}

/** A force that has agreed to stop shooting stays where it is: it neither aims nor can be aimed at. */
export const sortieStoodDown = (s, unit) => { const alert = sortieForceAlert(s, unit.id); return Boolean(alert && rulesOf(s).stoodDown?.(s, alert.id, unit)); };

const allJobs = (rules, context) => typeof rules.jobs === 'function' ? rules.jobs(context) : rules.jobs;
const jobIds = (rules, context) => allJobs(rules, context).filter(job => !job.decision).map(job => job.id);
export const done = (s, id) => s.sortie.jobs[id]?.completedAt != null;
export const flagged = (s, id) => s.sortie.flags[id] !== null;
export const exposed = person => !person.destroyed && ['here', 'walking'].includes(person.state);
export const peopleOf = (s, prefix = '') => Object.values(s.sortie.people).filter(person => person.id.startsWith(prefix));
const count = (list, test) => list.filter(test).length;

export const hasLoad = (s, id) => s.sortie.loads[id].at !== null && s.sortie.loads[id].leftAt === null;
export function sortieCapacity(s) { const c = rulesOf(s).capacity; return typeof c === 'function' ? c(s) : c || 0; }
export function sortieSlots(s) {
  const loads = rulesOf(s).loads || [];
  const seated = rulesOf(s).seated || ['aboard']; // Elsewhere than in the walker, a called person holds the seat while walking to it.
  return peopleOf(s).filter(p => seated.includes(p.state) && !p.destroyed).reduce((n, p) => n + p.slots, 0)
    + loads.filter(load => hasLoad(s, load.id)).reduce((n, load) => n + load.slots, 0);
}
export const freeSlots = s => sortieCapacity(s) - sortieSlots(s);
export const alertReady = (s, id) => s.sortie.alerts[id].readyAt !== null;
export const alertCleared = (s, id) => s.sortie.alerts[id].clearedAt !== null;
export const choiceOf = s => s.decision.resolved ? s.decision.choice : null;

export function sortieFacts(s) {
  const people = peopleOf(s);
  return { choiceMade: choiceOf(s) ?? 'unselected', peopleTotal: people.length, peopleAlive: count(people, p => !p.destroyed), peopleLost: count(people, p => p.destroyed),
    peopleAboard: count(people, p => p.state === 'aboard'), peopleSafe: count(people, p => p.state === 'safe'),
    peopleLeft: count(people, p => !p.destroyed && !['aboard', 'safe', 'handed'].includes(p.state)),
    slotsTotal: sortieCapacity(s), slotsUsed: sortieSlots(s), reportTransmitted: done(s, 'report'), ...rulesOf(s).facts(s) };
}
export function refreshSortieFacts(s) {
  Object.assign(s.campaign, sortieFacts(s));
  if (s.decision.active || s.decision.resolved) s.decision.body = rulesOf(s).decisionBody(s);
}
/** The receipt keeps the exact final scene and the final bodies of every force. */
export function sortieRoster(s) {
  return structuredClone({ ...s.sortie, forces: s.enemies.map(({ id, type, hp, maxHp, dead }) => ({ id, type, hp, maxHp, dead })) });
}
/** People waiting at a threshold are sheltered by the wall; blasts and gas still reach them. Walking people are in the lane. */
export const sortieSolids = s => [...Object.values(s.sortie.parts), ...peopleOf(s).filter(exposed)];
const inLane = part => !Object.hasOwn(part, 'state') || part.state === 'walking';
/** Wall fittings stand behind the lane. Only a shot aimed at them, or a blast, reaches them. */
export function sortieShotHits(s, part, shot) {
  if (!inLane(part)) return false;
  const rule = rulesOf(s).parts.find(item => item.id === part.id);
  if (rule?.screen) return shot.team === 'player'; // A civil building used as a shield: those behind it fire over it.
  if (!rule?.wall) return true;
  if (shot.team !== 'player') return defended(s).includes(part);
  const { aimX, aimY } = s.player;
  if (s.enemies.some(e => !e.dead && e.active && Math.abs(aimX - e.x) < e.w / 2 + 20 && Math.abs(aimY - e.y) < e.h / 2 + 20)) return false; // A unit in front takes the shot.
  return Math.abs(s.player.aimX - part.x) < part.w / 2 + 12 && Math.abs(s.player.aimY - part.y) < part.h / 2 + 12;
}
const defended = s => (rulesOf(s).defended?.(s) || []).map(id => s.sortie.parts[id]).filter(part => !part.destroyed);
export const sortieTargets = s => [...peopleOf(s).filter(p => p.state === 'walking' && !p.destroyed), ...defended(s)];

/** Everything a mission file may change, in one place. Every change carries the simulated date. */
export function acts(s, runtime) {
  const scene = s.sortie, rules = rulesOf(s), now = () => s.elapsed;
  const api = {
    radio: text => runtime.emit(s, 'radio', text), note: text => runtime.emit(s, 'objective', text),
    flag(id) { if (scene.flags[id] === null) scene.flags[id] = now(); },
    alert(id, reason) {
      const a = scene.alerts[id], rule = rules.alerts.find(item => item.id === id);
      if (a.triggeredAt !== null) return;
      a.triggeredAt = now(); a.reason = reason; if (rule.warning) api.radio(rule.warning);
    },
    free(id) { const p = scene.people[id]; if (p.state === 'held' && !p.destroyed) { p.state = 'here'; p.freedAt = now(); } },
    walk(id, goalX) { const p = scene.people[id]; if (exposed(p) && p.state === 'here') { p.state = 'walking'; p.startX = p.x; p.goalX = goalX; p.departedAt = now(); } },
    board(id) { const p = scene.people[id]; if (exposed(p) && freeSlots(s) >= p.slots) { p.state = 'aboard'; p.boardedAt = now(); } },
    load(id) { const rule = rules.loads.find(item => item.id === id), load = scene.loads[id]; if (load.at === null && freeSlots(s) >= rule.slots) load.at = now(); },
    unload(id) { if (hasLoad(s, id)) scene.loads[id].leftAt = now(); },
    handOver(id) { const p = scene.people[id]; if (!p.destroyed && ['aboard', 'here'].includes(p.state)) { p.state = 'handed'; p.arrivedAt = now(); } },
    lose(id, text) {
      const p = scene.people[id]; if (p.destroyed || ['aboard', 'safe', 'handed'].includes(p.state)) return;
      p.hp = 0; p.destroyed = true; p.destroyedAt = now(); s.stats.collateral++; if (text) api.radio(text);
    },
    /** The hold is not a shelter in every machine: only a mission that declares `holdLosses` may use this. */
    loseAboard(id, text) { const p = scene.people[id]; if (p.state === 'aboard' && !p.destroyed) { p.hp = 0; p.destroyed = true; p.destroyedAt = now(); s.stats.collateral++; if (text) api.radio(text); } },
    /** A shock moves the whole machine, feet included: it does not teleport the hull over its own legs. */
    shove(dx) { const p = s.player, to = clamp(p.x + dx, 110, s.mission.length - 110) - p.x; p.x += to; for (const foot of p.feet) for (const key of ['x', 'fromX', 'targetX']) if (Number.isFinite(foot[key])) foot[key] += to; s.cameraShake = 1; },
    strike: (damage, x) => runtime.damagePlayer(s, damage, x, s.player.y - 200),
    wreck(id) { const p = scene.parts[id]; if (!p.destroyed) { p.hp = 0; p.destroyed = true; p.destroyedAt = now(); rules.onLost?.(s, p, api); } },
    move(id, goalX) { const p = scene.parts[id]; if (!p.destroyed && p.departedAt === null) { p.goalX = goalX; p.departedAt = now(); } },
    heat(amount) { s.player.heat = clamp(s.player.heat + (amount > 0 ? amount * (s.walker.sealed || 1) : amount), 0, 100); if (s.player.heat >= 100) s.player.overheated = true; },
    limp(damage) { for (const foot of s.player.feet) foot.health = Math.max(5, foot.health - damage); s.cameraShake = 1; },
    gauge(id, value) { scene.gauges[id] = clamp(value, rules.gauges[id].min, rules.gauges[id].max); },
    hurt(id, damage) { hitSortiePart(s, scene.people[id] || scene.parts[id], damage, runtime); },
    fail: text => runtime.finish(s, false, text),
  };
  return api;
}
const personRule = (s, id) => rulesOf(s).people(s.campaign.context).find(p => p.id === id);
export const personName = (s, id) => personRule(s, id)?.name || id;

export function hitSortiePart(s, part, damage, runtime) {
  if (!part || part.destroyed || !(damage > 0)) return;
  const rules = rulesOf(s), api = acts(s, runtime), human = Object.hasOwn(part, 'state');
  part.hp = Math.max(0, part.hp - damage); part.flash = .12;
  if (part.hp === 0) {
    if (human) api.lose(part.id, `Sami : « ${personName(s, part.id)} est mort. La perte sera au rapport. »`);
    else { part.destroyed = true; part.destroyedAt = s.elapsed; rules.onLost?.(s, part, api); }
  }
  rules.onHit?.(s, part, api);
  refreshSortieFacts(s);
}
export function sortieFootfall(s, foot, runtime) {
  if (!foot.contact) return;
  rulesOf(s).onStep?.(s, foot, acts(s, runtime));
  for (const part of sortieSolids(s)) {
    if (part.destroyed || !inLane(part) || part.lastStep === s.stats.steps) continue;
    if (Math.abs(foot.x - part.x) > part.w / 2 + 22 || Math.abs(foot.y - (part.y + part.h / 2)) > 24) continue;
    const rule = rulesOf(s).parts.find(item => item.id === part.id);
    if (rule?.wall || rule?.screen) continue; // Fitted in the rear wall: the walker passes in front of it.
    part.lastStep = s.stats.steps;
    hitSortiePart(s, part, Object.hasOwn(part, 'state') ? 90 : Math.max(3, s.walker.weight * .035), runtime);
  }
}

const placeOf = (s, job) => typeof job.at === 'number' ? job.at : typeof job.at === 'function' ? job.at(s) : (s.sortie.parts[job.at] || s.sortie.people[job.at]).x + (job.dx || 0);
const text = (value, s) => typeof value === 'function' ? value(s) : value;
export const jobDuration = (s, job) => text(job.time, s);
/** Prerequisites are named, so that the validator can compare their dates. */
const needsMet = (s, job) => (job.needs || []).every(id => done(s, id));
export function sortieJobs(s) { return openJobs(s).filter(job => !job.seats || freeSlots(s) >= job.seats); }
/** `seats` is what the job takes in the hold; a job that only lacks seats is still named, with its count. */
function openJobs(s) {
  if (s.status !== 'playing' && s.status !== undefined) return [];
  return allJobs(rulesOf(s), s.campaign.context).filter(job => (job.decision ? !s.decision.resolved : !done(s, job.id)) && needsMet(s, job) && (!job.when || job.when(s)))
    .map(job => ({ ...job, x: placeOf(s, job), work: s.sortie.jobs[job.id] || null, text: text(job.label, s) + (job.decision ? '' : ` — ${jobDuration(s, job)} s`) }));
}
const nearestJob = s => sortieJobs(s).filter(job => Math.abs(job.x - s.player.x) <= s.mission.sortie.interactionRadius)
  .sort((a, b) => Math.abs(a.x - s.player.x) - Math.abs(b.x - s.player.x))[0];
const activeJob = s => sortieJobs(s).find(job => job.work?.working);
export function sortieInteraction(s) {
  const job = activeJob(s) || nearestJob(s);
  if (job) return job.work?.working ? `${job.text} · ${Math.floor(job.work.progress * 100)} %` : `E · ${job.text}`;
  return sortieRefusal(s)?.text || '';
}
export const REFUSALS = { capacity: 'plus de place', order: 'étape manquante', loaded: 'déjà à bord', reserved: 'places réservées' };
/** Why the key would do nothing here: no seat left, a step missing before, already on board, or seats nobody may take. */
export function sortieRefusal(s) {
  const near = list => list.filter(item => Math.abs(item.x - s.player.x) <= s.mission.sortie.interactionRadius).sort((a, b) => Math.abs(a.x - s.player.x) - Math.abs(b.x - s.player.x))[0];
  const full = near(openJobs(s).filter(job => job.seats > freeSlots(s)));
  if (full) return { job: full.id, why: 'capacity', text: `PLUS DE PLACE · il en faut ${full.seats}, il en reste ${Math.max(0, freeSlots(s))}` };
  const jobs = allJobs(rulesOf(s), s.campaign.context), open = openJobs(s), located = test => jobs.filter(test).map(job => ({ id: job.id, seats: job.seats, needs: job.needs, x: placeOf(s, job) }));
  const early = near(located(job => (job.decision ? !s.decision.resolved : !done(s, job.id)) && !needsMet(s, job) && (!job.when || job.when(s)) && job.needs.some(id => open.some(item => item.id === id))));
  if (early) return { job: early.id, why: 'order', text: `D’ABORD · ${text(jobs.find(job => early.needs.includes(job.id) && open.some(item => item.id === job.id)).label, s)}` };
  const taken = near(located(job => job.seats && done(s, job.id)));
  if (taken && sortieSlots(s)) return { job: taken.id, why: 'loaded', text: 'DÉJÀ À BORD · sa place est prise une seule fois' };
  const kept = near(rulesOf(s).reserved || []);
  return kept ? { job: kept.id, why: 'reserved', text: kept.text } : null;
}
/** Seats asked for in all: what is taken, and what could still be. A mission that closes its lists first keeps its own count. */
export const seatsAsked = s => rulesOf(s).asked?.(s) ?? sortieSlots(s) + openJobs(s).reduce((n, job) => n + (job.seats || 0), 0);
export function interactSortie(s, runtime) {
  refreshSortieFacts(s);
  const job = nearestJob(s);
  if (!job && !activeJob(s)) { // A refusal is written down once, and gives nothing.
    const no = sortieRefusal(s), list = s.sortie.refusals || [];
    if (no && !list.some(item => item.job === no.job && item.why === no.why)) { s.sortie.refusals = [...list, { job: no.job, why: no.why, at: s.elapsed }]; acts(s, runtime).note(`Refus inscrit : ${REFUSALS[no.why]}.`); }
    return false;
  }
  if (!job || activeJob(s)) return false;
  if (job.decision) { s.decision.active = true; s.campaign.phase = 'decision'; s.decision.body = rulesOf(s).decisionBody(s); return true; }
  if (!anchored(s) || job.work.working) return false;
  Object.assign(job.work, { working: true, progress: 0, startedAt: s.elapsed });
  return true;
}
export function chooseSortie(s, choice, runtime) {
  if (choice === 'obey') s.stats.ordersObeyed++; else s.stats.ordersDefied++;
  s.campaign.phase = 'active'; rulesOf(s).onChoice?.(s, choice, acts(s, runtime)); refreshSortieFacts(s);
}

/** The way out opens with the report, or later when the mission still has a door to close. */
export const sortieOpen = s => done(s, 'report') && (!rulesOf(s).exitJob || done(s, rulesOf(s).exitJob));

export function updateSortie(s, dt, runtime) {
  const rules = rulesOf(s), scene = s.sortie, api = acts(s, runtime), stable = anchored(s), radius = s.mission.sortie.interactionRadius;
  for (const body of [...Object.values(scene.parts), ...Object.values(scene.people)]) body.flash = Math.max(0, body.flash - dt);
  for (const rule of rules.alerts || []) {
    const a = scene.alerts[rule.id];
    if (a.triggeredAt === null && rule.when?.(s)) api.alert(rule.id, rule.reason || 'approach');
    if (a.triggeredAt !== null && a.readyAt === null && s.elapsed - a.triggeredAt >= rule.delay - 1e-9) { a.readyAt = s.elapsed; const word = typeof rule.arrival === 'function' ? rule.arrival(s) : rule.arrival; if (word) api.radio(word); }
    if (a.readyAt !== null && a.clearedAt === null && s.enemies.every(e => e.dead || !e.id.startsWith(`sortie-${rule.id}-`))) { a.clearedAt = s.elapsed; if (rule.cleared) api.note(rule.cleared); }
  }
  for (const rule of rules.clocks || []) {
    const c = scene.clocks[rule.id];
    if (c.startedAt === null) { if (rule.start(s)) c.startedAt = s.elapsed; continue; }
    if (c.stoppedAt !== null || c.expiredAt !== null) continue;
    if (rule.stop?.(s)) { c.stoppedAt = s.elapsed; continue; }
    if (s.elapsed - c.startedAt >= rule.duration - 1e-9) { c.expiredAt = s.elapsed; rule.expire?.(s, api); }
  }
  // One anchored job at a time; leaving its place, or losing its condition, cancels it entirely.
  const available = new Map(sortieJobs(s).map(job => [job.id, job]));
  for (const [id, work] of Object.entries(scene.jobs)) {
    if (!work.working) continue;
    const job = available.get(id);
    if (!job || !stable || Math.abs(job.x - s.player.x) > radius) { Object.assign(work, { working: false, progress: 0, startedAt: null }); continue; }
    work.progress = Math.min(1, work.progress + dt / jobDuration(s, job));
    if (work.progress >= 1 - 1e-10) { Object.assign(work, { working: false, progress: 1, completedAt: s.elapsed }); job.done?.(s, api); if (job.say) api.radio(text(job.say, s)); }
  }
  const escort = rules.escortRange;
  for (const p of Object.values(scene.people)) if (p.state === 'walking' && !p.destroyed) {
    if (!escort || Math.abs(p.x - s.player.x) <= escort) {
      const step = s.mission.sortie.walkSpeed * dt, gap = p.goalX - p.x;
      p.x = Math.abs(gap) <= step ? p.goalX : p.x + Math.sign(gap) * step;
      p.y = groundOf(s, p.x, runtime) - p.h / 2;
    }
    if (p.x === p.goalX) { p.state = 'safe'; p.arrivedAt = s.elapsed; rules.onArrival?.(s, p, api); }
  }
  for (const part of Object.values(scene.parts)) if (part.departedAt !== null && part.arrivedAt === null && !part.destroyed) {
    const rule = rules.parts.find(item => item.id === part.id);
    if (rule.moving && !rule.moving(s, part)) continue;
    const step = rule.speed * dt, gap = part.goalX - part.x;
    part.x = Math.abs(gap) <= step ? part.goalX : part.x + Math.sign(gap) * step;
    part.y = groundOf(s, part.x, runtime) - part.h / 2 - (rule.lift || 0);
    if (part.x === part.goalX) { part.arrivedAt = s.elapsed; rules.onArrival?.(s, part, api); }
  }
  rules.tick?.(s, dt, api);
  refreshSortieFacts(s);
  if (s.campaign.phase !== 'complete') s.campaign.phase = sortieOpen(s) ? 'extract' : 'active';
  s.extraction.active = sortieOpen(s);
}
export function sortieObjectives(s) {
  return rulesOf(s).objectives(s).map(([id, label, current, target = 1]) => ({ id, label, current: Number(current), target, complete: Number(current) >= target }));
}

/** HUD and Canvas read the same lines. */
export function sortieSummary(s) {
  const job = activeJob(s), next = sortieObjectives(s).find(goal => !goal.complete), v = rulesOf(s).lines(s), pending = Object.entries(s.sortie.clocks)
    .filter(([, c]) => c.startedAt !== null && c.stoppedAt === null && c.expiredAt === null)
    .map(([id, c]) => { const rule = rulesOf(s).clocks.find(item => item.id === id); return `${rule.label} ${Math.max(0, Math.ceil(rule.duration - s.elapsed + c.startedAt))} S`; });
  const capacity = sortieCapacity(s), stage = job ? `${text(job.label, s)} · ${Math.round(job.work.progress * 100)} %` : next ? next.label : 'Bilan transmis · rejoindre la sortie';
  return { stage: stage.toLocaleUpperCase('fr-FR'), urgent: pending.length > 0, lines: [...v, capacity ? `${sortieSlots(s)} / ${capacity} PLACES OCCUPÉES` : null, pending.length ? pending.join(' · ') : null].filter(Boolean).slice(0, 5) };
}
