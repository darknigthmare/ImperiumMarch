/** CT10 — « Le pont qui craque ». The bridge counts every load, and one of the loads can be the walker's shoulder. */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted, plural } from './kit.mjs';

const CARS = [{ id: 'fuel', x: 1500, name: 'CITERNE', load: 5.5 }, { id: 'food', x: 1330, name: 'VIVRES', load: 4 }, { id: 'ward', x: 1160, name: 'INFIRMERIE', load: 4.5 }];
const FROM = 1880, TO = 2560, PIER = 2220, on = (s, c) => { const p = s.sortie.parts[c.id]; return !p.destroyed && p.x > FROM && p.x < TO; };
const standing = s => !flagged(s, 'fallen');
const over = s => CARS.filter(c => !s.sortie.parts[c.id].destroyed && (s.sortie.parts[c.id].arrivedAt !== null || !standing(s) && s.sortie.parts[c.id].x >= TO)), rolling = s => standing(s) && CARS.some(c => { const p = s.sortie.parts[c.id]; return p.departedAt !== null && p.arrivedAt === null && !p.destroyed; });
const shoulder = s => done(s, 'wedge') && s.player.braced && Math.abs(s.player.x - PIER) < 150;
const waiting = s => CARS.filter(c => s.sortie.parts[c.id].departedAt === null && !s.sortie.parts[c.id].destroyed);

