/** CT08 — « La machine du père ». Stop six legs without breaking what makes them walk. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const machine = s => s.sortie.parts.machine, halted = s => machine(s).arrivedAt !== null || flagged(s, 'held'), engine = s => machine(s).destroyed ? 0 : Math.round(machine(s).hp / machine(s).maxHp * 100);

export const CT08_RULES = contract({
  id: 'CT08', after: 'MI15', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ schemas: completed.MI15?.pt04Copied === true }),
  unlocked: 'Lio Dask reconnaît une machine au bruit. Celle-là, elle l’a entendue toute son enfance.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Machine confiée à Lio et à Tess' : 'Machine rendue à la fonderie',
  opening: ({ campaign: { context } }) => `Lio Dask : « Deuxième genou à droite, ça claque. C’est lui. Mon père a mis onze ans à la payer. ${context.schemas ? 'Tess dit que vous savez lire un schéma. Alors vous savez où est le moteur. Ne tirez pas dedans.' : 'Ils l’ont prise en une heure. Ne tirez pas dans le moteur.'} S’il vous plaît. »`,
  parts: [
    { id: 'machine', x: 2900, w: 190, h: 170, hp: 760, art: 'motion', motion: 'wk12', drawW: 420, job: 'none', label: 'MARCHEUR DE LEVAGE DASK', speed: 30, moving: s => !flagged(s, 'held') },
    { id: 'stop-1', x: 2340, w: 84, h: 40, hp: 200, wall: true, art: 'wedge', job: 'wedge-1', label: 'CALE DE ROUTE' }, { id: 'stop-2', x: 1960, w: 84, h: 40, hp: 200, wall: true, art: 'wedge', job: 'wedge-2', label: 'CALE DE SECOURS' },
    painted('smelter', 1240, 150, 190, 900, ['foundry-sites/cranes/idle'], 'QUAI DE FONTE', 'none', { drawH: 210 }),
  ],
  people: () => [{ id: 'lio', name: 'Lio Dask, apprentie mécanicienne', x: 860, slots: 1, state: 'here' }, { id: 'dorn', name: 'Dorn Vell, ancien associé', x: 2560, slots: 1, state: 'held' }],
  flags: ['held', 'open'],
  defended: s => alertReady(s, 'recovery') && !s.sortie.alerts.recovery.clearedAt ? ['machine'] : [],
  alerts: [{ id: 'recovery', delay: 4, units: [['rocket', 3340], ['rifle', 3220], ['rifle', 3460], ['buggy', 3560]], when: s => flagged(s, 'held'), reason: 'halt', warning: 'Sami : « La fonderie préfère la casser que la perdre. Ils arrivent derrière elle, et ils tirent sur le moteur. »', arrival: 'Récupérateur : « Matériel immobilisé, matériel réformé ! Feu sur le bloc ! »', cleared: 'Les récupérateurs ne tirent plus.' }],
  jobs: () => [
    { id: 'talk', at: 'lio', time: 3, label: 'Demander comment on l’arrête', when: s => !s.sortie.people.lio.destroyed, say: 'Lio : « Pas les genoux, elle tombe sur le moteur. Des cales. Elle déteste les cales. Mon père la garait comme ça, contre une cale, en l’engueulant. »' },
    ...[2340, 1960].map((x, i) => ({ id: `wedge-${i + 1}`, at: `stop-${i + 1}`, time: 4, label: i ? 'Poser la cale de secours' : 'Poser la cale de route', when: s => !flagged(s, 'held') && !s.sortie.parts[`stop-${i + 1}`].destroyed && machine(s).x > x + 130 && !machine(s).destroyed, say: i ? 'Tess : « Deuxième cale. Si elle passe celle-là, il n’y a plus que le four. »' : 'Tess : « Cale en place. Recule-toi, elle ne freine pas. »' })),
    { id: 'hail', at: 'machine', dx: -20, time: 3, label: 'Parler au conducteur', when: s => flagged(s, 'held') && !machine(s).destroyed, done(s, api) { api.free('dorn'); api.flag('open'); }, say: 'Dorn Vell : « Je la leur ai vendue, oui. J’avais des dettes. Son père avait des dettes aussi. Ils les ont additionnées. Je descends. Ne la regardez pas comme ça, je descends. »' },
    { id: 'lock', at: 'machine', dx: 60, time: 6, needs: ['hail'], label: 'Couper et verrouiller le bloc moteur', when: s => !machine(s).destroyed, say: s => `Tess : « Bloc verrouillé. ${engine(s) > 70 ? 'Il est beau. Il est vraiment beau, ce moteur.' : 'Il a pris des coups. Il a déjà dû en prendre.'} »` },
    { id: 'decision', at: 'machine', dx: 0, needs: ['lock'], decision: true, label: 'Décider à qui elle va', when: s => !machine(s).destroyed },
    { id: 'wreck', at: 'smelter', dx: 60, decision: true, label: 'Constater la perte', when: s => machine(s).destroyed },
    { id: 'give', at: 'machine', dx: 80, time: 5, label: s => choiceOf(s) === 'defy' ? 'Atteler la machine pour le convoi' : 'Poser les scellés de la fonderie', when: s => s.decision.resolved && !machine(s).destroyed, say: s => choiceOf(s) === 'defy' ? 'Lio : « Tess dit : une nacelle, ici. Des brancards, là. Mon père dirait que c’est idiot. Il aiderait. »' : 'Lio : « Vous l’avez arrêtée sans l’abîmer. Pour eux. C’est bien. C’est du bon travail. »' },
    { id: 'report', at: 3180, time: 3, label: 'Rédiger la fiche de la machine', when: s => done(s, 'give') || s.decision.resolved && machine(s).destroyed, say: 'Sami : « Propriétaire. Il y a une case “propriétaire”. J’écris lequel ? »' },
  ],
  tick(s, dt, api) {
    if (machine(s).departedAt === null && s.player.x > 1500) { api.move('machine', 1360); api.radio('Tess : « La voilà. Six pattes, aucun frein. Elle marche droit sur le quai de fonte. »'); }
    if (machine(s).destroyed || flagged(s, 'held')) return;
    for (const [i, x] of [2340, 1960].entries()) if (done(s, `wedge-${i + 1}`) && machine(s).x <= x + 120 && machine(s).x > x + 60) { api.flag('held'); api.radio('Tess : « Elle bute ! Elle s’arrête. Écoute-la râler. »'); break; }
  },
  onArrival(s, part, api) { if (part.id === 'machine') { api.wreck('machine'); api.radio('Lio : « Le quai. Elle est tombée dans… Papa va… Non. Rien. Rien. »'); } },
  onLost(s, part, api) { if (part.id === 'machine' && part.arrivedAt === null) api.radio('Lio : « Le moteur. J’avais dit pas le moteur. »'); },
  facts: s => ({ machineSaved: !machine(s).destroyed && flagged(s, 'held'), engineState: engine(s), rescueKit: done(s, 'give') && choiceOf(s) === 'defy', returnedToFoundry: done(s, 'give') && choiceOf(s) === 'obey', driverOut: !s.sortie.people.dorn.destroyed && flagged(s, 'open') }),
  objectives: s => { const f = s.campaign, gone = machine(s).destroyed; return [['stop', 'Arrêter la machine contre une cale', flagged(s, 'held') || gone], ['lock', 'Verrouiller le bloc moteur', done(s, 'lock') || gone], ['choice', 'Décider à qui elle va', s.decision.resolved], ['report', 'Rédiger la fiche', f.reportTransmitted]]; },
  lines: s => [machine(s).destroyed ? 'MACHINE PERDUE' : `BLOC MOTEUR ${engine(s)} %`, machine(s).destroyed ? '' : flagged(s, 'held') ? 'IMMOBILISÉE' : `QUAI DE FONTE À ${Math.max(0, Math.round((machine(s).x - 1360) / 10))} m`, flagged(s, 'open') ? 'CONDUCTEUR DESCENDU' : 'CONDUCTEUR À BORD'].filter(Boolean),
  decisionBody: s => machine(s).destroyed ? 'Il ne reste rien à attribuer. Il reste à écrire à qui elle était.' : `Le bloc est à ${engine(s)} %. La fonderie a un acte de vente, signé par un homme qui n’était pas seul propriétaire. Tess a déjà mesuré la place des brancards. Lio ne demande rien. Elle a posé la main sur le genou droit.`,
  check(s, need) { need(!flagged(s, 'held') || done(s, 'wedge-1') || done(s, 'wedge-2'), 'machine arrêtée sans cale'); need(s.sortie.flags.open === s.sortie.jobs.hail.completedAt, 'cabine ouverte sans parole'); },
  crew: f => ({ tess: f.rescueKit ? 'Tess : « Lio règle au bruit. Moi j’ai trois instruments et elle a raison à chaque fois. »' : f.returnedToFoundry ? 'Tess : « Je l’ai entendue repartir. Deuxième genou à droite. »' : 'Tess : « J’ai gardé un boulon. Lio aussi. »', sami: f.rescueKit ? 'Sami : « Case “propriétaire” : Dask. Case “usage” : brancards. »' : 'Sami : « Case “propriétaire”. J’ai mis la date et rien d’autre. »', ilan: 'Ilan : « Six appuis, neuf tonnes par appui. Je note les ponts qu’elle pourrait prendre. »' }),
  outcomeText: f => f.machineSaved ? `La machine est arrêtée, bloc moteur à ${f.engineState} %. ${f.rescueKit ? 'Elle portera des brancards.' : f.returnedToFoundry ? 'Elle retourne à la fonderie.' : ''}` : 'La machine est perdue.',
  rows: f => [['BLOC MOTEUR', f.machineSaved ? `${f.engineState} %` : 'Perdu'], ['MACHINE', f.rescueKit ? 'Convertie au secours' : f.returnedToFoundry ? 'Rendue à la fonderie' : 'Détruite'], ['CONDUCTEUR', f.driverOut ? 'Descendu' : 'Disparu avec elle']],
  archiveTitle: 'La machine du père', archiveState: r => r.rescueKit ? 'Secours' : r.returnedToFoundry ? 'Fonderie' : 'Perdue', peopleCaption: 'Autour de la machine', situations: { here: 'Sur la route', held: 'Resté dans la cabine' },
  story: r => [r.rescueKit ? 'Lio lui crie dessus pour la garer. Tess prétend que ça ne sert à rien. Tess crie aussi, maintenant.' : r.returnedToFoundry ? 'La fonderie l’a repeinte. Le genou claque toujours.' : 'Au quai de fonte, la coulée du soir pesait neuf tonnes de plus que prévu.'],
  consequences: f => ({ suspicion: f.rescueKit ? 3 : 0, parts: f.rescueKit ? f.engineState > 60 ? 4 : 2 : f.returnedToFoundry ? 2 : 0, trust: { tess: f.rescueKit ? 4 : f.returnedToFoundry ? -3 : 0, sami: f.rescueKit ? 1 : 0 } }),
});
