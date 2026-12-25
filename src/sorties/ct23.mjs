/** CT23 — « La porte de la Continuité ». Three real impacts open it. After that, the machine is the only thing holding it. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted } from './kit.mjs';

export const DOOR = 1900; const FACE = DOOR - 150;
const impacts = s => ['ram-1', 'ram-2', 'ram-3'].filter(id => flagged(s, id)).length, opened = s => flagged(s, 'ram-3'), fallen = s => flagged(s, 'collapse');
/** The shoulder is in the frame and the feet are planted. Nothing else keeps six hundred people moving. */
export const holding = s => opened(s) && !fallen(s) && choiceOf(s) === 'defy' && !done(s, 'release') && Math.abs(s.player.x - DOOR) < 95 && s.player.braced && !s.player.move && Math.abs(s.player.speed) < 3;
const finished = s => done(s, 'close') || done(s, 'release') || fallen(s) || s.sortie.gauges.out >= 600;

export const CT23_RULES = contract({
  id: 'CT23', after: 'MI14', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ witnesses: completed.MI30?.witnessesLost ?? 0 }),
  unlocked: 'Le bureau prête un BR-2 Broyeur. Une porte, trois coups.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Porte tenue ouverte' : 'Porte refermée',
  opening: () => 'Directoire : « Station 4. Six cents charges à récupérer avant l’inspection. La porte est blindée de l’intérieur : prenez de l’élan. »',
  parts: [
    { id: 'door', x: DOOR, w: 170, h: 250, hp: 2600, wall: true, art: 'ram-door', label: 'PORTE DE LA STATION 4' },
    { id: 'hall', x: 2230, w: 420, h: 46, hp: 9000, wall: true, art: 'crowd', rows: 3, share: s => opened(s) ? 1 - s.sortie.gauges.out / 600 : 0, label: 'SIX CENTS CHARGES' },
    painted('index', 2620, 110, 130, 200, ['mi30-1', 'mi30-2', 'mi30-3'], 'FICHIER DE LA STATION', 'copy', { drawH: 126 }),
  ],
  halls: [{ from: 1990, to: 2900, sign: 'STATION 4' }],
  people: () => [],
  gauges: { out: { start: 0, min: 0, max: 600 }, rest: { start: 0, min: 0, max: 10 } }, flags: ['ram-1', 'ram-2', 'ram-3', 'collapse', 'first'],
  alerts: [
    { id: 'sorters', delay: 5, units: [['turret', 2480, 'gunner', 'AUTOMATE DE TRI'], ['turret', 2760, 'gunner', 'AUTOMATE DE TRI']], when: s => s.decision.resolved, reason: 'open', warning: 'Automate : « Sujet non trié. Sujet non trié. Sujet non trié. »', arrival: '', cleared: 'Les automates ne classent plus.' },
    { id: 'guard', delay: 16, units: [['rifle', 900], ['rocket', 780], ['rifle', 660]], when: s => choiceOf(s) === 'defy', reason: 'hold', warning: 'Sami : « Ils arrivent derrière toi. Tu ne peux pas te retourner, hein ? … Non. Tu ne peux pas. »', arrival: 'Garde : « Dégagez la porte ! Dégagez cette porte ! »', cleared: 'Plus rien dans votre dos.' },
  ],
  jobs: () => [
    { id: 'decision', at: DOOR, when: opened, decision: true, label: 'Décider pour la porte' },
    { id: 'close', at: DOOR, time: 4, label: 'Refermer la porte à l’épaule', when: s => choiceOf(s) === 'obey', say: 'Directoire : « Station reprise. Merci. Reculez, à présent, ils vont pousser un moment. »' },
    { id: 'release', at: DOOR, time: 2, label: s => `Lâcher la porte · ${Math.round(s.sortie.gauges.out)} sortis`, when: s => choiceOf(s) === 'defy' && s.sortie.gauges.out >= 100 && s.sortie.gauges.out < 600 && !fallen(s) && s.player.hull < s.player.maxHull * .45, say: 'Sami : « Ils ont vu la porte descendre. Il y a une femme qui a tendu les bras, pour la retenir. Les bras. »' },
    { id: 'copy', at: 'index', time: 5, label: 'Copier le fichier de la station', when: s => finished(s) && !fallen(s) && s.sortie.alerts.sorters.clearedAt !== null && !s.sortie.parts.index.destroyed, say: 'Ilan : « Un pâté de maisons entier, reclassé le même jour. Motif : “voisinage”. »' },
    { id: 'report', at: 1500, time: 3, label: 'Rendre la station', when: s => finished(s) && (!alertReady(s, 'guard') && choiceOf(s) === 'obey' || s.sortie.alerts.guard.clearedAt !== null), say: s => `Directoire : « ${s.sortie.gauges.out >= 600 ? 'La station est… vide. Vous nous rendez une station vide.' : done(s, 'close') ? 'Six cents. Le compte est bon.' : `${Math.round(600 - s.sortie.gauges.out)} à l’intérieur. Le reste sera récupéré individuellement.`} »` },
  ],
  onHit() {},
  tick(s, dt, api) {
    const p = s.player, g = s.sortie.gauges; api.gauge('rest', g.rest - dt);
    if (!opened(s) && p.x > FACE) { // The steel stops the shoulder: only a real run-up counts as an impact.
      if (g.rest <= 0 && p.speed > 26) { const n = impacts(s) + 1; api.flag(`ram-${n}`); api.gauge('rest', 1.6); api.limp(3); api.shove(FACE - 210 - p.x); api.radio(n === 1 ? 'Tess : « Un. Elle a sonné. Derrière, quelqu’un a crié, je crois. »' : n === 2 ? 'Tess : « Deux. Le cadre bouge. La file a reculé, à l’intérieur. »' : 'Tess : « Trois ! » Puis plus personne ne parle. Il y a trop de monde derrière cette porte.'); }
      else api.shove(FACE - p.x);
    }
    if (opened(s) && s.decision.resolved && s.sortie.parts.door.destroyed && !fallen(s)) { api.flag('collapse'); api.radio('Tess : « Le cadre ! Tu as cassé le cadre ! Le plafond descend dans les tunnels ! »'); }
    if (holding(s) && g.out < 600) {
      if (!flagged(s, 'first')) { api.flag('first'); api.radio('Sami : « Ils sortent. Ne bouge pas. Surtout ne bouge pas. Ils passent sous toi. »'); }
      const before = g.out; api.gauge('out', g.out + dt * 11);
      if (before < 300 && g.out >= 300) api.radio('Sami : « Trois cents. Il y a un homme qui touche ta patte en passant. Ils le font tous, maintenant. »');
      if (g.out >= 600) api.radio('Sami : « Le dernier porte la lampe de la salle. Il l’a décrochée. Il me l’a donnée. »');
    }
  },
  onLost(s, part, api) { if (part.id === 'door' && !opened(s)) for (const n of [1, 2, 3]) api.flag(`ram-${n}`); },
  flow: s => holding(s) && s.sortie.gauges.out < 600 ? [DOOR - 40, 1180, -1] : null,
  facts: s => ({ outCount: Math.round(s.sortie.gauges.out), leftCount: 600 - Math.round(s.sortie.gauges.out), doorClosed: done(s, 'close') || done(s, 'release'), collapsed: fallen(s), filesCopied: done(s, 'copy') }),
  objectives: s => { const f = s.campaign; return [['ram', 'Enfoncer la porte : trois impacts avec élan', impacts(s), 3], ['choice', 'Décider pour la porte', s.decision.resolved], ['door', choiceOf(s) === 'defy' ? 'Tenir la porte à l’arrêt, freins serrés' : 'Refermer la porte', finished(s)], ['report', 'Rendre la station', f.reportTransmitted]]; },
  lines: s => { const g = s.sortie.gauges; return [opened(s) ? `${Math.round(g.out)} / 600 SORTIS` : `IMPACTS ${impacts(s)} / 3 · PRENEZ DE L’ÉLAN`, fallen(s) ? 'LE CADRE EST ROMPU' : !opened(s) ? 'PORTE BLINDÉE' : holding(s) ? 'VOUS TENEZ LA PORTE' : choiceOf(s) === 'defy' && !finished(s) ? 'LA PORTE REDESCEND · REVENEZ SOUS LE LINTEAU' : 'PORTE OUVERTE']; },
  decisionBody: () => 'Refermer prend quatre secondes, et l’inspection trouvera ses six cents charges. Tenir la porte vous cloue sous le linteau près d’une minute, le dos aux gardes. Si vous bougez, elle redescend. Si vous tirez dans le cadre, le plafond suit.',
  check(s, need) { need(s.sortie.gauges.out === 0 || s.decision.choice === 'defy' && s.sortie.flags['ram-3'] !== null, 'sorties sans porte tenue'); need(s.sortie.gauges.out <= Math.max(0, s.elapsed - (s.sortie.flags['ram-3'] ?? s.elapsed)) * 11 + 2, 'foule trop rapide'); },
  crew: f => ({ tess: f.outCount >= 600 ? 'Tess : « L’épaule est morte. Je la garde comme ça. On voit les mains, dans la suie. »' : 'Tess : « Vérin d’épaule plié de six centimètres. Ça se redresse. »', sami: f.outCount ? `Sami : « ${f.outCount}. J’ai arrêté de compter à voix haute, ils croyaient que je les triais. »` : 'Sami : « Ils ont frappé à la porte jusqu’au matin. Ils avaient le même rythme que toi : trois coups. »', ilan: f.filesCopied ? 'Ilan : « Le fichier dit pourquoi. Ça ne sert à rien, mais c’est écrit. »' : 'Ilan : « Le fichier est resté là-bas. »' }),
  outcomeText: f => `${f.outCount ? `${f.outCount} personnes sorties de la station 4${f.leftCount ? `, ${f.leftCount} restées dedans` : ', personne n’y est resté'}.` : 'Personne n’est sorti de la station 4. Ils sont six cents.'}${f.collapsed ? ' Le cadre s’est effondré sur les tunnels.' : ''}`,
  rows: f => [['SORTIES', `${f.outCount} / 600`], ['RESTÉES', `${f.leftCount}`], ['PORTE', f.collapsed ? 'Effondrée' : f.doorClosed ? 'Refermée' : 'Ouverte']],
  archiveTitle: 'La porte de la Continuité', archiveState: r => `${r.outCount} sorties`,
  story: r => [r.outCount >= 600 ? 'Inspection de la station 4 : « Locaux propres. » Sur le seuil, quelqu’un avait laissé les numéros, en tas.' : r.outCount ? `On a cherché les ${r.outCount} pendant un mois. On demandait aux gens : avez-vous vu des inconnus ? Tout le monde répondait : non, des cousins.` : 'Inspection : « Six cents, conforme. » Il n’y a pas eu d’autre inspection.'],
  consequences: f => ({ suspicion: f.outCount ? 4 : 0, parts: 2, trust: { sami: f.outCount >= 600 ? 5 : f.outCount ? 2 : -4, tess: f.collapsed ? -2 : 1 } }),
});
