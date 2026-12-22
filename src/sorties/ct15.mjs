/** CT15 — « L’atelier reste ouvert ». Twelve people to walk out, and a lathe nobody wants to leave. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const GROUPS = [{ id: 'children', name: 'Enfants et grands-parents', n: 5, x: 1960 }, { id: 'shift', name: 'Équipe du soir', n: 4, x: 2080 }, { id: 'lathe', name: 'Équipe du tour', n: 3, x: 2220 }];
const group = (s, id) => s.sortie.people[id], moving = s => GROUPS.some(g => group(s, g.id).state === 'walking' && !group(s, g.id).destroyed), safe = s => GROUPS.filter(g => group(s, g.id).state === 'safe').reduce((n, g) => n + g.n, 0), lost = s => GROUPS.filter(g => group(s, g.id).destroyed).reduce((n, g) => n + g.n, 0);
const shop = s => s.sortie.parts.shop, open = s => !shop(s).destroyed && !flagged(s, 'stripped');

export const CT15_RULES = contract({
  id: 'CT15', after: 'MI29', escortRange: 760, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ workersJoined: completed.MI29?.workersJoined === true }),
  unlocked: 'Tess a reçu une lettre de son ancien atelier. Elle l’a relue debout.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Atelier gardé ouvert' : 'Atelier vidé et fermé',
  opening: ({ campaign: { context } }) => context.workersJoined ? 'Renn Odd : « Les ateliers du haut ont rejoint la marche. Alors on nous punit, nous, ceux du bas. Douze personnes à sortir. Tess ? C’est bien toi, Tess ? »' : 'Renn Odd : « Ils ferment les ateliers un par un. Le nôtre, c’est ce soir. Douze personnes à sortir. Tess ? C’est bien toi, Tess ? »',
  parts: [
    painted('shop', 2100, 420, 190, 1100, ['pl08-2'], 'ATELIER ODD & FILLES', 'none', { drawH: 240 }),
    painted('tools', 2330, 110, 96, 260, ['mi29-1', 'mi29-2', 'mi29-3'], 'TOUR DE PRÉCISION', 'keep', { drawH: 112 }),
    painted('stairs', 3480, 220, 160, 700, ['pl08-6'], 'GALERIE DES CONDUITES', 'none', { drawH: 170 }),
    painted('crate', 1720, 70, 54, 160, ['crate'], 'PIÈCES DE TESS', 'gift', { drawH: 58 }),
  ],
  people: () => [{ id: 'renn', name: 'Renn Odd, patronne', x: 1560, slots: 1, state: 'here' }, ...GROUPS.map(g => ({ id: g.id, name: g.name, x: g.x, slots: g.n, group: g.n, hp: 100, state: 'here' }))],
  flags: ['stripped', 'kept'],
  defended: s => ['west', 'east'].some(id => alertReady(s, id) && !s.sortie.alerts[id].clearedAt) ? ['shop'] : [],
  alerts: [
    { id: 'west', delay: 5, units: [['rifle', 760], ['rifle', 640], ['rocket', 520]], when: s => s.decision.resolved, reason: 'closing', warning: 'Sami : « Ordre de fermeture signé il y a dix minutes. Les gardes ne l’ont pas lu, ils courent déjà. »', arrival: 'Garde : « Atelier fermé ! Tout ce qui est dedans est dedans ! »', cleared: 'La rue de l’ouest est vide.' },
    { id: 'east', delay: 14, units: [['buggy', 3080, 'gunner', 'AUTOCANON DE RUE'], ['rifle', 2960]], when: s => done(s, 'out-children') || s.sortie.alerts.west.clearedAt !== null, reason: 'exit', warning: 'Tess : « Ils font le tour. Par la galerie. Par là où on sort. »', arrival: '', cleared: 'La galerie est libre.' },
  ],
  jobs: () => [
    { id: 'talk', at: 'renn', time: 3, label: 'Laisser Tess parler', when: s => !s.sortie.people.renn.destroyed, say: 'Tess : « Oui, c’est moi. » Renn Odd : « Tu as laissé ton tablier. Il est toujours au clou. Je le dis comme ça. »' },
    { id: 'decision', at: 'shop', dx: -150, decision: true, label: 'Décider pour l’atelier' },
    ...GROUPS.map((g, i) => ({ id: `out-${g.id}`, at: g.id, time: 2, label: `Faire sortir : ${g.name.toLowerCase()} (${g.n})`, when: s => s.decision.resolved && group(s, g.id).state === 'here' && !group(s, g.id).destroyed && !moving(s) && s.sortie.alerts.west.clearedAt !== null && (i === 0 || !alertReady(s, 'east') || s.sortie.alerts.east.clearedAt !== null) && (g.id !== 'lathe' || done(s, 'strip') || done(s, 'keep') || s.sortie.parts.tools.destroyed), done: (s, api) => api.walk(g.id, 3380),
      say: ['Une petite voix : « On va où ? » « Dehors. » « On y est déjà. » « Plus dehors. »', 'Un ouvrier : « J’ai pointé. Réflexe. »', 'Renn Odd, à la machine : « Repose-toi, ma vieille. »'][i] })),
    { id: 'strip', at: 'tools', time: 4, label: 'Démonter le tour pour l’emporter', when: s => choiceOf(s) === 'obey' && !s.sortie.parts.tools.destroyed, done: (s, api) => api.flag('stripped'), say: 'Renn Odd : « Trente ans qu’il n’a pas bougé. Il y a une marque par terre, dessous. Le carrelage était bleu. »' },
    { id: 'keep', at: 'tools', time: 10, label: 'Blinder l’atelier autour du tour', when: s => choiceOf(s) === 'defy' && !s.sortie.parts.tools.destroyed, done: (s, api) => api.flag('kept'), say: 'Tess : « Trois plaques, un volet, une chaîne. On frappera deux coups, puis un. Comme avant. »' },
    { id: 'gift', at: 'crate', time: 3, label: 'Prendre la caisse laissée pour Tess', when: s => s.decision.resolved && !s.sortie.parts.crate.destroyed, say: 'Tess : « Mes clés. Elle a gardé mes clés. Toutes graissées. … Je suis partie il y a neuf ans. »' },
    { id: 'report', at: 3240, time: 3, label: 'Compter à la sortie', when: s => s.decision.resolved && !moving(s) && GROUPS.every(g => group(s, g.id).state !== 'here' || group(s, g.id).destroyed), say: s => `Renn Odd : « ${safe(s)}. ${safe(s) === 12 ? 'Douze, avec moi treize. On n’a jamais été treize, il manquait toujours quelqu’un.' : 'Je les appelle quand même. On ne sait pas. Je les appelle.'} »` },
  ],
  onLost(s, part, api) { if (part.id === 'shop') { api.wreck('tools'); api.radio('Tess : « Le toit. Il y avait mon nom sur la poutre. Tout le monde avait son nom sur la poutre. »'); } },
  facts: s => ({ workersOut: safe(s), workersLost: lost(s), workshopOpen: open(s) && flagged(s, 'kept'), latheSaved: flagged(s, 'stripped') || flagged(s, 'kept') && !s.sortie.parts.tools.destroyed, tessTools: done(s, 'gift') }),
  objectives: s => { const f = s.campaign; return [['choice', 'Décider pour l’atelier', s.decision.resolved], ['out', 'Faire sortir les douze', f.workersOut + f.workersLost, 12], ['report', 'Compter à la sortie', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`${f.workersOut} / 12 SORTIS${f.workersLost ? ` · ${f.workersLost} PERDUS` : ''}`, shop(s).destroyed ? 'ATELIER DÉTRUIT' : `ATELIER ${Math.round(shop(s).hp / shop(s).maxHp * 100)} %`, f.workshopOpen ? 'TOUR À L’ABRI, PORTE BLINDÉE' : flagged(s, 'stripped') ? 'TOUR DÉMONTÉ' : 'TOUR EN PLACE']; },
  decisionBody: () => 'Vider l’atelier prend quatre secondes de démontage : le tour part avec eux, et la porte se ferme pour de bon. Le garder ouvert demande de blinder la salle, dix secondes à l’arrêt sous le feu. Alors, quand tout sera fini, il y aura un endroit où réparer des choses.',
  check(s, need) { need(s.sortie.flags.kept === s.sortie.jobs.keep.completedAt, 'atelier blindé sans travail'); need(s.sortie.flags.stripped === s.sortie.jobs.strip.completedAt, 'tour démonté sans travail'); for (const g of GROUPS) need(group(s, g.id).departedAt === s.sortie.jobs[`out-${g.id}`].completedAt, 'sortie sans appel'); },
  crew: f => ({ tess: f.tessTools ? 'Tess : « Mes clés. Je les ai rangées dans l’ordre d’avant. Les mains s’en souvenaient. »' : 'Tess : « Elle a dit que le tablier était au clou. Je n’ai pas demandé à le voir. J’aurais dû demander. »', sami: f.workersLost ? 'Sami : « Renn connaît la date d’embauche de chacun. Elle me les a données avec les noms. »' : 'Sami : « Douze sortis. Un avait pointé. »', ilan: f.workshopOpen ? 'Ilan : « Un atelier ouvert dans Orthe. Je n’écris pas où. Tess sait. »' : 'Ilan : « Atelier Odd, fermé. »' }),
  outcomeText: f => `Personnes sorties : ${f.workersOut} sur douze. ${f.workshopOpen ? 'L’atelier reste ouvert.' : f.latheSaved ? 'L’atelier est vide, le tour est parti avec eux.' : 'L’atelier est perdu.'}`,
  rows: f => [['SORTIS', `${f.workersOut} / 12`], ['ATELIER', f.workshopOpen ? 'Ouvert' : 'Fermé'], ['TOUR', f.latheSaved ? 'Sauvé' : 'Perdu']],
  archiveTitle: 'L’atelier reste ouvert', archiveState: r => r.workshopOpen ? 'Ouvert' : 'Fermé', peopleCaption: 'Odd & filles', situations: { here: 'À l’atelier' },
  story: r => [r.workshopOpen ? 'Deux coups, puis un. On répare surtout des poêles, et une prothèse de temps en temps.' : 'Le tour est dans une cave, sous une bâche. Renn le démarre le dimanche, à vide.', r.tessTools ? 'Au clou, il reste un tablier. Personne ne le prend.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: 2, parts: f.workshopOpen ? 4 : f.latheSaved ? 2 : 0, trust: { tess: f.workersLost ? -2 : f.workshopOpen ? 5 : 2, sami: f.workersLost ? -1 : 1 } }),
});
