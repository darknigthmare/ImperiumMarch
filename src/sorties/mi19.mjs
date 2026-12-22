/** MI19 — « Les noms du convoi ». Seventeen people, twelve places, bracelets that keep talking. */
import { done, flagged, freeSlots, alertReady, alertCleared, choiceOf } from './engine.mjs';
import { mission, painted, plural } from './kit.mjs';

const GATE = 4760, FAMILIES = [
  { id: 'ansgar', name: 'Famille Ansgar', slots: 3, names: 'Rolf, Mina et Per Ansgar' }, { id: 'lind', name: 'Famille Tolv', slots: 2, names: 'Edor et Kari Tolv' }, { id: 'maas', name: 'Famille Maas', slots: 4, names: 'Yle Maas et ses trois enfants' },
  { id: 'orr', name: 'Les sœurs Orr', slots: 2, names: 'Hedda et Liv Orr' }, { id: 'hale', name: 'Famille Hale', slots: 3, names: 'Bodil Hale, son père alité et Nils' }, { id: 'brod', name: 'Famille Brod', slots: 3, names: 'Marit, Ole et Siv Brod' },
].map((item, i) => ({ ...item, x: 1500 + i * 170 }));
const SAY = { ansgar: 'Rolf : « Mina tient Per. Per tient le chien en peluche. On est trois, comptez trois. »', lind: 'Kari : « Ils ont mis le bracelet à mon mari et pas à moi. C’est pour ça qu’on est encore deux. »', maas: 'Yle : « Trois enfants, une seule corde. S’il faut choisir, vous ne choisissez pas. »',
  orr: 'Hedda : « On travaille toutes les deux. C’est nous qu’ils veulent garder. Les autres, ils veulent qu’on les cherche. »', hale: 'Bodil : « Papa a froid aux mains, pas aux pieds. Dites-le à votre médecin. »', brod: 'Marit : « On a attendu pour laisser passer les petits. On peut encore attendre un peu. »' };
const person = (s, id) => s.sortie.people[id];
const cut = (s, id) => done(s, `cut-${id}`);
const moved = s => FAMILIES.filter(f => person(s, f.id).state === 'safe');
const walking = s => FAMILIES.filter(f => person(s, f.id).state === 'walking' && !person(s, f.id).destroyed);
const count = (s, list) => list.reduce((n, f) => n + f.slots, 0);
const HOUNDS = ['hound-1', 'hound-2', 'hound-3'];
const plates = [3240, 3900];

