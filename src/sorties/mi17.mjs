/** MI17 — « Sans balise amie ». Six places on the rack, three plates of ice, one storm. */
import { done, flagged, freeSlots, hasLoad, sortieSlots, choiceOf } from './engine.mjs';
import { mission, painted, plural } from './kit.mjs';

const PLATES = [2300, 2900, 3500], CREST = [2050, 2350, 3700, 4000];
const RATIONS = ['ration-1', 'ration-2', 'ration-3'], FUELS = ['fuel-1', 'fuel-2', 'fuel-3'], CRATES = [...RATIONS, ...FUELS];
const PEOPLE = [
  { id: 'n1184', name: 'Ansel Brod, numéro 1184', x: 4390 }, { id: 'n1190', name: 'Teva Lind, numéro 1190', x: 4460 }, { id: 'n1191', name: 'Irsa Lind, huit ans, sans numéro', x: 4520 },
  { id: 'n1207', name: 'Corin Maas, numéro 1207', x: 4590 }, { id: 'n1215', name: 'Dov Hale, numéro 1215', x: 4660, slots: 2 }, { id: 'n1220', name: 'Sunniva Orr, numéro 1220', x: 4730 },
];
const SAY = {
  n1184: 'Ansel : « 1184. Ah. Vous voulez l’autre. Ansel. »', n1190: 'Teva : « Prenez ma fille d’abord. Non : prenez-nous ensemble, ou je redescends. »', n1191: 'Irsa : « Le monsieur là-bas, il ne dort pas. Il faut lui parler fort. »',
  n1207: 'Corin : « J’ai encore mes gants. Je peux tenir dehors. Demandez aux autres. »', n1215: 'Dov : « Mes pieds sont partis. Posez-moi à plat, je ne gênerai pas. »', n1220: 'Sunniva : « Ils ont compté les places avant le départ. Il en manquait une. Ils sont partis quand même. »',
};
const person = (s, id) => s.sortie.people[id];
const kept = (s, list) => list.filter(id => hasLoad(s, id)).length;
const left = s => PEOPLE.filter(p => person(s, p.id).state === 'here' && !person(s, p.id).destroyed);
const aboard = s => PEOPLE.filter(p => person(s, p.id).state === 'aboard');
const cold = s => s.sortie.clocks.storm.expiredAt !== null;
const over = (s, i) => Math.abs(s.player.x - PLATES[i]) < 190;
/** The cold takes everyone still outside. The windbreak holds two, nearest first. */
function freeze(s, api) {
  const out = left(s).sort((a, b) => Math.abs(person(s, a.id).x - 4800) - Math.abs(person(s, b.id).x - 4800));
  for (const p of out.slice(flagged(s, 'tarp') ? 2 : 0)) api.lose(p.id);
  if (out.length) api.radio(`Sami : « ${plural(Math.max(0, out.length - (flagged(s, 'tarp') ? 2 : 0)), 'balise corporelle éteinte', 'balises corporelles éteintes')} derrière nous. J’ai noté l’heure. »`);
}

