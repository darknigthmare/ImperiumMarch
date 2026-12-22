/** CT09 — « Le feu derrière la neige ». A beacon keeps three people findable, by everyone. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const CREW = [{ id: 'vera', name: 'Vera Holm, météorologue', x: 2880 }, { id: 'pim', name: 'Pim Aske, mécanicien', x: 2950 }, { id: 'orn', name: 'Orn, douze ans', x: 3020 }];
const held = s => CREW.filter(c => ['held', 'here'].includes(s.sortie.people[c.id].state) && !s.sortie.people[c.id].destroyed), aboard = s => CREW.filter(c => ['aboard', 'handed'].includes(s.sortie.people[c.id].state)).length;

export const CT09_RULES = contract({
  id: 'CT09', after: 'MI17', capacity: 3, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ sheltered: (completed.MI17?.sheltered?.length ?? 0) > 0 }),
  unlocked: 'L’observatoire capte une balise qui ne devrait plus émettre.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Balise laissée allumée' : 'Balise éteinte',
  opening: ({ campaign: { context } }) => context.sheltered ? 'Observatoire : « Vous avez mis des gens à l’abri, l’autre nuit. Il en reste trois dehors. Leur balise chauffe encore. On n’est pas les seuls à la voir. »' : 'Observatoire : « Trois des nôtres dehors, et une balise qui chauffe. On la voit d’ici. Tout le monde la voit d’ici. »',
  parts: [
    painted('beacon', 1520, 70, 150, 220, s => [flagged(s, 'dark') ? 'mi18-antenne-1' : 'mi18-antenne-3'], 'BALISE THERMIQUE', 'read', { drawH: 170 }),
    painted('drift-1', 2180, 170, 70, 200, ['mi17-sonde-1', 'mi17-sonde-2', 'mi17-sonde-3'], 'CONGÈRE OUEST', 'probe-1', { drawH: 84 }),
    painted('drift-2', 2520, 170, 70, 200, ['mi17-sonde-1', 'mi17-sonde-2', 'mi17-sonde-3'], 'CONGÈRE EST', 'probe-2', { drawH: 84 }),
    painted('sled', 2960, 240, 110, 420, ['mi17-traineau-1', 'mi17-traineau-2', 'mi17-traineau-3'], 'TRAÎNEAU ENSEVELI', 'dig'),
    painted('shelter', 1000, 250, 170, 700, ['pl05-5'], 'ABRI DE L’OBSERVATOIRE', 'none', { drawH: 180 }),
  ],
  people: () => CREW.map(c => ({ ...c, slots: 1, state: 'held' })), flags: ['dark', 'found'],
  alerts: [
    { id: 'hunters', delay: 26, units: [['rifle', 3360, 'purge'], ['rifle', 3480, 'purge'], ['drone', 3280]], when: s => choiceOf(s) === 'defy', reason: 'beacon', warning: 'Sami : « Une équipe de purge a tourné. Elle marche vers le même point chaud que nous. Vingt-six secondes d’avance. »', arrival: 'Équipe de purge : « Source localisée. Rien ne repart. »', cleared: 'La neige est vide derrière le traîneau.' },
    { id: 'shots', delay: 6, units: [['rifle', 3420, 'purge'], ['drone', 3340]], when: s => choiceOf(s) === 'obey' && done(s, 'dig'), reason: 'digging', warning: 'Tess : « Le moteur de forage s’entend de loin. Quelqu’un vient voir. »', arrival: '', cleared: 'Plus personne ne cherche.' },
  ],
  clocks: [{ id: 'cold', label: 'LE FROID SOUS LE TRAÎNEAU', duration: 120, start: s => s.decision.resolved, stop: s => !held(s).length, expire(s, api) { for (const c of held(s)) api.lose(c.id); api.radio('Tess : « Ils se tenaient tous les trois. On ne sait pas lequel tenait les autres. »'); } }],
  jobs: () => [
    { id: 'read', at: 'beacon', time: 3, label: 'Relever le cap de la balise', when: s => !s.sortie.parts.beacon.destroyed, say: 'Sami : « Elle répète une chose : trois, trois, trois. Quelqu’un a réglé ça à la main, avec des doigts gelés. »' },
    { id: 'decision', at: 'beacon', dx: 60, decision: true, label: 'Décider pour la balise' },
    { id: 'cut', at: 'beacon', dx: -40, time: 3, label: 'Éteindre la balise', when: s => choiceOf(s) === 'obey' && !s.sortie.parts.beacon.destroyed, done: (s, api) => api.flag('dark'), say: 'Tess : « Noir. On ne voit plus rien, et eux non plus. Il reste deux congères et de la chance. »' },
    ...[1, 2].map(n => ({ id: `probe-${n}`, at: `drift-${n}`, time: 4, label: `Sonder la congère ${n === 1 ? 'ouest' : 'est'}`, when: s => done(s, 'cut') && !flagged(s, 'found'), done(s, api) { if (n === 2) api.flag('found'); }, say: n === 1 ? 'Tess : « Un rocher. Un très joli rocher. »' : 'Tess : « Traces de patins, dessous, vers l’est. Quatre cents mètres. »' })),
    { id: 'dig', at: 'sled', time: 6, label: 'Dégager le traîneau', when: s => (choiceOf(s) === 'defy' || flagged(s, 'found')) && held(s).length > 0, done(s, api) { for (const c of CREW) api.free(c.id); }, say: 'Vera Holm : « Le petit d’abord. Non, il dort, ne criez pas. Il dort depuis combien de temps ? Pim, depuis combien de temps ? »' },
    ...CREW.map(c => ({ id: `lift-${c.id}`, at: c.id, time: 3, label: `Prendre ${c.name.split(',')[0]} à bord`, needs: ['dig'], when: s => s.sortie.people[c.id].state === 'here' && !s.sortie.people[c.id].destroyed, done: (s, api) => api.board(c.id), say: c.id === 'orn' ? 'Orn : « C’est moi qui ai réglé la balise. »' : undefined })),
    { id: 'notebook', at: 'sled', dx: -70, time: 6, needs: ['dig'], label: 'Copier le journal des températures', when: s => !s.sortie.parts.sled.destroyed, say: 'Sami : « Quarante ans de relevés, tous les matins à six heures. Les trois dernières années ne ressemblent pas aux autres. »' },
    { id: 'report', at: 'shelter', dx: 90, time: 3, label: 'Ouvrir l’abri', when: s => s.decision.resolved && !held(s).length, done(s, api) { for (const c of CREW) if (s.sortie.people[c.id].state === 'aboard') api.handOver(c.id); }, say: s => aboard(s) === 3 ? 'Vera Holm : « Trois. Écrivez trois. C’est important, c’est le nombre qu’on a envoyé. »' : 'Observatoire : « On laisse la lampe. Même si vous dites que non, on laisse la lampe. »' },
  ],
  onLost(s, part, api) { if (part.id === 'sled' && held(s).length) for (const c of held(s)) api.lose(c.id); if (part.id === 'beacon' && !done(s, 'read')) api.fail('La balise est détruite avant tout relevé. Personne ne sait plus où chercher.'); },
  facts: s => ({ castawaysSaved: aboard(s), beaconDark: flagged(s, 'dark'), journalCopied: done(s, 'notebook'), huntersMet: alertReady(s, 'hunters') || alertReady(s, 'shots') }),
  objectives: s => { const f = s.campaign; return [['read', 'Relever le cap de la balise', done(s, 'read')], ['choice', 'Décider pour la balise', s.decision.resolved], ['save', 'Retrouver les trois disparus', s.decision.resolved && !held(s).length], ['report', 'Les ramener à l’abri', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [f.beaconDark ? 'BALISE ÉTEINTE' : 'LA BALISE ÉMET', `${f.castawaysSaved} / 3 À BORD`, f.journalCopied ? 'JOURNAL COPIÉ' : 'JOURNAL DES TEMPÉRATURES : SOUS LE TRAÎNEAU']; },
  decisionBody: () => 'Allumée, la balise mène droit au traîneau, vous et l’équipe de purge qui la suit depuis une heure. Éteinte, elle ne mène plus personne. Il faudra sonder la neige pendant que trois personnes se refroidissent dessous.',
  check(s, need) { need(s.sortie.flags.dark === s.sortie.jobs.cut.completedAt, 'balise éteinte sans geste'); need(s.sortie.flags.found === s.sortie.jobs['probe-2'].completedAt, 'traces sans sondage'); },
  crew: f => ({ tess: f.castawaysSaved === 3 ? 'Tess : « Le petit m’a demandé comment on règle une balise pour qu’on vienne. Je lui ai dit : comme ça. Exactement comme ça. »' : 'Tess : « J’ai vidé la neige de la cabine. Il y en avait beaucoup. »', sami: f.journalCopied ? 'Sami : « Température de six heures, tous les jours, quarante ans. La courbe se casse le mois des bombes de pluie. »' : 'Sami : « Le journal est resté dessous. Vera le récite. Elle se trompe parfois, elle recommence. »', ilan: 'Ilan : « Une balise de plus sur la carte, une de moins dans la neige. »' }),
  outcomeText: f => `Disparus ramenés : ${f.castawaysSaved} sur trois. ${f.journalCopied ? 'Le journal des températures est copié.' : 'Le journal est resté sous la neige.'}`,
  rows: f => [['RETROUVÉS', `${f.castawaysSaved} / 3`], ['BALISE', f.beaconDark ? 'Éteinte' : 'Laissée allumée'], ['JOURNAL', f.journalCopied ? 'Copié' : 'Perdu']],
  archiveTitle: 'Le feu derrière la neige', archiveState: r => `${r.castawaysSaved} retrouvés`, peopleCaption: 'Les trois de l’observatoire', situations: { handed: 'Rentré' },
  story: r => [r.castawaysSaved === 3 ? 'Orn a son nom dans le registre des relevés. Tous les matins, six heures. Il est souvent en avance.' : 'À six heures, quelqu’un sort lire le thermomètre et reste un peu plus longtemps que nécessaire.', r.journalCopied ? 'Relevé copié : quarante ans, dont trois qui ne vont pas.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.beaconDark ? 0 : 2, parts: f.journalCopied ? 2 : 1, trust: { sami: f.castawaysSaved === 3 ? 3 : -2, tess: f.castawaysSaved ? 1 : -2 } }),
});
