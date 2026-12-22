/** CT05 — « Le passage des longues-dorses ». A herd that hears every shot, two hunters it fears, and one road that belongs to nobody. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const HERD = [{ id: 'dorse-1', x: 900, big: true }, { id: 'dorse-2', x: 1010, big: false }, { id: 'dorse-3', x: 1110, big: true }, { id: 'dorse-4', x: 1220, big: false }], EYES = [1640, 2240, 2860];
const alive = s => HERD.filter(h => !s.sortie.parts[h.id].destroyed), home = s => alive(s).filter(h => s.sortie.parts[h.id].arrivedAt !== null), cut = s => EYES.filter((_, i) => done(s, `eye-${i + 1}`) || s.sortie.parts[`eye-${i + 1}`].destroyed).length;
const calm = s => s.sortie.gauges.calm > 30;

export const CT05_RULES = contract({
  id: 'CT05', after: 'MI09', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ passagePreserved: completed.MI09?.passagePreserved === true }),
  unlocked: 'La gardienne du verger dit qu’elles passent cette nuit, avec ou sans vous.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Troupeau par la route militaire' : 'Troupeau par les terrasses du verger',
  opening: ({ campaign: { context } }) => context.passagePreserved ? 'Ysa : « Vous avez laissé passer les premières. Celles-ci ont suivi l’odeur. Elles sont quatre, et elles n’aiment pas le bruit. »' : 'Ysa : « Les premières n’ont pas trouvé le passage. Celles-ci cherchent encore. Elles sont quatre. Je vous en prie, pas de bruit. »',
  parts: [
    ...HERD.map(h => ({ id: h.id, x: h.x, w: h.big ? 96 : 62, h: h.big ? 74 : 48, hp: h.big ? 260 : 150, art: 'painted', sprites: s => { const p = s.sortie.parts[h.id], kind = `thyr/longuedorse-${h.big ? 'adult' : 'young'}`; return [p.arrivedAt !== null ? `${kind}/arrived` : p.departedAt !== null && calm(s) ? `${kind}/walk-${Math.floor(p.x / 16) % 4}` : `${kind}/waiting`]; },
      job: 'none', label: '', drawH: h.big ? 96 : 60, speed: 62, moving: s => calm(s) })),
    ...EYES.map((x, i) => painted(`eye-${i + 1}`, x, 44, 56, 110, ['route/terminals/terminal-idle', 'route/terminals/terminal-working', 'route/terminals/terminal-done'], `DÉTECTEUR ${i + 1}`, `eye-${i + 1}`, { drawH: 66 })),
    painted('horn', 1420, 50, 92, 200, ['route/terminals/marker-local'], 'CORNE DU VERGER', 'horn', { drawH: 104 }),
    painted('terrace', 3180, 190, 120, 400, s => [flagged(s, 'trampled') ? 'chemical/homes/destroyed' : 'chemical/homes/habitable'], 'GRENIER DE LA TERRASSE', 'none', { drawH: 150 }),
  ],
  people: () => [{ id: 'ysa', name: 'Ysa, gardienne du verger', x: 700, slots: 1, state: 'here' }],
  flags: ['trampled'], gauges: { calm: { start: 100, min: 0, max: 100 } },
  defended: s => alertReady(s, 'hunters') && s.sortie.alerts.hunters.clearedAt === null && !done(s, 'horn') ? alive(s).filter(h => s.sortie.parts[h.id].arrivedAt === null).map(h => h.id) : [],
  alerts: [
    { id: 'hunters', delay: 4, units: [['fauna', 2020], ['fauna', 2140]], when: s => s.decision.resolved, reason: 'scent', warning: 'Ysa : « Des guetteurs, dans les racines. Ils suivent les petites. Il y a la corne. Vous pouvez aussi tirer. J’aimerais mieux la corne. »', arrival: '', cleared: 'Les guetteurs-racine sont morts.' },
    { id: 'post', delay: 3, units: [['turret', 3040], ['rifle', 3320]], when: s => choiceOf(s) === 'defy' && s.player.x > 2150, reason: 'road', warning: '', arrival: 'Sami : « Un poste de route. Il tire sur ce que les détecteurs lui montrent. Sans détecteur, il ne voit rien. »', cleared: 'Le poste de route est vide.' },
  ],
  stoodDown: (s, id) => id === 'hunters' ? done(s, 'horn') : cut(s) === 3,
  jobs: () => [
    { id: 'talk', at: 'ysa', time: 3, label: 'Demander par où elles passent', when: s => !s.sortie.people.ysa.destroyed, say: 'Ysa : « Avant, par la route. Avant que ce soit une route. Maintenant elles hésitent, et quand elles hésitent, elles mangent mes terrasses. »' },
    { id: 'decision', at: 'horn', dx: -60, decision: true, label: 'Choisir le passage du troupeau' },
    { id: 'horn', at: 'horn', time: 3, label: 'Souffler dans la corne', when: s => alertReady(s, 'hunters') && s.sortie.alerts.hunters.clearedAt === null && !s.sortie.parts.horn.destroyed, say: 'Ysa : « Vous voyez ? Ils se couchent. Ma mère disait que c’est de la politesse. »' },
    ...EYES.map((x, i) => ({ id: `eye-${i + 1}`, at: `eye-${i + 1}`, time: 3, label: `Couper le détecteur ${i + 1}`, when: s => s.decision.resolved && !s.sortie.parts[`eye-${i + 1}`].destroyed, say: ['Tess : « Un. Ce truc compte les pattes. Il en compte quatre par ennemi. »', 'Tess : « Deux. »', 'Tess : « Trois. Le poste est aveugle. Il va s’ennuyer. »'][i] })),
    { id: 'lead', at: 1300, time: 3, label: 'Ouvrir la marche', when: s => s.decision.resolved && (alertReady(s, 'hunters') && (done(s, 'horn') || s.sortie.alerts.hunters.clearedAt !== null)) && (choiceOf(s) === 'obey' || cut(s) >= 2), done(s, api) { for (const h of HERD) api.move(h.id, 3420 + HERD.indexOf(h) * 60); }, say: 'Ysa : « La vieille a bougé. Les autres suivront. Ne courez pas. Vous êtes un gros animal, faites comme un gros animal. »' },
    { id: 'report', at: 3480, time: 3, label: 'Attendre la dernière', when: s => done(s, 'lead') && home(s).length === alive(s).length || !alive(s).length, say: s => `Ysa : « ${home(s).length === 4 ? 'Quatre. Écoutez, elles soufflent. Elles soufflent quand elles sont chez elles.' : home(s).length ? `${home(s).length}. Elles vont se retourner toute la nuit pour compter, elles aussi.` : 'Je vais éteindre la lampe. Il n’y a plus personne à attendre.'} »` },
  ],
  tick(s, dt, api) {
    const loud = s.projectiles.some(p => p.life > 0), near = alive(s).some(h => Math.abs(s.sortie.parts[h.id].x - s.player.x) < 130);
    api.gauge('calm', s.sortie.gauges.calm + dt * (loud ? -26 : near ? -7 : 9));
    if (choiceOf(s) === 'obey' && !flagged(s, 'trampled') && alive(s).some(h => s.sortie.parts[h.id].x > 3150)) { api.flag('trampled'); api.radio('Ysa : « Voilà, la terrasse. Un an de grain. Non, laissez-les. C’est moi qui ai dit oui. »'); }
  },
  onLost(s, part, api) { if (part.id.startsWith('dorse')) api.radio('Ysa : « Non. Non, non. Laissez-moi y aller. »'); },
  facts: s => ({ herdHome: home(s).length, herdLost: 4 - alive(s).length, detectorsCut: cut(s), harvestKept: !flagged(s, 'trampled'), hunters: done(s, 'horn') ? 'calmed' : s.sortie.alerts.hunters.clearedAt !== null ? 'killed' : 'near' }),
  objectives: s => { const f = s.campaign; return [['choice', 'Choisir le passage du troupeau', s.decision.resolved], ['lead', 'Écarter les guetteurs et ouvrir la marche', done(s, 'lead')], ['home', 'Mener le troupeau au bout', f.herdHome + f.herdLost, 4], ['report', 'Attendre la dernière', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [calm(s) ? `TROUPEAU CALME ${Math.round(s.sortie.gauges.calm)} %` : 'TROUPEAU À L’ARRÊT — SILENCE', `${f.herdHome} ARRIVÉES · ${f.herdLost} PERDUES`, `DÉTECTEURS COUPÉS ${f.detectorsCut} / 3`]; },
  decisionBody: () => 'Par les terrasses, le chemin est court et personne ne tire. Quatre bêtes de six tonnes marcheront sur un an de récolte, et la gardienne a déjà dit oui. Par la route militaire, la récolte tient. Il faut couper au moins deux détecteurs sur trois, et un poste garde la fin.',
  check(s, need) { const at = s.sortie.jobs.lead.completedAt; for (const h of HERD) need([null, at].includes(s.sortie.parts[h.id].departedAt), 'bête partie seule'); need(!flagged(s, 'trampled') || choiceOf(s) === 'obey', 'terrasse piétinée sans passage'); },
  crew: f => ({ tess: 'Tess : « J’ai roulé à la vitesse d’une bête de six tonnes. J’ai regardé le paysage. Il y a un paysage. »', sami: f.herdLost ? `Sami : « ${f.herdLost} en moins. Elle leur donne des noms. Elle me les a dictés. »` : 'Sami : « Ysa m’a donné des prunes. J’ai demandé si c’était un paiement. Elle a ri. »', ilan: f.harvestKept ? 'Ilan : « La route militaire porte des traces de pattes. Je la note : praticable. »' : 'Ilan : « Terrasse trois, piétinée. Je note qui a dit oui. »' }),
  outcomeText: f => `${f.herdHome} longues-dorses sur quatre sont passées. ${f.harvestKept ? 'La récolte tient.' : 'La terrasse est piétinée.'}`,
  rows: f => [['TROUPEAU', `${f.herdHome} / 4`], ['RÉCOLTE', f.harvestKept ? 'Sauve' : 'Piétinée'], ['GUETTEURS', { calmed: 'Couchés par la corne', killed: 'Abattus', near: 'Dans les racines' }[f.hunters]]],
  archiveTitle: 'Le passage des longues-dorses', archiveState: r => `${r.herdHome} passées`, peopleCaption: 'Le verger', situations: { here: 'Au verger' },
  story: r => [r.herdHome === 4 ? 'La vieille femelle a dormi contre le mur du verger. Le mur a un peu bougé. Il est resté comme ça.' : 'Une longue-dorse revient chaque nuit au départ de la route, et attend.', r.hunters === 'calmed' ? 'La corne a servi une fois. On l’a graissée et raccrochée.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.choiceMade === 'defy' ? 2 : 0, parts: f.harvestKept ? 2 : 1, trust: { tess: f.herdHome === 4 ? 2 : 0, sami: f.herdHome === 4 ? 2 : -f.herdLost } }),
});
