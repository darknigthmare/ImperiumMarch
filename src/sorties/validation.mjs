/**
 * One validator for every shared sortie. A save is accepted only when its dates, bodies,
 * people, capacity and facts could have been produced by the engine from the same declarations.
 */
import { sortieRules, sortieFacts, sortieObjectives, sortieCapacity, sortieSlots, sortieRoster, sortieOpen, REFUSALS } from './engine.mjs';

const STEP = .06; // One clamped simulation frame plus rounding.
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const need = (condition, message) => { if (!condition) throw new Error(`Sauvegarde invalide : ${message}`); };
const keysMatch = (value, template) => value !== null && typeof value === 'object' && !Array.isArray(value) && same(Object.keys(value).sort(), Object.keys(template).sort());
const date = (value, until, label) => need(value === null || Number.isFinite(value) && value >= 0 && value <= until + 1e-9, `date ${label}`);

/** Reports never change once written, so a context can be recomputed at any later date. */
export function sortieContextFor(campaign, missionId) {
  const rules = sortieRules(missionId), completed = {};
  // A contract reads the reports up to the one that opened it, never what the player finished later.
  for (const [id, report] of Object.entries(campaign.completed)) if (!rules.after || id <= rules.after) completed[id] = report;
  return rules.context({ completed });
}

