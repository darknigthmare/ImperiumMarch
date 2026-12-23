/** MI16 — « Le rapport qui ne part pas ». Sixteen seats, three clauses, one ramp. */
import { done, flagged, freeSlots, hasLoad, alertReady, alertCleared, choiceOf, sortieSlots } from './engine.mjs';
import { mission, painted, plural } from './kit.mjs';
import { crewStateOf } from './ledger.mjs';

const RAMP = 4990, SPARES = 4;
const PROOFS = [
  { id: 'pt01', name: 'Journal de la station de Vesper', x: 2260 }, { id: 'pt02', name: 'Prélèvement du champ de Thyr', x: 2430 },
  { id: 'pt03', name: 'Pièces marquées de Kharon', x: 2600 }, { id: 'te01', name: 'Enregistrements de Leth', x: 2770 },
  { id: 'pt04', name: 'Cassette et déclaration d’Aline', x: 2940 }, { id: 'po04', name: 'Bordereau de la colonne', x: 4420 },
];
const CANDIDATES = [
  { id: 'hangar-1', name: 'Mira Solde', slots: 1, look: 'hangar-1-mira-solde' }, { id: 'hangar-2', name: 'Tob', slots: 1, look: 'hangar-2-tob' },
  { id: 'hangar-3', name: 'Juno Sark', slots: 2, look: 'secours-1' }, { id: 'hangar-4', name: 'Nad Ruel', slots: 1, look: 'hangar-4-nad-ruel' },
  { id: 'hangar-5', name: 'Père Ovin', slots: 1, look: 'hangar-5-pere-ovin' }, { id: 'hangar-6', name: 'Sœur Kella', slots: 1, look: 'hangar-6-soeur-kella' },
  { id: 'hangar-7', name: 'Dara Morn', slots: 1, look: 'hangar-7-dara-morn' }, { id: 'hangar-8', name: 'Ivo Trent', slots: 1, look: 'hangar-8-ivo-trent' },
];
const CREW = [{ id: 'jun', name: 'Jun Otxoa', x: 1200 }, { id: 'kader', name: 'Kader Oyun', x: 3120 }, { id: 'milo', name: 'Milo Traen', x: 4880 }, { id: 'ilan', name: 'Ilan Rusk', x: 4560 }];
const SAY = {
  'hangar-1': 'Mira : « J’ai les registres dans la tête. Ne me faites pas répéter les noms trop vite. »', 'hangar-2': 'Milo : « Tob. Pas de garant. J’écris "Tob", et une ligne vide. »',
  'hangar-3': 'Milo : « Deux porteurs, doucement. Juno, regarde le plafond, pas la rampe. »', 'hangar-4': 'Nad : « Le bordereau est dans le bac de gauche. Ils ne le ferment jamais, il est trop lourd. »',
  'hangar-5': 'Ovin : « Ma sœur aussi. Vous l’avez comptée ? »', 'hangar-6': 'Kella : « J’ai pris la trousse. Personne ne m’a vue la prendre. »',
  'hangar-7': 'Dara : « Votre rampe grince à gauche. Je m’en occupe en montant. »', 'hangar-8': 'Ivo : « C’est moi qui tenais la porte, hier. Je vous le dis avant que quelqu’un d’autre le dise. »',
};
const person = (s, id) => s.sortie.people[id];
const state = (s, id) => crewStateOf(person(s, id).hp);
const slower = (s, id, time) => person(s, id).destroyed ? time * 2 : person(s, id).hp <= 50 ? time * 1.5 : time;
const guests = context => context.guests.map((guest, i) => ({ ...guest, x: 4200 + i * 58, state: 'here' }));
const passengers = context => [...CANDIDATES.map((item, i) => ({ ...item, x: 3480 + i * 84, state: 'here' })), ...guests(context)];
const spares = s => Array.from({ length: SPARES }, (_, i) => `spare-${i + 1}`).filter(id => hasLoad(s, id)).length;
const walking = s => Object.values(s.sortie.people).some(p => p.state === 'walking' && !p.destroyed);
const aboard = s => passengers(s.campaign.context).filter(p => person(s, p.id).state === 'safe');
const loaded = s => PROOFS.filter(item => hasLoad(s, item.id));
const available = (s, id) => id === 'po04' ? done(s, 'listen-2') && done(s, 'column') : s.campaign.context.proofs[id];
const arrived = s => s.sortie.gauges.hull < 50 && flagged(s, 'loose') ? [] : loaded(s);

