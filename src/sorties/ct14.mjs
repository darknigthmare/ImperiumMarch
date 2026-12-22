/** CT14 — « Le champ des machines mortes ». Engines to lift, seed sacks one must not step on, and one engine that still runs. */
import { done, choiceOf, hasLoad, freeSlots, flagged } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const DEAD = [1500, 2080, 2660], SEEDS = [1790, 2360, 2920], ENGINES = [1, 2, 3, 4];
const taken = s => ENGINES.filter(n => hasLoad(s, `engine-${n}`)).length, seed = s => SEEDS.filter((_, i) => !s.sortie.parts[`seed-${i + 1}`].destroyed).length;

export const CT14_RULES = contract({
  id: 'CT14', after: 'MI25', capacity: 4, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ hungry: (completed.MI25?.hungry?.length ?? 0) > 0 }),
  unlocked: 'La coopérative a trois machines mortes, et des graines cachées entre elles.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Moteur du voisin laissé en place' : 'Moteur du voisin emporté',
  opening: ({ campaign: { context } }) => context.hungry ? 'Marta Sill : « Il y a un quartier qui n’a pas mangé, alors je vais vite. Trois moteurs dans ce champ. Des sacs entre eux, sous la terre. Ne marchez pas sur l’année prochaine. »' : 'Marta Sill : « Trois moteurs dans ce champ. Et des sacs, à peine couverts. Ne marchez pas dessus. C’est l’année prochaine. »',
  parts: [
    ...DEAD.map((x, i) => painted(`reaper-${i + 1}`, x, 190, 120, 320, ['mi25-3'], `MACHINE MORTE ${i + 1}`, `engine-${i + 1}`, { drawH: 128 })),
    painted('neighbour', 3200, 200, 124, 360, s => [hasLoad(s, 'engine-4') ? 'mi25-3' : 'mi25-1'], 'BATTEUSE DU VOISIN — EN MARCHE', 'engine-4', { drawH: 134 }),
    ...SEEDS.map((x, i) => ({ id: `seed-${i + 1}`, x, w: 74, h: 34, hp: 22, art: 'painted', sprites: ['crate'], job: 'none', label: `SEMENCES ${i + 1}`, drawH: 40 })),
    painted('relay', 1180, 80, 84, 160, ['rack'], 'RELAIS DES DRONES', 'jam', { drawH: 96 }),
    painted('barn', 3620, 230, 170, 700, ['pl07-3'], 'GRANGE DE LA COOPÉRATIVE', 'none', { drawH: 190 }),
  ],
  people: () => [{ id: 'marta', name: 'Marta Sill, coopérative du Sillon', x: 860, slots: 1, state: 'here' }],
  loads: ENGINES.map(n => ({ id: `engine-${n}`, slots: 1 })), flags: ['jammed'],
  alerts: [
    { id: 'eyes', delay: 5, units: [['drone', 2300, 'swarm'], ['drone', 2500, 'swarm'], ['drone', 2140, 'swarm']], when: s => taken(s) > 0, reason: 'engine', warning: 'Sami : « Drones de récolte. Ils comptent les machines. Il en manque une, tu devines la suite. »', arrival: '', cleared: 'Le champ n’est plus surveillé.' },
    { id: 'levy', delay: 6, units: [['rifle', 3400], ['rocket', 3520], ['rifle', 3310]], when: s => taken(s) > 2, reason: 'levy', warning: 'Marta Sill : « Les gens de la réquisition. Ils arrivent toujours quand le travail est fini. »', arrival: 'Agent : « Matériel agricole, matériel impérial ! Posez tout ! »', cleared: 'La réquisition repart à pied.' },
  ],
  stoodDown: (s, id) => id === 'eyes' && flagged(s, 'jammed'),
  jobs: () => [
    { id: 'talk', at: 'marta', time: 3, label: 'Demander où sont les sacs', when: s => !s.sortie.people.marta.destroyed, say: 'Marta Sill : « Un entre chaque machine. On les a mis là parce que personne ne regarde entre les choses mortes. Levez les pieds. »' },
    { id: 'jam', at: 'relay', time: 5, label: 'Couper le relais des drones', when: s => !s.sortie.parts.relay.destroyed, done: (s, api) => api.flag('jammed'), say: 'Tess : « Coupé. Ils voleront en rond en attendant un ordre. J’en connais d’autres. »' },
    ...DEAD.map((_, i) => ({ id: `engine-${i + 1}`, at: `reaper-${i + 1}`, time: 5, label: `Lever le moteur ${i + 1} (1 place)`, when: s => !s.sortie.parts[`reaper-${i + 1}`].destroyed && freeSlots(s) >= 1, done: (s, api) => api.load(`engine-${i + 1}`), say: ['Tess : « Premier. Des nids dedans. Vides. J’ai regardé. »', 'Tess : « Deuxième. Celui-là, on le fait démarrer ce soir. »', 'Tess : « Troisième. On touche presque le sol. Attention aux sacs. »'][i] })),
    { id: 'decision', at: 'neighbour', dx: -140, decision: true, label: 'Décider pour la batteuse du voisin' },
    { id: 'engine-4', at: 'neighbour', time: 5, label: 'Prendre le moteur qui tourne (1 place)', when: s => choiceOf(s) === 'obey' && !s.sortie.parts.neighbour.destroyed && freeSlots(s) >= 1, done: (s, api) => api.load('engine-4'), say: 'Tess : « Il était chaud. Il y avait un chiffon posé dessus, plié. »' },
    { id: 'note', at: 'neighbour', time: 3, label: 'Laisser un mot au voisin', when: s => choiceOf(s) === 'defy' && !s.sortie.parts.neighbour.destroyed, say: 'Sami : « “Votre moteur est bon. La coopérative cherche des bras. Signé : quelqu’un qui aurait pu.” J’enlève la dernière phrase ? … Je la laisse. »' },
    { id: 'report', at: 'barn', dx: -90, time: 4, label: 'Poser les moteurs dans la grange', when: s => s.decision.resolved && [1, 2, 3].every(n => hasLoad(s, `engine-${n}`) || s.sortie.parts[`reaper-${n}`].destroyed) && (hasLoad(s, 'engine-4') || done(s, 'note') || s.sortie.parts.neighbour.destroyed), say: s => `Marta Sill : « ${taken(s)} moteurs. Et ${seed(s)} sacs sur trois. ${seed(s) === 3 ? 'Vous dansez, avec cette chose ? On dirait que vous dansez.' : 'Bon. On sèmera plus large. Ça se voit moins.'} »` },
  ],
  onLost(s, part, api) { if (part.id.startsWith('seed')) api.radio('Marta Sill : « Le sac ! … Continuez. Continuez, c’est fait. »'); if (part.id === 'relay') api.flag('jammed'); },
  facts: s => ({ enginesTaken: taken(s), seedsKept: seed(s), neighbourRobbed: hasLoad(s, 'engine-4'), noteLeft: done(s, 'note'), dronesBlind: flagged(s, 'jammed') }),
  objectives: s => { const f = s.campaign; return [['lift', 'Lever les moteurs des trois machines mortes', [1, 2, 3].filter(n => hasLoad(s, `engine-${n}`) || s.sortie.parts[`reaper-${n}`].destroyed).length, 3], ['choice', 'Décider pour la batteuse du voisin', s.decision.resolved], ['report', 'Livrer la grange', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`MOTEURS À BORD ${f.enginesTaken}`, `SACS DE SEMENCES ${f.seedsKept} / 3`, f.dronesBlind ? 'DRONES AVEUGLES' : 'RELAIS DES DRONES ACTIF']; },
  decisionBody: () => 'La batteuse d’à côté tourne. Son moteur vaut les trois autres. Le voisin a voté contre la coopérative, il livre à la réquisition, et il dort. Le prendre finance un mois. Le laisser, c’est un moteur de moins, et un voisin.',
  check(s, need) { for (const n of ENGINES) need(s.sortie.loads[`engine-${n}`].at === s.sortie.jobs[`engine-${n}`].completedAt, 'moteur sans levage'); need(!flagged(s, 'jammed') || done(s, 'jam') || s.sortie.parts.relay.destroyed, 'relais coupé sans geste'); },
  crew: f => ({ tess: f.neighbourRobbed ? 'Tess : « Quatre moteurs. Le quatrième, je l’ai nettoyé. J’ai gardé le chiffon. »' : 'Tess : « Trois moteurs, trois caractères. Le deuxième ment sur sa pression d’huile. »', sami: f.seedsKept === 3 ? 'Sami : « Trois sacs. Marta m’a mis une graine dans la main. Une seule. Elle a dit : pour comprendre. »' : `Sami : « ${3 - f.seedsKept} sac${f.seedsKept < 2 ? 's' : ''} de moins. J’ai demandé combien de repas. Elle m’a dit : combien d’années. »`, ilan: 'Ilan : « Champ quatre. Sur ma carte, c’est écrit “friche”. Je n’y touche pas. »' }),
  outcomeText: f => `Moteurs livrés : ${f.enginesTaken}. Sacs de semences sauvés : ${f.seedsKept} sur trois. ${f.neighbourRobbed ? 'La batteuse du voisin est arrêtée.' : 'La batteuse du voisin tourne.'}`,
  rows: f => [['MOTEURS', f.enginesTaken], ['SEMENCES', `${f.seedsKept} / 3`], ['VOISIN', f.neighbourRobbed ? 'Volé' : f.noteLeft ? 'Un mot laissé' : '—']],
  archiveTitle: 'Le champ des machines mortes', archiveState: r => `${r.enginesTaken} moteurs`, peopleCaption: 'La coopérative', situations: { here: 'Au champ' },
  story: r => [r.neighbourRobbed ? 'Le voisin a demandé partout qui avait fait ça. Marta a dit qu’elle ne savait pas. Il a dit : bien sûr.' : 'Le voisin est passé à la grange. Il a parlé du temps pendant une heure. Puis il a demandé à quelle heure on commençait.', r.seedsKept === 3 ? 'Les trois sacs ont été semés en ligne droite, pour une fois.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: 1, parts: f.enginesTaken, trust: { tess: f.enginesTaken >= 3 ? 1 : 0, sami: f.neighbourRobbed ? -2 : f.seedsKept - 1 } }),
});
