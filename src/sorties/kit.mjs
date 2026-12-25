/**
 * Defaults shared by the later mission files. `outcome`, `rows` and `story` read only the facts,
 * so the debrief, the hangar, the transition and the archive can never tell different stories.
 */
import { done, sortieRules } from './engine.mjs';

const SITUATION = { held: 'Resté enfermé', here: 'Laissé vivant sur place', walking: 'Encore en chemin', aboard: 'À bord', safe: 'À l’abri', handed: 'Remis', lost: 'Mort sur place' };
export const plural = (n, one, many = one + 's') => `${n} ${n > 1 ? many : one}`;
/** A painted fitting: first sprite at rest, second while `job` runs, third once it is done. */
export const painted = (id, x, w, h, hp, sprites, label, job = id, more = {}) => ({ id, x, w, h, hp, wall: true, art: 'painted', sprites, job, label, ...more });
export const countDone = (s, ids) => ids.filter(id => done(s, id)).length;

export function mission(rules) {
  const outcome = f => rules.outcomeText(f), rows = f => rules.rows(f);
  return {
    onChoice() {}, tick() {}, ...rules,
    outcome: s => outcome(s.campaign),
    ui: {
      order: rules.order, briefing: rules.briefing || (() => ''),
      facts: rows, transition: outcome, hangar: rules.hangarText || outcome,
      stat: f => rows(f)[0], stats: f => rows(f).slice(1, 4),
      decision: s => s.decision.resolved ? `Choix : ${s.mission.decision[s.decision.choice]}.` : 'Aucune décision prise.',
      archive: r => ({ title: rules.archiveTitle, state: rules.archiveState?.(r) || String(rows(r)[0][1]), paragraphs: rules.story(r),
        tables: people(rules, r).length ? [[rules.peopleCaption || 'Situation de chacun au retour', ['Personne', 'Situation'], people(rules, r)]] : [] }),
      ...rules.ui,
    },
  };
}
/** A contract is a short sortie opened by one report (`after`). Its briefing is the text of its card. */
export const contract = rules => mission({ order: null, ...rules });
const people = (rules, r) => rules.people(r.sortieContext).filter(p => !p.crew).map(p => {
  const seen = r.roster.people[p.id]; return [p.name, seen.destroyed ? SITUATION.lost : rules.situations?.[seen.state] || SITUATION[seen.state]];
});
export const nameOf = (id, context, personId) => sortieRules(id).people(context).find(p => p.id === personId)?.name;
/** Names in the reports of these sorties whose last known state passes `test`: a later report has the last word. */
export function namesOf(completed, ids, test) {
  const last = new Map();
  for (const id of ids) if (completed[id]) for (const [person, seen] of Object.entries(completed[id].roster.people)) { const name = nameOf(id, completed[id].sortieContext, person); if (name) last.set(name, last.get(name)?.destroyed ? last.get(name) : seen); }
  return [...last].filter(([, seen]) => test(seen)).map(([name]) => name);
}
export const LOST = seen => seen.destroyed;
export const CROSSED = seen => !seen.destroyed && ['safe', 'aboard', 'handed'].includes(seen.state);