export const MI16_RULES = mission({
  id: 'MI16', exitJob: 'ramp', seated: ['walking', 'safe'], capacity: 16,
  context: ({ completed = {} } = {}) => {
    const lab = completed.MI15, inside = lab?.roster?.people || {};
    return { proofs: { pt01: completed.MI04?.technicalEvidence === true, pt02: completed.MI10?.pt02Acquired === true, pt03: completed.MI13?.pt03Acquired === true, te01: completed.MI11?.te01Acquired === true, pt04: lab?.pt04Kept === true || lab?.te02Living === true },
      guests: Object.values(inside).filter(p => p.state === 'aboard').map(p => ({ id: p.id, name: p.id === 'aline' ? 'Aline Serrat' : `Le numéro ${p.id.slice(2)}`, slots: p.slots })) };
  },
  locked: 'Terminez le bilan du quatrième bureau avant de rejoindre le quai.',
  unlocked: 'La Veilleuse est à quai. Seize places, et un rapport que le vaisseau de commandement attend.',
  decisionLabel: f => f.defected ? 'Départ sans livraison, balise coupée' : 'Pièces et témoins remis au vaisseau de commandement',
  opening: () => 'Hela : « Seize places. Les quatre autres, c’est l’eau et le carburant, et je ne les rends pas. Kader compte, Milo écrit. Moi, je regarde l’heure. »',
  halls: [{ from: 1430, to: 1990, sign: 'HANGAR VOISIN' }, { from: 2130, to: 3340, sign: 'DÉPÔT DU QUAI 4' }],
  looks: { jun: s => s.sortie.jobs['listen-1'].working || s.sortie.jobs['listen-2'].working ? 'pn26-ecoute' : done(s, 'listen-2') ? 'pn26-transcription' : 'pn26-reglage',
    kader: s => Object.entries(s.sortie.jobs).some(([id, job]) => job.working && (id.startsWith('load-') || id.startsWith('spare-'))) ? 'pn24-arrimage' : done(s, 'count') ? 'pn24-chargement' : 'pn24-comptage',
    milo: s => walking(s) ? 'pn25-inscription-places' : 'pn25-veille', ilan: s => done(s, 'report') ? 'pn05-transmission' : freeSlots(s) < 4 ? 'pn05-opposition' : 'pn05-places',
    ...Object.fromEntries(CANDIDATES.filter(item => item.look).map(item => [item.id, item.look])), aline: 'aline-attente' },
  figures: [{ x: 4790, sprite: s => done(s, 'accord') ? 'pn23-accord' : 'pn23-bordereau', h: 46 }],
  parts: [
    painted('scale', 900, 150, 110, 220, ['pesee-0', 'pesee-1', 'pesee-0'], 'POSTE DE COMPTE', 'count'),
    { id: 'radio', x: 1280, w: 92, h: 90, hp: 180, wall: true, art: 'desk', job: 'listen-2', label: 'ÉCOUTE RADIO' },
    { id: 'column', x: 1700, w: 420, h: 60, hp: 900, wall: true, art: 'crowd', label: 'COLONNE · 340 CHARGES EN ATTENTE' },
    ...PROOFS.map(item => painted(`case-${item.id}`, item.x, 90, item.id === 'pt01' || item.id === 'pt03' ? 44 : 66, 120, [item.id === 'pt04' ? 'pesee-1' : item.id], item.name.toLocaleUpperCase('fr-FR'), `load-${item.id}`, { takeAway: true, shown: s => available(s, item.id) })),
    painted('spares', 3240, 110, 70, 200, ['pesee-2'], 'PIÈCES DE RECHANGE', 'spare-4', { takeAway: true }),
    painted('console', 4640, 110, 96, 260, ['secours-3'], 'CONSOLE DE RAPPORT', 'report'),
    { id: 'ramp', x: RAMP, w: 170, h: 130, hp: 420, wall: true, art: 'ramp', label: 'RAMPE' },
    { id: 'shuttle', x: 5330, w: 430, h: 210, hp: 1200, wall: true, art: 'ship', label: 'LA VEILLEUSE' },
  ],
  people: context => [...CREW.map(item => ({ ...item, slots: 0, state: 'here', crew: true })), ...passengers(context)],
  loads: [...PROOFS.map(item => ({ id: item.id, slots: 2 })), ...Array.from({ length: SPARES }, (_, i) => ({ id: `spare-${i + 1}`, slots: 1 }))],
  asked: s => loadedDemand(s.campaign.context),
  reserved: [{ id: 'tanks', x: 5330, text: 'PLACES RÉSERVÉES · eau et carburant, quatre places hors du compte' }],
  flags: ['loose', 'spent', 'breach'],
  gauges: { hull: { start: 100, min: 0, max: 100 }, ramp: { start: 100, min: 0, max: 100 } },
  alerts: [{ id: 'cohort', delay: 12, units: [['rifle', 640], ['rocket', 540], ['buggy', 380]], when: s => done(s, 'listen-2') || s.stats.shots > 0, reason: 'exposure',
    warning: 'Jun : « La Cohorte a pris notre fréquence. Douze secondes, par l’ouest. Ils ont une charge avec eux. »',
    arrival: 'Jun : « Ils sont sur le quai. La charge part dans une minute s’ils arrivent jusqu’à la rampe. »', cleared: 'Quai dégagé. Aucune charge posée.' }],
  clocks: [
    { id: 'breach', label: 'CHARGE DE BRÈCHE', duration: 60, start: s => alertReady(s, 'cohort'), stop: s => alertCleared(s, 'cohort') || done(s, 'ramp'),
      expire(s, api) { api.flag('breach'); api.gauge('hull', s.sortie.gauges.hull - 60); api.gauge('ramp', s.sortie.gauges.ramp - 30); api.hurt('kader', 40); api.hurt('milo', 20);
        api.radio('Kader : « Coque ouverte à l’arrière ! Elle vole encore. Il faut une caisse de pièces, et moi il me faut mes deux mains. »'); } },
    { id: 'overrun', label: 'QUAI TENU PAR LA COHORTE', duration: 150, start: s => alertReady(s, 'cohort'), stop: s => alertCleared(s, 'cohort') || done(s, 'ramp'),
      expire: (s, api) => api.fail(`La Cohorte tient le quai, rampe ouverte. ${plural(aboard(s).length, 'personne')} étaient à bord. Rien n’est parti.`) },
  ],
  jobs: context => [
    { id: 'count', at: 'scale', time: 3, label: 'Compter les caisses et les gens', say: s => `Kader : « ${loadedDemand(s.campaign.context)} places demandées. Seize disponibles. Je répète pour ceux qui espèrent : seize. »` },
    { id: 'listen-1', at: 'radio', time: 5, label: 'Écouter le vaisseau de commandement', when: s => !person(s, 'jun').destroyed, say: 'Jun : « "Serrat, Aline : ne figure plus." C’est daté de demain. »' },
    { id: 'listen-2', at: 'radio', time: 5, label: 'Écouter encore, au risque d’être repérés', needs: ['listen-1'], when: s => !person(s, 'jun').destroyed, say: 'Jun : « La colonne part au tri à l’heure ronde. Après notre rapport. Ils attendent notre phrase pour la faire partir. »' },
    { id: 'column', at: 'column', time: 3, minTime: 2, label: 'Copier le bordereau de la colonne', say: 'Sami : « Trois cent quarante. Classés par rendement, pas par nom. J’ai copié la première page et la dernière. »' },
    ...PROOFS.map(item => ({ id: `load-${item.id}`, at: `case-${item.id}`, time: s => slower(s, 'kader', 2), minTime: 2, needs: ['count'], label: `Arrimer · ${item.name} (2 places)`,
      seats: 2, when: s => available(s, item.id) && !s.sortie.parts[`case-${item.id}`].destroyed && !done(s, 'clause-2'),
      done(s, api) { api.load(item.id); if (person(s, 'kader').destroyed) api.flag('loose'); } })),
    ...Array.from({ length: SPARES }, (_, i) => ({ id: `spare-${i + 1}`, at: 'spares', time: s => slower(s, 'kader', 2), minTime: 2, needs: i ? [`spare-${i}`] : ['count'], label: `Arrimer une caisse de pièces (1 place, ${i + 1} sur ${SPARES})`,
      seats: 1, when: s => !s.sortie.parts.spares.destroyed && !done(s, 'clause-2') && i + 1 + Number(flagged(s, 'spent')) <= SPARES, done: (s, api) => api.load(`spare-${i + 1}`) })),
    ...passengers(context).map(p => ({ id: `call-${p.id}`, at: p.id, time: s => slower(s, 'milo', p.slots === 2 ? 4 : 1.5), minTime: p.slots === 2 ? 4 : 1.5, needs: ['count'], label: `Appeler ${p.name} (${p.slots} place${p.slots > 1 ? 's' : ''})`,
      seats: p.slots, when: s => person(s, p.id).state === 'here' && !person(s, p.id).destroyed && !done(s, 'clause-1'), done: (s, api) => api.walk(p.id, RAMP), say: SAY[p.id] || `Milo : « ${p.name}. Monté avec nous à l’aller, je garde la même ligne. »` })),
    { id: 'accord', at: 4790, time: 3, needs: ['count'], label: 'Demander à Hela où elle accepte d’aller', say: 'Hela : « Je vous dépose où vous voulez tant que mon bateau ne tire pas. Et je ne pars pas à vide. »' },
    { id: 'clause-1', at: 'console', time: 3, needs: ['accord'], label: 'Clause 1 : les personnes. Ferme la liste', when: s => !walking(s) && aboard(s).length + loaded(s).length > 0,
      say: s => `Milo : « ${plural(aboard(s).length, 'nom')} dans le carnet. ${plural(passengers(s.campaign.context).length - aboard(s).length, 'nom')} sur la page d’en face. »` },
    { id: 'clause-2', at: 'console', time: 3, needs: ['clause-1'], label: 'Clause 2 : les caisses. Ferme la soute', say: s => `Kader : « ${loadedDemand(s.campaign.context)} places demandées, ${sortieSlots(s)} prises. L’écart est sur le quai. Soute fermée. »` },
    { id: 'report', at: 'console', time: 3, needs: ['clause-2'], label: 'Clause 3 : l’état de la relève', say: 'Holt : « Il manque la formule, Vey. "Continuité rétablie." Deux mots, et on vous ouvre le couloir. »' },
    { id: 'decision', at: 'console', decision: true, needs: ['report'], label: 'Répondre au vaisseau de commandement' },
    { id: 'repair', at: 'shuttle', dx: -190, time: s => person(s, 'hangar-7').state === 'safe' ? 4 : 6, minTime: 4, label: 'Boucher la coque avec une caisse de pièces', when: s => s.sortie.gauges.hull <= 60 && !s.sortie.parts.spares.destroyed && spares(s) < SPARES,
      done(s, api) { api.flag('spent'); api.gauge('hull', s.sortie.gauges.hull + 20); }, say: 'Kader : « Ça tient. C’est laid et ça tient. »' },
    { id: 'ramp', at: 'ramp', time: s => slower(s, 'ilan', 8), minTime: 8, label: 'Couvrir la fermeture de la rampe', needs: ['report'], when: s => s.decision.resolved && !walking(s),
      say: s => choiceOf(s) === 'defy' ? 'Hela : « Balise coupée. À partir de maintenant, on n’existe plus pour eux. Sauf pour ceux qui nous cherchent. »' : 'Hela : « Rampe fermée. Cap sur leur vaisseau. Je ne regarderai pas quand ils ouvriront. »' },
  ],
  onChoice(s, choice, api) { if (choice === 'defy') api.alert('cohort', 'refusal'); },
  onLost(s, item, api) { if (item.id === 'shuttle') api.fail('La Veilleuse a brûlé à quai avec ceux qui étaient montés.'); },
  onArrival(s, who, api) { api.radio(`Milo : « ${passengers(s.campaign.context).find(p => p.id === who.id).name}, à bord. Reste ${freeSlots(s)}. »`); },
  failure: s => s.sortie.clocks.overrun.expiredAt !== null ? 'overrun' : s.sortie.parts.shuttle.destroyed ? 'shuttle-lost' : 'walker-lost',
  facts: s => { const list = passengers(s.campaign.context), on = aboard(s), hull = s.sortie.gauges.hull; return {
    candidatesTotal: list.length, boarded: on.map(p => p.id), leftOnQuay: list.filter(p => person(s, p.id).state !== 'safe' && !person(s, p.id).destroyed).map(p => p.id), candidatesLost: list.filter(p => person(s, p.id).destroyed).map(p => p.id),
    peopleLost: Object.values(s.sortie.people).filter(p => p.destroyed).length,
    proofsBoarded: loaded(s).map(item => item.id), proofsArrived: arrived(s).map(item => item.id), proofsLeft: PROOFS.filter(item => available(s, item.id) && !hasLoad(s, item.id)).map(item => item.id),
    sparesBoarded: spares(s), repairUsed: flagged(s, 'spent'), breached: flagged(s, 'breach'), shuttleHull: hull, shuttleState: hull > 60 ? 'nominal' : hull > 25 ? 'damaged' : 'critical',
    counted: done(s, 'count'), listenings: Number(done(s, 'listen-1')) + Number(done(s, 'listen-2')), columnCopied: done(s, 'column'), columnTotal: 340, helaAgreed: done(s, 'accord'),
    clausesFiled: ['clause-1', 'clause-2', 'report'].filter(id => done(s, id)).length, po04Certified: hasLoad(s, 'po04') && done(s, 'report'), rampClosed: done(s, 'ramp'),
    crewStates: Object.fromEntries(CREW.map(({ id }) => [id, state(s, id)])), cohortTriggered: s.sortie.alerts.cohort.triggeredAt !== null, cohortNeutralized: alertCleared(s, 'cohort'),
    defected: choiceOf(s) === 'defy' && done(s, 'ramp'), handedOver: choiceOf(s) === 'obey' && done(s, 'ramp') }; },
  objectives: s => { const f = s.campaign; return [
    ['count', 'Compter les caisses et les gens', f.counted], ['load', 'Remplir les seize places', Math.min(1, f.boarded.length + f.proofsBoarded.length)],
    ['accord', 'Obtenir l’accord de Hela', f.helaAgreed], ['report', 'Transmettre les trois clauses', f.clausesFiled, 3], ['ramp', 'Répondre, puis couvrir la rampe', f.rampClosed]]; },
  lines: s => { const f = s.campaign; return [
    `${f.boarded.length} PERSONNES À BORD · ${f.leftOnQuay.length} SUR LE QUAI · ${f.peopleLost} MORTS`,
    `${f.proofsBoarded.length} CAISSES DE PREUVES · ${f.sparesBoarded} DE PIÈCES`, `COQUE ${Math.round(s.sortie.gauges.hull)} % · ${f.clausesFiled} / 3 CLAUSES`]; },
  decisionBody: s => { const f = s.campaign; return `${plural(f.boarded.length, 'personne')} et ${plural(f.proofsBoarded.length, 'caisse')} de preuves sont à bord. ${f.leftOnQuay.length} personnes restent sur le quai, et trois cent quarante dans le hangar voisin. Le vaisseau de commandement veut la formule « continuité rétablie » et la livraison. Partir sans livrer coupe la balise : plus de dépôt, plus de pièces, plus de retour.`; },
  check(s, need) {
    const scene = s.sortie, at = id => scene.jobs[id].completedAt;
    for (const p of passengers(s.campaign.context)) need(scene.people[p.id].departedAt === at(`call-${p.id}`), 'embarquement sans appel');
    for (const item of PROOFS) need(scene.loads[item.id].at === at(`load-${item.id}`) && (scene.loads[item.id].at === null || item.id === 'po04' || s.campaign.context.proofs[item.id]), 'caisse chargée sans preuve');
    for (let i = 1; i <= SPARES; i++) need(scene.loads[`spare-${i}`].at === at(`spare-${i}`), 'pièces chargées sans travail');
    need(scene.flags.breach === scene.clocks.breach.expiredAt && scene.flags.spent === at('repair'), 'avarie sans cause');
    need(scene.gauges.hull === 100 - (scene.flags.breach !== null ? 60 : 0) + (scene.flags.spent !== null ? 20 : 0), 'coque de La Veilleuse');
  },
  crew: f => ({
    tess: f.defected ? `Tess : « Plus de dépôt. On a ${f.sparesBoarded ? plural(f.sparesBoarded, 'caisse') + ' de pièces' : 'zéro pièce'} et mes deux mains. »` : 'Tess : « Quatre lots sur l’étagère. Ils ont payé comptant. »',
    sami: f.defected ? `Sami : « ${f.leftOnQuay.length} noms sur la page d’en face. Je relis cette page-là en premier. »` : 'Sami : « Ils ont signé le reçu sans l’ouvrir. Il y avait des gens dessus. »',
    ilan: f.handedOver ? 'Ilan : « J’ai transmis deux mots. Je les entends encore. »' : f.leftOnQuay.length > f.boarded.length ? 'Ilan : « Tu as pris les caisses. Je ne dis pas que tu as tort. Je dis que j’ai vu qui regardait. »' : 'Ilan : « Ma sœur lira mon nom sur une liste. Au moins, ce sera la bonne. »' }),
  ledger(state, r) {
    for (const { id } of CREW) { const hp = r.roster.people[id].hp; state.crew[id] = { alive: hp > 0, state: crewStateOf(hp) }; }
    state.defected = r.defected;
    if (!r.defected) return;
    for (const id of r.proofsArrived) state.cargo.push({ id: `proof:${id}`, kind: 'evidence', ref: id, name: PROOFS.find(item => item.id === id).name, slots: 2, since: 'MI16' });
    for (const p of passengers(r.sortieContext)) if (r.boarded.includes(p.id)) state.cargo.push({ id: `person:${p.id}`, kind: p.slots === 2 ? 'stretcher' : 'person', ref: p.id, name: p.name, slots: p.slots, since: 'MI16' });
  },
  order: {
    status: 'Quai 4 de Kharon. Les pièces, les témoins et le rapport doivent partir au vaisseau de commandement.',
    description: 'La Veilleuse a seize places libres. Une caisse de preuves en prend deux, une caisse de pièces une, une personne une, un brancard deux. Dans le hangar voisin, une colonne de trois cent quarante charges attend votre rapport pour partir au tri.',
    task: 'Compter, écouter si vous l’osez, remplir la soute, dicter trois clauses, répondre, puis couvrir la rampe.',
    caution: 'La deuxième écoute ou un tir attire la Cohorte. La première clause ferme la liste des gens, la deuxième ferme la soute.',
  },
  briefing: campaign => { const c = MI16_RULES.context(campaign), n = Object.values(c.proofs).filter(Boolean).length; return `${n ? `${plural(n, 'caisse')} de preuves vous attendent au dépôt.` : 'Aucune preuve n’a été gardée jusqu’ici : le dépôt est vide.'} ${c.guests.length ? `${plural(c.guests.length, 'personne')} du quatrième bureau attendent avec les huit du hangar.` : 'Huit personnes attendent sur le quai.'}`; },
  outcomeText: f => `${plural(f.boarded.length, 'personne')} à bord, ${f.leftOnQuay.length} laissées sur le quai, ${f.peopleLost} mortes. ${f.defected ? `Balise coupée. ${f.proofsArrived.length ? `${plural(f.proofsArrived.length, 'caisse')} de preuves dans la soute.` : 'Aucune preuve dans la soute.'} Les dépôts impériaux sont fermés.` : 'Les gens et les caisses ont été remis au vaisseau de commandement.'}`,
  rows: f => [['À BORD', `${f.boarded.length} / ${f.candidatesTotal} personnes`], ['PREUVES', f.handedOver ? `${f.proofsBoarded.length} remises` : `${f.proofsArrived.length} gardées · ${f.proofsLeft.length} laissées`], ['PLACES', `${f.slotsUsed} / 16`],
    ['LA VEILLEUSE', `Coque ${f.shuttleHull} %`], ['BORDEREAU DE LA COLONNE (PO04)', f.po04Certified ? 'Certifié à bord' : f.columnCopied ? 'Copié, non certifié' : 'Non copié'],
    ['ÉQUIPAGE', Object.values(f.crewStates).every(value => value === 'indemne') ? 'Indemne' : Object.entries(f.crewStates).filter(([, value]) => value !== 'indemne').map(([id, value]) => `${CREW.find(c => c.id === id).name} : ${value}`).join(' · ')]],
  archiveTitle: 'Le carnet de Milo', peopleCaption: 'Les deux pages du carnet', archiveState: r => r.defected ? 'Balise coupée' : 'Livré',
  situations: { here: 'Resté sur le quai', safe: 'Monté à bord' },
  story: r => [r.columnCopied ? 'Bordereau de colonne, première page : « Charges 1 à 28. Rendement décroissant. Départ après réception du rapport de relève. »' : 'Le bordereau de la colonne n’a pas été copié.',
    r.listenings ? 'Écoute de Jun : « Serrat, Aline : ne figure plus. »' : 'Aucune écoute n’a été faite.', r.handedOver ? 'Rapport transmis avec la formule « continuité rétablie ».' : 'Rapport transmis sans la formule. Le vaisseau de commandement l’a refusé.'],
  consequences: f => ({ suspicion: f.defected ? 20 : 4, parts: f.defected ? f.sparesBoarded : 4, trust: { tess: f.defected ? 3 : -4, sami: f.defected ? 4 : -6, ilan: f.handedOver ? -6 : f.leftOnQuay.length > f.boarded.length ? -3 : 4,
    hela: f.defected ? 6 : -8, milo: Math.min(6, f.boarded.length) - f.candidatesLost.length, kader: f.proofsArrived.length === f.proofsBoarded.length ? 2 : -3, jun: f.listenings } }),
});
function loadedDemand(context) { return passengers(context).reduce((n, p) => n + p.slots, 0) + 2 * (Object.values(context.proofs).filter(Boolean).length + 1) + SPARES; }
