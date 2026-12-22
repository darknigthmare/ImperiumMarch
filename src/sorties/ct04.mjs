/** CT04 — « La part du capitaine ». One sinking hull, one coveted engine, five people nobody mentioned. */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted, plural } from './kit.mjs';

const HIDDEN = [['ana', 'Ana Ferrol'], ['tim', 'Tim Ferrol'], ['oro', 'Oro Benn'], ['lise', 'Lise Okar'], ['old', 'le vieux Marek']].map(([id, name], i) => ({ id, name, x: 1870 + i * 34 }));
const out = (s, h) => done(s, 'cut') || done(s, `lift-${h.id}`); // Out of the hold, not yet on the way.
const waiting = s => HIDDEN.filter(h => out(s, h) && ['here', 'walking'].includes(s.sortie.people[h.id].state) && !s.sortie.people[h.id].destroyed);
const below = s => HIDDEN.filter(h => !out(s, h) && ['held', 'here'].includes(s.sortie.people[h.id].state) && !s.sortie.people[h.id].destroyed), knows = s => done(s, 'listen'), sunk = s => s.sortie.clocks.tide.expiredAt !== null;

export const CT04_RULES = contract({
  id: 'CT04', after: 'MI05', capacity: 2, escortRange: 700, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ smugglerVerified: completed.MI05?.smugglerVerified === true }),
  unlocked: 'Vann Ostre vous doit un tarif. Il préférerait que ce soit l’inverse.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Moteur largué, coque allégée' : 'Moteur remorqué pour Vann',
  opening: ({ campaign: { context } }) => context.smugglerVerified ? 'Vann : « Tu m’as reconnu, l’autre fois, et tu n’as rien dit. Alors je te demande à toi. Une épave, un moteur. Le moteur, c’est ma part. »' : 'Vann : « Une épave, un moteur presque neuf. Tu le sors, je baisse mes prix. C’est simple. J’aime quand c’est simple. »',
  parts: [
    painted('wreck', 1960, 330, 130, 900, s => [sunk(s) ? 'nacre/ferry/destroyed' : 'nacre/ferry/damaged'], 'ÉPAVE DE LA « SAINTE-PATIENCE »', 'none', { drawH: 150 }),
    { id: 'engine', x: 2260, w: 104, h: 84, hp: 320, wall: true, art: 'painted', sprites: ['nacre-sites/hydraulics/pump-normal'], job: 'tow', label: 'MOTEUR DE VANN', speed: 66, moving: (s, part) => Math.abs(part.x - s.player.x) < 480, shown: s => !flagged(s, 'cut') },
    painted('buoy', 2260, 30, 60, 60, ['nacre/equipment/beacon-attached'], 'BOUÉE DU MOTEUR', 'mark', { shown: s => done(s, 'mark'), drawH: 40 }),
    painted('winch', 2460, 96, 62, 220, ['nacre-sites/quays/winch-normal'], 'TREUIL DE QUAI', 'tow', { drawH: 78 }),
    painted('quay', 3380, 200, 120, 500, ['nacre-sites/shelters/quay-shelter'], 'QUAI DU PASSEUR', 'none', { drawH: 150 }),
    painted('bank', 1180, 190, 120, 500, ['nacre-sites/shelters/refuge'], 'BERGE SÈCHE', 'none', { drawH: 140 }),
  ],
  people: () => HIDDEN.map(h => ({ ...h, slots: 1, state: 'held' })), flags: ['cut', 'deal'],
  alerts: [{ id: 'raiders', delay: 6, units: [['buggy', 2900], ['rifle', 2760], ['rifle', 3040], ['drone', 2840]], when: s => done(s, 'tow') || done(s, 'cut') || done(s, 'hatch'), reason: 'wreck', warning: 'Vann : « Je ne suis pas le seul à aimer les moteurs. Tu as de la compagnie. »', arrival: 'Pilleur : « L’épave est à qui la vide ! »', cleared: 'Le chenal est calme.' }],
  clocks: [{ id: 'tide', label: 'LA MARÉE PREND L’ÉPAVE', duration: 95, start: s => done(s, 'survey'), stop: s => flagged(s, 'cut') || !below(s).length && done(s, 'hatch'),
    expire(s, api) { const lost = below(s); for (const h of lost) api.lose(h.id); api.radio(lost.length ? knows(s) ? 'Tess : « On n’entend plus frapper. »' : 'Tess : « Attends. Tu as entendu ? Quand elle s’est couchée. Il y avait des voix. »' : 'Tess : « Elle est sous l’eau. »'); } }],
  jobs: () => [
    { id: 'survey', at: 'winch', time: 3, label: 'Peser l’épave au treuil', when: s => !s.sortie.parts.winch.destroyed, say: 'Tess : « Quatorze tonnes, et la marée qui monte dedans. Le câble en tient neuf. Il faudra laisser quelque chose. Et il y a un poids qui bouge. »' },
    { id: 'listen', at: 'wreck', dx: -110, time: 3, needs: ['survey'], label: 'Couper les moteurs et écouter la coque', when: s => !sunk(s), say: 'Tess : « Trois coups. Pause. Trois coups. Ce n’est pas la tôle. Il y a des gens dans la cale. »' },
    { id: 'bargain', at: 'wreck', dx: 20, time: 3, needs: ['listen'], label: 'Dire à Vann ce qu’il y a dans la cale', when: s => !s.decision.resolved, done: (s, api) => api.flag('deal'), say: 'Vann : « … Tu aurais pu me le dire après. Non. Bon. Mets une bouée sur le moteur, si tu le lâches. Je repasserai à la basse mer. »' },
    { id: 'decision', at: 'winch', dx: -70, needs: ['survey'], decision: true, label: s => sunk(s) ? 'Dire ce qu’on voulait en faire' : 'Décider de ce qu’on lâche' },
    { id: 'tow', at: 'winch', dx: 40, time: 5, label: 'Haler le moteur jusqu’au quai', when: s => choiceOf(s) === 'obey' && !s.sortie.parts.engine.destroyed && !s.sortie.parts.winch.destroyed, done: (s, api) => api.move('engine', 3260), say: 'Vann : « Doucement avec les culasses. Doucement ! C’est ma retraite. »' },
    { id: 'hatch', at: 'wreck', time: 5, needs: ['listen'], label: 'Ouvrir le panneau de cale', when: s => s.decision.resolved && !sunk(s) && !flagged(s, 'cut') && below(s).length > 0, done(s, api) { for (const h of HIDDEN) api.free(h.id); }, say: 'Ana Ferrol : « On n’a rien pris ! On voulait juste traverser. L’eau, l’eau est à la deuxième marche. »' },
    ...HIDDEN.map(h => ({ id: `lift-${h.id}`, at: h.id, time: 3, label: `Hisser ${h.name}`, needs: ['hatch'], when: s => s.sortie.people[h.id].state === 'here' && !s.sortie.people[h.id].destroyed && !sunk(s) && !flagged(s, 'cut') })),
    { id: 'cut', at: 'winch', dx: -30, time: 4, label: 'Trancher les berceaux du moteur', when: s => choiceOf(s) === 'defy' && !sunk(s), done(s, api) { api.flag('cut'); for (const h of HIDDEN) api.free(h.id); }, say: s => knows(s) ? 'Tess : « Le moteur coule, la coque remonte. Panneau à l’air ! Sortez, sortez tous ! »' : 'Tess : « La coque remonte. Et… il y a une main. Il y a une main au hublot. »' },
    { id: 'mark', at: 'engine', time: 3, needs: ['cut'], label: 'Mouiller une bouée sur le moteur', say: s => flagged(s, 'deal') ? 'Vann : « Je la vois. Trois brasses. Je l’aurai mardi. »' : 'Vann : « C’est quoi, cette bouée ? C’est mon moteur, cette bouée ? »' },
    { id: 'report', at: 'quay', dx: -70, time: 3, label: 'Régler Vann', when: s => s.decision.resolved && !waiting(s).length && (sunk(s) || flagged(s, 'cut') || done(s, 'hatch') && !below(s).length)
        && (choiceOf(s) === 'defy' || s.sortie.parts.engine.destroyed || s.sortie.parts.engine.arrivedAt !== null || !done(s, 'tow') && sunk(s)),
      say: s => { const f = s.campaign; return f.hiddenSaved === 5 ? f.engineState === 'lost' ? 'Vann : « Cinq personnes et pas de moteur. Je ne sais pas comment on facture ça. Je ne facture pas. »' : 'Vann : « Cinq personnes, et mon moteur. Ne le répète pas, j’ai une réputation. »' : f.engineState === 'delivered' ? 'Vann : « Beau moteur. » Il ne le regarde pas.' : 'Vann : « Rentre chez toi, Vey. »'; } },
  ],
  tick(s, dt, api) { for (const h of waiting(s)) if (Math.abs(s.player.x - s.sortie.people[h.id].x) > 230) api.walk(h.id, 1240); }, // They wait for the feet to move away.
  onLost(s, part, api) { if (part.id === 'engine') api.radio('Vann : « Ma part ! C’était ma part ! »'); if (part.id === 'winch' && !s.decision.resolved) api.fail('Le treuil est perdu. L’épave part avec la marée.'); },
  facts: s => { const e = s.sortie.parts.engine, p = HIDDEN.map(h => s.sortie.people[h.id]); return { hiddenHeard: knows(s), hiddenSaved: p.filter(x => x.state === 'safe').length, hiddenLost: p.filter(x => x.destroyed).length, engineState: e.destroyed ? 'lost' : e.arrivedAt !== null ? 'delivered' : done(s, 'mark') ? 'marked' : flagged(s, 'cut') || sunk(s) ? 'lost' : 'aboard', vannTold: flagged(s, 'deal') }; },
  objectives: s => { const f = s.campaign; return [['survey', 'Peser l’épave', done(s, 'survey')], ['choice', 'Décider de ce qu’on lâche', s.decision.resolved], ['settle', 'Sortir ce qui peut l’être', f.reportTransmitted || f.hiddenSaved === 5 || f.engineState === 'delivered'], ['report', 'Régler Vann', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`MOTEUR : ${{ aboard: 'DANS L’ÉPAVE', delivered: 'À QUAI', marked: 'MOUILLÉ SOUS BOUÉE', lost: 'PERDU' }[f.engineState]}`, knows(s) || done(s, 'cut') ? `CALE : ${f.hiddenSaved} / 5 SORTIS` : 'CALE : POIDS INEXPLIQUÉ', f.vannTold ? 'VANN SAIT' : 'VANN NE SAIT PAS']; },
  decisionBody: s => knows(s) ? 'Le câble ne tient pas les deux. Haler le moteur laisse la coque pleine : il faudra ouvrir la cale et sortir cinq personnes une à une avant la marée. Larguer le moteur la fait remonter tout de suite, avec tout le monde, et sans la part de Vann.' : 'Le câble ne tient pas tout. Le moteur ou la coque. Quelque chose bouge dans la cale, et vous n’avez pas cherché quoi.',
  check(s, need) { need(!flagged(s, 'deal') || done(s, 'bargain'), 'marché sans parole'); need(s.sortie.flags.cut === s.sortie.jobs.cut.completedAt, 'moteur largué sans coupe'); need(s.sortie.parts.engine.departedAt === null || done(s, 'tow'), 'moteur halé sans treuil'); },
  crew: f => ({ tess: f.hiddenLost ? 'Tess : « J’ai dit que quelque chose bougeait. Je l’ai dit. »' : 'Tess : « Quatorze tonnes. J’ai pesé des gens. Je n’avais jamais pesé des gens. »', sami: f.hiddenSaved ? `Sami : « ${plural(f.hiddenSaved, 'passager')} sans billet. Vann a dit : tarif enfant. Pour tous. »` : 'Sami : « Le registre du passeur a une page collée. Il ne veut pas que je la décolle. »', ilan: 'Ilan : « La Sainte-Patience. Rayée. »' }),
  outcomeText: f => `${f.hiddenSaved} passager${f.hiddenSaved > 1 ? 's sortis' : ' sorti'} de la cale${f.hiddenLost ? `, ${f.hiddenLost} noyé${f.hiddenLost > 1 ? 's' : ''}` : ''}. ${{ delivered: 'Le moteur est à quai.', marked: 'Le moteur attend sous une bouée.', lost: 'Le moteur est perdu.', aboard: '' }[f.engineState]}`,
  rows: f => [['PASSAGERS SORTIS', `${f.hiddenSaved} / 5`], ['MOTEUR', { delivered: 'Livré', marked: 'Sous bouée', lost: 'Perdu', aboard: 'Dans l’épave' }[f.engineState]], ['VANN', f.vannTold ? 'Prévenu' : 'Non prévenu']],
  archiveTitle: 'La part du capitaine', archiveState: r => `${r.hiddenSaved} sortis`, peopleCaption: 'La cale de la Sainte-Patience',
  story: r => [r.hiddenLost === 5 && !r.hiddenHeard ? 'Personne ne les avait signalés. Vann l’a répété trois fois : personne ne les avait signalés.' : r.hiddenSaved === 5 ? 'Vann a rayé une ligne de son tarif. Il ne dit pas laquelle.' : 'Le vieux Marek comptait les autres à voix haute. Il a compté jusqu’au bout.'],
  consequences: f => ({ suspicion: 0, parts: { delivered: 3, marked: 2, lost: 0, aboard: 0 }[f.engineState], trust: { tess: f.hiddenLost ? -3 : 3, sami: f.hiddenSaved === 5 ? 3 : -f.hiddenLost } }),
});
