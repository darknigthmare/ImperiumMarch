/**
 * CT21 — « La paroi des Tisserands ». The wall is an ordinary track whose x is the height climbed: 14 units a metre.
 * Contacts, reach and speed stay those of the walker; only the hold under each foot is new. `trial-renderer` turns the view.
 */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

export const WALL = Object.freeze({ from: 560, to: 3500, cell: 84, ledges: [[1330, 1520], [2560, 2750]], overhang: [2020, 2330], jets: [1780, 2910] });
const noise = n => { const x = Math.sin(n * 71.3 + 19.1) * 43758.5453; return x - Math.floor(x); };
export const onWall = x => x > WALL.from && x < WALL.to;
const over = x => x > WALL.overhang[0] && x < WALL.overhang[1];
const ledgeAt = x => WALL.ledges.some(([a, b]) => x > a && x < b);
/** 2: iron, holds. 1: crack, doubtful. 0: loose pipe, gives way under a hurried leg. */
export function holdAt(x) { if (!onWall(x) || ledgeAt(x)) return 2; const n = noise(Math.floor(x / WALL.cell)); return n > .5 ? 2 : n > .2 || over(x) ? 1 : 0; } // The overhang is reinforced concrete: poor, never loose.
export const gustAt = t => t % 15 > 11; // Four seconds in fifteen: the wind loads one side.
export const jetAt = (t, i) => (t + i * 4) % 11 < 4.5;
const jetOpen = (s, i) => !s.sortie.parts[`pipe-${i + 1}`].destroyed && jetAt(s.elapsed, i);
const inJet = (s, i) => Math.abs(s.player.x - WALL.jets[i]) < 125 && jetOpen(s, i);
export const metres = x => Math.max(0, Math.min(210, Math.round((x - WALL.from) / 14)));

