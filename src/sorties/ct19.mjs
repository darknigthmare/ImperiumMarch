/** CT19 — « La hauteur du guet ». The walker marks; a battery nobody sees does the rest, five seconds later. */
import { done, choiceOf, flagged } from './engine.mjs';
import { contract, painted } from './kit.mjs';

export const FLIGHT = 5;
export const BLAST = 165;
const COLUMN = ['column-1', 'column-2', 'column-3'], FOOD = ['food-1', 'food-2'];
const gone = (s, ids) => ids.filter(id => s.sortie.parts[id].destroyed).length, landed = (s, n) => flagged(s, `salvo-${n}`);
const onRoad = s => s.player.x > 900 && s.player.x < 3300;
const mark = n => ({ id: `mark-${n}`, at: s => s.player.x, time: 4, label: `Tenir la marque pour la salve ${n}`, needs: n > 1 ? [`mark-${n - 1}`] : [], when: s => s.decision.resolved && onRoad(s) && (n === 1 || landed(s, n - 1)),
  done(s, api) { api.gauge(`x-${n}`, s.player.aimX); }, say: n === 1 ? 'Batterie : « Marque reçue. Cinq secondes. Vous pouvez détourner les yeux, c’est l’usage. »' : 'Batterie : « Deuxième marque reçue. Cinq secondes. »' });
const caravan = (id, x, sprites, w, h, label, hp, more) => ({ ...painted(id, x, w, h, hp, sprites, label, 'none', { lift: 196, speed: 26, moving: s => s.elapsed > 6, ...more }) });

