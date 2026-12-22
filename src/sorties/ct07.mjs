/** CT07 — « Vingt minutes de froid ». The walker lends its cold; six men repair a valve inside the heat. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const linked = s => done(s, 'link') && !s.sortie.parts.cooler.destroyed, hot = s => s.sortie.gauges.heat, repaired = s => s.sortie.gauges.repair >= 100;
const crewAlive = s => ['near', 'far'].filter(id => !s.sortie.people[id].destroyed);

export const CT07_RULES = contract({
  id: 'CT07', after: 'MI14', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ strikePreserved: completed.MI14?.strikePreserved === true }),
  unlocked: 'L’équipe du refroidisseur demande vingt minutes de froid. Elle n’en a pas trouvé ailleurs.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Chaîne arrêtée, tout le froid aux hommes' : 'Froid partagé avec la chaîne',
  opening: ({ campaign: { context } }) => context.strikePreserved ? 'Mo Karsh : « C’est toi, l’atelier des mains noires ? Alors tu sais. Six gars dans la galerie chaude, la vanne est grippée. Il me faut du froid. »' : 'Mo Karsh : « Tu travailles pour eux, je sais. Ça m’est égal. Six gars dans la galerie chaude. Il me faut du froid. »',
  halls: [{ from: 1700, to: 2700, sign: 'GALERIE CHAUDE' }],
  parts: [
    { id: 'cooler', x: 1580, w: 150, h: 120, hp: 620, wall: true, art: 'cooler', job: 'link', label: 'UNITÉ DE FROID MOBILE' },
    { id: 'line', x: 1880, w: 82, h: 94, hp: 260, wall: true, art: 'desk', job: 'stop', label: 'COMMANDE DE LA CHAÎNE' },
    painted('valve', 2320, 96, 120, 320, s => [repaired(s) ? 'foundry-sites/valves/open' : hot(s) > 60 ? 'foundry-sites/valves/jet' : 'foundry-sites/valves/warning'], 'VANNE GRIPPÉE', 'none', { drawH: 140 }),
    painted('gauge', 1180, 54, 70, 140, ['foundry-sites/consoles/console-idle', 'foundry-sites/consoles/console-working', 'foundry-sites/consoles/console-complete'], 'RELEVÉ DE CHALEUR', 'read', { drawH: 84 }),
  ],
  people: () => [{ id: 'mo', name: 'Mo Karsh, chef d’équipe', x: 960, slots: 1, state: 'here' }, { id: 'near', name: 'Équipe de la vanne, premier poste', x: 2200, slots: 3, group: 3, adults: true, state: 'here', hp: 100 }, { id: 'far', name: 'Équipe de la vanne, second poste', x: 2460, slots: 3, group: 3, adults: true, state: 'here', hp: 100 }],
  flags: ['vented', 'stopped'], gauges: { heat: { start: 70, min: 0, max: 100 }, repair: { start: 0, min: 0, max: 100 } },
  defended: s => alertReady(s, 'guards') && !s.sortie.alerts.guards.clearedAt || alertReady(s, 'second') && !s.sortie.alerts.second.clearedAt ? ['cooler'] : [],
  alerts: [
    { id: 'guards', delay: 14, units: [['rifle', 620], ['rifle', 520], ['rocket', 420]], when: s => done(s, 'link'), reason: 'cold', warning: 'Sami : « La fonderie voit sa pression tomber. Elle envoie quelqu’un regarder qui a branché quoi. »', arrival: 'Contremaître d’Orison : « Débranchez ! Ce froid est compté ! »', cleared: 'Le premier piquet s’est replié.' },
    { id: 'second', delay: 30, units: [['buggy', 3240], ['rifle', 3120], ['drone', 3180]], when: s => done(s, 'link'), reason: 'cold', warning: 'Tess : « D’autres, par la fonderie. Ils visent l’unité, pas nous. »', arrival: '', cleared: 'La fonderie n’envoie plus personne.' },
  ],
  clocks: [{ id: 'burn', label: 'LA GALERIE N’EST PLUS TENABLE', duration: 14, start: s => hot(s) >= 100, stop: s => repaired(s), expire(s, api) { for (const id of crewAlive(s)) api.lose(id); api.radio('Mo Karsh : « Répondez. Répondez, bon sang. L’un des deux. N’importe lequel. »'); } }],
  jobs: () => [
    { id: 'read', at: 'gauge', time: 2, label: 'Lire la chaleur de la galerie', when: s => !s.sortie.parts.gauge.destroyed, say: 'Tess : « Soixante-dix. À cent, on ne respire plus, on cuit. Notre circuit peut encaisser. Un peu. »' },
    { id: 'link', at: 'cooler', time: 5, label: 'Brancher l’unité sur la galerie', when: s => !s.sortie.parts.cooler.destroyed, say: 'Mo Karsh : « Ça arrive. Ça arrive, les gars ! Au boulot ! »' },
    { id: 'decision', at: 'line', dx: -40, needs: ['link'], decision: true, label: 'Décider pour la chaîne' },
    { id: 'stop', at: 'line', time: 4, label: 'Arrêter la chaîne à la main', when: s => choiceOf(s) === 'defy' && !s.sortie.parts.line.destroyed, done: (s, api) => api.flag('stopped'), say: 'Sami : « Arrêt volontaire de production. Il y a une case pour ça sur le formulaire. Elle est petite. »' },
    { id: 'vent', at: 2060, time: 4, needs: ['link'], label: 'Vider le froid du marcheur dans la galerie', when: s => !repaired(s) && hot(s) > 40, done(s, api) { api.flag('vented'); api.gauge('heat', hot(s) - 40); api.heat(70); }, say: 'Tess : « Notre fluide est parti chez eux. On chauffe. On chauffe beaucoup. Ne tire pas pendant un moment. »' },
    { id: 'report', at: 2860, time: 3, label: 'Appeler les deux postes', when: s => repaired(s) || !crewAlive(s).length, say: s => crewAlive(s).length === 2 ? 'Mo Karsh : « Six. J’ai six voix. Il y en a une qui m’insulte, c’est Dern, il va bien. »' : crewAlive(s).length ? 'Mo Karsh : « Trois. Et les trois autres ? … D’accord. D’accord. »' : 'Mo Karsh : « Laisse la radio allumée. On ne sait jamais. »' },
  ],
  tick(s, dt, api) {
    if (repaired(s) || !crewAlive(s).length || !done(s, 'read') && !done(s, 'link')) return;
    const cold = linked(s) ? flagged(s, 'stopped') ? -4.2 : -1.4 : 0, rise = linked(s) ? 0 : 1.6;
    api.gauge('heat', hot(s) + dt * (rise + cold));
    if (linked(s)) api.gauge('repair', s.sortie.gauges.repair + dt * crewAlive(s).length / 2 * (hot(s) > 60 ? .7 : hot(s) > 25 ? 1.3 : 2));
    if (repaired(s)) api.radio('Une voix : « Elle tourne ! Mo ! Elle tourne ! »');
  },
  onLost(s, part, api) { if (part.id === 'cooler') api.radio('Tess : « L’unité est morte. La galerie remonte. Il nous reste ce qu’on a dans le ventre. »'); if (part.id === 'line') api.flag('stopped'); },
  facts: s => ({ valveRepaired: repaired(s), crewSaved: crewAlive(s).length * 3, crewLost: 6 - crewAlive(s).length * 3, productionStopped: flagged(s, 'stopped'), coolantGiven: flagged(s, 'vented'), repair: Math.floor(s.sortie.gauges.repair) }),
  objectives: s => { const f = s.campaign; return [['link', 'Brancher le froid sur la galerie', done(s, 'link')], ['choice', 'Décider pour la chaîne', s.decision.resolved], ['hold', 'Tenir jusqu’à la réparation', f.crewLost === 6 ? 100 : f.repair, 100], ['report', 'Appeler les deux postes', f.reportTransmitted]]; },
  lines: s => [`GALERIE ${Math.round(hot(s))} / 100`, `VANNE RÉPARÉE À ${Math.floor(s.sortie.gauges.repair)} %`, `${s.campaign.crewSaved} / 6 HOMMES AU TRAVAIL`, s.sortie.parts.cooler.destroyed ? 'UNITÉ DE FROID DÉTRUITE' : done(s, 'link') ? flagged(s, 'stopped') ? 'TOUT LE FROID AUX HOMMES' : 'FROID PARTAGÉ AVEC LA CHAÎNE' : 'UNITÉ NON BRANCHÉE'],
  decisionBody: () => 'La chaîne boit les deux tiers du froid. Laissée en marche, elle ne signale rien, et la réparation prend presque deux fois plus de temps, au bord de ce qu’un homme supporte. Arrêtée, tout le froid va à la galerie. L’arrêt sera enregistré comme volontaire, à votre nom.',
  check(s, need) { need(!flagged(s, 'stopped') || done(s, 'stop') || s.sortie.parts.line.destroyed, 'chaîne arrêtée sans geste'); need(s.sortie.flags.vented === s.sortie.jobs.vent.completedAt, 'fluide donné sans vidange'); need(s.sortie.gauges.repair === 0 || done(s, 'link'), 'réparation sans froid'); },
  crew: f => ({ tess: f.coolantGiven ? 'Tess : « Je refais le plein du circuit. Oui, il est vide. Oui, c’était mon idée. »' : 'Tess : « L’unité mobile a plus de rustines que de tôle. Elle a tenu. »', sami: f.productionStopped ? 'Sami : « Arrêt volontaire, vingt minutes. Ils ont chiffré la perte. Au centime. Les six hommes n’y sont pas. »' : 'Sami : « Aucun arrêt au registre. Officiellement, il ne s’est rien passé. »', ilan: 'Ilan : « La galerie chaude figure encore sur la carte. En service. »' }),
  outcomeText: f => `${f.crewSaved} hommes sur six sont sortis de la galerie. ${f.valveRepaired ? 'La vanne tourne.' : 'La vanne reste grippée.'} ${f.productionStopped ? 'La chaîne a été arrêtée.' : 'La chaîne n’a pas cessé.'}`,
  rows: f => [['HOMMES SORTIS', `${f.crewSaved} / 6`], ['VANNE', f.valveRepaired ? 'Réparée' : `Grippée (${f.repair} %)`], ['CHAÎNE', f.productionStopped ? 'Arrêtée' : 'En marche']],
  archiveTitle: 'Vingt minutes de froid', archiveState: r => `${r.crewSaved} sortis`, peopleCaption: 'L’équipe du refroidisseur', situations: { here: 'Sorti de la galerie' },
  story: r => [r.valveRepaired ? 'Vingt minutes, disait la demande. Quelqu’un a corrigé au crayon le temps réel, puis a effacé.' : 'La galerie a été murée. On a laissé un tuyau, par habitude.', r.productionStopped ? 'Bordereau de perte : « Froid détourné au profit de tiers. »' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.productionStopped ? 3 : 0, parts: f.valveRepaired ? 3 : 0, trust: { tess: f.crewLost ? -3 : 3, sami: f.productionStopped && !f.crewLost ? 2 : -Math.min(2, f.crewLost) } }),
});
