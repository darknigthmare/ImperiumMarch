/** MI20 — « Celle qui tient encore ». A duel that can stop, and a room that records what people admit. */
import { done, flagged, alertReady, alertCleared, choiceOf } from './engine.mjs';
import { mission, painted, plural } from './kit.mjs';

const CAPTIVES = [{ id: 'sund', name: 'Aksel Sund, météorologue', x: 2300 }, { id: 'reeve', name: 'Tomas Reeve, chauffeur', x: 2350 }, { id: 'ilves', name: 'Raisa Ilves, institutrice', x: 2400 }, { id: 'noor', name: 'Nadim Noor, seize ans', x: 2450 }];
const WOUNDED = [{ id: 'hurt-1', name: 'Servant Oke, équipage de Renn', x: 4040, slots: 2 }, { id: 'hurt-2', name: 'Caporale Dahl, équipage de Renn', x: 4180, slots: 2 }];
const person = (s, id) => s.sortie.people[id];
const edda = s => s.enemies.find(e => e.type === 'boss');
const truce = s => done(s, 'hail') && WOUNDED.some(w => done(s, `treat-${w.id}`));
const free = s => CAPTIVES.filter(p => person(s, p.id).state === 'safe');
const walking = s => CAPTIVES.some(p => person(s, p.id).state === 'walking' && !person(s, p.id).destroyed);