export const CT19_RULES = contract({
  id: 'CT19', after: 'MI14', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ arrived: completed.MI09?.migratorsArrived ?? 0 }),
  unlocked: 'Le bureau prête un C-11 Cormoran. « Vous marquez. Vous ne descendez pas. »',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Marques posées hors de la colonne' : 'Colonne marquée',
  opening: () => 'Batterie : « Une colonne sur la route haute, cinq taches. Deux marques suffisent. Vous serez trop loin pour voir quoi que ce soit, ne vous inquiétez pas. »',
  parts: [
    caravan('column-1', 1500, [], 150, 60, 'TACHE 1', 200, { art: 'far-crowd' }), caravan('column-2', 1690, [], 150, 60, 'TACHE 2', 200, { art: 'far-crowd' }), caravan('column-3', 1880, [], 150, 60, 'TACHE 3', 200, { art: 'far-crowd' }),
    caravan('food-1', 1180, ['route/logistics/truck-normal'], 110, 52, 'TACHE 4', 220, { drawH: 46 }), caravan('food-2', 1030, ['route/logistics/truck-normal'], 110, 52, 'TACHE 5', 220, { drawH: 46 }),
    painted('refuge', 2960, 150, 90, 400, s => [s.sortie.parts.refuge.destroyed ? 'chemical/homes/destroyed' : 'chemical/homes/habitable'], 'TOIT AU BORD DE LA ROUTE', 'none', { lift: 196, drawH: 82 }),
    painted('log', 3560, 90, 80, 160, ['route/terminals/terminal-idle', 'route/terminals/terminal-working', 'route/terminals/terminal-done'], 'JOURNAL DE MARQUAGE', 'copy', { drawH: 88 }),
  ],
  people: () => [],
  gauges: { 'x-1': { start: 0, min: 0, max: 5000 }, 'x-2': { start: 0, min: 0, max: 5000 } }, flags: ['salvo-1', 'salvo-2', 'setoff'],
  alerts: [{ id: 'check', delay: 9, units: [['drone', 3500], ['rifle', 3420], ['drone', 3640]], when: s => choiceOf(s) === 'defy' && landed(s, 1), reason: 'miss', warning: 'Batterie : « Votre marque est à côté. … Elle est très à côté. On vous envoie quelqu’un pour vous aider à viser. »', arrival: 'Observateur : « Descendez de votre lunette, s’il vous plaît. »', cleared: 'Plus personne ne corrige vos marques.' }],
  jobs: () => [
    { id: 'look', at: s => s.player.x, time: 6, label: 'Tenir la lunette au grossissement maximum', when: s => onRoad(s) && !s.decision.resolved, say: 'Sami : « La tache deux porte la tache trois. Attends. Il y a une poussette. … Non, une brouette. Avec quelqu’un dedans. » Ilan : « “Dépendants séparés.” Ils les déplacent parce que quelqu’un ailleurs travaille mieux sans eux. »' },
    { id: 'decision', at: s => s.player.x, when: onRoad, decision: true, label: 'Répondre à la batterie' },
    mark(1), mark(2),
    { id: 'copy', at: 'log', time: 5, label: 'Copier le journal de marquage', when: s => landed(s, 2) && !s.sortie.parts.log.destroyed, say: 'Ilan : « Deux lignes : l’heure, la distance. À la colonne “nature de l’objectif”, un trait. Toutes les pages ont un trait. »' },
    { id: 'report', at: 3420, time: 3, label: 'Clore le marquage', when: s => landed(s, 2), say: s => `Batterie : « ${gone(s, COLUMN) ? 'Transfert interrompu. Beau travail de guet.' : gone(s, FOOD) ? 'Le ravitaillement est touché. Ça revient au même, en plus long.' : 'Rien. Deux salves dans un champ. Vous avez besoin de repos, pilote.'} »` },
  ],
  tick(s, dt, api) {
    if (s.elapsed > 6 && !flagged(s, 'setoff')) { api.flag('setoff'); for (const [i, id] of [...COLUMN, ...FOOD].entries()) api.move(id, s.sortie.parts[id].x + 2600 + i); }
    for (const n of [1, 2]) if (done(s, `mark-${n}`) && !landed(s, n) && s.elapsed >= s.sortie.jobs[`mark-${n}`].completedAt + FLIGHT) {
      api.flag(`salvo-${n}`); const x = s.sortie.gauges[`x-${n}`]; let hit = 0;
      for (const id of [...COLUMN, ...FOOD, 'refuge']) { const part = s.sortie.parts[id]; if (!part.destroyed && Math.abs(part.x - x) < BLAST) { api.wreck(id); hit++; } }
      s.cameraShake = 1; api.radio(hit ? 'Sami : « Ça a touché. La lunette est pleine de poussière. Je ne sais pas quoi te dire, je ne vois plus rien. »' : 'Sami : « Dans la terre. Les taches se sont couchées. … Elles se relèvent. Elles se relèvent. »');
    }
  },
  facts: s => ({ columnLost: gone(s, COLUMN), foodLost: gone(s, FOOD), refugeLost: s.sortie.parts.refuge.destroyed, looked: done(s, 'look'), logCopied: done(s, 'copy') }),
  objectives: s => { const f = s.campaign; return [['choice', 'Gagner le viaduc et répondre à la batterie', s.decision.resolved], ['marks', 'Poser deux marques', Number(landed(s, 1)) + Number(landed(s, 2)), 2], ['report', 'Clore le marquage', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign, n = done(s, 'mark-1') && !landed(s, 1) ? 1 : done(s, 'mark-2') && !landed(s, 2) ? 2 : 0; return [f.looked ? 'DES GENS, À PIED, ET DEUX CAMIONS DE VIVRES' : 'CINQ TACHES SUR LA ROUTE HAUTE', n ? `OBUS EN VOL · ${Math.max(0, Math.ceil(s.sortie.jobs[`mark-${n}`].completedAt + FLIGHT - s.elapsed))} S` : s.decision.resolved && !landed(s, 2) ? 'VISEZ LA ROUTE, FREINEZ, TENEZ LA MARQUE' : 'AUCUNE MARQUE EN COURS', `COLONNE ${3 - f.columnLost} / 3 · VIVRES ${2 - f.foodLost} / 2`]; },
  decisionBody: s => done(s, 'look') ? 'Marquer la colonne : la batterie fera le reste en dix secondes, et le journal n’aura qu’une heure et une distance. Marquer à côté, deux fois : c’est de l’insubordination, et cela se voit depuis la batterie. La colonne marche ; les obus mettent cinq secondes à tomber.' : 'Marquer la colonne, ou marquer à côté. À cette distance ce sont cinq taches. La lunette peut faire mieux si vous la tenez six secondes. La colonne marche ; les obus mettent cinq secondes à tomber.',
  check(s, need) { for (const n of [1, 2]) need(!landed(s, n) || s.sortie.jobs[`mark-${n}`].completedAt !== null && s.sortie.flags[`salvo-${n}`] >= s.sortie.jobs[`mark-${n}`].completedAt + FLIGHT - 1e-6, 'salve sans marque'); },
  crew: f => ({ tess: 'Tess : « Quatorze mètres et demi de haut, et pas une fenêtre vers le bas. Je l’ai signalé comme un défaut. On m’a répondu que non. »', sami: f.columnLost ? 'Sami : « Il y avait la brouette, dans la tache deux. Ou dans la trois. J’ai essayé de me souvenir laquelle. »' : f.foodLost ? 'Sami : « Ils ont marché sans les camions. Deux jours, je crois. Avec des enfants. »' : 'Sami : « Une des taches a fait un signe. Peut-être à nous. Peut-être qu’elle chassait une mouche. »', ilan: f.logCopied ? 'Ilan : « Quarante pages de traits. Je commence par la première. »' : 'Ilan : « Le journal est resté là-haut, avec notre écriture dedans. »' }),
  outcomeText: f => `${f.columnLost ? `Colonne touchée : ${f.columnLost} groupe${f.columnLost > 1 ? 's' : ''} sur trois.` : 'La colonne est passée.'}${f.foodLost ? ` Camions de vivres perdus : ${f.foodLost}.` : ''}${f.refugeLost ? ' La maison du bord de route est détruite.' : ''}`,
  rows: f => [['COLONNE', f.columnLost ? `${3 - f.columnLost} / 3 groupes` : 'Passée'], ['VIVRES', `${2 - f.foodLost} / 2 camions`], ['JOURNAL', f.logCopied ? 'Copié' : 'Laissé']],
  archiveTitle: 'La hauteur du guet', archiveState: r => r.columnLost ? 'Colonne frappée' : 'Colonne passée',
  story: r => [r.columnLost ? 'Au registre des transferts : « Interrompu. » La route haute est restée fermée une semaine. On a dit pour travaux.' : 'La colonne a dormi sous le viaduc. Quelqu’un a levé la tête, longtemps, puis a changé de côté.', r.looked ? 'Dans la marge du carnet de Sami : « brouette ». Souligné.' : 'Sami n’a rien écrit. Il dit qu’il n’a rien vu, et que c’est justement ça.'],
  consequences: f => ({ suspicion: f.columnLost ? 0 : 3, parts: 2, trust: { sami: f.columnLost ? -4 : f.foodLost || f.refugeLost ? -1 : 4, ilan: f.logCopied ? 2 : 0 } }),
});