export const MI19_RULES = mission({
  id: 'MI19', capacity: 12, seated: ['walking', 'safe'], escortRange: 560, exitJob: 'gate',
  context: ({ completed = {} } = {}) => ({ published: completed.MI18?.published === true, mara: completed.MI08 ? completed.MI08.roster?.people?.find?.(p => p.originalId === 'PN07')?.alive !== false : false, sheltered: completed.MI17?.sheltered.length ?? 0 }),
  locked: 'Refermez les archives de Sereis avant de répondre au message des familles.',
  unlocked: 'Six familles ont suivi un message de la Ligue jusqu’à un campement. L’Empire a suivi le même message.',
  decisionLabel: f => f.heldOpen ? 'Portillon tenu ouvert' : 'Portillon fermé à l’heure de la Ligue',
  opening: ({ campaign: { context } }) => context.mara ? 'Mara : « Douze lits. Je ne juge pas qui les mérite, je juge s’ils sont vides. Envoyez-les-moi un par un. »' : 'Kella : « Douze places dans la barge. Personne n’a de médecin là-bas, alors faites-les marcher tant qu’ils peuvent. »',
  parts: [
    painted('mast', 860, 120, 116, 260, ['mi18-antenne-2'], 'ÉMETTEUR DE LA LIGUE', 'message'),
    painted('horn', 2660, 150, 164, 360, ['pl05-4'], 'FORAGE ARRÊTÉ', 'horn'),
    ...plates.map((x, i) => ({ id: `plate-${i + 1}`, x, w: 300, h: 14, hp: 4000, wall: true, art: 'plate', gauge: `strain-${i + 1}`, label: `PLAQUE ${i + 1} · UN SEUL CONVOI À LA FOIS` })),
    painted('gate', GATE, 190, 142, 520, ['mi19-1', 'mi19-2', 'mi19-3'], 'PORTILLON DE RECENSEMENT', 'gate', { sprites: s => [done(s, 'gate') ? 'mi19-1' : s.sortie.jobs.gate.working ? 'mi19-2' : 'mi19-3'] }),
    painted('barge', 5160, 250, 128, 900, ['mi17-traineau-1'], 'BARGE À PATINS · 12 PLACES', 'none'),
    ...HOUNDS.map((id, i) => ({ id, x: 40 + i * 34, w: 66, h: 52, hp: 95, speed: 138 + i * 9, art: 'motion', motion: 'en39', drawW: 92, job: 'none', shown: s => s.sortie.parts[id].departedAt !== null, moving: s => !flagged(s, 'noise'), label: '' })),
  ],
  people: () => FAMILIES.map(f => ({ id: f.id, name: `${f.name} (${f.names})`, x: f.x, slots: f.slots, group: f.slots, state: 'here' })),
  flags: ['noise', 'found'], gauges: Object.fromEntries(plates.map((_, i) => [`strain-${i + 1}`, { start: 0, min: 0, max: 100 }])),
  alerts: [{ id: 'squad', delay: 8, units: [['buggy', 560, 'squad', 'CAMION DE RECLASSEMENT'], ['rifle', 470], ['rifle', 390], ['drone', 640]], reason: 'leak',
    warning: 'Haut-parleur : « Familles du message : restez où vous êtes. Les travailleurs d’un côté, les autres de l’autre. »', arrival: 'Sami : « Un camion, deux hommes, un drone. Ils appellent les enfants par leur numéro. »', cleared: 'Escouade arrêtée. Les fiches, elles, sont toujours ouvertes.' }],
  clocks: [
    { id: 'leak', label: 'COORDONNÉES DE LA LIGUE INTERCEPTÉES', duration: 100, start: s => FAMILIES.some(f => done(s, `call-${f.id}`)), stop: s => alertReady(s, 'squad') || done(s, 'gate'), expire: (s, api) => api.alert('squad', 'leak') },
    { id: 'convoy', label: 'BARGE', duration: 330, start: s => FAMILIES.some(f => done(s, `call-${f.id}`)), stop: s => done(s, 'gate'), expire: (s, api) => api.fail(`La barge est partie sans attendre. ${plural(count(s, moved(s)), 'personne')} étaient dedans.`) },
  ],
  jobs: () => [
    { id: 'message', at: 'mast', time: 3, label: 'Lire le journal de l’émetteur', say: 'Jun : « Le message est parti en clair, quarante minutes trop tôt. C’est quelqu’un de chez eux. Il voulait bien faire, ou il voulait autre chose. »' },
    ...FAMILIES.flatMap(f => [
      { id: `cut-${f.id}`, at: f.id, dx: -34, time: 2.5, label: `Couper le bracelet · ${f.name}`, when: s => person(s, f.id).state === 'here' && !person(s, f.id).destroyed && !done(s, 'gate'), say: `Tess : « Bracelet mort. ${f.name}, vous n’êtes plus nulle part. C’est une bonne nouvelle. »` },
      { id: `call-${f.id}`, at: f.id, dx: 34, time: 1, label: `Faire partir ${f.name} (${f.slots} places)`, when: s => person(s, f.id).state === 'here' && !person(s, f.id).destroyed && (choiceOf(s) === 'defy' || !moved(s).length && !s.decision.resolved) && walking(s).length < 2 && !done(s, 'gate') && freeSlots(s) >= f.slots, done: (s, api) => api.walk(f.id, GATE + 90), say: SAY[f.id] }]),
    { id: 'horn', at: 'horn', time: 6, label: 'Relancer le forage pour couvrir le signal des bracelets', done: (s, api) => api.flag('noise'), say: 'Tess : « Avec ce vacarme, les chiens n’entendent plus que lui. Nous non plus. »' },
    { id: 'decision', at: 'gate', dx: -70, decision: true, label: 'Fermer, ou tenir le portillon', when: s => moved(s).length > 0 },
    { id: 'gate', at: 'gate', time: 5, label: 'Fermer le portillon et larguer la barge', when: s => s.decision.resolved && !walking(s).length, say: s => `Milo : « ${count(s, moved(s))} places. Je lis les noms avant qu’on parte. Ceux d’en face aussi. »` },
    { id: 'report', at: 'gate', dx: 80, time: 3, needs: ['gate'], label: 'Signer le compte nominal', say: s => done(s, 'message') ? 'Sami : « Je mets le nom de celui qui a émis. La Ligue répondra de sa fuite. »' : 'Sami : « Je n’ai pas de coupable. J’ai une liste. »' },
  ],
  tick(s, dt, api) {
    const first = FAMILIES.find(f => done(s, `call-${f.id}`) && !cut(s, f.id));
    if (first && !flagged(s, 'noise')) for (const id of HOUNDS) if (s.sortie.parts[id].departedAt === null) api.move(id, GATE - 200);
    if (!flagged(s, 'noise') && !flagged(s, 'found') && HOUNDS.some(id => { const h = s.sortie.parts[id]; return !h.destroyed && h.departedAt !== null && (h.arrivedAt !== null || walking(s).some(f => !cut(s, f.id) && Math.abs(person(s, f.id).x - h.x) < 70)); })) { api.flag('found'); api.radio('Mara : « Le chien s’est arrêté devant eux. Il ne mord pas. Il attend quelqu’un. »'); api.alert('squad', 'hound'); }
    plates.forEach((x, i) => {
      const id = `strain-${i + 1}`, plate = s.sortie.parts[`plate-${i + 1}`]; if (plate.destroyed || Math.abs(s.player.x - x) > 150) return;
      const on = walking(s).filter(f => Math.abs(person(s, f.id).x - x) < 150); if (!on.length) return;
      api.gauge(id, s.sortie.gauges[id] + dt * 12); if (s.sortie.gauges[id] < 100) return;
      api.wreck(plate.id); api.limp(20); for (const f of on) api.lose(f.id, `Milo : « ${f.names}. La plaque a cédé sous eux et sous nous. »`);
    });
  },
  surface: (s, x) => ({ traction: plates.some((at, i) => s.sortie.parts[`plate-${i + 1}`].destroyed && Math.abs(x - at) < 150) ? .5 : 1 }),
  onLost(s, item, api) { if (HOUNDS.includes(item.id) && !flagged(s, 'noise')) api.alert('squad', 'hound-lost'); },
  failure: s => s.sortie.clocks.convoy.expiredAt !== null ? 'barge-gone' : 'walker-lost',
  facts: s => { const on = moved(s), lost = FAMILIES.filter(f => person(s, f.id).destroyed), out = FAMILIES.filter(f => !on.includes(f) && !lost.includes(f)); return {
    familiesEvacuated: on.map(f => f.id), familiesLeft: out.map(f => f.id), familiesLost: lost.map(f => f.id), evacuated: count(s, on), leftBehind: count(s, out), dead: count(s, lost), convoyTotal: count(s, FAMILIES), braceletsCut: FAMILIES.filter(f => cut(s, f.id)).length,
    houndsStopped: HOUNDS.filter(id => s.sortie.parts[id].destroyed).length, signalMasked: flagged(s, 'noise'), foundByHounds: flagged(s, 'found'), leakIdentified: done(s, 'message'), heldOpen: choiceOf(s) === 'defy', gateClosed: done(s, 'gate'), squadStopped: alertCleared(s, 'squad') }; },
  objectives: s => { const f = s.campaign; return [['families', 'Conduire des familles au portillon', Math.min(1, f.familiesEvacuated.length)], ['choice', 'Décider de l’heure de fermeture', s.decision.resolved], ['gate', 'Fermer et larguer la barge', f.gateClosed], ['report', 'Signer le compte nominal', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`${f.evacuated} À L’ABRI · ${count(s, walking(s))} EN CHEMIN · ${f.leftBehind - count(s, walking(s))} AU CAMPEMENT · ${f.dead} MORTS`, `${f.braceletsCut} / 6 BRACELETS COUPÉS${f.signalMasked ? ' · SIGNAL COUVERT' : f.foundByHounds ? ' · CONVOI REPÉRÉ' : ''}`]; },
  decisionBody: s => { const f = s.campaign; return `${plural(f.evacuated, 'personne')} ${f.evacuated > 1 ? 'sont passées' : 'est passée'}. ${plural(f.leftBehind, 'autre')} ${f.leftBehind > 1 ? 'restent' : 'reste'} au campement ou sur la glace, pour douze places. La Ligue demande de fermer maintenant : plus personne ne sera appelé, ceux qui marchent déjà passeront. Tenir ouvert permet de repartir en chercher, tant que la barge attend et qu’il reste des places.`; },
  check(s, need) {
    const scene = s.sortie; need(scene.flags.noise === scene.jobs.horn.completedAt, 'forage sans travail');
    for (const f of FAMILIES) need(scene.people[f.id].departedAt === scene.jobs[`call-${f.id}`].completedAt, 'famille partie sans appel');
    need(HOUNDS.every(id => scene.parts[id].departedAt === null || FAMILIES.some(f => scene.jobs[`call-${f.id}`].completedAt !== null && scene.jobs[`call-${f.id}`].completedAt <= scene.parts[id].departedAt)), 'chiens lâchés sans piste');
  },
  crew: f => ({ tess: `Tess : « ${plural(f.braceletsCut, 'bracelet')} dans la boîte à vis. Ils clignotent encore. »`, sami: `Sami : « ${f.evacuated} noms d’un côté, ${f.leftBehind} de l’autre. Je les ai écrits à la même taille. »`, ilan: f.dead ? 'Ilan : « Je les ai entendus passer sous la glace. »' : f.leftBehind > f.evacuated ? 'Ilan : « On a fermé une porte qui n’était même pas à nous. »' : 'Ilan : « La petite Ansgar m’a demandé mon numéro. J’ai dit que je n’en avais pas. »' }),
  order: { status: 'Banquise de Sereis. Six familles attendent au campement du message.', description: 'Dix-sept personnes, douze places dans la barge. Chaque bracelet de conduite signale celui qui le porte. Les chiens suivent les bracelets, l’escouade suit les chiens, et le message de la Ligue a été intercepté.', task: 'Couper les bracelets, faire marcher les familles jusqu’au portillon, décider quand il ferme.', caution: 'Il n’y a de corde que pour deux familles par voyage, et elles n’avancent que si le marcheur reste près d’elles. Ne vous arrêtez pas sur une plaque en même temps qu’un convoi. Abattre un chien appelle l’escouade.' },
  briefing: campaign => campaign?.completed?.MI18?.published ? 'Les dates sont publiques depuis la nuit dernière. Les familles se sont mises en route à cause d’elles.' : 'Personne ne sait encore pourquoi ces familles ont été choisies.',
  outcomeText: f => `${plural(f.evacuated, 'personne évacuée', 'personnes évacuées')} sur ${f.convoyTotal}, ${plural(f.leftBehind, 'laissée', 'laissées')} au campement, ${plural(f.dead, 'morte', 'mortes')}. ${f.leakIdentified ? 'La Ligue devra répondre de son message.' : 'La source de la fuite reste inconnue.'}`,
  rows: f => [['ÉVACUÉS', `${f.evacuated} / ${f.convoyTotal}`], ['LAISSÉS', String(f.leftBehind)], ['BRACELETS COUPÉS', `${f.braceletsCut} / 6`], ['MORTS', String(f.dead)], ['CHIENS DE CONDUITE', f.signalMasked ? 'Signal couvert' : `${f.houndsStopped} abattus`], ['FUITE DE LA LIGUE', f.leakIdentified ? 'Auteur identifié' : 'Non établie']],
  archiveTitle: 'Le compte nominal du convoi', archiveState: r => `${r.evacuated} évacués`, peopleCaption: 'Les six familles', situations: { here: 'Laissée au campement', safe: 'Évacuée par la barge' },
  story: r => [r.leakIdentified ? 'Journal de l’émetteur : « Coordonnées transmises en clair. Urgence. Signé : cellule 4. » Quarante minutes avant l’heure convenue.' : 'Le journal de l’émetteur n’a pas été lu.', 'Ordre de reclassement diffusé au haut-parleur : « Les dépendants sont conduits séparément. Les productifs les rejoindront à la fin de leur période. »'],
  consequences: f => ({ suspicion: 6, parts: 1, trust: { sami: f.leftBehind ? 1 : 4, ilan: f.dead ? -5 : f.evacuated >= 9 ? 5 : 0, tess: f.braceletsCut >= 4 ? 2 : 0, milo: f.evacuated >= 9 ? 3 : -1 } }),
});