export const CT10_RULES = contract({
  id: 'CT10', after: 'MI18', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ published: completed.MI18?.published === true }),
  unlocked: 'Trois voitures de secours attendent devant un pont que personne ne veut signer.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Passage une voiture à la fois' : 'Colonne engagée d’un seul tenant',
  opening: ({ campaign: { context } }) => context.published ? 'Hild Varga : « Depuis que les relevés sont publics, on nous laisse passer partout. Sauf ici. Ici, c’est le pont qui décide. »' : 'Hild Varga : « Trois voitures. Un pont. Il a craqué hier sous un chien. Un gros chien, mais quand même. »',
  parts: [
    { id: 'span', x: PIER, w: 720, h: 60, hp: 900, wall: true, art: 'trestle', job: 'none', label: '' },
    ...CARS.map(c => ({ id: c.id, x: c.x, w: 150, h: 84, hp: 380, wall: true, art: 'painted', sprites: ['mi17-traineau-3'], job: `send-${c.id}`, label: c.name, speed: 84, drawH: 96, moving: (s, p) => standing(s) || p.x >= TO })),
    painted('gauge', 1720, 60, 80, 160, ['mi18-batteries-1', 'mi18-batteries-2', 'mi18-batteries-3'], 'JAUGE DE PORTÉE', 'read', { drawH: 88 }),
  ],
  people: () => [{ id: 'hild', name: 'Hild Varga, cheffe de caravane', x: 960, slots: 1, state: 'here' }], flags: ['fallen'],
  gauges: { ice: { start: 60, min: 0, max: 100 }, strain: { start: 12, min: 0, max: 100 } },
  defended: s => CARS.filter(c => s.sortie.parts[c.id].departedAt !== null && s.sortie.parts[c.id].arrivedAt === null).map(c => c.id),
  alerts: [{ id: 'raid', delay: 8, units: [['rifle', 3160], ['drone', 3060], ['rifle', 3280], ['rocket', 3400]], when: s => s.decision.resolved, reason: 'column', warning: 'Sami : « Des reclasseurs, à la sortie du pont. Ils attendaient que quelqu’un s’engage. »', arrival: 'Reclasseur : « Véhicules sans plaque ! Personne ne quitte le pont ! »', cleared: 'La rive est est libre.' }],
  jobs: () => [
    { id: 'read', at: 'gauge', time: 2, label: 'Lire la jauge de portée', when: s => !s.sortie.parts.gauge.destroyed, say: 'Tess : « La moitié de sa charge, c’est de la glace. Si on la fait tomber, il oublie qu’il est vieux. »' },
    ...[1980, 2440].map((x, i) => ({ id: `ice-${i + 1}`, at: x, time: 4, label: `Faire tomber la glace, travée ${i ? 'est' : 'ouest'}`, when: standing, done: (s, api) => api.gauge('ice', s.sortie.gauges.ice - 30), say: i ? 'Tess : « Deux tonnes de moins. Tu entends ? Il ne dit plus rien. »' : 'Tess : « Deux tonnes au fond du ravin. Il a soupiré, je te jure. »' })),
    { id: 'wedge', at: PIER, time: 4, label: 'Crocheter la tête de la pile centrale', when: standing, say: 'Tess : « Quand tu t’ancres ici, on prend la moitié. Dès que tu lèves un pied, il reprend tout. »' },
    { id: 'decision', at: 1660, decision: true, label: 'Régler le passage', when: s => done(s, 'read') || s.sortie.parts.gauge.destroyed },
    { id: 'column', at: 1700, time: 3, label: 'Engager toute la colonne', when: s => choiceOf(s) === 'obey' && standing(s), done(s, api) { CARS.forEach((c, i) => api.move(c.id, 2960 - i * 170)); }, say: 'Hild Varga : « Tout le monde derrière moi. Si ça craque, on accélère. Personne ne freine sur un pont. »' },
    ...CARS.map((c, i) => ({ id: `send-${c.id}`, at: s => done(s, 'wedge') ? PIER : 1700, time: 2, label: `Appeler : ${c.name.toLowerCase()}`, when: s => choiceOf(s) === 'defy' && standing(s) && !rolling(s) && waiting(s)[0]?.id === c.id, done: (s, api) => api.move(c.id, 2960 - i * 170), say: ['Hild Varga : « La citerne. Doucement. C’est elle qui a peur, pas moi. »', 'Hild Varga : « Les vivres. Et ne mangez pas en conduisant. »', 'Hild Varga : « L’infirmerie en dernier. Ils ont dit : si ça casse, vous aurez besoin de nous de ce côté. »'][i] })),
    { id: 'report', at: 3060, time: 3, label: 'Compter les voitures', when: s => s.decision.resolved && (!standing(s) || !rolling(s) && !waiting(s).length), say: s => over(s).length === 3 ? 'Hild Varga : « Trois. Je ne regarde pas derrière. Il est encore debout ? Ne me dites pas. »' : 'Hild Varga : « On fera le tour. Six jours. On fera le tour. »' },
  ],
  tick(s, dt, api) {
    if (!standing(s)) return;
    const load = CARS.filter(c => on(s, c)).reduce((n, c) => n + c.load, 0), ice = s.sortie.gauges.ice;
    api.gauge('strain', s.sortie.gauges.strain + dt * (load ? load * (.55 + ice / 100) * (shoulder(s) ? .5 : 1) : -5));
    if (s.sortie.gauges.strain >= 100) { api.flag('fallen'); for (const c of CARS) if (on(s, c)) api.wreck(c.id); api.wreck('span'); api.radio('Tess : « Il lâche. Il lâche ! … Il a lâché. »'); }
  },
  onLost(s, part, api) { if (part.id === 'span') api.flag('fallen'); if (part.id === 'ward') api.radio('Hild Varga : « L’infirmerie. Non. Dites-moi que c’était l’autre. »'); },
  facts: s => ({ vehiclesAcross: over(s).length, vehiclesLost: CARS.filter(c => s.sortie.parts[c.id].destroyed).length, bridgeStanding: standing(s), wardAcross: over(s).some(c => c.id === 'ward'), hullUsed: done(s, 'wedge') }),
  objectives: s => { const f = s.campaign; return [['read', 'Lire la jauge du pont', done(s, 'read') || s.sortie.parts.gauge.destroyed], ['choice', 'Régler le passage', s.decision.resolved], ['cross', 'Faire passer les trois voitures', standing(s) ? f.vehiclesAcross + f.vehiclesLost : 3, 3], ['report', 'Compter les voitures', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [standing(s) ? `PONT : ${Math.round(s.sortie.gauges.strain)} % DE SA LIMITE` : 'PONT EFFONDRÉ', `GLACE ${Math.round(s.sortie.gauges.ice)} %`, `${f.vehiclesAcross} / 3 PASSÉES`, done(s, 'wedge') ? 'ANCREZ-VOUS SUR LA PILE POUR LA SOULAGER' : 'PILE CENTRALE SANS APPUI']; },
  decisionBody: () => 'En colonne, les trois voitures passent en une fois et restent peu de temps sous les fusils. Le pont porte les trois. Une à une, il n’en porte qu’une, et la dernière attend longtemps sur la mauvaise rive. La glace pèse dans les deux cas.',
  check(s, need) { for (const c of CARS) need(s.sortie.parts[c.id].departedAt === (choiceOf(s) === 'obey' ? s.sortie.jobs.column.completedAt : s.sortie.jobs[`send-${c.id}`].completedAt), `voiture partie seule : ${c.id}`); },
  crew: f => ({ tess: f.hullUsed ? 'Tess : « Les vérins ont pris la moitié d’un pont. Ils sont fiers. Moi aussi. »' : 'Tess : « On n’a rien porté. On a regardé porter. »', sami: f.vehiclesLost ? `Sami : « ${plural(f.vehiclesLost, 'voiture')} au fond. Hild a donné les plaques de mémoire. »` : 'Sami : « Aucune plaque à rayer. Je range le crayon. »', ilan: f.bridgeStanding ? 'Ilan : « Pont praticable. J’ajoute : sans chien. »' : 'Ilan : « Ravin. Je retire le pont. »' }),
  outcomeText: f => `Voitures passées : ${f.vehiclesAcross} sur trois. ${f.bridgeStanding ? 'Le pont tient.' : 'Le pont est tombé.'}`,
  rows: f => [['VOITURES PASSÉES', `${f.vehiclesAcross} / 3`], ['PONT', f.bridgeStanding ? 'Debout' : 'Effondré'], ['INFIRMERIE', f.wardAcross ? 'Passée' : 'Restée ou perdue']],
  archiveTitle: 'Le pont qui craque', archiveState: r => `${r.vehiclesAcross} passées`, peopleCaption: 'La caravane', situations: { here: 'Avec la caravane' },
  story: r => [r.bridgeStanding ? 'Quelqu’un a peint sur la première planche : « un à la fois ». Quelqu’un d’autre a ajouté : « merci ».' : 'Il reste les deux piles. Elles se regardent.'],
  consequences: f => ({ suspicion: 1, parts: f.vehiclesAcross, trust: { tess: f.bridgeStanding ? 2 : -1, sami: f.vehiclesLost ? -f.vehiclesLost : 2 } }),
});
