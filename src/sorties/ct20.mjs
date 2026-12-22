/** CT20 — « La soute de douze ». The cargo is alive, the hold is closed, and the engine warms it. */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const PAIRS = [['p1', 'Hana Vey et son frère'], ['p2', 'Deux mineurs du puits 9'], ['p3', 'Lio, onze ans, et Mira, sept ans'], ['p4', 'Un couple de la rue des Fours'], ['p5', 'Deux femmes sans papiers'], ['p6', 'Le vieux Kesh et son aide']];
const person = (s, id) => s.sortie.people[id], alive = s => PAIRS.filter(([id]) => !person(s, id).destroyed).length * 2, dead = s => 12 - alive(s), inside = s => PAIRS.filter(([id]) => person(s, id).state === 'aboard' && !person(s, id).destroyed);
const LIMIT = 82, delivered = s => done(s, 'deliver'), freed = s => done(s, 'open'), out = s => delivered(s) || freed(s) || !alive(s);

export const CT20_RULES = contract({
  id: 'CT20', after: 'MI14', capacity: 12, holdLosses: true, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ strike: completed.MI14?.strikePreserved === true }),
  unlocked: 'Le bureau prête un B-30 Bison. Douze places. Elles sont déjà prises.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Soute ouverte chez les mineurs' : 'Livraison au quai',
  opening: () => 'Comptable de route Orm : « Douze unités, soute ventilée, pertes en route tolérées. C’est la formule. Je compte à voix haute, si ça ne vous dérange pas. Ça m’aide. Douze. »',
  parts: [
    painted('hut', 2300, 220, 150, 500, ['pl08-6'], 'MACHINERIE DU PUITS 9', 'none', { drawH: 150 }),
    painted('quay', 3680, 260, 190, 900, s => [flagged(s, 'closed') && !delivered(s) ? 'mi32-station-1' : 'mi32-station-2'], 'QUAI DE LA STATION', 'none', { drawH: 170 }),
    painted('manifest', 760, 80, 70, 120, ['foundry-sites/consoles/manifest-sealed', 'foundry-sites/consoles/console-working', 'foundry-sites/consoles/manifest-copied'], 'BORDEREAU DE TRANSPORT', 'copy', { drawH: 76 }),
  ],
  people: () => PAIRS.map(([id, name]) => ({ id, name, x: 300, slots: 2, group: 2, state: 'aboard' })),
  gauges: { hold: { start: 34, min: 0, max: 100 }, breath: { start: 0, min: 0, max: 100 } }, flags: ['closed', 'knock'],
  alerts: [{ id: 'escort', delay: 7, units: [['rifle', 1500], ['buggy', 1340, 'gunner', 'AUTOCANON DE ROUTE'], ['rifle', 2960], ['rocket', 3080]], when: s => freed(s), reason: 'open', warning: 'Comptable Orm : « Ce n’est pas le quai. Ce n’est pas… Il faut que j’appelle. Pardon. Il faut que j’appelle. »', arrival: 'Escorte : « Chargement en fuite ! Récupérez tout ce qui marche ! »', cleared: 'La route est vide. La soute aussi.' }],
  clocks: [{ id: 'quay', label: 'FERMETURE DU QUAI', duration: 185, start: s => s.elapsed > 1, stop: out, expire(s, api) { api.flag('closed'); api.radio('Station : « Quai fermé. Les retards attendent dehors. Avec leur chargement. »'); } }],
  jobs: () => [
    { id: 'copy', at: 'manifest', time: 4, label: 'Copier le bordereau', when: s => !s.sortie.parts.manifest.destroyed, say: 'Ilan : « “Douze unités.” En face de l’unité neuf : “onze ans”. Quelqu’un a voulu l’écrire. Je ne sais pas qui, mais quelqu’un. »' },
    ...[1, 2, 3, 4, 5, 6].map(n => ({ id: `vent-${n}`, at: s => s.player.x, time: 5, label: 'Ouvrir la soute pour l’air', needs: n > 1 ? [`vent-${n - 1}`] : [], when: s => inside(s).length > 0 && s.sortie.gauges.hold > 55, done(s, api) { api.gauge('hold', 14); api.gauge('breath', 0); },
      say: s => n === 1 ? 'Une voix dans la soute : « Merci. … On est où ? Non. Ne dites pas. »' : n === 2 ? `Comptable Orm : « ${alive(s)}. On s’arrête souvent. Ce n’est pas un reproche. »` : 'Mira : « Il y a un trou dans le plancher. On voit la route. Elle va vite. »' })),
    { id: 'decision', at: 'hut', dx: -140, decision: true, label: 'Décider pour les douze' },
    { id: 'open', at: 'hut', time: 4, label: 'Ouvrir la soute chez les mineurs', when: s => choiceOf(s) === 'defy' && inside(s).length > 0, done(s, api) { for (const [id] of inside(s)) api.handOver(id); }, say: s => `Un mineur : « Par ici, par ici, baissez-vous. ${alive(s)} ? On a ${alive(s) > 8 ? 'huit' : 'assez de'} lits. On fera. »` },
    { id: 'deliver', at: 'quay', dx: -120, time: s => flagged(s, 'closed') ? 16 : 4, minTime: 4, label: s => flagged(s, 'closed') ? 'Attendre qu’on rouvre le quai' : 'Livrer la soute au quai', when: s => choiceOf(s) === 'obey' && inside(s).length > 0, done(s, api) { for (const [id] of inside(s)) api.handOver(id); }, say: s => `Station : « ${alive(s)} sur douze. ${dead(s) ? 'Dans la tolérance.' : 'Complet ? … Complet. C’est rare.'} »` },
    { id: 'report', at: s => freed(s) || !alive(s) && choiceOf(s) !== 'obey' ? 2700 : 3420, time: 3, label: 'Signer la feuille de route', when: s => s.decision.resolved && out(s) && (!freed(s) || s.sortie.alerts.escort.clearedAt !== null), say: s => `Comptable Orm : « ${alive(s)}. » Puis, plus bas : « ${dead(s) ? `Et ${dead(s)}. Je les compte aussi. Ce n’est pas la formule.` : 'Je recompte. C’est la première fois que ça tombe juste.'} »` },
  ],
  tick(s, dt, api) {
    if (out(s)) return;
    const { hold, breath } = s.sortie.gauges, moving = Math.abs(s.player.speed) > 4;
    api.gauge('hold', hold + dt * ((moving ? 2.7 : -1.6) + (s.player.heat > 60 ? 1.5 : 0)));
    api.gauge('breath', breath + dt * (hold > LIMIT ? 9 : -6));
    if (hold > 60 && !flagged(s, 'knock')) { api.flag('knock'); api.radio('On frappe contre la tôle. Trois coups, puis trois. Tess : « Ce n’est pas la machine. »'); }
    if (breath >= 100) { api.gauge('breath', 25); const [id, name] = inside(s).at(-1); api.loseAboard(id, `Dans la soute, on a cessé de frapper d’un côté. ${name}. Comptable Orm : « ${alive(s) - 2}. »`); }
  },
  facts: s => ({ aliveCount: alive(s), deadCount: dead(s), deliveredCount: delivered(s) ? alive(s) : 0, freedCount: freed(s) ? alive(s) : 0, vents: [1, 2, 3, 4, 5, 6].filter(n => done(s, `vent-${n}`)).length, manifestCopied: done(s, 'copy'), quayClosed: flagged(s, 'closed') }),
  objectives: s => { const f = s.campaign; return [['choice', 'Rouler jusqu’à la baraque des mineurs et décider', s.decision.resolved], ['cargo', choiceOf(s) === 'defy' ? 'Ouvrir la soute' : 'Mener la soute au quai', out(s)], ['report', 'Signer la feuille de route', f.reportTransmitted]]; },
  lines: s => { const g = s.sortie.gauges; return [`SOUTE ${Math.round(22 + g.hold * .36)} °C${g.hold > LIMIT ? ' · ILS N’ONT PLUS D’AIR' : ''}`, `${alive(s)} VIVANTS${dead(s) ? ` · ${dead(s)} MORTS` : ''}`, out(s) ? 'SOUTE VIDE' : g.hold > 55 ? 'FREINEZ ET OUVREZ LA SOUTE' : 'L’ARRÊT REFROIDIT, LA MARCHE CHAUFFE']; },
  decisionBody: s => `Ils sont ${alive(s)} dans la soute. Le quai de la station est à mille quatre cents mètres et il ferme. Ouvrir ici les rend aux mineurs ; l’escorte arrivera sept secondes après, et les baraques n’ont que huit lits.`,
  check(s, need) { for (const [id] of PAIRS) { const p = person(s, id); need(p.state === 'aboard' || p.state === 'handed', 'passager hors de la soute'); if (p.state === 'handed') need(p.arrivedAt === s.sortie.jobs[s.decision.choice === 'defy' ? 'open' : 'deliver'].completedAt, 'passager sorti sans ouverture'); } },
  crew: f => ({ tess: f.deadCount ? 'Tess : « La ventilation est dessinée sur le plan. Elle n’a jamais été montée. Il y a les trous de vis. »' : 'Tess : « J’ai percé onze trous dans la soute. Le bureau me facturera la tôle. »', sami: f.freedCount ? 'Sami : « Lio a demandé à conduire. Je l’ai laissé tenir le levier. Moteur coupé. »' : 'Sami : « Ils sont descendus tout seuls. Personne ne les a poussés. Je crois que c’est ça qui me gêne. »', ilan: f.manifestCopied ? 'Ilan : « Douze unités. J’ai trouvé neuf noms sur douze. Je continue. »' : 'Ilan : « Je n’ai que le chiffre. »' }),
  outcomeText: f => `${f.freedCount ? `Rendus aux mineurs : ${f.freedCount}.` : f.deliveredCount ? `Livrés à la station : ${f.deliveredCount}.` : 'Personne n’est sorti vivant de la soute.'}${f.deadCount ? ` Morts dans la soute : ${f.deadCount}.` : ''}`,
  rows: f => [['LIVRÉS', `${f.deliveredCount}`], ['ÉVADÉS', `${f.freedCount}`], ['MORTS DE CHALEUR', `${f.deadCount}`]],
  archiveTitle: 'La soute de douze', archiveState: r => r.freedCount ? 'Ouverte' : 'Livrée', peopleCaption: 'La soute', situations: { handed: 'Sorti de la soute' },
  story: r => [r.freedCount ? 'Les mineurs du puits 9 ont demandé douze rations de plus. Motif : « appétit ».' : 'Reçu : « Douze unités, conforme. » Le chiffre était imprimé d’avance.', r.deadCount ? 'On a lavé la soute deux fois. À hauteur d’enfant, il reste des traces de doigts dans la peinture.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.freedCount ? 3 : 0, parts: 2, trust: { sami: f.deadCount ? -3 : f.freedCount ? 4 : -1, tess: f.deadCount ? -3 : 2 } }),
});