export const MI20_RULES = mission({
  id: 'MI20',
  context: ({ completed = {} } = {}) => { const left = completed.MI16?.defected ? completed.MI16.proofsArrived : []; return { proofs: [...left, ...(completed.MI18?.pt05Acquired ? ['pt05'] : [])], evacuated: completed.MI19?.evacuated ?? 0 }; },
  locked: 'Refermez le compte du convoi avant de quitter la banquise.',
  unlocked: 'La Cohorte encercle la station. La sergente Edda Renn tient la sortie, avec deux blessés qu’elle ne laissera pas.',
  decisionLabel: f => f.chamber === 'opened' ? 'Chambre ouverte' : f.chamber === 'sealed' ? 'Chambre scellée' : f.choiceMade === 'defy' ? 'Ouverture décidée, chambre restée close' : 'Chambre laissée close',
  opening: ({ campaign: { context } }) => context.proofs.length ? `Sami : « ${plural(context.proofs.length, 'pièce')} dans la soute. Renn lit. Elle ne croit personne, mais elle lit. »` : 'Sami : « On n’a rien à lui montrer. Il faudra passer autrement. »',
  halls: [{ from: 1500, to: 3500, sign: 'STATION FISSURÉE' }],
  parts: [
    { id: 'recorder', x: 1880, w: 92, h: 90, hp: 220, wall: true, art: 'desk', job: 'tape', label: 'ENREGISTREUR DE CONFIRMATIONS' },
    painted('chamber', 2380, 210, 176, 700, ['mi20-1', 'mi20-2', 'mi20-3'], 'CHAMBRE DE VÉRITÉ', 'open'),
    painted('covers', 2860, 100, 62, 200, ['rack'], 'COUVERTURES THERMIQUES', 'covers', { takeAway: true }),
    painted('mast', 3340, 120, 112, 260, ['mi18-antenne-3'], 'LIAISON OPTIQUE', 'hail'),
    painted('sled', 5080, 170, 88, 420, ['mi17-traineau-3'], 'TRAÎNEAU DE SORTIE', 'none'),
  ],
  people: () => [...CAPTIVES, ...WOUNDED.map(w => ({ ...w, state: 'here', crew: true }))],
  flags: ['collapse'],
  alerts: [{ id: 'edda', delay: 6, units: [['boss', 4620, null, 'EDDA RENN']], when: s => s.player.x > 1650, reason: 'station', warning: 'Edda : « Vey. Je vous dois une chose, au major j’en dois quatre. Coupez votre moteur. »', arrival: 'Edda : « Deux des miens sont par terre devant moi. Je ne bouge pas. Vous non plus. »', cleared: 'Le marcheur de Renn est à genoux.' }],
  clocks: [{ id: 'crack', label: 'FISSURE SOUS LA STATION', duration: 260, start: s => alertReady(s, 'edda'), stop: s => done(s, 'report'), expire(s, api) { api.flag('collapse'); for (const p of CAPTIVES) if (person(s, p.id).state === 'held') api.lose(p.id); api.wreck('chamber'); api.wreck('recorder'); api.limp(15); api.radio('Tess : « Le niveau bas est parti. Tout le niveau bas. »'); } }],
  stoodDown: (s, id) => id === 'edda' && truce(s),
  jobs: context => [
    { id: 'listen', at: 'recorder', dx: -40, time: 4, label: 'Écouter ce que la chambre enregistre', say: 'Voix enregistrée : « Je confirme. » — « Plus lentement. » — « Je confirme. » Sami : « On ne leur demande pas ce qu’ils savent. On leur demande de le dire comme il faut. »' },
    { id: 'tape', at: 'recorder', dx: 44, time: 5, needs: ['listen'], label: 'Retirer la bande des confirmations', when: s => !s.sortie.parts.recorder.destroyed && choiceOf(s) !== 'obey', say: 'Raisa, derrière la porte : « Ne la passez à personne. Même pour nous défendre. »' },
    { id: 'covers', at: 'covers', time: 3, label: 'Prendre les couvertures thermiques', when: s => !s.sortie.parts.covers.destroyed, say: 'Kella : « Une par personne. Sur la glace, sans ça, ils ont quinze secondes. »' },
    { id: 'decision', at: 'chamber', dx: 80, decision: true, needs: ['listen'], label: 'Décider pour la chambre' },
    { id: 'open', at: 'chamber', time: 6, label: 'Ouvrir la chambre et faire sortir quatre personnes', when: s => choiceOf(s) === 'defy' && !flagged(s, 'collapse'), done(s, api) { for (const p of CAPTIVES) { api.free(p.id); api.walk(p.id, 5160); } }, say: 'Nadim : « Est-ce qu’il faut dire quelque chose en sortant ? »' },
    { id: 'seal', at: 'chamber', time: 4, label: 'Sceller la chambre et laisser la bande en place', when: s => choiceOf(s) === 'obey' && !flagged(s, 'collapse'), say: 'Raisa : « Vous fermez ? » Puis plus rien, la porte est épaisse.' },
    { id: 'hail', at: 'mast', time: 4, label: 'Envoyer les pièces à Renn', when: s => context.proofs.length > 0 && alertReady(s, 'edda') && !edda(s)?.dead, say: 'Edda : « Je lis. Ça ne veut pas dire que je vous crois. Mes blessés gèlent pendant que je lis. »' },
    ...WOUNDED.map(w => ({ id: `treat-${w.id}`, at: w.id, time: 4, label: `Couvrir et panser · ${w.name.split(',')[0]}`, when: s => !person(s, w.id).destroyed, say: w.id === 'hurt-1' ? 'Oke : « C’est vous qu’on devait arrêter. Serrez plus fort. »' : 'Dahl : « Elle ne vous dira pas merci. Elle comptera. »' })),
    { id: 'capture', at: s => edda(s)?.x ?? 0, time: 5, label: 'Sortir Edda Renn de son marcheur', when: s => edda(s)?.dead === true, say: 'Edda : « Vous auriez pu tirer dans la cabine. Je le note. Je note tout. »' },
    { id: 'report', at: 'sled', time: 3, label: 'Compter ceux qui sortent', when: s => (s.decision.resolved ? done(s, 'open') || done(s, 'seal') || flagged(s, 'collapse') : false) && !walking(s), say: s => truce(s) ? 'Edda : « Passez. La prochaine fois, je tirerai la première. Dites à vos gens de ne pas traîner sur ma glace. »' : 'Jun : « Ils referment derrière nous. On n’a plus de marge. »' },
  ],
  tick(s, dt, api) { // Beyond the shelter of the station, uncovered people lose what they have left.
    if (!done(s, 'covers')) for (const p of CAPTIVES) if (person(s, p.id).state === 'walking' && person(s, p.id).x > 3500) api.hurt(p.id, dt * 5.2);
  },
  failure: () => 'walker-lost',
  facts: s => { const e = edda(s), out = free(s), dead = CAPTIVES.filter(p => person(s, p.id).destroyed); return { captivesFreed: out.map(p => p.id), captivesLost: dead.map(p => p.id), captivesLeft: CAPTIVES.filter(p => person(s, p.id).state === 'held' && !person(s, p.id).destroyed).map(p => p.id), chamber: done(s, 'open') ? 'opened' : done(s, 'seal') ? 'sealed' : flagged(s, 'collapse') ? 'collapsed' : 'closed',
    tapeTaken: done(s, 'tape'), coversTaken: done(s, 'covers'), proofsShown: done(s, 'hail') ? s.campaign.context.proofs.length : 0, woundedTreated: WOUNDED.filter(w => done(s, `treat-${w.id}`)).length, woundedLost: WOUNDED.filter(w => person(s, w.id).destroyed).length,
    edda: truce(s) ? 'passage' : e?.dead ? done(s, 'capture') ? 'prisoner' : 'missing' : alertReady(s, 'edda') ? 'enemy' : 'unmet', eddaWalkerDown: alertCleared(s, 'edda'), stationCollapsed: flagged(s, 'collapse') }; },
  objectives: s => { const f = s.campaign; return [['listen', 'Écouter la chambre', done(s, 'listen')], ['chamber', 'Décider pour la chambre, puis agir', s.decision.resolved && f.chamber !== 'closed'], ['edda', 'Passer Edda Renn', ['passage', 'prisoner', 'missing'].includes(f.edda) || f.reportTransmitted], ['report', 'Compter ceux qui sortent', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`CHAMBRE : ${{ closed: 'CLOSE', opened: `OUVERTE · ${f.captivesFreed.length} DEHORS`, sealed: 'SCELLÉE', collapsed: 'EFFONDRÉE' }[f.chamber]}${f.captivesLost.length ? ` · ${f.captivesLost.length} MORTS` : ''}`,
    `EDDA RENN : ${{ unmet: 'NON VUE', enemy: done(s, 'hail') ? 'ELLE LIT · SES BLESSÉS ATTENDENT' : 'ELLE TIENT LA SORTIE', passage: 'FEU SUSPENDU', prisoner: 'PRISONNIÈRE', missing: 'MARCHEUR AU SOL' }[f.edda]}`, `${f.woundedTreated} / 2 BLESSÉS PANSÉS${f.coversTaken ? ' · COUVERTURES PRISES' : ''}`]; },
  decisionBody: s => flagged(s, 'collapse') ? 'Le niveau bas s’est effondré avec quatre personnes. Il reste à dire, au rapport, ce que vous aviez décidé pour elles.' : `Quatre personnes sont derrière la porte. La bande contient leurs confirmations, dites « comme il faut ». Ouvrir les met sur la glace, face au canon de Renn ; ${done(s, 'covers') ? 'les couvertures sont prêtes' : 'sans couvertures, elles ne tiendront pas quinze secondes'}. Sceller les laisse au chaud, laisse la bande en place, et la fissure avance.`,
  check(s, need) {
    const scene = s.sortie; for (const p of CAPTIVES) need(scene.people[p.id].freedAt === scene.jobs.open.completedAt && scene.people[p.id].departedAt === scene.jobs.open.completedAt || scene.people[p.id].destroyed && scene.jobs.open.completedAt === null, 'sortie sans ouverture');
    need(scene.flags.collapse === scene.clocks.crack.expiredAt, 'effondrement sans fissure');
  },
  crew: f => ({ tess: f.eddaWalkerDown ? 'Tess : « J’ai récupéré deux vérins sur elle. Ils sont mieux entretenus que les nôtres. »' : 'Tess : « Elle a visé les jambes. Toujours les jambes. Elle voulait qu’on s’arrête, pas qu’on brûle. »',
    sami: f.tapeTaken ? 'Sami : « J’ai la bande. Je ne l’ai pas écoutée jusqu’au bout, et je ne le ferai pas. »' : f.chamber === 'sealed' ? 'Sami : « Leurs voix sont toujours là-dedans, bien rangées. Prêtes à servir. »' : 'Sami : « La bande est restée. Quelqu’un la passera. »',
    ilan: f.edda === 'passage' ? 'Ilan : « Elle nous a tourné le dos pour porter Oke. C’est la première fois qu’on me fait confiance comme ça. »' : f.captivesFreed.length ? 'Ilan : « Le gamin a demandé s’il fallait dire quelque chose. »' : 'Ilan : « Personne n’a frappé à la porte. J’ai attendu qu’ils frappent. »' }),
  order: { status: 'Station fissurée de Sereis. Encerclement en cours.', description: 'Une chambre du niveau bas enregistre des confirmations : quatre personnes y sont encore. Dehors, la sergente Edda Renn bloque la sortie devant ses deux blessés. La glace se fend sous la station.', task: 'Écouter, décider pour la chambre, puis passer Renn : la convaincre, la vaincre, ou forcer.', caution: 'Renn suspend le feu si elle a lu des pièces et si l’un de ses blessés est pansé. La station tient quatre minutes vingt.' },
  briefing: campaign => { const n = MI20_RULES.context(campaign).proofs.length; return n ? `${plural(n, 'pièce')} à lui montrer dans la soute.` : 'La soute ne contient aucune pièce à lui montrer.'; },
  outcomeText: f => `${{ passage: 'Renn a suspendu le feu et laissé passer.', prisoner: 'Renn est prisonnière.', missing: 'Renn a disparu, son marcheur au sol.', enemy: 'Renn tient toujours la glace.', unmet: 'Renn n’a pas été vue.' }[f.edda]} ${{ opened: `${plural(f.captivesFreed.length, 'personne')} sur quatre sorties de la chambre.`, sealed: 'La chambre est scellée, quatre personnes dedans.', collapsed: 'La chambre s’est effondrée avec quatre personnes.', closed: 'La chambre est restée close.' }[f.chamber]}`,
  rows: f => [['EDDA RENN', { passage: 'Passage négocié', prisoner: 'Prisonnière', missing: 'Disparue', enemy: 'Ennemie', unmet: 'Non vue' }[f.edda]], ['CHAMBRE', { opened: 'Ouverte', sealed: 'Scellée', collapsed: 'Effondrée', closed: 'Close' }[f.chamber]], ['SORTIS', `${f.captivesFreed.length} / 4`], ['BLESSÉS PANSÉS', `${f.woundedTreated} / 2`], ['BANDE DES CONFIRMATIONS', f.tapeTaken ? 'Retirée, non diffusée' : 'Restée en place'], ['MORTS', String(f.peopleLost)]],
  archiveTitle: 'La chambre de vérité', archiveState: f => ({ passage: 'Passage négocié', prisoner: 'Renn prisonnière', missing: 'Renn disparue', enemy: 'Renn ennemie', unmet: 'Renn non vue' })[f.edda], peopleCaption: 'Derrière la porte', situations: { held: 'Laissé dans la chambre', safe: 'Sorti de la station' },
  story: r => ['Consigne affichée au-dessus du microphone : « Parlez après le signal. Une seule phrase. Reprenez si la voix tremble. »', r.tapeTaken ? 'La bande a été retirée à la demande de Raisa Ilves. Elle n’a été versée à aucun dossier.' : 'La bande est restée dans l’enregistreur.', r.proofsShown ? `${plural(r.proofsShown, 'pièce')} transmises à la sergente Renn. Accusé de réception : « Lu. »` : 'Aucune pièce n’a été transmise à la sergente Renn.'],
  consequences: f => ({ suspicion: f.edda === 'passage' ? 2 : 10, parts: f.eddaWalkerDown ? 3 : 1, trust: { tess: f.eddaWalkerDown ? 1 : 2, sami: f.tapeTaken ? 4 : -1, ilan: f.edda === 'passage' ? 5 : f.captivesFreed.length ? 3 : -3, jun: f.edda === 'passage' ? 2 : 0 } }),
});