export const CT21_RULES = contract({
  id: 'CT21', after: 'MI14', exitJob: 'report',
  context: () => ({}),
  unlocked: 'Le bureau prête un T-4 Tisserand. « Le seul qualifié pour la paroi. »',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Index copié pour les porteurs' : 'Index remis à l’Institut',
  opening: () => 'Institut : « Deux cent dix mètres. L’archive est au sommet, scellée. Si vous croisez des porteurs, ne les descendez pas : ils ne sont pas qualifiés. »',
  parts: [
    ...WALL.jets.map((x, i) => painted(`pipe-${i + 1}`, x, 80, 90, 90, ['foundry-sites/valves/closed'], 'CONDUITE DE CALOPORTEUR', 'none', { sprites: s => [jetOpen(s, i) ? 'foundry-sites/valves/jet' : 'foundry-sites/valves/warning'], drawH: 96 })),
    painted('cell', 3700, 110, 130, 320, ['mi22-1', 'mi22-2', 'mi22-3'], 'CELLULE D’ARCHIVE N° 6', 'drill', { drawH: 140 }),
  ],
  people: () => [{ id: 'ora', name: 'Ora, porteuse', x: 1360, slots: 1, state: 'here' }, { id: 'senn', name: 'Senn, porteur', x: 2590, slots: 1, state: 'here' }],
  gauges: { grip: { start: 100, min: 0, max: 100 }, fallen: { start: 0, min: 0, max: 4000 }, top: { start: 0, min: 0, max: 210 } }, flags: ['slipped'],
  alerts: [{ id: 'institute', delay: 5, units: [['rifle', 3960], ['drone', 4040], ['rifle', 4100]], when: s => s.player.x > 3260, reason: 'summit', warning: 'Sami : « Il y a une escouade de l’Institut sur la lèvre. Ils sont encordés. Pas toi. »', arrival: 'Institut : « Ne touchez pas à la cellule sans nous ! »', cleared: 'La lèvre du jardin est libre.' }],
  looks: { ora: 'en25', senn: 'en25' },
  jobs: () => [
    { id: 'ora', at: 'ora', time: 3, label: 'Souffler à la première vire', when: s => !s.sortie.people.ora.destroyed, say: 'Ora : « Tu montes à quatre pattes. C’est bien. Nous on monte à deux, et on pense à autre chose. Le fer tient. La fissure, demande-lui d’abord. Le tuyau ment. »' },
    { id: 'senn', at: 'senn', time: 3, label: 'Écouter à la seconde vire', when: s => !s.sortie.people.senn.destroyed, say: 'Senn : « Douze jardins détruits, dedans. Les noms, les jours, les quantités. Ma mère est au jardin quatre. Je ne demande pas. Je dis où elle est. »' },
    { id: 'decision', at: 'cell', dx: -90, decision: true, label: 'Décider pour l’index' },
    { id: 'drill', at: 'cell', time: 8, label: 'Forer le capot, plaqué', when: s => s.decision.resolved && !s.sortie.parts.cell.destroyed, say: s => choiceOf(s) === 'obey' ? 'Institut : « Remettez-nous le contenu en bas. Fermé. Vous n’avez pas lu, n’est-ce pas ? »' : 'Ilan : « Je copie. Continue de tenir. Ne me dis pas ce que tu vois en bas. »' },
    { id: 'reseal', at: 'cell', time: 4, label: 'Refermer la cellule', needs: ['drill'], when: s => choiceOf(s) === 'defy' && !s.sortie.parts.cell.destroyed, say: 'Tess : « Scellée. Une rayure sur le joint. Si quelqu’un la voit, c’est qu’il est monté. »' },
    { id: 'report', at: 420, time: 3, label: 'Rendre le Tisserand en bas', when: s => s.decision.resolved && (choiceOf(s) === 'obey' ? done(s, 'drill') : done(s, 'reseal')) || s.sortie.parts.cell.destroyed, say: s => s.sortie.parts.cell.destroyed && !done(s, 'drill') ? 'Institut : « Vous avez cassé la cellule. … On notera : sans contenu. »' : choiceOf(s) === 'defy' ? 'Institut : « Toujours scellée ? Alors échec de qualification. » Ilan, sur l’autre canal : « Trois cent huit noms. »' : 'Institut : « Trois cent huit entrées. Parfait. Il nous en manquait. »' },
  ],
  surface: (s, x) => ({ rise: 0, traction: onWall(x) ? .8 : 1 }),
  onStep(s, foot, api) {
    if (!onWall(foot.x)) return;
    const hold = holdAt(foot.x), grip = s.sortie.gauges.grip, sure = s.player.x < foot.x ? 1 : 1.35; // Going down loads a hold harder.
    if (hold === 2) api.gauge('grip', grip + 5); else if (hold === 1) api.gauge('grip', grip - 6 * sure);
    else { api.gauge('grip', grip - (grip < 45 ? 26 : 13) * sure); s.cameraShake = .6; }
  },
  tick(s, dt, api) {
    const x = s.player.x; if (metres(x) > s.sortie.gauges.top) api.gauge('top', metres(x));
    if (!onWall(x)) { api.gauge('grip', 100); return; }
    const flat = s.player.braced && !s.player.move; let drift = ledgeAt(x) ? 30 : over(x) ? flat ? -13 : -3.5 : flat ? 24 : -1.5;
    if (gustAt(s.elapsed) && !flat && !ledgeAt(x)) drift -= 8;
    for (const i of [0, 1]) if (inJet(s, i)) { drift -= flat ? 0 : 15; api.heat(dt * (flat ? 5 : 17)); }
    api.gauge('grip', s.sortie.gauges.grip + dt * drift);
    if (s.sortie.gauges.grip <= 0) {
      const drop = Math.min(180, x - WALL.from + 40); api.shove(-drop); api.limp(6); api.gauge('grip', 60); api.gauge('fallen', s.sortie.gauges.fallen + drop);
      if (!flagged(s, 'slipped')) { api.flag('slipped'); api.radio('Tess : « Décroché ! … Tu tiens ? Tu tiens. Quand ça tremble, plaque. Ne réfléchis pas, plaque. »'); }
      if (s.sortie.gauges.fallen > 1764) api.fail('Trois sections de chute. Le pilote est vivant, assis à côté de la machine. La machine, non.');
    }
  },
  facts: s => ({ indexGiven: done(s, 'drill') && choiceOf(s) === 'obey', indexCopied: done(s, 'reseal') || done(s, 'drill') && choiceOf(s) === 'defy', cellIntact: !s.sortie.parts.cell.destroyed, bearersMet: Number(done(s, 'ora')) + Number(done(s, 'senn')), metresFallen: Math.round(s.sortie.gauges.fallen / 14), summit: Math.round(s.sortie.gauges.top) }),
  objectives: s => { const f = s.campaign; return [['climb', 'Atteindre le sommet de la paroi', f.summit, 210], ['choice', 'Décider pour l’index', s.decision.resolved], ['drill', 'Forer la cellule', f.indexGiven || f.indexCopied && done(s, 'reseal') || !f.cellIntact], ['report', 'Redescendre et rendre la machine', f.reportTransmitted]]; },
  lines: s => { const x = s.player.x, g = s.sortie.gauges; return [`${metres(x)} M · ADHÉRENCE ${Math.round(g.grip)} %`, !onWall(x) ? 'SOL FERME' : ledgeAt(x) ? 'VIRE · SOUFFLEZ' : [0, 1].some(i => inJet(s, i)) ? 'CALOPORTEUR · PLAQUEZ-VOUS' : over(x) ? 'SURPLOMB · NE VOUS ARRÊTEZ PAS' : gustAt(s.elapsed) ? 'RAFALE · PLAQUEZ-VOUS' : 'FREINER PLAQUE LA CAPSULE ET REND L’ADHÉRENCE', g.fallen ? `${Math.round(g.fallen / 14)} M DE CHUTE SUR 126` : null].filter(Boolean); },
  decisionBody: () => 'La cellule tient l’index de douze jardins détruits : noms des porteurs, dates, quantités. L’Institut le veut pour compléter son registre. Le copier prend quatre secondes de plus, pour refermer, et l’épreuve sera notée comme un échec.',
  check(s, need) { need(!done(s, 'reseal') || s.decision.choice === 'defy', 'cellule refermée sans copie'); need(s.sortie.gauges.fallen === 0 || flagged(s, 'slipped'), 'chute sans décrochage'); },
  crew: f => ({ tess: f.metresFallen ? `Tess : « ${f.metresFallen} mètres de glissade en tout. J’ai compté les rayures. Tu as gardé les quatre pattes, c’est tout ce que je demande. »` : 'Tess : « Pas une rayure. Je ne savais pas que c’était possible. Ne me montre pas comment tu as fait. »', sami: f.bearersMet === 2 ? 'Sami : « Ora a demandé si la machine avait peur. J’ai dit que je lui poserais la question. »' : 'Sami : « Il y avait quelqu’un sur la vire. On est passés sans s’arrêter. »', ilan: f.indexCopied ? 'Ilan : « Trois cent huit noms. La mère de Senn est à la page quatre, comme il l’avait dit. »' : f.indexGiven ? 'Ilan : « Ils ont l’index. Maintenant leur registre est complet, et c’est le leur. »' : 'Ilan : « Rien. Du verre. »' }),
  outcomeText: f => `${f.indexCopied ? 'L’index des jardins détruits est copié, la cellule est refermée.' : f.indexGiven ? 'L’index est remis à l’Institut.' : 'La cellule est détruite, l’index avec elle.'}${f.metresFallen ? ` Chutes cumulées : ${f.metresFallen} mètres.` : ''}`,
  rows: f => [['INDEX', f.indexCopied ? 'Copié pour les porteurs' : f.indexGiven ? 'À l’Institut' : 'Perdu'], ['PORTEURS RENCONTRÉS', `${f.bearersMet} / 2`], ['CHUTES', `${f.metresFallen} m`]],
  archiveTitle: 'La paroi des Tisserands', archiveState: r => r.indexCopied ? 'Copié' : r.indexGiven ? 'Remis' : 'Perdu', peopleCaption: 'Sur les vires', situations: { here: 'Resté sur la vire' },
  story: r => [r.indexCopied ? 'Les Khelt lisent par douze. Il a fallu vingt-six soirs. Le vingt-septième, ils sont montés s’asseoir en haut.' : r.indexGiven ? 'Le registre de l’Institut compte désormais trois cent huit lignes de plus. En face de chacune : « clos ».' : 'Au pied de la paroi, on trouve encore des éclats de silice avec des morceaux de date.', 'Rapport d’épreuve : « Machine apte à la verticale. Pilote : à revoir. »'],
  consequences: f => ({ suspicion: f.indexCopied ? 1 : 0, parts: 2, trust: { ilan: f.indexCopied ? 5 : f.indexGiven ? -2 : -3, sami: f.bearersMet === 2 ? 2 : 0, tess: f.metresFallen > 60 ? -1 : 2 } }),
});
