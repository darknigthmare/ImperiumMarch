/** MI15 — « Sous le même numéro ». Three purged levels, seven numbered people, a finite hull. */
import { done, flagged, exposed, freeSlots, hasLoad, peopleOf, alertReady, alertCleared, choiceOf, sortieSlots, sortieCapacity } from './engine.mjs';

const LEVELS = [
  { n: 1, from: 1250, to: 2400, valve: 1420, door: 1620, hatch: 1180, time: 85 },
  { n: 2, from: 2700, to: 3700, valve: 2800, door: 3130, hatch: 2560, time: 160 },
  { n: 3, from: 4000, to: 4900, valve: 4080, door: 4640, hatch: 3860, time: 235 },
];
const SUBJECTS = [
  { id: 'c-1147', name: 'Le numéro 1147', x: 1730, slots: 1, level: 1 }, { id: 'c-1152', name: 'Le numéro 1152', x: 1810, slots: 1, level: 1 },
  { id: 'c-1160', name: 'Le numéro 1160', x: 3230, slots: 2, level: 2 }, { id: 'c-1163', name: 'Le numéro 1163', x: 3310, slots: 1, level: 2 }, { id: 'c-1171', name: 'Le numéro 1171', x: 3390, slots: 1, level: 2 },
  { id: 'c-1188', name: 'Le numéro 1188', x: 4740, slots: 2, level: 3 }, { id: 'c-1190', name: 'Le numéro 1190', x: 4820, slots: 1, level: 3 },
];
const BODIES = [{ id: 'body-1', x: 1960 }, { id: 'body-2', x: 3500 }];
const person = (s, id) => s.sortie.people[id], part = (s, id) => s.sortie.parts[id];
const subjects = s => peopleOf(s, 'c-');
const levelOf = x => LEVELS.find(level => x >= level.from && x <= level.to);
const walkers = (s, n) => SUBJECTS.filter(item => item.level === n && item.slots === 1 && person(s, item.id).state === 'here' && !person(s, item.id).destroyed);
const roomOpen = (s, n) => done(s, `door-${n}`) || part(s, `door-${n}`).destroyed;

const ALINE = { held: 'Restée enfermée', left: 'Laissée au poste de calcul', aboard: 'À bord', lost: 'Morte sur place', handed: 'Remise à la délégation' };
const WHERE = { held: 'Restée enfermée', here: 'Laissée vivante sur place', walking: 'Encore dans le couloir', aboard: 'À bord', safe: 'Sortie par la trappe', lost: 'Morte dans le laboratoire' };