export const MI17_RULES = mission({
  id: 'MI17', capacity: 6,
  context: ({ completed = {} } = {}) => ({ defected: completed.MI16?.defected === true, spares: completed.MI16?.defected ? completed.MI16.sparesBoarded : 0 }),
  locked: 'Terminez le départ du quai 4 avant de poser La Veilleuse sur la banquise.',
  unlocked: 'Sereis. Aucune balise ne répond. Un observatoire de la Ligue tient encore, à six kilomètres.',
  decisionLabel: f => f.gavePlaces ? 'Places données aux fuyards' : 'Ravitaillement gardé',
  opening: () => 'Hela : « Je ne me pose pas plus près, la glace ne me porte pas. Vous, elle vous porte. À peu près. Six caisses sur le râtelier : ne les laissez pas tomber, il n’y en a pas d’autres. »',
  parts: [
    painted('station', 900, 190, 122, 400, ['pl05-5'], 'STATION VOISINE · PERSONNE', 'station', { drawH: 122 }),
    ...PLATES.map((x, i) => ({ id: `plate-${i + 1}`, x, w: 380, h: 14, hp: 4000, wall: true, art: 'plate', gauge: `strain-${i + 1}`, label: `PLAQUE ${i + 1}` })),
    ...PLATES.map((x, i) => painted(`probe-${i + 1}`, x - 250, 70, 84, 160, ['mi17-sonde-1', 'mi17-sonde-2', 'mi17-sonde-3'], `SONDE ${i + 1}`)),
    painted('sledge', 4240, 150, 80, 300, s => [aboardLook(s)], 'TRAÎNEAU DE LA COLONNE', 'none'),
    painted('observatory', 5660, 230, 232, 900, ['pl05-6'], 'OBSERVATOIRE D’OVE SARN', 'none'),
  ],
  people: () => [...PEOPLE.map(p => ({ ...p, state: 'here' })), { id: 'ove', name: 'Ove Sarn', x: 5520, slots: 0, state: 'here', crew: true }],
  loads: CRATES.map(id => ({ id, slots: 1, carried: true })),
  flags: ['crest', 'tarp'],
  gauges: Object.fromEntries(PLATES.map((_, i) => [`strain-${i + 1}`, { start: 0, min: 0, max: 100 }])),
  surface: (s, x) => {
    const [a, b, c, d] = CREST, k = !flagged(s, 'crest') || x <= a || x >= d ? 0 : x < b ? (x - a) / (b - a) : x > c ? (d - x) / (d - c) : 1;
    const broken = PLATES.some((at, i) => s.sortie.parts[`plate-${i + 1}`].destroyed && Math.abs(x - at) < 190);
    return { rise: 92 * k * k * (3 - 2 * k), traction: broken ? .5 : cold(s) ? .72 : 1 };
  },
  alerts: [
    { id: 'patrol', delay: 5, units: [['drone', 3350], ['sniper', 4060], ['drone', 3700]], when: s => flagged(s, 'crest') && s.player.x > 1800, reason: 'crest',
      warning: 'Jun : « Vous êtes sur la ligne de crête. Quelqu’un vient de le dire dans un micro. »', arrival: 'Jun : « Deux drones et un tireur, à l’est. Ils vous attendent en haut. »', cleared: 'Crête dégagée.' },
    { id: 'squad', delay: 9, units: [['buggy', 3100, 'squad', 'CAMION DE RECLASSEMENT'], ['rifle', 3240], ['rifle', 3000]], when: s => aboard(s).length > 0 || done(s, 'tarp'), reason: 'column',
      warning: 'Haut-parleur : « Charges 1184 à 1220. Restez groupées. Le camion revient vous chercher. »', arrival: 'Sami : « Ils reviennent par l’ouest avec un camion vide. Ils savent combien il en manque. »', cleared: 'Le camion ne repartira pas.' },
  ],
  clocks: [{ id: 'storm', label: 'TEMPÊTE', duration: 330, start: s => s.player.x > 460, stop: s => done(s, 'report'), expire(s, api) { api.radio('Jun : « C’est sur nous. Tout ce qui est dehors est en train de geler. »'); freeze(s, api); } }],
  jobs: () => [
    { id: 'station', at: 'station', time: 3, label: 'Lire le registre de la station voisine', say: 'Sami : « "Deux cent douze charges perdues, cause climatique." Signé hier. La tempête, elle, commence maintenant. »' },
    { id: 'crest', at: 1450, time: 3, label: 'Prendre la crête : pas de sondage, vue sur toute la banquise', when: s => s.player.x < 1560 && !done(s, 'probe-1'), done: (s, api) => api.flag('crest'), say: 'Ilan : « On nous verra de loin. Au moins, on ne passera pas au travers. »' },
    ...PLATES.map((x, i) => ({ id: `probe-${i + 1}`, at: `probe-${i + 1}`, time: 4, label: `Sonder la plaque ${i + 1}`, when: s => !flagged(s, 'crest') && !s.sortie.parts[`plate-${i + 1}`].destroyed, say: ['Ilan : « Quarante centimètres à gauche, rien à droite. Marche à gauche. »', 'Ilan : « Elle chante. C’est bon signe. C’est quand elle se tait qu’il faut courir. »', 'Ilan : « Celle-là a déjà porté un camion. Pas longtemps. »'][i] })),
    { id: 'decision', at: 4300, decision: true, label: 'Six personnes, six places prises : décider' },
    ...PEOPLE.map(p => ({ id: `board-${p.id}`, at: p.id, time: p.slots === 2 ? 4 : 1.5, label: `Faire monter ${p.name.split(',')[0]} (${p.slots || 1} place${p.slots ? 's' : ''})`, when: s => choiceOf(s) === 'defy' && person(s, p.id).state === 'here' && !person(s, p.id).destroyed && freeSlots(s) >= (p.slots || 1), done: (s, api) => api.board(p.id), say: SAY[p.id] })),
    ...[[RATIONS, 4120, 'rations'], [FUELS, 4320, 'carburant']].flatMap(([list, x, word]) => list.map((id, i) => ({ id: `drop-${id}`, at: x, time: 1.5, needs: i ? [`drop-${list[i - 1]}`] : [], label: `Laisser une caisse de ${word} (${i + 1} sur 3)`, when: s => choiceOf(s) === 'defy' && hasLoad(s, id), done: (s, api) => api.unload(id) }))),
    { id: 'tarp', at: 4830, time: 3, label: 'Monter un coupe-vent avec une caisse de rations (abrite deux personnes)', when: s => s.decision.resolved && left(s).length > 0 && kept(s, RATIONS) > 0 && !cold(s),
      done(s, api) { api.unload([...RATIONS].reverse().find(id => hasLoad(s, id))); api.flag('tarp'); }, say: 'Tess : « Deux personnes derrière, serrées. Pas trois. J’ai essayé trois. »' },
    { id: 'terms', at: 'observatory', dx: -40, time: 3, needs: [], label: 'Écouter les conditions de la Ligue', when: s => s.decision.resolved, say: 'Ove : « Un lit contre une caisse de carburant pour trois. Mes cahiers partent avant eux si ça brûle. Je vous le dis maintenant, pour que vous ne soyez pas déçus après. »' },
    { id: 'settle', at: 'observatory', dx: -40, time: 4, needs: ['terms'], label: 'Faire entrer ceux qui sont à bord', done(s, api) { for (const p of aboard(s)) api.handOver(p.id); }, say: s => PEOPLE.some(p => person(s, p.id).state === 'handed') ? 'Ove : « Posez vos numéros dans la boîte. Ici, je n’en ai pas l’usage. »' : 'Ove : « Personne ? Vous avez marché six kilomètres pour m’apporter des boîtes. »' },
    { id: 'report', at: 'observatory', dx: 90, time: 3, needs: ['settle'], label: 'Inscrire l’arrivée au cahier d’Ove', done: (s, api) => { if (!cold(s)) freeze(s, api); }, say: 'Ove : « Heure, vent, température, nombre de vivants. Dans cet ordre. »' },
  ],
  tick(s, dt, api) {
    if (flagged(s, 'crest')) return;
    PLATES.forEach((_, i) => {
      const id = `strain-${i + 1}`, plate = s.sortie.parts[`plate-${i + 1}`], weight = sortieSlots(s) - 3;
      if (plate.destroyed || done(s, `probe-${i + 1}`) || !over(s, i) || weight <= 0) return;
      api.gauge(id, s.sortie.gauges[id] + dt * 9 * weight);
      if (s.sortie.gauges[id] >= 100) api.wreck(plate.id);
    });
  },
  onLost(s, item, api) { if (item.id.startsWith('plate-') && over(s, Number(item.id.at(-1)) - 1)) { api.limp(28); api.radio('Tess : « Elle a cédé sous nous ! Les chevilles ont pris. Sors de l’eau avant que ça prenne. »'); } },
  figures: [...RATIONS.map((id, i) => [id, 4085 + i * 34]), ...FUELS.map((id, i) => [id, 4290 + i * 34])].map(([id, x]) => ({ x, sprite: s => s.sortie.jobs[`drop-${id}`].completedAt !== null ? 'crate' : null, h: 24 })).concat({ x: 4850, sprite: s => flagged(s, 'tarp') ? 'crate' : null, h: 34 }),
  facts: s => { const sheltered = PEOPLE.filter(p => person(s, p.id).state === 'handed'), fuel = kept(s, FUELS), dead = PEOPLE.filter(p => person(s, p.id).destroyed); return {
    refugeesTotal: PEOPLE.length, sheltered: sheltered.map(p => p.id), frozenOrKilled: dead.map(p => p.id), leftAlive: left(s).map(p => p.id), underTarp: flagged(s, 'tarp') ? Math.min(2, left(s).length) : 0,
    rationsKept: kept(s, RATIONS), fuelKept: fuel, cratesKept: fuel + kept(s, RATIONS), route: flagged(s, 'crest') ? 'crest' : 'plates', platesProbed: PLATES.filter((_, i) => done(s, `probe-${i + 1}`)).length, platesBroken: PLATES.filter((_, i) => s.sortie.parts[`plate-${i + 1}`].destroyed).length,
    registerRead: done(s, 'station'), gavePlaces: choiceOf(s) === 'defy', leagueOwed: Math.max(0, Math.ceil(sheltered.length / 3) - fuel), stormCaught: cold(s), oveAlive: !person(s, 'ove').destroyed }; },
  objectives: s => { const f = s.campaign; return [['column', 'Franchir la banquise, décider pour la colonne perdue', s.decision.resolved],
    ['shelter', 'Entrer à l’observatoire', done(s, 'settle')], ['report', 'Inscrire l’arrivée', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`${f.rationsKept} CAISSES DE RATIONS · ${f.fuelKept} DE CARBURANT`, `${f.peopleAboard} FUYARDS À BORD · ${f.leftAlive.length} DEHORS · ${f.frozenOrKilled.length} MORTS`,
    f.route === 'crest' ? 'CRÊTE EXPOSÉE' : `${f.platesProbed} / 3 PLAQUES SONDÉES · ${f.platesBroken} ROMPUES`]; },
  decisionBody: s => `Six personnes de la colonne « perdue » attendent derrière leur traîneau. Le râtelier porte ${plural(s.campaign.cratesKept, 'caisse')}. Une personne assise prend une place, Dov Hale en prend deux. Une caisse laissée ne se reprend pas. Ce qui reste dehors gèle quand la tempête arrive, ou quand vous fermez la porte de l’observatoire.`,
  check(s, need) {
    const scene = s.sortie;
    need(scene.flags.crest === scene.jobs.crest.completedAt && scene.flags.tarp === scene.jobs.tarp.completedAt, 'route ou coupe-vent sans travail');
    for (const id of CRATES) need(scene.loads[id].at === 0 && (scene.loads[id].leftAt === scene.jobs[`drop-${id}`].completedAt || RATIONS.includes(id) && scene.loads[id].leftAt === scene.flags.tarp), 'caisse disparue');
    for (const p of PEOPLE) need(scene.people[p.id].boardedAt === scene.jobs[`board-${p.id}`].completedAt && (scene.people[p.id].state !== 'handed' || scene.people[p.id].arrivedAt === scene.jobs.settle.completedAt), 'fuyard monté sans arrêt');
  },
  crew: f => ({ tess: f.platesBroken ? 'Tess : « Les chevilles ont bu. Je les sèche une par une. »' : `Tess : « ${plural(f.cratesKept, 'caisse')} sur le râtelier. J’en avais attaché six. »`,
    sami: f.sheltered.length ? `Sami : « ${plural(f.sheltered.length, 'nom')} en échange de ${plural(6 - f.cratesKept, 'caisse')}. Je tiens les deux colonnes. »` : 'Sami : « Six numéros. J’ai recopié les numéros, je n’ai pas eu les noms. »',
    ilan: f.frozenOrKilled.length ? 'Ilan : « La petite nous a fait signe. Elle croyait qu’on faisait demi-tour. »' : 'Ilan : « On mangera moins. Ça, je sais faire. »' }),
  order: { status: 'Sereis, banquise nord. Aucune balise amie. Un observatoire de la Ligue répond en morse.', description: 'Six caisses sur le râtelier : trois de rations, trois de carburant. Trois plaques de glace, ou une crête à découvert. Une colonne de charges « perdues dans la tempête » se trouve sur le chemin, et la tempête n’a pas encore commencé.',
    task: 'Choisir la route, décider qui prend la place des caisses, atteindre l’observatoire.', caution: 'Une plaque non sondée cède si le râtelier porte plus de trois places. Au bout de cinq minutes trente, le froid tue tout ce qui est dehors.' },
  briefing: campaign => campaign?.completed?.MI16?.defected ? 'La balise impériale est coupée : personne ne viendra, dans un sens ni dans l’autre.' : 'Votre livraison du quai 4 a été acceptée. Le contact a tout de même été rompu, sans explication.',
  outcomeText: f => `${plural(f.sheltered.length, 'personne abritée', 'personnes abritées')} à l’observatoire, ${plural(f.frozenOrKilled.length, 'morte', 'mortes')} dehors${f.underTarp ? `, ${f.underTarp} sous le coupe-vent` : ''}. ${plural(f.cratesKept, 'caisse')} sur six arrivent avec vous.${f.leagueOwed ? ` La Ligue attend encore ${plural(f.leagueOwed, 'caisse')} de carburant.` : ''}`,
  rows: f => [['ABRITÉS', `${f.sheltered.length} / 6`], ['CAISSES', `${f.cratesKept} / 6`], ['ROUTE', f.route === 'crest' ? 'Crête' : `Plaques · ${f.platesBroken} rompues`], ['MORTS', String(f.frozenOrKilled.length)], ['REGISTRE VOISIN', f.registerRead ? 'Lu : pertes signées la veille' : 'Non lu'], ['DETTE ENVERS LA LIGUE', f.leagueOwed ? plural(f.leagueOwed, 'caisse') : 'Aucune']],
  archiveTitle: 'Le cahier d’Ove Sarn', archiveState: r => `${r.sheltered.length} abrités`, peopleCaption: 'La colonne « perdue »',
  situations: { here: 'Laissé sous le coupe-vent', handed: 'Abrité à l’observatoire' },
  story: r => [r.registerRead ? 'Registre de la station voisine : « 212 charges perdues, cause climatique. » La signature précède la tempête d’un jour.' : 'Le registre de la station voisine n’a pas été lu.',
    `Cahier d’Ove : « Arrivée d’un marcheur. ${r.sheltered.length} vivants non inscrits. ${r.cratesKept} caisses. Vent en hausse. »`],
  consequences: f => ({ suspicion: 4, parts: f.cratesKept >= 4 ? 2 : f.cratesKept >= 2 ? 1 : 0, trust: { tess: f.platesBroken ? -1 : 1, sami: f.sheltered.length - f.frozenOrKilled.length, ilan: f.sheltered.length ? 3 : -4, hela: f.cratesKept >= 3 ? 1 : -1 } }),
});
function aboardLook(s) { const n = aboard(s).length; return n > 1 ? 'mi17-traineau-1' : n ? 'mi17-traineau-2' : 'mi17-traineau-3'; }
