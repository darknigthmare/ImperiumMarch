/** CT13 — « Une pompe pour deux rives ». The repair takes seconds. The rule takes longer, and lasts. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const runs = s => done(s, 'prime') && !s.sortie.parts.pump.destroyed, quiet = s => s.enemies.every(e => e.dead || !e.active || Math.abs(e.x - 2060) > 700) || done(s, 'post');
const seats = s => ['iva', 'sorn'].filter(id => done(s, `call-${id}`) && !s.sortie.people[id].destroyed).length;
const law = s => done(s, 'post') ? choiceOf(s) === 'defy' ? 'shared' : 'imposed' : 'none';

export const CT13_RULES = contract({
  id: 'CT13', after: 'MI26', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ dry: completed.MI26?.dry === true }),
  unlocked: 'Jo Aster dit que la pompe marche presque. C’est le « presque » qui se bat.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Règle écrite par les deux rives' : 'Compteur imposé aux deux rives',
  opening: ({ campaign: { context } }) => context.dry ? 'Jo Aster : « La ville est à sec, alors tout le monde regarde cette pompe-ci. Deux quartiers. Chacun a un papier qui dit que c’est la sienne. »' : 'Jo Aster : « Une pompe, deux rives, deux papiers. Les papiers sont faux tous les deux. La soif est vraie des deux côtés. »',
  parts: [
    painted('pump', 2060, 156, 132, 460, ['mi26-1', 'mi26-2'], 'POMPE DU PONT-VIEUX', 'prime', { sprites: s => [runs(s) ? 'mi26-2' : 'mi26-1'] }),
    painted('belt', 1760, 90, 74, 180, ['rack'], 'COURROIE ET PIÈCES', 'fit', { drawH: 84 }),
    painted('table', 2360, 130, 78, 260, ['mi23-1', 'mi23-2', 'mi23-3'], 'TABLE DES DEUX RIVES', 'post', { drawH: 92 }),
    painted('valve-n', 1500, 80, 104, 240, ['mi28-1', 'mi28-2'], 'VANNE DE LA RIVE NORD', 'none', { sprites: s => [runs(s) ? 'mi28-3' : 'mi28-1'], drawH: 110 }),
    painted('valve-s', 2700, 80, 104, 240, ['mi28-1', 'mi28-2'], 'VANNE DE LA RIVE SUD', 'none', { sprites: s => [runs(s) ? 'mi28-3' : 'mi28-1'], drawH: 110 }),
  ],
  people: () => [{ id: 'iva', name: 'Iva Lorne, déléguée de la rive nord', x: 1240, slots: 1, state: 'here' }, { id: 'sorn', name: 'Sorn Adel, délégué de la rive sud', x: 2940, slots: 1, state: 'here' }],
  gauges: { talks: { start: 0, min: 0, max: 100 }, north: { start: 0, min: 0, max: 999 }, south: { start: 0, min: 0, max: 999 } },
  defended: s => alertReady(s, 'claim') && !done(s, 'post') && !s.sortie.alerts.claim.clearedAt ? ['pump'] : [],
  alerts: [{ id: 'claim', delay: 22, units: [['rifle', 3320, 'militia', 'MILICE DU PONT-VIEUX'], ['rifle', 3440, 'militia', 'MILICE DU PONT-VIEUX'], ['buggy', 3580, 'squad', 'CAMION-CITERNE']], when: s => done(s, 'prime'), reason: 'water', warning: 'Jo Aster : « Ça y est, elle coule, et ça y est, il y a un camion. Ils viennent la prendre “en attendant”. Affichez quelque chose. N’importe quoi de signé. »', arrival: 'Milicien : « La pompe est réquisitionnée par… par nous ! Poussez-vous ! »', cleared: 'Le camion-citerne ne remplira rien.' }],
  stoodDown: s => done(s, 'post'),
  jobs: () => [
    { id: 'fit', at: 'belt', time: 4, label: 'Prendre et poser la courroie', when: s => !s.sortie.parts.belt.destroyed, say: 'Tess : « Courroie de moissonneuse. Trop longue de deux doigts. On fera un nœud, et on n’en parlera à personne. »' },
    { id: 'prime', at: 'pump', time: 5, label: 'Amorcer la pompe', when: s => (done(s, 'fit') || s.sortie.parts.belt.destroyed) && !s.sortie.parts.pump.destroyed, say: 'Une voix, au nord : « Elle coule ! » Une voix, au sud : « Elle coule chez EUX ! »' },
    { id: 'decision', at: 'table', dx: -90, needs: ['prime'], decision: true, label: 'Décider qui écrit la règle' },
    ...[['iva', 'Iva Lorne', 'Iva Lorne : « Je viens. Je m’assieds. Je ne dis pas que je suis d’accord. »'], ['sorn', 'Sorn Adel', 'Sorn Adel : « Elle est déjà assise ? Alors je m’assieds aussi. En face. Pas à côté. »']].map(([id, name, say]) => ({ id: `call-${id}`, at: id, time: 3, label: `Inviter ${name}`, when: s => choiceOf(s) === 'defy' && !s.sortie.people[id].destroyed && !done(s, 'post'), say })),
    { id: 'post', at: 'table', time: 3, label: s => choiceOf(s) === 'defy' ? 'Afficher la règle des deux rives' : 'Sceller le compteur', when: s => s.decision.resolved && !s.sortie.parts.table.destroyed && (choiceOf(s) === 'obey' || s.sortie.gauges.talks >= 100),
      say: s => choiceOf(s) === 'defy' ? 'Iva Lorne lit : « Nord le matin, sud le soir. Le dimanche, les malades. Les deux seaux de mesure sont pendus ici, côte à côte. » Sorn Adel : « Et on change dans trois mois. » « Et on change dans trois mois. »' : 'Jo Aster : « Douze heures chacun, scellé, tampon. C’est juste. Personne n’a rien dit. C’est ça qui m’inquiète. »' },
    { id: 'report', at: 3060, time: 3, label: 'Relever les deux volumes', when: s => done(s, 'prime') && (done(s, 'post') || s.sortie.parts.pump.destroyed || s.sortie.parts.table.destroyed || choiceOf(s) === 'defy' && !['iva', 'sorn'].every(id => !s.sortie.people[id].destroyed)) && s.decision.resolved, say: s => `Jo Aster : « Nord, ${Math.round(s.sortie.gauges.north)} seaux. Sud, ${Math.round(s.sortie.gauges.south)}. Je l’écris au mur. Que tout le monde puisse m’engueuler. »` },
  ],
  tick(s, dt, api) {
    if (runs(s)) { api.gauge('north', s.sortie.gauges.north + dt * 2); api.gauge('south', s.sortie.gauges.south + dt * (law(s) === 'none' ? 1.1 : 2)); }
    if (choiceOf(s) === 'defy' && seats(s) === 2 && quiet(s) && s.sortie.gauges.talks < 100) { api.gauge('talks', s.sortie.gauges.talks + dt * 6); if (s.sortie.gauges.talks >= 100) api.radio('Sorn Adel : « Le dimanche, les malades. » Un silence. Iva Lorne : « … Le dimanche, les malades. Écrivez-le. »'); }
  },
  onLost(s, part, api) { if (part.id === 'pump') { api.radio('Jo Aster : « Voilà. Maintenant ils sont d’accord. »'); if (!done(s, 'prime')) api.fail('La pompe est détruite avant d’avoir coulé.'); } },
  facts: s => ({ pumpRunning: runs(s), rule: law(s), northBuckets: Math.round(s.sortie.gauges.north), southBuckets: Math.round(s.sortie.gauges.south), delegatesSeated: seats(s), militiaKilled: s.enemies.filter(e => e.dead).length }),
  objectives: s => { const f = s.campaign; return [['prime', 'Remettre la pompe en route', done(s, 'prime')], ['choice', 'Décider qui écrit la règle', s.decision.resolved], ['rule', 'Afficher une règle signée', done(s, 'post') || f.reportTransmitted], ['report', 'Relever les deux volumes', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [runs(s) ? `NORD ${f.northBuckets} SEAUX · SUD ${f.southBuckets} SEAUX` : 'POMPE À L’ARRÊT', { none: 'AUCUNE RÈGLE AFFICHÉE', shared: 'RÈGLE DES DEUX RIVES', imposed: 'COMPTEUR SCELLÉ' }[f.rule], choiceOf(s) === 'defy' && !done(s, 'post') ? `DISCUSSION ${Math.round(s.sortie.gauges.talks)} % · ${f.delegatesSeated} / 2 ASSIS` : ''].filter(Boolean); },
  decisionBody: () => 'Un compteur scellé, douze heures chacun : c’est juste, c’est posé en trois secondes, et ce sera votre règle. Faire asseoir les deux délégués prend du temps, demande du calme, et le résultat sera plus bizarre. Ce sera la leur. Le camion arrive dans tous les cas.',
  check(s, need) { need(law(s) !== 'shared' || done(s, 'call-iva') && done(s, 'call-sorn') && s.sortie.gauges.talks === 100, 'règle commune sans délégués'); need(s.sortie.gauges.north === 0 || done(s, 'prime'), 'eau sans pompe'); },
  crew: f => ({ tess: 'Tess : « Le nœud de la courroie tient. J’ai vérifié trois fois. La troisième, c’était pour le plaisir de l’entendre tourner. »', sami: f.rule === 'shared' ? 'Sami : « “Le dimanche, les malades.” Je n’aurais pas trouvé ça. Personne n’aurait trouvé ça tout seul. »' : f.rule === 'imposed' ? 'Sami : « Douze et douze. J’ai vu quelqu’un gratter le tampon avec l’ongle. Juste un peu. »' : 'Sami : « Deux papiers, toujours les mêmes, toujours faux. »', ilan: 'Ilan : « Une pompe, deux rives. J’ai mis un seul symbole. On m’a félicité des deux côtés. »' }),
  outcomeText: f => `${f.pumpRunning ? 'La pompe tourne.' : 'La pompe est perdue.'} ${{ shared: 'Les deux rives ont écrit leur règle.', imposed: 'Un compteur scellé partage l’eau.', none: 'Aucune règle n’a été affichée.' }[f.rule]}`,
  rows: f => [['EAU TIRÉE', `Nord ${f.northBuckets} · Sud ${f.southBuckets}`], ['RÈGLE', { shared: 'Écrite à deux', imposed: 'Imposée', none: 'Aucune' }[f.rule]], ['MILICIENS TUÉS', f.militiaKilled]],
  archiveTitle: 'Une pompe pour deux rives', archiveState: r => ({ shared: 'Règle commune', imposed: 'Compteur', none: 'Sans règle' })[r.rule], peopleCaption: 'La table du Pont-Vieux', situations: { here: 'À la table' },
  story: r => [r.rule === 'shared' ? 'Trois mois plus tard, la règle a changé. Le papier d’avant est resté dessous. On voit les deux.' : r.rule === 'imposed' ? 'Le compteur est exact. On l’appelle « le vôtre ».' : 'On remplit la nuit, chacun son tour, sans se saluer.'],
  consequences: f => ({ suspicion: 0, parts: f.pumpRunning ? 2 : 0, trust: { sami: f.rule === 'shared' ? 3 : 0, tess: f.pumpRunning ? 2 : -1 } }),
});
