/** MI26 — « Les comptes de la pluie ». Guns and civil pumps share one current; every disaster has a contract. */
import { done, flagged, freeSlots, hasLoad, alertReady, choiceOf } from './engine.mjs';
import { mission, painted, plural, countDone } from './kit.mjs';

const WALLS = [{ x: 2380, name: 'Sécheresse de Thyr', what: 'dette de pluie, onze ans' }, { x: 2780, name: 'Crue de Nacre', what: 'digue facturée deux fois' }, { x: 3180, name: 'Gel de Kharon', what: 'chaleur vendue au degré' }];
const wid = i => `wall-${i + 1}`, bal = (s, n) => done(s, `pump-${n}`), cut = (s, n) => done(s, `feed-${n}`) || s.sortie.parts[`feed-${n}`].destroyed;
const open = s => WALLS.map((_, i) => i).filter(i => !s.sortie.parts[wid(i)].destroyed && !done(s, `copy-${i + 1}`) && !done(s, `burn-${i + 1}`));

export const MI26_RULES = mission({
  id: 'MI26', capacity: 4, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ hungry: completed.MI25?.hungry ?? [], posted: completed.MI25?.figuresPosted === true }),
  locked: 'Notez qui mange et qui attend avant de chercher qui facture.', unlocked: 'Le centre des crédits de terraformation est ouvert les jours ouvrés. Nous sommes un jour ouvré.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Contrats à copier' : 'Dettes à brûler',
  opening: ({ campaign: { context } }) => context.hungry.length ? `Jo : « ${context.hungry[0]} attend toujours. Si vous trouvez là-bas pourquoi il manque une portion, j’aimerais le montant exact. »` : 'Jo : « La demi-ration tient. Trouvez qui a mangé l’autre moitié. »',
  halls: [{ from: 2080, to: 3500, sign: 'CRÉDITS' }],
  parts: [
    painted('pump-1', 1560, 146, 122, 280, ['mi26-1', 'mi26-2'], 'POMPE CIVILE OUEST'), painted('pump-2', 4180, 146, 122, 280, ['mi26-1', 'mi26-2'], 'POMPE CIVILE EST'),
    painted('feed-1', 1260, 92, 78, 170, ['rack'], 'COURANT MILITAIRE OUEST'), painted('feed-2', 4460, 92, 78, 170, ['rack'], 'COURANT MILITAIRE EST'),
    ...WALLS.map((w, i) => painted(wid(i), w.x, 150, 134, 240, s => [flagged(s, `ash-${i + 1}`) ? 'mi30-3' : done(s, `copy-${i + 1}`) || s.sortie.jobs[`copy-${i + 1}`].working ? 'mi30-2' : 'mi30-1'], w.name.toLocaleUpperCase('fr-FR'), 'none')),
  ],
  people: () => [{ id: 'oda', name: 'Oda Mell, commise aux signatures', x: 2580, slots: 1, state: 'here' }, { id: 'teo', name: 'Teo Varn, commis aux écritures', x: 3360, slots: 1, state: 'here' }],
  loads: WALLS.map((_, i) => ({ id: `copy-${i + 1}`, slots: 1 })), flags: ['dry', 'ash-1', 'ash-2', 'ash-3'], gauges: { water: { start: 100, min: 0, max: 100 } },
  defended: s => alertReady(s, 'purge') ? open(s).map(wid) : [],
  alerts: [
    { id: 'guns-1', delay: .5, units: [['turret', 1880, undefined, 'BATTERIE OUEST']], when: s => s.player.x > 700, reason: 'route', arrival: 'Tess : « Les canons et les pompes sont sur le même câble. Quelqu’un a trouvé ça malin. »', cleared: '' },
    { id: 'guns-2', delay: .5, units: [['turret', 3800, undefined, 'BATTERIE EST']], when: s => s.player.x > 2700, reason: 'route', arrival: '', cleared: '' },
    { id: 'purge', delay: 10, units: [['rifle', 4900, 'purge'], ['rocket', 5020, 'purge'], ['rifle', 5140, 'purge']], when: s => s.decision.resolved, reason: 'files', warning: 'Oda : « L’alarme incendie. Il n’y a pas d’incendie. C’est eux, l’incendie. »', arrival: 'Sami : « Ils visent les meubles. Pas nous. Les meubles. »', cleared: 'Le feu ne viendra pas aujourd’hui.' },
  ],
  stoodDown: (s, id) => id === 'guns-1' && cut(s, 1) || id === 'guns-2' && cut(s, 2),
  clocks: [{ id: 'fire', label: 'DESTRUCTION RÉGLEMENTAIRE DES FICHES', duration: 150, start: s => alertReady(s, 'purge'), stop: s => !open(s).length || done(s, 'report'), expire(s, api) { for (const i of open(s)) api.wreck(wid(i)); api.radio('Teo : « Voilà. Plus de dette. Plus de droit à l’eau non plus, c’était le même papier. »'); } }],
  jobs: () => [
    ...[1, 2].flatMap(n => [
      { id: `feed-${n}`, at: `feed-${n}`, time: 3, label: `Couper le courant militaire ${n === 1 ? 'ouest' : 'est'}`, when: s => !s.sortie.parts[`feed-${n}`].destroyed, say: n === 1 ? 'Tess : « Canon coupé. Pompe coupée. Va la rebrancher, vite, il y a une ville au bout du tuyau. »' : 'Tess : « Deuxième canon. Deuxième pompe. On apprend. »' },
      { id: `pump-${n}`, at: `pump-${n}`, time: 4, label: `Passer la pompe ${n === 1 ? 'ouest' : 'est'} sur le réseau civil`, when: s => cut(s, n) && !s.sortie.parts[`pump-${n}`].destroyed, say: n === 1 ? 'Pompiste : « Elle tourne ! Elle tourne mal, mais elle tourne ! »' : 'Tess : « Et de deux. Personne n’aura remarqué. C’est le but. »' },
    ]),
    { id: 'read', at: 'oda', time: 3, label: 'Demander à Oda ce qu’elle signe', when: s => !s.sortie.people.oda.destroyed, say: 'Oda : « Quarante par jour. Je les lis. Tout le monde croit que je ne les lis pas, c’est plus simple pour tout le monde. »' },
    { id: 'decision', at: wid(1), decision: true, label: 'Décider du sort des contrats' },
    ...WALLS.flatMap((w, i) => [
      { id: `copy-${i + 1}`, at: wid(i), time: 5, minTime: 5, label: `Copier « ${w.name} » (1 place)`, when: s => choiceOf(s) === 'defy' && open(s).includes(i) && freeSlots(s) >= 1, done: (s, api) => api.load(`copy-${i + 1}`), say: `Sami : « ${w.name} : ${w.what}. Signé avant la catastrophe. Avant. »` },
      { id: `burn-${i + 1}`, at: wid(i), time: 2, label: `Brûler « ${w.name} »`, when: s => choiceOf(s) === 'obey' && open(s).includes(i), done: (s, api) => api.flag(`ash-${i + 1}`), say: ['Jo : « Onze ans. Ça brûle bien, onze ans. »', 'Teo : « Il y avait les titres d’eau derrière. Même tiroir. Je voulais le dire. »', 'Tess : « Un degré, deux degrés, trois. J’en ai payé, de ceux-là. »'][i] },
    ]),
    { id: 'sign', at: 'oda', dx: -30, time: 3, needs: ['read'], label: 'Faire certifier les copies par Oda', when: s => !s.sortie.people.oda.destroyed && s.sortie.people.oda.state === 'here' && countDone(s, ['copy-1', 'copy-2', 'copy-3']) >= 2, say: 'Oda : « Copie conforme. C’est la première fois que c’est vrai. »' },
    { id: 'board-oda', at: 'oda', dx: 40, time: 2, label: 'Emmener Oda (1 place)', when: s => s.decision.resolved && s.sortie.people.oda.state === 'here' && !s.sortie.people.oda.destroyed && freeSlots(s) >= 1, done: (s, api) => api.board('oda'), say: 'Oda : « Mon manteau est au troisième. Tant pis pour mon manteau. »' },
    { id: 'board-teo', at: 'teo', time: 2, label: 'Emmener Teo (1 place)', when: s => s.decision.resolved && s.sortie.people.teo.state === 'here' && !s.sortie.people.teo.destroyed && freeSlots(s) >= 1, done: (s, api) => api.board('teo'), say: 'Teo : « Je n’ai rien lu. Je vous jure que je n’ai rien lu. C’est grave ? »' },
    { id: 'report', at: 4700, time: 3, label: 'Fermer les comptes', when: s => s.decision.resolved && !open(s).length || s.decision.resolved && choiceOf(s) === 'defy' && countDone(s, ['copy-1', 'copy-2', 'copy-3']) > 0, say: s => flagged(s, 'dry') ? 'Jo : « L’eau est coupée à quatre rues. J’ai quatre rues au téléphone. Une par une. »' : 'Jo : « L’eau coule encore. Je le note, on ne le note jamais. »' },
  ],
  tick(s, dt, api) {
    if (flagged(s, 'dry') || done(s, 'report')) return;
    const lost = [1, 2].filter(n => s.sortie.parts[`pump-${n}`].destroyed || cut(s, n) && !bal(s, n)).length;
    if (lost) api.gauge('water', s.sortie.gauges.water - dt * lost * 2.2);
    if (s.sortie.gauges.water <= 0) { api.flag('dry'); api.radio('Pompiste : « Plus de pression. Les réservoirs du haut se vident. L’hôpital est en haut. »'); }
  },
  facts: s => { const copied = WALLS.filter((_, i) => hasLoad(s, `copy-${i + 1}`)).map(w => w.name), burnt = WALLS.filter((_, i) => done(s, `burn-${i + 1}`) || s.sortie.parts[wid(i)].destroyed && !done(s, `copy-${i + 1}`)).map(w => w.name), p = s.sortie.people; return { contractsCopied: copied, contractsBurnt: burnt, rightsLost: burnt.length, certified: done(s, 'sign'), po02Acquired: copied.length >= 2 && done(s, 'sign'), water: Math.round(s.sortie.gauges.water), dry: flagged(s, 'dry'), pumpsCivil: countDone(s, ['pump-1', 'pump-2']), odaState: p.oda.destroyed ? 'dead' : p.oda.state, teoState: p.teo.destroyed ? 'dead' : p.teo.state }; },
  objectives: s => { const f = s.campaign; return [['choice', 'Atteindre les fiches et décider', s.decision.resolved], ['files', 'Copier ou détruire les contrats', f.contractsCopied.length + f.contractsBurnt.length > 0], ['report', 'Fermer les comptes', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [f.dry ? 'EAU COUPÉE — QUATRE RUES' : `PRESSION CIVILE ${f.water} %`, `${f.contractsCopied.length} COPIÉS · ${f.contractsBurnt.length} DÉTRUITS SUR 3`, f.certified ? 'COPIES CERTIFIÉES' : 'COPIES NON CERTIFIÉES']; },
  decisionBody: () => 'Chaque catastrophe a son contrat, signé avant elle. La même fiche porte la dette et le droit à l’eau. Brûler libère trois mondes de ce qu’ils doivent, ce soir, et de ce qu’on leur doit. Copier prend cinq secondes par tiroir, une place à bord, et laisse les dettes en vigueur jusqu’à ce que quelqu’un veuille bien lire.',
  check(s, need) { const j = s.sortie.jobs; for (let i = 1; i < 4; i++) { need(s.sortie.loads[`copy-${i}`].at === j[`copy-${i}`].completedAt, 'copie sans travail'); need(s.sortie.flags[`ash-${i}`] === j[`burn-${i}`].completedAt, 'cendre sans feu'); } need(!flagged(s, 'dry') || s.sortie.gauges.water === 0, 'coupure avec pression'); for (const id of ['oda', 'teo']) need(s.sortie.people[id].boardedAt === j[`board-${id}`].completedAt, 'commis monté sans arrêt'); },
  crew: f => ({ tess: f.dry ? 'Tess : « J’ai coupé l’eau d’une ville pour éteindre un canon. Voilà. C’est moi qui ai coupé. »' : 'Tess : « Deux pompes rebranchées sous le feu. J’aimerais qu’on me le demande plus gentiment la prochaine fois. »', sami: f.po02Acquired ? 'Sami : « PO02. Les dates de signature sont avant les dates de pluie. Il n’y a rien à ajouter. »' : f.rightsLost ? 'Sami : « On a brûlé la dette et le droit. Même papier, recto verso. »' : 'Sami : « Des copies sans certificat. Ils diront que je les ai tapées. »', ilan: f.odaState === 'aboard' ? 'Ilan : « Oda signe encore, dans le vide, avec le doigt. »' : 'Ilan : « Des gens comme ça, il y en a un par bureau. Celui qui lit. »' }),
  order: { status: 'Centre des crédits de terraformation, Méridien.', description: 'Deux batteries gardent le centre. Elles partagent leur courant avec les deux pompes qui alimentent la ville. À l’intérieur, trois murs de contrats et deux commis.', task: 'Neutraliser les batteries, garder l’eau, décider des contrats.', caution: 'Couper un courant militaire arrête aussi la pompe du même côté : rebranchez-la. À zéro, quatre rues n’ont plus d’eau.' },
  briefing: campaign => campaign?.completed?.MI25?.figuresPosted ? 'Des gens attendent devant la grille avec la feuille de Jo à la main.' : 'La rue est calme. Trop bien rangée.',
  outcomeText: f => `${f.contractsCopied.length} contrats copiés, ${f.contractsBurnt.length} détruits. ${f.po02Acquired ? 'PO02 est certifiée.' : 'PO02 n’est pas acquise.'} ${f.dry ? 'Quatre rues sont sans eau.' : `L’eau a tenu, à ${f.water} %.`}`,
  rows: f => [['CONTRATS COPIÉS', `${f.contractsCopied.length} / 3`], ['DROITS PERDUS', plural(f.rightsLost, 'registre')], ['PO02', f.po02Acquired ? 'Certifiée' : 'Non acquise'], ['EAU CIVILE', f.dry ? 'Coupée' : `${f.water} %`], ['ODA MELL', { aboard: 'À bord', here: 'Restée', dead: 'Morte' }[f.odaState]]],
  archiveTitle: 'Les contrats de la pluie', archiveState: r => r.po02Acquired ? 'PO02' : r.contractsBurnt.length ? 'Brûlés' : 'Copies seules', peopleCaption: 'Les commis', situations: { here: 'Resté à son bureau', aboard: 'À bord' },
  story: r => ['Contrat type, article 4 : « La présente aide est due dès la survenue de l’événement, laquelle est constatée d’avance. »', ...r.contractsBurnt.map(n => `« ${n} » : dette et droit à l’eau détruits ensemble.`), r.odaState === 'aboard' ? 'Oda Mell a emporté son tampon.' : 'Oda Mell n’a pas quitté le centre.'],
  consequences: f => ({ suspicion: 6, parts: 1 + f.pumpsCivil, trust: { tess: f.dry ? -5 : 3, sami: f.po02Acquired ? 5 : f.rightsLost ? -3 : 0, ilan: f.odaState === 'aboard' ? 2 : 0 } }),
});
