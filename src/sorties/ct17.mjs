/** CT17 — « L’épreuve du guet ». Three watchers, three ways of seeing: a lamp, an ear, a pair of eyes. */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

export const LAMP = 1300;
export const HOUND = 2150;
export const DESK = 3060;
/** Everything the watchers do is a function of the simulated clock: the player can learn it. */
export const beamAt = t => LAMP + 390 * Math.sin(t * .62);
export const truckAt = t => { const u = t % 21; return u < 10 ? HOUND - 1000 + u * 200 : null; }; // Its engine covers any footstep nearby.
export const readingAt = t => t % 9.5 < 6; // The commissar reads six seconds, then looks up.
const masked = s => { const x = truckAt(s.elapsed); return x !== null && Math.abs(x - s.player.x) < 760; };
const lampOn = s => !s.sortie.parts.lamp.destroyed && !done(s, 'wire');
const rise = (s, api, n) => api.gauge('seen', s.sortie.gauges.seen + n);

export const CT17_RULES = contract({
  id: 'CT17', after: 'MI14', exitJob: 'report',
  context: () => ({}),
  unlocked: 'Le bureau prête un CH-8 Chacal. Une nuit, un parcours, un chronomètre.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Registre du guet brûlé' : 'Titres remis au guet',
  opening: () => 'Tess : « Pas de toit, pas de blindage, pas de freins à mon goût. S’ils te voient, ne discute pas. Cours. »',
  parts: [
    painted('lamp', LAMP, 90, 176, 60, s => [lampOn(s) ? 'route/logistics/light-on' : 'route/logistics/light-off'], 'PROJECTEUR DU GUET', 'wire', { drawH: 176 }),
    painted('cable', 800, 70, 60, 80, ['foundry-sites/consoles/console-idle', 'foundry-sites/consoles/console-working', 'foundry-sites/consoles/console-complete'], 'BOÎTIER DU PROJECTEUR', 'wire', { drawH: 74 }),
    { id: 'hound', x: HOUND, w: 96, h: 60, hp: 140, wall: true, art: 'motion', motion: 'en39', label: 'CHIEN DE CONDUITE', drawW: 104 },
    painted('register', 3420, 100, 120, 160, ['mi30-1', 'mi30-2', 'mi30-3'], 'REGISTRE DE LA RUE NEUVE', 'burn', { drawH: 124 }),
  ],
  people: () => [{ id: 'ines', name: 'Ines Vaur, porteuse de titres', x: 520, slots: 1, state: 'here' }],
  gauges: { seen: { start: 0, min: 0, max: 100 } }, flags: ['spotted', 'late'],
  alerts: [{ id: 'patrol', delay: 4, units: [['rifle', 2500], ['rifle', 2620], ['buggy', 3760, 'gunner', 'AUTOCANON DU GUET']], when: s => flagged(s, 'spotted'), reason: 'spotted', warning: 'Sami : « Ils ont donné ta silhouette. Quatre secondes. Bouge. »', arrival: 'Guet : « Marcheur non annoncé ! Halte ! »', cleared: 'Le guet ne répond plus.' }],
  clocks: [{ id: 'relief', label: 'RELÈVE', duration: 190, start: s => done(s, 'titles'), stop: s => done(s, 'deliver') || done(s, 'burn'), expire(s, api) { api.flag('late'); api.flag('spotted'); api.radio('Sami : « La relève est là. Ils sont deux fois plus, et ceux-là ont dormi. »'); } }],
  jobs: () => [
    { id: 'titles', at: 'ines', time: 3, label: 'Prendre les titres de présence', when: s => !s.sortie.people.ines.destroyed, say: 'Ines Vaur : « Onze titres. On me dit : portez-les, et on vous laissera dormir. On me dit ça tous les mois. »' },
    { id: 'wire', at: 'cable', time: 4, label: 'Couper le projecteur', needs: ['titles'], when: s => lampOn(s) && !s.sortie.parts.cable.destroyed, say: 'Tess : « Coupé. Ça passera pour une panne. Ici tout passe pour une panne. »' },
    { id: 'decision', at: 'register', dx: -120, needs: ['titles'], decision: true, label: 'Décider pour les onze noms' },
    { id: 'deliver', at: 'register', time: 3, label: 'Remettre les onze titres au guet', when: s => choiceOf(s) === 'obey', say: 'Commissaire : « Onze. Très bien. La colonne partira demain, alors. … Demain matin, je veux dire. »' },
    { id: 'burn', at: 'register', time: 6, label: 'Brûler le registre du guet', when: s => choiceOf(s) === 'defy' && !s.sortie.parts.register.destroyed, done: (s, api) => { api.gauge('seen', s.sortie.gauges.seen + 45); }, say: 'Sami : « Ça brûle bien. Ils auront froid, demain, pour la distribution. Eux aussi, tu sais. Tout le quartier. »' },
    { id: 'report', at: 3760, time: 2, label: 'Rendre le chronomètre', when: s => done(s, 'deliver') || done(s, 'burn') || choiceOf(s) === 'defy' && s.sortie.parts.register.destroyed, say: s => `Observateur : « ${flagged(s, 'late') ? 'Hors délai.' : flagged(s, 'spotted') ? 'Repéré. Dans les temps, mais repéré.' : 'Dans les temps, sans contact. Très joli.'} Et les titres ? … Ce n’est pas une question de l’épreuve. »` },
  ],
  onStep(s, foot, api) { const d = Math.abs(foot.x - HOUND); if (d < 430 && !s.sortie.parts.hound.destroyed && !masked(s)) rise(s, api, 13 * (1 - d / 600)); },
  onHit(s, part, api) { rise(s, api, 30); },
  tick(s, dt, api) {
    if (!done(s, 'titles') || flagged(s, 'spotted')) return;
    const x = s.player.x, inBeam = lampOn(s) && Math.abs(beamAt(s.elapsed) - x) < 115, inSight = Math.abs(x - DESK) < 280 && !readingAt(s.elapsed), loud = s.projectiles.some(p => p.team === 'player');
    if (inBeam || inSight || loud) rise(s, api, dt * (inBeam ? 62 : inSight ? 46 : 30)); else rise(s, api, -dt * 7);
    if (s.sortie.gauges.seen >= 100) api.flag('spotted');
  },
  facts: s => ({ titlesDelivered: done(s, 'deliver'), registerBurned: done(s, 'burn') || choiceOf(s) === 'defy' && s.sortie.parts.register.destroyed, spotted: flagged(s, 'spotted'), late: flagged(s, 'late'), lampCut: !lampOn(s) }),
  objectives: s => { const f = s.campaign; return [['titles', 'Prendre les titres d’Ines Vaur', done(s, 'titles')], ['choice', 'Passer trois guets et décider', s.decision.resolved], ['act', choiceOf(s) === 'defy' ? 'Brûler le registre' : 'Remettre les titres', f.titlesDelivered || f.registerBurned], ['report', 'Rendre le chronomètre', f.reportTransmitted]]; },
  lines: s => { const x = s.player.x; return [flagged(s, 'spotted') ? 'REPÉRÉ' : `REPÉRÉ À ${Math.round(s.sortie.gauges.seen)} %`,
    x < 1760 ? lampOn(s) ? 'PROJECTEUR EN BALAYAGE' : 'PROJECTEUR ÉTEINT' : x < 2620 ? masked(s) ? 'UN CAMION COUVRE VOS PAS' : 'LE CHIEN ÉCOUTE VOS PAS' : readingAt(s.elapsed) ? 'LE COMMISSAIRE LIT' : 'LE COMMISSAIRE LÈVE LES YEUX']; },
  decisionBody: () => 'Remettre les titres retarde la colonne d’une nuit : le commissaire le sait, il laisse faire. Brûler le registre rend onze familles introuvables et prive tout le quartier de sa ration de la semaine, puisque c’est la même liste.',
  check(s, need) { need(!flagged(s, 'late') || s.sortie.clocks.relief.expiredAt !== null, 'retard sans relève'); need(!done(s, 'deliver') || s.decision.choice === 'obey', 'titres remis sans ordre'); },
  crew: f => ({ tess: 'Tess : « Huit tonnes. J’ai mis la main dessus et il a tremblé. On ne construit pas une chose pareille pour ramener les gens. »', sami: f.registerBurned ? 'Sami : « Onze familles qui n’existent plus. Et mille personnes sans pain jusqu’à mardi. »' : 'Sami : « Une nuit de gagnée. Ines a demandé si c’était une bonne nouvelle. J’ai dit oui trop vite. »', ilan: f.spotted ? 'Ilan : « Ton signalement fait quatre mots. Ils ont mis “petit”. »' : 'Ilan : « Aucune trace de passage. Même pas chez nous. Je l’écris quand même. »' }),
  outcomeText: f => `${f.registerBurned ? 'Le registre de la rue neuve est brûlé.' : 'Onze titres remis au guet.'} ${f.spotted ? 'Le Chacal a été repéré.' : 'Le Chacal n’a pas été vu.'}${f.late ? ' La relève était passée.' : ''}`,
  rows: f => [['REGISTRE', f.registerBurned ? 'Brûlé' : 'Intact'], ['TITRES', f.titlesDelivered ? '11 remis' : 'Gardés'], ['PASSAGE', f.spotted ? 'Repéré' : 'Inaperçu']],
  archiveTitle: 'L’épreuve du guet', archiveState: r => r.spotted ? 'Repéré' : 'Inaperçu', peopleCaption: 'Rue neuve', situations: { here: 'Chez elle' },
  story: r => [r.registerBurned ? 'Avis : « La distribution reprendra dès reconstitution des listes. » On les reconstitue de mémoire, et la mémoire a des trous très bien placés.' : 'La colonne est partie à six heures dix. Les onze étaient prêts depuis la veille ; ils avaient eu le temps de faire les lits.', 'Fiche d’épreuve : « Vitesse satisfaisante. » Il n’y a pas d’autre case.'],
  consequences: f => ({ suspicion: f.registerBurned ? 3 : f.spotted ? 1 : 0, parts: 2, trust: { sami: f.registerBurned ? 3 : 0, tess: f.spotted ? 0 : 2 } }),
});
