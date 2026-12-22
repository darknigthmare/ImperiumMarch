/** CT16 — « Les archives de ceux d’en bas ». Housing registers: dull, heavy, and the only proof that anyone lived there. */
import { done, flagged, choiceOf, hasLoad, freeSlots } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const BOOKS = [{ id: 'quay', name: 'Quai des Tanneurs', x: 2060, homes: 214 }, { id: 'stairs', name: 'Escaliers du Bas', x: 2340, homes: 168 }, { id: 'yards', name: 'Cours intérieures', x: 2620, homes: 305 }];
const kept = s => BOOKS.filter(b => hasLoad(s, b.id) || done(s, `copy-${b.id}`)), homes = s => kept(s).reduce((n, b) => n + b.homes, 0), left = s => BOOKS.filter(b => !hasLoad(s, b.id) && !done(s, `copy-${b.id}`) && !s.sortie.parts[b.id].destroyed);

export const CT16_RULES = contract({
  id: 'CT16', after: 'MI30', capacity: 3, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ wall: completed.MI30?.wall ?? 'untouched' }),
  unlocked: 'Le collectif des locataires a la clé de l’immeuble. Pas celle du bureau.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Registres copiés, originaux laissés' : 'Originaux emportés',
  opening: ({ campaign: { context } }) => context.wall === 'destroyed' ? 'Maud Kerr : « Vous avez brûlé le mur des fiches. Bien. Mais ici, si les registres brûlent, demain on n’a jamais habité nulle part. »' : 'Maud Kerr : « Six cent quatre-vingt-sept logements. Trois registres. S’ils les effacent ce soir, demain ils nous mettent dehors, et ce sera légal. »',
  halls: [{ from: 1820, to: 2860, sign: 'BUREAU DES LOGEMENTS' }],
  parts: [
    painted('gate', 1700, 180, 150, 420, ['mi31-1', 'mi31-2', 'mi31-3'], 'GRILLE DU BUREAU', 'gate', { drawH: 160 }),
    ...BOOKS.map(b => painted(b.id, b.x, 110, 120, 170, ['mi30-1', 'mi30-2', 'mi30-3'], b.name.toUpperCase(), 'none', { sprites: s => [hasLoad(s, b.id) ? 'mi30-3' : done(s, `copy-${b.id}`) ? 'mi30-2' : 'mi30-1'], drawH: 126 })),
    painted('furnace', 2820, 96, 110, 260, ['mi32-sectionneur-1', 'mi32-sectionneur-2', 'mi32-sectionneur-3'], 'PURGE DES ARCHIVES', 'halt', { drawH: 116 }),
  ],
  people: () => [{ id: 'maud', name: 'Maud Kerr, collectif des locataires', x: 1060, slots: 1, state: 'here' }, { id: 'clerk', name: 'Ansel Rook, commis de nuit', x: 2480, slots: 1, state: 'here' }],
  loads: BOOKS.map(b => ({ id: b.id, slots: 1 })), flags: ['burning'],
  alerts: [{ id: 'guard', delay: 16, units: [['rifle', 3240], ['rifle', 3360], ['buggy', 3520, 'gunner', 'AUTOCANON DE PLACE']], when: s => done(s, 'gate'), reason: 'gate', warning: 'Sami : « Alarme silencieuse. Elle n’est silencieuse que pour nous. »', arrival: 'Garde : « Bureau fermé au public ! »', cleared: 'Le bureau est à vous.' }],
  clocks: [{ id: 'purge', label: 'PURGE DES ARCHIVES', duration: 40, start: s => done(s, 'gate'), stop: s => done(s, 'halt') || !left(s).length || s.sortie.parts.furnace.destroyed, expire(s, api) { api.flag('burning'); for (const b of left(s)) api.wreck(b.id); api.radio('Ansel Rook : « Ça se fait tout seul. C’est prévu pour se faire tout seul. »'); } }],
  jobs: () => [
    { id: 'talk', at: 'maud', time: 3, label: 'Demander ce qu’il faut sauver d’abord', when: s => !s.sortie.people.maud.destroyed, say: 'Maud Kerr : « Tout. … Bon. Les cours. Trois cent cinq logements. Et moi, j’habite au quai. Vous voyez, je suis honnête. »' },
    { id: 'gate', at: 'gate', time: 5, label: 'Forcer la grille du bureau', when: s => !s.sortie.parts.gate.destroyed, say: 'Tess : « La serrure est neuve. Le mur, non. »' },
    { id: 'decision', at: 'gate', dx: 90, needs: ['gate'], decision: true, label: 'Décider pour les originaux' },
    { id: 'clerk', at: 'clerk', time: 3, needs: ['gate'], label: 'Parler au commis de nuit', when: s => !s.sortie.people.clerk.destroyed && !flagged(s, 'burning'), say: 'Ansel Rook : « Je ne peux pas l’arrêter. Je peux regarder ailleurs pendant que vous l’arrêtez. La manette rouge. Je regarde ailleurs. »' },
    { id: 'halt', at: 'furnace', time: s => done(s, 'clerk') ? 3 : 9, label: 'Couper la purge', needs: ['gate'], when: s => !s.sortie.parts.furnace.destroyed && !flagged(s, 'burning'), say: 'Tess : « Coupée. Ça sent le papier chaud. Pas brûlé. Chaud. »' },
    ...BOOKS.map(b => ({ id: b.id, at: b.id, time: 4, label: `Emporter : ${b.name} (${b.homes} logements)`, when: s => choiceOf(s) === 'obey' && !s.sortie.parts[b.id].destroyed && freeSlots(s) >= 1, done: (s, api) => api.load(b.id) })),
    ...BOOKS.map(b => ({ id: `copy-${b.id}`, at: b.id, time: 9, label: `Copier : ${b.name} (${b.homes} logements)`, when: s => choiceOf(s) === 'defy' && !s.sortie.parts[b.id].destroyed })),
    { id: 'report', at: 3060, time: 3, label: 'Remettre les registres au collectif', when: s => s.decision.resolved && !left(s).length, say: s => kept(s).length === 3 ? choiceOf(s) === 'defy' ? 'Maud Kerr : « L’original chez eux, la copie chez nous. S’ils changent une ligne, on la lira à voix haute. Dans la rue. »' : 'Maud Kerr : « Ils sont lourds. C’est bien. On se passera les volumes, un étage chacun. »' : kept(s).length ? 'Maud Kerr : « Et les autres ? Il faut que je monte leur dire. Je monte leur dire. »' : 'Maud Kerr : « Rien ? Alors on n’a qu’à rester assis chez nous, tous, et qu’ils viennent compter. »' },
  ],
  onLost(s, part, api) { const b = BOOKS.find(item => item.id === part.id); if (b && !hasLoad(s, b.id) && !flagged(s, 'burning')) api.radio(`Sami : « ${b.name}. ${b.homes} logements. Détruit. »`); if (part.id === 'gate' && !done(s, 'gate')) api.fail('La grille s’est effondrée dans l’entrée. Les registres ont brûlé derrière.'); },
  facts: s => ({ registersKept: kept(s).length, homesProven: homes(s), originalsLeft: choiceOf(s) === 'defy' && BOOKS.every(b => !s.sortie.parts[b.id].destroyed), purgeHalted: done(s, 'halt') || s.sortie.parts.furnace.destroyed, clerkHelped: done(s, 'clerk') }),
  objectives: s => { const f = s.campaign; return [['gate', 'Forcer la grille du bureau', done(s, 'gate')], ['choice', 'Décider pour les originaux', s.decision.resolved], ['books', 'Sauver les trois registres', 3 - left(s).length, 3], ['report', 'Les remettre au collectif', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`${f.homesProven} / 687 LOGEMENTS PROUVÉS`, `REGISTRES ${f.registersKept} / 3`, f.purgeHalted ? 'PURGE COUPÉE' : flagged(s, 'burning') ? 'LA PURGE BRÛLE' : done(s, 'gate') ? 'LA PURGE CHAUFFE' : 'BUREAU FERMÉ']; },
  decisionBody: () => 'Emporter les originaux prend quatre secondes par volume. Le collectif aura les preuves, et l’administration pourra jurer qu’elles sont fausses. Copier en prend neuf et laisse les originaux à leur place : deux versions qui devront rester d’accord. La purge chauffe déjà.',
  check(s, need) { for (const b of BOOKS) need(s.sortie.loads[b.id].at === s.sortie.jobs[b.id].completedAt, 'registre sans levage'); need(!flagged(s, 'burning') || s.sortie.clocks.purge.expiredAt !== null, 'incendie sans purge'); },
  crew: f => ({ tess: 'Tess : « Page quarante, il y a une tache de soupe. Page quarante et une aussi. J’aime ce registre. »', sami: f.registersKept === 3 ? 'Sami : « Six cent quatre-vingt-sept logements. J’ai cherché le mien. Escaliers du Bas, quatrième. “Pell, trois personnes.” »' : 'Sami : « J’ai cherché notre adresse. Le volume a brûlé, ou je n’ai pas bien cherché. »', ilan: 'Ilan : « Ils ont des numéros de cour qui ne sont sur aucun plan. J’ai recopié. »' }),
  outcomeText: f => `Registres sauvés : ${f.registersKept} sur trois, soit ${f.homesProven} logements prouvés. ${f.originalsLeft ? 'Les originaux sont restés en place.' : ''}`.trim(),
  rows: f => [['LOGEMENTS PROUVÉS', `${f.homesProven} / 687`], ['REGISTRES', `${f.registersKept} / 3`], ['COMMIS DE NUIT', f.clerkHelped ? 'A regardé ailleurs' : 'Non consulté']],
  archiveTitle: 'Les archives de ceux d’en bas', archiveState: r => `${r.homesProven} logements`, peopleCaption: 'Le bureau des logements', situations: { here: 'Sur place' },
  story: r => [r.registersKept === 3 ? 'L’avis d’expulsion est arrivé avec trois fautes et une date fausse. Maud l’a corrigé au crayon et renvoyé.' : r.registersKept ? 'Un immeuble sur deux a reçu l’avis. Dans l’autre, on a poussé les lits.' : 'Avis d’expulsion collective : « Occupants non répertoriés. »'],
  consequences: f => ({ suspicion: 2, parts: f.registersKept, trust: { sami: f.registersKept === 3 ? 4 : f.registersKept - 1, tess: 1 } }),
});