export const MI15_RULES = {
  id: 'MI15',
  context: ({ completed = {} } = {}) => ({ pt03: completed.MI13?.pt03Acquired === true, mechanics: completed.MI14?.mechanicsAvailable ?? 0 }),
  locked: 'Terminez le bilan de l’atelier avant de descendre au quatrième bureau.',
  unlocked: 'Le quatrième bureau est accessible. Trois niveaux, sept personnes numérotées, et le nombre de places de votre coque.',
  decisionLabel: f => f.handedOver ? 'Ingénieure remise à la délégation' : f.recordFalsified ? 'Cellule inscrite vide' : 'Poste de la délégation détruit, aucune inscription',
  opening: () => 'Tess : « Trois niveaux, trois arrivées de gaz. Ils vident de haut en bas. Dès qu’on passe l’entrée, ils nous voient et ça part. »',
  halls: LEVELS.map(level => ({ from: level.from, to: level.to, sign: `NIVEAU ${level.n}`, gas: `gas-${level.n}`, exit: level.hatch })),
  portraits: { aline: s => s.sortie.jobs.testimony.working ? 'aline-designation' : done(s, 'testimony') && part(s, 'copier').destroyed === false ? 'aline-transport' : 'aline-attente' },
  capacity: s => ({ 2: 4, 4: 6, 6: 8 })[s.walker.legs],
  parts: [
    ...LEVELS.flatMap(level => [
      { id: `valve-${level.n}`, x: level.valve, w: 60, h: 84, hp: 180, wall: true, art: 'valve', label: `ARRIVÉE DE GAZ · NIVEAU ${level.n}` },
      { id: `door-${level.n}`, x: level.door, w: 120, h: 150, hp: 420, wall: true, art: 'door', label: `BANCS D’ESSAI · NIVEAU ${level.n}` }]),
    { id: 'archive', x: 2960, w: 78, h: 92, hp: 150, wall: true, art: 'archive', label: 'REGISTRE D’ESSAI' },
    { id: 'copier', x: 4240, w: 92, h: 104, hp: 170, wall: true, art: 'copier', label: 'LECTEUR DE SCHÉMAS' },
    { id: 'door-aline', x: 4400, w: 120, h: 150, hp: 420, wall: true, art: 'door', label: 'POSTE DE CALCUL' },
    ...BODIES.map((body, i) => ({ id: body.id, x: body.x, w: 60, h: 20, hp: 60, wall: true, art: 'body', label: i ? 'PERSONNE MORTE · NUMÉRO SUR LA MANCHE' : 'PERSONNE MORTE · NUMÉRO AU POIGNET' })),
    { id: 'desk', x: 5440, w: 110, h: 96, hp: 260, wall: true, art: 'desk', label: 'POSTE DE LA DÉLÉGATION' },
  ],
  people: () => [...SUBJECTS.map(({ id, name, x, slots }) => ({ id, name, x, slots })), { id: 'aline', name: 'Aline Serrat', x: 4500, slots: 1 }],
  loads: [{ id: 'schemas', slots: 1, label: 'Cassette des schémas' }],
  flags: ['purge', 'handed', 'hidden', 'full'],
  alerts: [
    { id: 'purge', delay: 6, units: [['rifle', 2330], ['rifle', 3540], ['turret', 3640], ['drone', 4880]],
      warning: 'Sami : « Ils ont lancé la purge. Le niveau 1 d’abord. Leurs gardes descendent dans six secondes. »',
      arrival: 'Tess : « Quatre gardes privés dans le couloir. Les gens sont derrière les portes, pas derrière eux. »', cleared: 'Couloirs dégagés. Les minuteries de gaz continuent.' },
    { id: 'delegation', delay: 6, units: [['buggy', 6260], ['rocket', 6340]],
      warning: 'Holt : « La cellule d’Aline Serrat est inscrite vide. La délégation souhaite vérifier votre coque, Vey. »',
      arrival: 'Tess : « Un blindé et un lance-roquettes devant la sortie. »', cleared: 'La délégation ne bloque plus la sortie.' },
  ],
  clocks: LEVELS.map(level => ({ id: `gas-${level.n}`, label: `GAZ NIVEAU ${level.n}`, duration: level.time, start: s => flagged(s, 'purge'), stop: s => done(s, `valve-${level.n}`),
    expire(s, api) {
      const lost = Object.values(s.sortie.people).filter(p => ['held', 'here', 'walking'].includes(p.state) && !p.destroyed && levelOf(p.x)?.n === level.n);
      for (const p of lost) api.lose(p.id);
      api.radio(lost.length ? `Sami : « Le niveau ${level.n} est vidé. ${lost.length === 1 ? 'Une personne était' : `${lost.length} personnes étaient`} encore dedans. »` : `Tess : « Niveau ${level.n} vidé. Il n’y avait plus personne. »`);
      if (levelOf(s.player.x)?.n === level.n) api.heat(30);
    } })),
  jobs: [
    ...LEVELS.flatMap(level => [
      { id: `valve-${level.n}`, at: `valve-${level.n}`, time: 4, label: `Fermer le gaz du niveau ${level.n}`, when: s => flagged(s, 'purge') && !part(s, `valve-${level.n}`).destroyed && s.sortie.clocks[`gas-${level.n}`].expiredAt === null, say: `Tess : « Gaz coupé au niveau ${level.n}. On peut respirer ici. »` },
      { id: `door-${level.n}`, at: `door-${level.n}`, time: 6, label: `Ouvrir la salle du niveau ${level.n}`, when: s => !part(s, `door-${level.n}`).destroyed, done: (s, api) => openRoom(s, level.n, api) },
      { id: `walk-${level.n}`, at: `door-${level.n}`, dx: -70, time: 3, label: `Envoyer les valides à la trappe (${level.n})`, when: s => walkers(s, level.n).length > 0,
        done(s, api) { for (const item of walkers(s, level.n)) api.walk(item.id, level.hatch); }, say: 'Sera : « La trappe est derrière moi. Longez le mur, restez loin de mes pieds. »' }]),
    ...SUBJECTS.map(item => ({ id: `board-${item.id}`, at: item.id, time: item.slots === 2 ? 4 : 2, label: `${item.slots === 2 ? 'Charger la civière' : 'Faire monter'} · ${item.id.slice(2)} (${item.slots} place${item.slots > 1 ? 's' : ''})`,
      when: s => person(s, item.id).state === 'here' && !person(s, item.id).destroyed && freeSlots(s) >= item.slots, done: (s, api) => api.board(item.id) })),
    ...BODIES.map((body, i) => ({ id: `number-${i + 1}`, at: body.id, time: 3, label: 'Relever le numéro de la personne morte', say: i ? 'Sami : « 1102. La fiche dit "essai interrompu". »' : 'Sami : « 1139. Je l’écris. Il n’y a pas de nom sur la feuille. »' })),
    { id: 'instruction', at: 'archive', time: 4, label: 'Copier l’instruction 27', when: s => !part(s, 'archive').destroyed, say: 'Sami : « Tolérance thermique, quarante sujets, trois essais. En bas : A. Serrat, quatrième bureau. »' },
    { id: 'schemas', at: 'copier', time: 8, label: 'Sortir la cassette des schémas (1 place)', when: s => !part(s, 'copier').destroyed && freeSlots(s) >= 1, done: (s, api) => api.load('schemas'), say: 'Tess : « Le correcteur climatique, au complet. La vanne de dépendance est sur une page à part, visée par la délégation. »' },
    { id: 'door-aline', at: 'door-aline', time: 6, label: 'Ouvrir le poste de calcul', when: s => !part(s, 'door-aline').destroyed, done: (s, api) => { api.free('aline'); greetAline(s, api); } },
    { id: 'testimony', at: 'aline', dx: -45, time: 14, label: 'Écouter Aline Serrat', when: s => exposed(person(s, 'aline')),
      say: 'Aline : « Vous m’avez demandé qui. C’est moi pour les essais. Les arrêts, c’est la délégation : ils arrivaient signés, sans motif, toujours après la livraison. J’ai gardé les dates. »' },
    { id: 'board-aline', at: 'aline', dx: 45, time: 2, label: 'Faire monter Aline (1 place)', when: s => exposed(person(s, 'aline')) && freeSlots(s) >= 1, done: (s, api) => api.board('aline'), say: 'Aline : « Il reste des gens derrière vous. Je le dis parce que vous avez une radio. »' },
    { id: 'decision', at: 5300, decision: true, label: 'Répondre à la délégation', when: s => (person(s, 'aline').state !== 'held' || person(s, 'aline').destroyed) && alertCleared(s, 'purge') },
    { id: 'operate', at: 'desk', time: 5, label: s => part(s, 'desk').destroyed ? 'Constater le poste détruit' : choiceOf(s) === 'obey' ? 'Remettre Aline et la cassette' : 'Inscrire la cellule vide',
      when: s => s.decision.resolved,
      done(s, api) {
        if (part(s, 'desk').destroyed) { api.radio('Sami : « Il n’y a plus de poste, plus de liste. On ne remet rien et on n’écrit rien. »'); return; }
        if (choiceOf(s) === 'obey') { api.handOver('aline'); api.unload('schemas'); api.flag('handed'); api.radio('Aline : « Notez l’heure. Ils ne la noteront pas. »'); }
        else { api.flag('hidden'); api.radio('Sera : « Cellule vide à notre arrivée. C’est ce que dit la liste, maintenant. »'); }
      } },
    { id: 'report', at: 5680, time: 3, label: 'Transmettre le nombre de places', needs: ['operate'], when: s => s.sortie.alerts.delegation.triggeredAt === null || alertCleared(s, 'delegation'),
      say: s => `Ilan : « ${sortieSlots(s)} places sur ${sortieCapacity(s)}. ${left(s) ? `J’ai compté ${left(s)} ${left(s) > 1 ? 'personnes' : 'personne'} qui restent en bas, vivantes. Toi aussi, tu les as comptées.` : 'Il n’y a plus personne à compter en bas.'} »` },
  ],
  tick(s, dt, api) {
    if (!flagged(s, 'purge') && s.player.x > 1300) { api.flag('purge'); api.alert('purge', 'entry'); }
    if (!flagged(s, 'full') && freeSlots(s) === 0) { api.flag('full'); api.radio('Tess : « Plus une place. Celui qu’on prend maintenant, on le prend à la place d’un autre. »'); }
  },
  onChoice(s, choice, api) { if (choice === 'defy') api.alert('delegation', 'refusal'); },
  onLost(s, item, api) {
    if (item.id.startsWith('door-')) { const n = Number(item.id.slice(5)); if (n) openRoom(s, n, api); else { api.free('aline'); greetAline(s, api); } }
    if (item.id.startsWith('valve-')) api.radio('Tess : « La vanne est arrachée. Le gaz ne se fermera plus à ce niveau. Vite. »');
  },
  onArrival(s, who, api) { api.radio(`Sami : « ${SUBJECTS.find(item => item.id === who.id).name} est passé par la trappe. »`); },
  facts: s => ({
    purgeStarted: flagged(s, 'purge'), valvesClosed: LEVELS.filter(l => done(s, `valve-${l.n}`)).length, levelsPurged: LEVELS.filter(l => s.sortie.clocks[`gas-${l.n}`].expiredAt !== null).length,
    roomsOpened: LEVELS.filter(l => roomOpen(s, l.n)).length, numbersRecorded: BODIES.filter((_, i) => done(s, `number-${i + 1}`)).length,
    subjectsTotal: SUBJECTS.length, subjectsAboard: subjects(s).filter(p => p.state === 'aboard').length, subjectsSafe: subjects(s).filter(p => p.state === 'safe').length,
    subjectsLost: subjects(s).filter(p => p.destroyed).length, subjectsLeft: left(s),
    instructionCopied: done(s, 'instruction'), pt04Copied: done(s, 'schemas'), pt04Kept: hasLoad(s, 'schemas'), te02Recorded: done(s, 'testimony'),
    alineState: person(s, 'aline').destroyed ? 'lost' : person(s, 'aline').state === 'here' ? 'left' : person(s, 'aline').state,
    te02Living: done(s, 'testimony') && person(s, 'aline').state === 'aboard', handedOver: flagged(s, 'handed'), recordFalsified: flagged(s, 'hidden'),
    guardsReady: alertReady(s, 'purge'), guardsNeutralized: alertCleared(s, 'purge'), delegationNeutralized: alertCleared(s, 'delegation'),
    publicReleased: false, defected: false,
  }),
  objectives: s => { const f = s.campaign; return [
    ['levels', 'Ouvrir les trois salles d’essai', f.roomsOpened, 3],
    ['guards', 'Neutraliser les gardes de la purge', f.guardsNeutralized],
    ['aline', f.alineState === 'lost' ? 'Aline Serrat est morte' : 'Ouvrir le poste d’Aline Serrat', f.alineState !== 'held'],
    ['choice', 'Répondre à la délégation puis agir à son poste', s.decision.resolved && done(s, 'operate')],
    ['report', 'Transmettre le nombre de places', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [
    `${f.subjectsAboard} À BORD · ${f.subjectsSafe} PAR LA TRAPPE · ${f.subjectsLost} MORTS`,
    `ALINE ${({ held: 'ENFERMÉE', left: 'AU POSTE', aboard: 'À BORD', lost: 'MORTE', handed: 'REMISE' })[f.alineState]} · SCHÉMAS ${f.pt04Kept ? 'À BORD' : f.handedOver && f.pt04Copied ? 'REMIS' : part(s, 'copier').destroyed ? 'PERDUS' : 'EN PLACE'}`]; },
  decisionBody: s => { const f = s.campaign; return `${({ aboard: 'Aline Serrat est assise derrière vous.', left: 'Aline Serrat est restée au poste de calcul, faute de place ou de temps.', lost: 'Aline Serrat est morte dans le laboratoire.' })[f.alineState] || 'Aline Serrat n’est plus à bord.'} ${f.subjectsAboard + f.subjectsSafe} des sept personnes numérotées sont sorties, ${f.subjectsLost} sont mortes${f.subjectsLeft ? `, ${f.subjectsLeft} restent vivantes en bas` : ''}. ${f.pt04Copied ? 'La cassette occupe une place.' : 'Les schémas ne sont pas à bord.'} La délégation tient une liste avec une seule ligne à remplir. Elle ne demande rien au sujet des autres.`; },
  outcome: s => { const f = s.campaign; return `${f.subjectsAboard} personnes à bord, ${f.subjectsSafe} sorties par la trappe, ${f.subjectsLost} mortes, ${f.subjectsLeft} laissées vivantes. ${f.handedOver ? 'Aline Serrat a été remise à la délégation.' : f.alineState === 'aboard' ? 'Aline Serrat est à bord. La liste dit que sa cellule était vide.' : f.alineState === 'lost' ? 'Aline Serrat est morte sur place.' : 'Aline Serrat est restée au laboratoire.'} ${f.pt04Kept ? 'PT04 est à bord.' : 'PT04 n’est pas à bord.'}`; },
  check(s, need) {
    const scene = s.sortie, at = id => scene.jobs[id].completedAt;
    for (const item of SUBJECTS) {
      const p = scene.people[item.id], door = scene.parts[`door-${item.level}`];
      need(p.freedAt === null || p.freedAt === (at(`door-${item.level}`) ?? door.destroyedAt) || p.freedAt === door.destroyedAt, 'salle ouverte sans travail');
      need(p.boardedAt === at(`board-${item.id}`), 'embarquement sans travail');
      need(p.departedAt === null || p.departedAt === at(`walk-${item.level}`), 'départ sans consigne');
    }
    need(scene.people.aline.boardedAt === at('board-aline') && scene.loads.schemas.at === at('schemas'), 'chargement sans travail');
    need((scene.flags.purge === null) === (scene.alerts.purge.triggeredAt === null), 'purge sans alerte');
    need(!(scene.flags.handed !== null && scene.flags.hidden !== null) && (scene.flags.handed === null || s.decision.choice === 'obey') && (scene.flags.hidden === null || s.decision.choice === 'defy'), 'inscription contraire au choix');
  },
  crew: f => ({
    tess: f.pt04Kept ? 'Tess : « Une page pour la machine, une page pour la laisse. Deux visas différents. »' : 'Tess : « Je connaissais la moitié du schéma. J’aurais voulu l’autre. »',
    sami: f.numbersRecorded ? `Sami : « ${f.numbersRecorded === 2 ? '1102 et 1139' : 'Un numéro sur deux'}. Je les ai mis dans le carnet, avec une ligne vide à côté. »` : 'Sami : « Il y avait deux morts dans les couloirs. Je n’ai pas leurs numéros. »',
    ilan: f.subjectsLeft ? 'Ilan : « J’ai recompté les places. Il en manquait. J’ai recompté les gens aussi. »' : f.handedOver ? 'Ilan : « On a obéi. Elle ne reviendra pas, et on le savait au moment de signer. »' : 'Ilan : « On a menti sur une liste. J’ai signé des choses pires qui étaient vraies. »' }),
  ui: {
    order: {
      status: 'Quatrième bureau de Kharon. L’ingénieure Serrat doit être saisie avec ses schémas.',
      description: 'La sécurité privée vide les trois niveaux du laboratoire, salles fermées. Derrière les portes, sept personnes portées en catégorie C, avec un numéro à la place du nom. Ilan demande combien de places il reste à bord.',
      task: 'Fermer le gaz, ouvrir les salles, faire monter les gens ou les envoyer à la trappe, puis répondre à la délégation.',
      caution: 'Passer l’entrée lance la purge. Une civière prend deux places, Aline une, les schémas une. Un châssis à deux appuis en a quatre.',
    },
    briefing: (campaign, walker) => `${{ 2: 'Votre coque a quatre places.', 4: 'Votre coque a six places.', 6: 'Votre coque a huit places.' }[walker.legs]} ${campaign.completed.MI14?.mechanicsAvailable ? 'Les mécaniciens de l’atelier restent à leur poste.' : 'Personne de l’atelier ne vous attend en bas.'} Les gens qui longent le mur passent près de vos pieds : attendez qu’ils aient atteint la trappe.`,
    facts: r => [
      ['PERSONNES NUMÉROTÉES', `${r.subjectsAboard} à bord · ${r.subjectsSafe} par la trappe · ${r.subjectsLost} mortes · ${r.subjectsLeft} laissées vivantes`],
      ['ALINE SERRAT', ALINE[r.alineState]],
      ['GAZ', `${r.valvesClosed} arrivées fermées · ${r.levelsPurged} niveaux vidés`],
      ['SCHÉMAS (PT04)', r.pt04Kept ? 'Cassette à bord' : r.handedOver && r.pt04Copied ? 'Remis à la délégation' : 'Non récupérés'],
      ['TÉMOIGNAGE (TE02)', r.te02Recorded ? r.te02Living ? 'Recueilli, témoin à bord' : 'Recueilli, témoin absent' : 'Non recueilli'],
      ['INSTRUCTION 27', r.instructionCopied ? 'Copiée' : 'Non copiée'],
      ['NUMÉROS DES MORTS', `${r.numbersRecorded} / 2 relevés`],
      ['PLACES', `${r.slotsUsed} / ${r.slotsTotal} occupées au retour`],
    ],
    transition: r => `Quatrième bureau : ${r.subjectsAboard + r.subjectsSafe} personnes sorties, ${r.subjectsLost} mortes, ${r.subjectsLeft} laissées vivantes. ${r.alineState === 'aboard' ? 'Aline Serrat est à bord, et la liste dit que sa cellule était vide.' : r.handedOver ? 'Aline Serrat a été remise à la délégation.' : ALINE[r.alineState] + '.'} L’ordre suivant concerne les dépôts de Kharon.`,
    hangar: r => `Quatrième bureau : ${r.subjectsAboard} personnes ramenées dans la coque. ${r.pt04Kept ? 'Tess garde la cassette du correcteur climatique.' : 'La cassette des schémas n’est pas à bord.'}`,
    stat: f => ['PERSONNES SORTIES', `${f.subjectsAboard + f.subjectsSafe} / ${f.subjectsTotal}`],
    stats: f => [['LAISSÉES VIVANTES', f.subjectsLeft], ['PLACES OCCUPÉES', `${f.slotsUsed} / ${f.slotsTotal}`], ['ALINE SERRAT', ALINE[f.alineState].toLocaleUpperCase('fr-FR')]],
    decision: s => { const f = s.campaign; return `${f.handedOver ? 'Aline Serrat et ses schémas ont été remis à la délégation.' : f.recordFalsified ? 'La cellule d’Aline Serrat est inscrite vide.' : s.decision.resolved ? 'La réponse donnée n’a pas été inscrite : le poste est détruit.' : 'Aucune réponse à la délégation.'} ${f.pt04Kept ? 'Schémas à bord.' : 'Schémas absents.'}`; },
    archive: r => ({ title: 'Les numéros du quatrième bureau', state: `${r.subjectsAboard + r.subjectsSafe} sortis · ${r.subjectsLost} morts`,
      paragraphs: [r.instructionCopied ? 'Instruction 27 : « Tolérance thermique. Quarante sujets, trois essais par sujet. Les sujets sont remplacés sous le même numéro. » Signé A. Serrat.' : 'L’instruction 27 n’a pas été copiée.',
        r.te02Recorded ? 'Aline Serrat : « C’est moi pour les essais. Les arrêts, c’est la délégation : ils arrivaient signés, sans motif, toujours après la livraison. »' : 'Aline Serrat n’a pas été entendue.'],
      tables: [['Situation de chacun au retour', ['Numéro', 'Situation'], [...SUBJECTS.map(item => [item.id.slice(2), WHERE[r.roster.people[item.id].destroyed ? 'lost' : r.roster.people[item.id].state]]), ['Aline Serrat', ALINE[r.alineState]]]]] }),
  },
  consequences: f => ({ suspicion: f.recordFalsified ? 6 : 0, parts: 4,
    trust: { tess: f.pt04Kept ? 2 : 0, sami: f.subjectsAboard + f.subjectsSafe >= 5 ? 3 : -2, ilan: f.handedOver ? -4 : f.subjectsLeft ? -3 : 2 } }),
};

function left(s) { return subjects(s).filter(p => !p.destroyed && !['aboard', 'safe'].includes(p.state)).length; }
function openRoom(s, n, api) {
  const inside = SUBJECTS.filter(item => item.level === n && person(s, item.id).state === 'held' && !person(s, item.id).destroyed);
  for (const item of inside) api.free(item.id);
  if (inside.length) api.radio(({ 1: 'Un homme : « On est deux. Elle marche, je la suis. »', 2: 'Une femme : « Celui de gauche ne se lève pas. Il parle, il ne se lève pas. »', 3: 'Une voix : « Vous êtes l’équipe de l’après-midi ? »' })[n]);
}
function greetAline(s, api) { if (!person(s, 'aline').destroyed) api.radio('Aline : « J’ai signé une tolérance. On m’a demandé combien de sujets par essai. J’ai répondu. Après, c’est du transport. »'); }