/** `view` is either a live mission or a report rebuilt as one. */
function validateScene(view, template, finished) {
  const { sortie: scene, elapsed } = view, rules = sortieRules(view.missionId), model = template.sortie, context = view.campaign.context;
  const { refusals, ...played } = scene; // Written only after a first refusal.
  need(keysMatch(played, model), 'scène de sortie incomplète');
  for (const group of Object.keys(model)) need(keysMatch(scene[group], model[group]), `éléments de sortie : ${group}`);
  for (const [id, part] of Object.entries(scene.parts)) {
    const base = model.parts[id], rule = rules.parts.find(item => item.id === id);
    need(keysMatch(part, base), `structure ${id}`);
    for (const key of ['id', 'w', 'h', 'maxHp']) need(part[key] === base[key], `définition ${id}`);
    need(Number.isFinite(part.hp) && part.hp >= 0 && part.hp <= part.maxHp && part.destroyed === (part.hp === 0), `état ${id}`);
    need(part.destroyed === (part.destroyedAt !== null), `perte ${id}`);
    for (const key of ['destroyedAt', 'departedAt', 'arrivedAt']) date(part[key], elapsed, `${id} ${key}`);
    if (part.departedAt === null) need(part.x === base.x && part.y === base.y && part.goalX === null && part.arrivedAt === null, `déplacement ${id}`);
    else need(Number.isFinite(part.goalX) && Math.abs(part.x - base.x) <= rule.speed * ((part.arrivedAt ?? elapsed) - part.departedAt + STEP) && (part.arrivedAt !== null) === (part.x === part.goalX), `trajet ${id}`);
  }
  for (const [id, person] of Object.entries(scene.people)) {
    const base = model.people[id];
    need(keysMatch(person, base), `personne ${id}`);
    for (const key of ['id', 'w', 'h', 'maxHp', 'slots']) need(person[key] === base[key], `identité ${id}`);
    need(['held', 'here', 'walking', 'safe', 'aboard', 'handed'].includes(person.state), `situation ${id}`);
    need(Number.isFinite(person.hp) && person.hp >= 0 && person.hp <= person.maxHp && person.destroyed === (person.hp === 0) && person.destroyed === (person.destroyedAt !== null), `vie ${id}`);
    need(!person.destroyed || ['held', 'here', 'walking'].includes(person.state) || rules.holdLosses && person.state === 'aboard', `perte de ${id} après sa mise à l’abri`);
    for (const key of ['destroyedAt', 'freedAt', 'departedAt', 'arrivedAt', 'boardedAt']) date(person[key], elapsed, `${id} ${key}`);
    need((person.state === 'held') === (person.freedAt === null), `libération ${id}`);
    need(person.state !== 'aboard' || person.boardedAt !== null, `embarquement ${id}`);
    need(['safe', 'handed'].includes(person.state) === (person.arrivedAt !== null), `arrivée ${id}`);
    if (person.departedAt === null) need(person.x === base.x && person.y === base.y && person.goalX === null, `position ${id}`);
    else need(Number.isFinite(person.goalX) && Math.abs(person.x - person.startX) <= template.mission.sortie.walkSpeed * ((person.arrivedAt ?? elapsed) - person.departedAt + STEP) && (person.state !== 'safe' || person.x === person.goalX), `marche ${id}`);
  }
  const jobs = typeof rules.jobs === 'function' ? rules.jobs(context) : rules.jobs, spans = [];
  if (refusals !== undefined) {
    need(Array.isArray(refusals) && refusals.length > 0 && new Set(refusals.map(item => `${item?.job}/${item?.why}`)).size === refusals.length, 'refus en double');
    refusals.forEach((item, i) => { const rule = jobs.find(job => job.id === item.job);
      need(keysMatch(item, { job: 0, why: 0, at: 0 }) && Object.hasOwn(REFUSALS, item.why) && Number.isFinite(item.at) && item.at >= (refusals[i - 1]?.at ?? 0) && item.at <= elapsed + 1e-9, 'refus mal daté');
      need(item.why === 'reserved' ? rules.reserved?.some(kept => kept.id === item.job) : rule && (item.why === 'order' ? rule.needs?.length : rule.seats), `refus sans objet : ${item.job}`); });
  }
  for (const [id, work] of Object.entries(scene.jobs)) {
    const rule = jobs.find(job => job.id === id), minimum = rule.minTime ?? (typeof rule.time === 'function' ? 0 : rule.time);
    need(keysMatch(work, model.jobs[id]) && typeof work.working === 'boolean' && Number.isFinite(work.progress) && work.progress >= 0 && work.progress <= 1, `travail ${id}`);
    date(work.startedAt, elapsed, id); date(work.completedAt, elapsed, id);
    if (work.completedAt !== null) {
      need(!work.working && work.progress === 1 && work.startedAt !== null && work.completedAt - work.startedAt >= minimum - STEP, `durée ${id}`);
      for (const previous of rule.needs || []) need(scene.jobs[previous].completedAt !== null && scene.jobs[previous].completedAt <= work.startedAt, `ordre ${id}`);
    } else need(work.working === (work.startedAt !== null) && (work.working || work.progress === 0) && (!work.working || work.progress * minimum <= elapsed - work.startedAt + STEP), `progression ${id}`);
    if (work.startedAt !== null) spans.push([work.startedAt, work.completedAt ?? Infinity]);
  }
  spans.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let i = 1; i < spans.length; i++) need(spans[i][0] >= spans[i - 1][1] - 1e-9, 'deux travaux simultanés');
  for (const rule of rules.alerts || []) {
    const a = scene.alerts[rule.id], units = view.enemies.filter(e => e.id.startsWith(`sortie-${rule.id}-`));
    need(keysMatch(a, model.alerts[rule.id]), `alerte ${rule.id}`);
    for (const key of ['triggeredAt', 'readyAt', 'clearedAt']) date(a[key], elapsed, rule.id);
    need(units.length === rule.units.length, `forces ${rule.id}`);
    if (a.readyAt === null) need(a.clearedAt === null && units.every(e => !e.dead && e.hp === e.maxHp) && (a.triggeredAt === null || elapsed - a.triggeredAt < rule.delay + STEP), `arrivée ${rule.id}`);
    else need(a.triggeredAt !== null && a.readyAt - a.triggeredAt >= rule.delay - 1e-6 && a.readyAt - a.triggeredAt <= rule.delay + STEP && (a.clearedAt !== null) === units.every(e => e.dead), `forces arrivées ${rule.id}`);
  }
  for (const rule of rules.clocks || []) {
    const c = scene.clocks[rule.id];
    need(keysMatch(c, model.clocks[rule.id]), `minuterie ${rule.id}`);
    for (const key of ['startedAt', 'stoppedAt', 'expiredAt']) date(c[key], elapsed, rule.id);
    need(c.stoppedAt === null || c.expiredAt === null, `minuterie ${rule.id} close deux fois`);
    if (c.startedAt === null) need(c.stoppedAt === null && c.expiredAt === null, `minuterie ${rule.id} sans départ`);
    else if (c.expiredAt !== null) need(c.expiredAt - c.startedAt >= rule.duration - 1e-6, `minuterie ${rule.id} écourtée`);
    else need((c.stoppedAt ?? elapsed) - c.startedAt <= rule.duration + STEP, `minuterie ${rule.id} dépassée`);
  }
  for (const [id, at] of Object.entries(scene.flags)) date(at, elapsed, id);
  for (const [id, load] of Object.entries(scene.loads)) { need(keysMatch(load, model.loads[id]), `charge ${id}`); date(load.at, elapsed, id); date(load.leftAt, elapsed, id); need(load.leftAt === null || load.at !== null && load.leftAt >= load.at, `charge ${id}`); }
  for (const [id, value] of Object.entries(scene.gauges)) need(Number.isFinite(value) && value >= rules.gauges[id].min && value <= rules.gauges[id].max, `mesure ${id}`);
  if (rules.capacity) need(sortieSlots(view) <= sortieCapacity(view), 'places dépassées');
  rules.check?.(view, need);
  need(same(sortieFacts(view), Object.fromEntries(Object.keys(sortieFacts(view)).map(key => [key, view.campaign[key]]))), 'faits contraires à la scène');
  if (finished) need(sortieObjectives(view).every(goal => goal.complete) && view.decision.resolved, 'sortie close avant ses objectifs');
}

