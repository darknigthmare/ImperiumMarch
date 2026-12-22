/** CT24 — « Les douze de la rampe ». Twelve seats, twelve names, nine of them alive, and three people who are not written down. */
import { done, flagged, choiceOf, freeSlots, sortieSlots, floorRise } from './engine.mjs';
import { contract, painted } from './kit.mjs';

/** The quay, the basin and the ramp are one floor: the water only fills what is lower than itself. */
export const QUAY = Object.freeze({ edge: 1240, foot: 1560, top: 3000 });
export const FLOOR = Object.freeze([[-10, 120], [1240, 120], [1560, 0], [3000, 250], [4200, 250]]);
export const bedAt = x => floorRise({ sortie: { floor: FLOOR } }, x);
const LIST = [{ id: 'crew', name: 'Équipage du bac', n: 3, x: 780 }, { id: 'sisters', name: 'Les sœurs Achard', n: 2, x: 900 }, { id: 'stretcher', name: 'Paol Reez, blessé', n: 1, slots: 2, x: 1020 }, { id: 'family', name: 'Famille Tran', n: 3, x: 1130 }];
const OTHERS = [{ id: 'kids', name: 'Deux enfants sans titre', n: 2, x: 1225 }, { id: 'teller', name: 'Dov Sarre, indicateur', n: 1, x: 360 }], ALL = [...LIST, ...OTHERS], slots = g => g.slots || g.n;
const at = (s, id) => s.sortie.people[id], up = s => ALL.filter(g => at(s, g.id).state === 'handed'), aboard = s => ALL.filter(g => at(s, g.id).state === 'aboard'), sum = list => list.reduce((n, g) => n + g.n, 0), closed = s => flagged(s, 'closed');
/** It stops one step below the quay. Nobody on the ramp knows that. */
export const waterLevel = t => Math.min(112, t * .55);
const depthAt = (s, x) => Math.max(0, waterLevel(s.elapsed) - bedAt(x));
const climbed = s => Math.round(waterLevel(s.elapsed) / 250 * (QUAY.top - QUAY.foot) / 14);
const wants = (s, g) => choiceOf(s) === 'defy' || LIST.includes(g);

