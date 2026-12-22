/** CT06 — « Les lettres sous la racine ». A house listed as empty, a demolition team on time, three hiding places. */
import { done, flagged, choiceOf, hasLoad, freeSlots } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const CACHES = [{ id: 'letters', x: 1760, name: 'Les lettres', art: 'pt01', spot: 'SOUS LE LIT', time: 4 }, { id: 'photos', x: 2060, name: 'La boîte à portraits', art: 'pt03', spot: 'DERRIÈRE LE POÊLE', time: 5 }, { id: 'map', x: 2360, name: 'Le carnet du passage', art: 'te01', spot: 'SOUS LA RACINE', time: 8 }];
const house = s => s.sortie.parts.house, got = s => CACHES.filter(c => hasLoad(s, c.id)), left = s => CACHES.filter(c => !done(s, c.id));

export const CT06_RULES = contract({
  id: 'CT06', after: 'MI10', capacity: 3, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ villageHabitable: completed.MI10?.villageHabitable === true }),
  unlocked: 'La maison des Morn est inscrite vide depuis lundi. Ils y habitaient encore mardi.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Refus de certifier la maison vide' : 'Maison certifiée vide, délai obtenu',
  opening: ({ campaign: { context } }) => context.villageHabitable ? 'Isa Morn : « Le village d’à côté, vous l’avez gardé debout. Le mien, ils le démolissent à six heures. Je voudrais trois choses. Trois, c’est tout. »' : 'Isa Morn : « Je ne demande pas la maison. Je sais, pour la maison. Je voudrais trois choses qui sont dedans. »',
  parts: [
    painted('house', 2060, 300, 210, 900, ['thyr/habitat/home-normal'], 'MAISON MORN — INSCRITE VIDE', 'none', { drawH: 250 }),
    ...CACHES.map((c, i) => painted(c.id, c.x, 66, 50, 90, [i === 2 ? 'thyr/habitat/root-normal' : c.art, i === 2 ? 'thyr/habitat/root-normal' : c.art], c.spot, c.id, { shown: s => !done(s, c.id), drawH: i === 2 ? 70 : 44 })),
    { id: 'crusher', x: 3180, w: 150, h: 92, hp: 420, art: 'painted', sprites: s => [s.sortie.parts.crusher.hp > 210 ? 'route/logistics/truck-normal' : 'route/logistics/truck-damaged'], job: 'none', label: 'ENGIN DE DÉMOLITION', drawH: 104, facing: -1, speed: 46 },
    painted('permit', 1320, 50, 74, 120, ['route/terminals/map-concealed', 'route/terminals/map-surveyed'], 'AVIS DE DÉMOLITION', 'notice', { drawH: 96 }),
  ],
  people: () => [{ id: 'isa', name: 'Isa Morn', x: 900, slots: 1, state: 'here' }, { id: 'bran', name: 'Bran Tolk, contremaître', x: 2700, slots: 1, state: 'here' }],
  loads: CACHES.map(c => ({ id: c.id, slots: 1 })), flags: ['razed'],
  alerts: [{ id: 'guard', delay: 5, units: [['rifle', 3000], ['rifle', 3100], ['rocket', 3280], ['drone', 2960]], when: s => choiceOf(s) === 'defy', reason: 'refusal', warning: 'Bran Tolk : « Vous ne signez pas. Bon. Moi j’appelle. Je suis obligé d’appeler, vous comprenez ? »', arrival: 'Bran Tolk : « Ils sont là. J’ai dit que la maison était vide. Pas que vous l’étiez. »', cleared: 'L’escorte du chantier est à terre.' }],
  clocks: [
    { id: 'works', label: 'DÉMOLITION À SIX HEURES', duration: 62, start: s => done(s, 'notice') && !(choiceOf(s) === 'obey'), stop: s => choiceOf(s) === 'obey' || !left(s).length || s.sortie.parts.crusher.destroyed, expire: raze },
    { id: 'grace', label: 'DÉLAI ACCORDÉ', duration: 110, start: s => choiceOf(s) === 'obey', stop: s => !left(s).length, expire: raze },
  ],
  jobs: () => [
    { id: 'talk', at: 'isa', time: 3, label: 'Demander où chercher', when: s => !s.sortie.people.isa.destroyed, say: 'Isa : « Les lettres sous le lit. Les portraits derrière le poêle. Et sous la racine, le carnet de mon mari. Il ne disait pas ce que c’était. Il disait : pas maintenant. »' },
    { id: 'notice', at: 'permit', time: 2, label: 'Lire l’avis', when: s => !s.sortie.parts.permit.destroyed, say: 'Sami : « “Bâtiment sans occupant, sans contenu, sans objection.” Il manque la signature d’un officier. La tienne irait très bien. »' },
    { id: 'decision', at: 1560, needs: ['notice'], decision: true, label: 'Répondre au contremaître' },
    ...CACHES.map(c => ({ id: c.id, at: c.id, time: c.time, label: c.id === 'map' ? 'Soulever la racine' : `Prendre ${c.name.toLowerCase()}`, when: s => !house(s).destroyed && freeSlots(s) >= 1 && done(s, 'notice'), done: (s, api) => api.load(c.id),
      say: { letters: 'Tess : « Un paquet, ficelé. Il y a du sable dedans. Du sable de la mer. Ici. »', photos: 'Tess : « Des gens assis. Des gens debout derrière des gens assis. Il y a des noms au dos. Beaucoup de noms. »', map: 'Tess : « Un carnet. Des croix, des distances en pas. Ce n’est pas un souvenir, ça. C’est un chemin. »' }[c.id] })),
    { id: 'report', at: s => s.sortie.people.isa.destroyed ? 700 : 960, time: 3, label: s => s.sortie.people.isa.destroyed ? 'Laisser ce qui reste aux voisins' : 'Rendre à Isa ce qui est à elle', when: s => s.decision.resolved && (!left(s).length || house(s).destroyed), say: s => s.sortie.people.isa.destroyed ? 'Sami : « Ses voisins prendront tout. Ils disent qu’ils savent où le mettre. »' : got(s).length === 3 ? 'Isa : « Les trois. Vous… Attendez, je m’assieds. Le carnet, gardez-le. Pas maintenant, c’est maintenant. »' : got(s).length ? 'Isa : « Merci. Non, ne dites rien. Merci. »' : 'Isa : « Ce n’est pas grave. Je me souviens de l’écriture. »' },
  ],
  onLost(s, part, api) { if (part.id === 'house') api.flag('razed'); if (part.id === 'crusher') api.radio('Bran Tolk : « Mon engin ! Il était loué ! »'); if (part.id === 'permit' && !done(s, 'notice')) api.fail('L’avis est détruit. Le chantier démolit sans attendre de réponse.'); },
  facts: s => ({ lettersSaved: hasLoad(s, 'letters'), portraitsSaved: hasLoad(s, 'photos'), passageMap: hasLoad(s, 'map'), saved: got(s).length, houseStands: !house(s).destroyed, certifiedEmpty: choiceOf(s) === 'obey' }),
  objectives: s => { const f = s.campaign; return [['notice', 'Lire l’avis de démolition', done(s, 'notice')], ['choice', 'Répondre au contremaître', s.decision.resolved], ['search', 'Fouiller les trois cachettes', house(s).destroyed ? 3 : 3 - left(s).length, 3], ['report', 'Rendre à Isa ce qui est à elle', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [f.houseStands ? 'MAISON DEBOUT' : 'MAISON DÉMOLIE', ...CACHES.map(c => `${c.spot} : ${hasLoad(s, c.id) ? 'À BORD' : house(s).destroyed ? 'PERDU' : '—'}`)]; },
  decisionBody: () => 'L’avis demande une signature : « bâtiment sans occupant, sans contenu ». Signez, et le contremaître vous laisse une centaine de secondes pour vider ce qui n’existe pas. La famille n’aura jamais habité là. Refusez, et l’engin garde son horaire, avec une escorte.',
  check(s, need) { for (const c of CACHES) need(s.sortie.loads[c.id].at === s.sortie.jobs[c.id].completedAt, 'objet sans recherche'); need(!flagged(s, 'razed') || house(s).destroyed, 'maison rasée debout'); },
  crew: f => ({ tess: f.certifiedEmpty ? 'Tess : « Tu as signé que personne n’habitait là. J’avais du sable de chez eux plein les gants. »' : 'Tess : « Une racine de quatre tonnes, soulevée au vérin. Pour un carnet. Je recommencerais. »', sami: f.portraitsSaved ? 'Sami : « Cent douze noms au dos des portraits. Neuf sont dans les refuges. J’ai commencé les autres. »' : 'Sami : « Isa m’a décrit les portraits. J’ai noté. Ce n’est pas pareil. »', ilan: f.passageMap ? 'Ilan : « Le mari comptait en pas. Des petits pas. Je convertis. C’est un vrai passage. »' : 'Ilan : « Une maison de moins. Je laisse le carré sur la carte. »' }),
  outcomeText: f => `${f.saved} objet${f.saved > 1 ? 's' : ''} sur trois rendu${f.saved > 1 ? 's' : ''} à la famille Morn. ${f.passageMap ? 'Le carnet indique un passage.' : ''} ${f.houseStands ? 'La maison est debout ce soir.' : 'La maison est démolie.'}`.replace('  ', ' '),
  rows: f => [['OBJETS RENDUS', `${f.saved} / 3`], ['PASSAGE', f.passageMap ? 'Relevé' : 'Inconnu'], ['REGISTRE', f.certifiedEmpty ? 'Maison déclarée vide' : 'Refus consigné']],
  archiveTitle: 'Les lettres sous la racine', archiveState: r => `${r.saved} sur 3`, peopleCaption: 'La maison Morn', situations: { here: 'Sur place' },
  story: r => [r.lettersSaved ? 'Les lettres commencent toutes par « Ne t’inquiète pas ».' : '', r.portraitsSaved ? 'Au refuge, on a posé les portraits face visible. Des gens s’arrêtent. Parfois ils retournent la carte et disent : oui.' : '', r.certifiedEmpty ? 'Registre du chantier : « Aucun occupant. Constaté par officier. »' : 'Registre du chantier : « Officier refuse de constater. »'].filter(Boolean),
  consequences: f => ({ suspicion: f.certifiedEmpty ? 0 : 3, parts: f.passageMap ? 2 : 1, trust: { sami: f.saved === 3 ? 3 : f.saved ? 1 : -1, tess: f.certifiedEmpty ? -1 : 2 } }),
});
function raze(s, api) { api.wreck('house'); for (const c of CACHES) if (!done(s, c.id)) api.wreck(c.id); api.radio('Isa : « C’est plus petit que je croyais, par terre. »'); }