export function validateSortieMission(value, template) {
  need(keysMatch(value.campaign, template.campaign) && value.campaign.missionId === value.missionId, 'dossier de sortie');
  need(same(value.campaign.context, template.campaign.context), 'héritage de sortie');
  need(['active', 'decision', 'extract', 'complete'].includes(value.campaign.phase) && (value.campaign.phase === 'complete') === (value.status === 'won'), 'phase de sortie');
  validateScene(value, template, value.status === 'won');
  const live = value.objectives.filter(goal => goal.id !== 'extract');
  need(same(live, sortieObjectives(value)), 'objectifs contraires aux faits');
  need(value.extraction.active === sortieOpen(value), 'sortie ouverte sans compte rendu');
  need(value.stats.collateral === value.campaign.peopleLost && value.stats.kills === value.enemies.filter(e => e.dead).length, 'pertes comptées');
}

export function sortieReceipt(game) {
  const rules = sortieRules(game.missionId), facts = sortieFacts(game);
  return { ...facts, ilanLine: rules.crew(facts, game).ilan, sortieContext: game.campaign.context, roster: sortieRoster(game) };
}
/** `createGame` is passed in so that this module stays free of the simulation. */
export function validateSortieReceipt(receipt, createGame, context = null) {
  const rules = sortieRules(receipt.missionId);
  need(receipt.sortieContext && typeof receipt.sortieContext === 'object' && (!context || same(receipt.sortieContext, context)), 'héritage du rapport');
  const template = createGame({ missionId: receipt.missionId, walkerId: receipt.walkerId, difficulty: 'normal', seed: 1, campaignContext: receipt.sortieContext, grounds: receipt.grounds !== undefined });
  need(receipt.roster && Array.isArray(receipt.roster.forces) && receipt.roster.forces.length === template.enemies.length, 'forces du rapport');
  receipt.roster.forces.forEach((unit, i) => need(keysMatch(unit, { id: 0, type: 0, hp: 0, maxHp: 0, dead: 0 }) && unit.id === template.enemies[i].id && unit.type === template.enemies[i].type && Number.isFinite(unit.hp) && unit.hp >= 0 && unit.hp <= unit.maxHp && unit.dead === (unit.hp === 0), 'force du rapport'));
  const { forces, ...scene } = receipt.roster;
  const view = { missionId: receipt.missionId, mission: template.mission, walker: template.walker, walkerId: receipt.walkerId, elapsed: receipt.elapsed, sortie: scene, enemies: forces,
    campaign: { ...Object.fromEntries(Object.keys(sortieFactsKeys(template)).map(key => [key, receipt[key]])), context: receipt.sortieContext },
    decision: { active: false, resolved: true, choice: receipt.choice }, stats: { collateral: receipt.collateral, kills: receipt.kills } };
  validateScene(view, template, true);
  need(receipt.collateral === view.campaign.peopleLost && receipt.kills === forces.filter(unit => unit.dead).length, 'pertes du rapport');
  need(receipt.partsGranted === rules.consequences(view.campaign).parts, 'dotation du rapport');
  need(typeof receipt.ilanLine === 'string', 'rapport ilanLine');
}
const sortieFactsKeys = template => sortieFacts(template);
export const sortieReceiptKeys = (missionId, walkerId, createGame, context) => [...Object.keys(sortieFacts(createGame({ missionId, walkerId, seed: 1, campaignContext: context }))), 'ilanLine', 'sortieContext', 'roster'];