export const CT24_RULES = contract({
  id: 'CT24', after: 'MI14', capacity: 12, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ departed: completed.MI08?.peopleDeparted ?? 0 }),
  unlocked: 'Le bureau prête un MU-6 Mulet. Douze places. La liste est jointe.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Liste corrigée' : 'Liste suivie',
  opening: () => 'Quai d’Aval : « Douze places, douze noms. On me signale trois décès dans la nuit, mais la liste est signée, alors les places restent prises. Vous me suivez ? »',
  parts: [
    painted('list', 480, 90, 80, 120, ['relay/consoles/post-idle', 'relay/consoles/post-working', 'relay/consoles/post-transmitted'], 'LISTE DU QUAI', 'read', { drawH: 88 }),
    painted('winch', 650, 90, 90, 260, ['nacre-sites/quays/winch-normal'], 'CAISSES DE POMPE', 'gear', { drawH: 92 }),
    painted('gate', 3080, 170, 180, 500, s => [closed(s) ? 'nacre-sites/barriers/gate-normal' : 'nacre-sites/barriers/gate-damaged'], 'VANTAIL DE LA RAMPE', 'none', { sprites: s => [closed(s) ? 'mi19-1' : 'mi19-3'], drawH: 176 }),
    painted('shelter', 3560, 260, 150, 600, ['nacre-sites/shelters/quay-shelter'], 'ABRI DU HAUT', 'none', { drawH: 156 }),
  ],
  people: () => ALL.map(g => ({ id: g.id, name: g.name, x: g.x, slots: slots(g), group: g.n, state: 'here' })),
  loads: [{ id: 'gear', slots: 2 }], flags: ['closed'],
  alerts: [{ id: 'quay', delay: 10, units: [['rifle', 2360], ['drone', 2620], ['rifle', 2480]], when: s => choiceOf(s) === 'defy' && ALL.some(g => OTHERS.includes(g) && at(s, g.id).state === 'aboard'), reason: 'list', warning: 'Quai d’Aval : « Ces gens ne sont pas sur la liste. La liste est signée. Je ferme plus tôt, je n’ai pas le choix. »', arrival: 'Milice du quai : « Contrôle de la charge ! »', cleared: 'La rampe n’est plus gardée. L’eau continue.' }],
  clocks: [
    { id: 'ramp', label: 'FERMETURE DE LA RAMPE', duration: 230, start: s => s.decision.resolved, stop: s => s.sortie.clocks.early.expiredAt !== null, expire: (s, api) => { api.flag('closed'); api.radio('Quai d’Aval : « Rampe fermée. Ce qui est en bas est en bas. »'); } },
    { id: 'early', label: 'FERMETURE ANTICIPÉE', duration: 150, start: s => s.sortie.alerts.quay.triggeredAt !== null, stop: s => s.sortie.clocks.ramp.expiredAt !== null, expire: (s, api) => { api.flag('closed'); api.radio('Quai d’Aval : « J’ai fermé. J’avais dit que je fermerais. »'); } },
  ],
  jobs: () => [
    { id: 'read', at: 'list', time: 3, label: 'Lire la liste des douze', when: s => !s.sortie.parts.list.destroyed, say: 'Ilan : « Trois morts cette nuit : Iven Loss, Marthe Loss, un prénom illisible. Ils ont une place chacun. Les trois qui attendent en bas de la rampe n’en ont pas. »' },
    { id: 'decision', at: 'list', dx: 80, decision: true, label: 'Décider pour la liste' },
    ...ALL.map(g => ({ id: `board-${g.id}`, at: g.id, time: g.id === 'stretcher' ? 6 : 2, label: `Embarquer : ${g.name} (${slots(g)} ${slots(g) > 1 ? 'places' : 'place'})`, when: s => s.decision.resolved && wants(s, g) && !closed(s) && at(s, g.id).state === 'here' && !at(s, g.id).destroyed && freeSlots(s) >= slots(g), done: (s, api) => api.board(g.id),
      say: { crew: 'Un marin : « On monte en dernier, normalement. »', sisters: 'Une des sœurs Achard : « Elle passe la première. » L’autre : « Non, elle. »', stretcher: 'Paol Reez : « Je prends deux places. Je suis désolé. Je peux me plier. »', family: 'Madame Tran : « On a rendu la clé. On ne savait pas à qui, alors on l’a laissée sur la porte. »', kids: 'La plus grande : « On sait se tenir sur un genou. On a l’habitude. »', teller: 'Dov Sarre : « Tu sais qui je suis. Tu sais ce que j’ai dit d’eux. … L’eau monte pareil pour moi. »' }[g.id] })),
    { id: 'gear', at: 'winch', time: 5, label: 'Hisser les caisses de pompe (2 places)', when: s => s.decision.resolved && !closed(s) && !s.sortie.parts.winch.destroyed && s.sortie.loads.gear.at === null && freeSlots(s) >= 2, done: (s, api) => api.load('gear'), say: 'Tess : « Deux pompes. En haut elles valent un toit. En bas elles valent deux personnes assises. Je ne choisis pas, je dis. »' },
    ...[1, 2, 3].map(n => ({ id: `drop-${n}`, at: 'shelter', dx: -160, time: 3, label: 'Faire descendre tout le monde à l’abri', needs: n > 1 ? [`drop-${n - 1}`] : [], when: s => sortieSlots(s) > 0, done(s, api) { for (const g of aboard(s)) api.handOver(g.id); api.unload('gear'); }, say: s => n === 1 ? `Quai du haut : « ${sum(up(s))} personnes. On en attendait douze. Vous avez de la place pour redescendre ? »` : `Quai du haut : « ${sum(up(s))}. Il y a de la soupe. Il n’y a pas de bols. »` })),
    { id: 'report', at: 'shelter', dx: 60, time: 3, label: 'Clore la rampe', needs: ['drop-1'], when: s => sortieSlots(s) === 0, say: s => { const left = ALL.filter(g => at(s, g.id).state === 'here'); return left.length ? `Quai du haut : « Il en reste ${sum(left)} en bas. L’eau est à la troisième marche. Je note l’heure ? … Je note l’heure. »` : 'Quai du haut : « Personne en bas ? Personne. Je n’avais pas de case pour ça. »'; } },
  ],
  surface: (s, x) => { const onRamp = x > QUAY.foot && x < QUAY.top, load = onRamp ? 1 - sortieSlots(s) * .024 : 1; return { rise: 0, traction: load * (1 - Math.min(.32, depthAt(s, x) / 300)) }; },
  facts: s => ({ upCount: sum(up(s)), listUp: sum(up(s).filter(g => LIST.includes(g))), unlistedUp: sum(up(s).filter(g => OTHERS.includes(g))), leftBelow: sum(ALL.filter(g => at(s, g.id).state === 'here' && !at(s, g.id).destroyed)), gearUp: s.sortie.loads.gear.leftAt !== null, rampClosed: closed(s) }),
  objectives: s => { const f = s.campaign; return [['choice', 'Lire la liste et décider', s.decision.resolved], ['drop', 'Monter une charge à l’abri', done(s, 'drop-1')], ['report', 'Clore la rampe, ou redescendre chercher les autres', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign, load = sortieSlots(s); return [`${f.upCount} EN HAUT · ${f.leftBelow} EN BAS`, load ? `CHARGE ${load} / 12 · ADHÉRENCE ${Math.round(100 - load * 2.4)} % DANS LA PENTE` : 'SOUTE VIDE', closed(s) ? 'RAMPE FERMÉE AUX EMBARQUEMENTS' : `L’EAU A PRIS ${climbed(s)} M DE RAMPE`]; },
  decisionBody: () => 'Suivre la liste : neuf vivants montent, trois places restent aux morts, trois personnes restent en bas. La corriger : la liste devient fausse, le quai ferme plus tôt, et il y a toujours douze places pour treize à asseoir. Un second voyage est possible si l’eau et le quai vous le laissent.',
  check(s, need) { for (const g of ALL) { const p = at(s, g.id); if (p.boardedAt !== null) need(p.boardedAt === s.sortie.jobs[`board-${g.id}`].completedAt, 'embarquement sans appel'); if (OTHERS.includes(g) && p.boardedAt !== null) need(s.decision.choice === 'defy', 'personne hors liste sans correction'); } },
  crew: f => ({ tess: 'Tess : « Six pattes, une pente à dix pour cent, de l’eau aux genoux. Il n’a pas glissé une fois. Celui-là, je le garde. »', sami: f.unlistedUp ? `Sami : « ${f.unlistedUp === 3 ? 'Les trois sont en haut. Dov s’est assis tout seul, à l’écart. La petite lui a apporté la soupe.' : 'On a fait monter ce qu’on a pu.'} »` : 'Sami : « Les deux petits se sont assis sur la rampe, bien rangés. Ils ont attendu le second voyage. »', ilan: f.listUp === 9 ? 'Ilan : « Neuf vivants sur la liste, neuf en haut. J’ai rayé les trois autres. Ils méritaient au moins ça. »' : 'Ilan : « La liste est signée. Je garde l’original et le vrai. »' }),
  outcomeText: f => `Montés à l’abri : ${f.upCount}. Restés sur la rampe : ${f.leftBelow}.${f.gearUp ? ' Les pompes sont en haut.' : ''}`,
  rows: f => [['MONTÉS', `${f.upCount} / 12`], ['HORS LISTE', `${f.unlistedUp} / 3`], ['RESTÉS EN BAS', `${f.leftBelow}`]],
  archiveTitle: 'Les douze de la rampe', archiveState: r => `${r.upCount} montés`, peopleCaption: 'La rampe du quai d’Aval', situations: { here: 'Resté en bas', handed: 'Monté à l’abri' },
  story: r => [r.leftBelow ? 'L’eau s’est arrêtée à la onzième marche. Personne n’avait prévu qu’elle s’arrêterait.' : 'Le lendemain, le quai a retrouvé la liste clouée à la porte, corrigée au crayon. Douze noms. Neuf de la première main.', r.unlistedUp ? '« Prénom illisible » s’appelait Aube. C’est l’indicateur qui l’a dit.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.unlistedUp ? 2 : 0, parts: f.gearUp ? 4 : 2, trust: { sami: f.leftBelow ? f.unlistedUp ? 2 : -2 : 5, tess: f.gearUp ? 2 : 1 } }),
});
