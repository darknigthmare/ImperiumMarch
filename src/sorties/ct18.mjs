/** CT18 — « Le carrefour des trois conduites ». Holding a point means deciding, every four seconds, who goes home. */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

export const POST = 1800;
const QUEUE = [{ id: 'night', name: 'Équipe de nuit', n: 3 }, { id: 'old', name: 'Benoît Farel, retraité', n: 1 }, { id: 'family', name: 'Famille Dann', n: 4 }, { id: 'water', name: 'Porteurs d’eau', n: 3 }, { id: 'girls', name: 'Apprenties du textile', n: 2 }];
const at = (s, id) => s.sortie.people[id], waiting = s => QUEUE.filter(g => at(s, g.id).state === 'here' && !at(s, g.id).destroyed), next = s => waiting(s)[0]?.id, through = s => QUEUE.filter(g => at(s, g.id).state === 'safe').reduce((n, g) => n + g.n, 0);
const stage = s => s.decision.resolved || next(s) !== 'family';

export const CT18_RULES = contract({
  id: 'CT18', after: 'MI14', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ relays: completed.MI03?.civilRelaysOnline ?? 0 }),
  unlocked: 'Le bureau prête une S-3 Sentinelle. « Votre présence suffira. »',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Cordon ouvert' : 'Famille Dann retenue',
  opening: () => 'Commissaire Aldous Rehn : « Vous n’avez rien à faire. Vous vous tenez là. Les gens voient la machine, ils sortent leur titre. C’est très calme, vous verrez. »',
  parts: [
    painted('barrier', POST, 200, 120, 340, s => [done(s, 'open') ? 'mi27-3' : 'mi27-1'], 'CORDON DE LA CONDUITE NORD', 'none', { drawH: 124 }),
    painted('desk', 1560, 110, 76, 160, ['pesee-0', 'pesee-2', 'pesee-4'], 'TABLE DU COMMISSAIRE', 'copy', { drawH: 84 }),
    painted('pipe', 2900, 190, 130, 420, ['mi26-1', 'mi26-2', 'mi26-3'], 'VANNE DE LA CONDUITE NORD', 'none', { sprites: s => [flagged(s, 'burst') ? 'mi26-2' : 'mi26-1'], drawH: 134 }),
  ],
  people: () => QUEUE.map((g, i) => ({ id: g.id, name: g.name, x: 1960 + i * 118, slots: g.n, group: g.n, hp: 110, state: 'here', adults: g.id !== 'family' })),
  gauges: { tension: { start: 18, min: 0, max: 100 } }, flags: ['crush', 'burst'],
  alerts: [{ id: 'garrison', delay: 14, units: [['rifle', 900], ['rifle', 1010], ['buggy', 700, 'gunner', 'AUTOCANON DE GARNISON'], ['rifle', 1120]], when: s => done(s, 'open'), reason: 'open', warning: 'Commissaire Rehn : « Interruption de contrôle à dix-sept heures quatre. Je suis obligé de le noter. Je suis navré, vraiment, je l’ai noté. »', arrival: 'Garnison : « Tout le monde assis ! Assis ! »', cleared: 'Le carrefour est libre. Personne ne s’assoit.' }],
  jobs: () => [
    ...QUEUE.filter(g => g.id !== 'family').map(g => ({ id: `check-${g.id}`, at: POST, time: 4, label: `Contrôler : ${g.name}`, when: s => next(s) === g.id && !done(s, 'open'), done(s, api) { api.walk(g.id, 820); api.gauge('tension', s.sortie.gauges.tension - 16); },
      say: { night: 'Un ouvrier : « Trois titres, trois tampons. On a fini à midi. Il est cinq heures. »', old: 'Benoît Farel : « Il est dans ma poche. Non. L’autre. Attendez. … Ne me regardez pas comme ça, d’en haut, je ne trouve plus rien. »', water: 'Une porteuse : « L’eau est tiède, maintenant. Elle était froide ce matin. »', girls: 'Une apprentie : « On peut courir ? Après la barrière, on peut courir ? »' }[g.id] })),
    { id: 'talk', at: POST, time: 3, label: 'Demander son titre à la famille Dann', when: s => next(s) === 'family' && !s.decision.resolved, say: 'Orel Dann : « Je n’en ai pas. J’ai soudé votre conduite mardi, la nord, celle-là. On m’a dit que le titre suivrait. » Son fils : « Papa a les mains brûlées. Montre-leur. »' },
    { id: 'decision', at: POST, needs: ['talk'], when: s => next(s) === 'family', decision: true, label: 'Décider pour la famille Dann' },
    { id: 'copy', at: 'desk', time: 5, label: 'Copier la fiche Dann avant classement', when: s => done(s, 'talk') && !s.sortie.parts.desk.destroyed, say: 'Ilan : « Trois lignes. “Titre : néant. Emploi : néant. Observation : a réparé la conduite.” Ils l’ont écrit eux-mêmes. »' },
    { id: 'hold', at: POST, time: 3, label: 'Retenir la famille pour vérification', when: s => choiceOf(s) === 'obey' && at(s, 'family').state === 'here' && !at(s, 'family').destroyed, done(s, api) { api.handOver('family'); api.gauge('tension', s.sortie.gauges.tension + 30); }, say: 'Commissaire Rehn : « Une nuit, deux au plus. C’est chauffé. … Une partie est chauffée. »' },
    { id: 'open', at: POST, time: 4, label: 'Lever la barrière et ouvrir le carrefour', when: s => choiceOf(s) === 'defy' && !done(s, 'open'), done(s, api) { for (const g of waiting(s)) api.walk(g.id, 820 + QUEUE.indexOf(QUEUE.find(q => q.id === g.id)) * 46); api.gauge('tension', 0); }, say: 'Sami : « Ils ne courent pas. Regarde. Ils passent en marchant, pour que ça ait l’air normal. »' },
    { id: 'report', at: 1420, time: 3, label: 'Rendre le carrefour à la relève', when: s => s.decision.resolved && !waiting(s).length && QUEUE.every(g => at(s, g.id).state !== 'walking' || at(s, g.id).destroyed) && (!done(s, 'open') || s.sortie.alerts.garrison.clearedAt !== null), say: s => done(s, 'open') ? 'Benoît Farel, de loin : « Je l’ai trouvé ! Mon titre ! Il était dans l’autre poche ! »' : 'Commissaire Rehn : « Treize contrôles, un cas. Vous voyez, c’est très calme. »' },
  ],
  tick(s, dt, api) {
    if (s.elapsed < 8 || done(s, 'open') || !waiting(s).length) return;
    const back = Math.abs(s.player.x - POST) > 330; // Stepping away gives the crowd some air, and checks nobody.
    api.gauge('tension', s.sortie.gauges.tension + dt * (back ? -4 : 1.1 + waiting(s).length * .32));
    if (s.sortie.gauges.tension >= 100 && !flagged(s, 'crush')) { api.flag('crush'); api.gauge('tension', 45); if (at(s, 'old').state === 'here') api.lose('old', 'Sami : « La foule a poussé. Le vieux monsieur est tombé contre la barrière. Il ne cherche plus. »'); else api.radio('Sami : « Ça pousse. Une femme est tombée, on l’a relevée. Recule un peu, laisse-leur de l’air. »'); }
    if (choiceOf(s) === 'obey' && done(s, 'hold') && !waiting(s).some(g => g.id !== 'girls') && !flagged(s, 'burst')) { api.flag('burst'); api.radio('Tess : « La conduite nord vient de lâcher. Au joint. Et le type qui sait la souder est dans leur cave. »'); }
  },
  facts: s => ({ passed: through(s), familyHeld: at(s, 'family').state === 'handed', familyThrough: at(s, 'family').state === 'safe', fileCopied: done(s, 'copy'), crush: flagged(s, 'crush'), waterOn: !flagged(s, 'burst') && !s.sortie.parts.pipe.destroyed }),
  objectives: s => { const f = s.campaign; return [['choice', 'Contrôler la file jusqu’à la famille Dann et décider', s.decision.resolved], ['queue', 'Vider la file', QUEUE.length - waiting(s).length, QUEUE.length], ['report', 'Rendre le carrefour', f.reportTransmitted]]; },
  lines: s => { const g = QUEUE.find(q => q.id === next(s)); return [`TENSION ${Math.round(s.sortie.gauges.tension)} %`, g ? `À LA BARRIÈRE : ${g.name.toLocaleUpperCase('fr-FR')}` : 'PERSONNE À LA BARRIÈRE', `${through(s)} PASSÉS${s.sortie.gauges.tension > 60 && stage(s) ? ' · RECULEZ POUR CALMER LA FILE' : ''}`]; },
  decisionBody: () => 'Retenir la famille ferme la file en trois secondes : elle part « pour vérification », et l’homme qui sait souder la conduite nord part avec elle. Ouvrir la barrière laisse passer tout le monde. La garnison sera là quatorze secondes plus tard.',
  check(s, need) { need((at(s, 'family').state === 'handed') === (s.sortie.jobs.hold.completedAt !== null), 'famille retenue sans ordre'); need(!flagged(s, 'burst') || s.decision.choice === 'obey', 'conduite rompue sans retenue'); },
  crew: f => ({ tess: f.waterOn ? 'Tess : « Dann a soudé sans masque. C’est propre. Je lui prends l’adresse. »' : 'Tess : « Trois jours sans eau pour le nord. J’ai proposé d’y aller. On m’a demandé mon titre. »', sami: f.familyHeld ? 'Sami : « Le petit a demandé si la machine avait un nom. J’ai dit la Sentinelle. Il a dit : non, un nom. »' : 'Sami : « Treize personnes. Aucune n’a couru. J’y repense. »', ilan: f.fileCopied ? 'Ilan : « La fiche Dann est chez nous. Chez eux, elle finira par dire autre chose. »' : 'Ilan : « On n’a pas la fiche. Il faudra dire le nom à voix haute, souvent. »' }),
  outcomeText: f => `Personnes passées : ${f.passed} sur treize. ${f.familyHeld ? 'La famille Dann est retenue.' : f.familyThrough ? 'La famille Dann est passée.' : ''} ${f.waterOn ? 'La conduite nord tient.' : 'La conduite nord a lâché.'}`.replace(/ {2}/g, ' '),
  rows: f => [['PASSÉS', `${f.passed} / 13`], ['FAMILLE DANN', f.familyHeld ? 'Retenue' : f.familyThrough ? 'Passée' : 'Perdue'], ['CONDUITE NORD', f.waterOn ? 'En eau' : 'Rompue']],
  archiveTitle: 'Le carrefour des trois conduites', archiveState: r => r.familyHeld ? 'Fermé' : 'Ouvert', peopleCaption: 'La file de dix-sept heures', situations: { here: 'À la barrière', handed: 'Retenu pour vérification', safe: 'Rentré' },
  story: r => [r.familyHeld ? 'Vérification terminée le neuvième jour. Le titre d’Orel Dann était prêt depuis mardi ; il était rangé à D.' : 'Le carrefour s’appelle toujours pareil. Mais quand on demande son chemin, on dit : là où la barrière était levée.', r.crush ? 'Benoît Farel avait bien son titre. Il était dans la doublure.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.familyHeld ? 0 : 3, parts: 2, trust: { sami: f.familyHeld ? -2 : 4, tess: f.waterOn ? 2 : 0 } }),
});