/** Between two checkpoints nothing already dated may move, heal or come back. */
export function validateSortieProgress(old, game) {
  need(old?.missionId === game.missionId && game.walkerId === old.walkerId && game.seed === old.seed && game.difficultyId === old.difficultyId && game.elapsed >= old.elapsed, 'recul ou changement de sortie');
  need(same(game.campaign.context, old.campaign.context), 'héritage modifié pendant la sortie');
  need(old.status === 'playing' || same(game, old), 'sortie perdue à recommencer explicitement');
  need(!old.decision.resolved || game.decision.resolved && game.decision.choice === old.decision.choice, 'choix modifié');
  const a = old.sortie, b = game.sortie;
  const kept = (before, after, keys, label) => { for (const key of keys) need(before[key] === null || before[key] === after[key], `date effacée : ${label}`); };
  need((a.refusals || []).every((item, i) => same(item, b.refusals?.[i])), 'refus effacé');
  for (const id of Object.keys(a.parts)) { kept(a.parts[id], b.parts[id], ['destroyedAt', 'departedAt', 'arrivedAt', 'goalX'], id); need(b.parts[id].hp <= a.parts[id].hp, `réparation sans travail : ${id}`); }
  for (const id of Object.keys(a.people)) {
    kept(a.people[id], b.people[id], ['destroyedAt', 'freedAt', 'departedAt', 'arrivedAt', 'boardedAt', 'goalX'], id);
    need(b.people[id].hp <= a.people[id].hp && (!['safe', 'handed'].includes(a.people[id].state) || b.people[id].state === a.people[id].state), `personne ramenée : ${id}`);
  }
  for (const id of Object.keys(a.jobs)) need(a.jobs[id].completedAt === null || same(a.jobs[id], b.jobs[id]), `travail réécrit : ${id}`);
  for (const id of Object.keys(a.alerts)) kept(a.alerts[id], b.alerts[id], ['triggeredAt', 'readyAt', 'clearedAt'], id);
  for (const id of Object.keys(a.clocks)) kept(a.clocks[id], b.clocks[id], ['startedAt', 'stoppedAt', 'expiredAt'], id);
  for (const id of Object.keys(a.loads)) kept(a.loads[id], b.loads[id], ['at', 'leftAt'], id);
  for (const id of Object.keys(a.flags)) kept(a.flags, b.flags, [id], id);
  old.enemies.forEach((unit, i) => need(game.enemies[i].hp <= unit.hp, `force ranimée : ${unit.id}`));
}
