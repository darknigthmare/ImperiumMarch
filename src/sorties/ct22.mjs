/** CT22 — « La batterie derrière la digue ». Indirect fire: an elevation, a wind nobody can see, and a voice that corrects. */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

export const PADS = [900, 1420, 1940];
export const STATION = 3300;
export const FLIGHT = 4;
export const BLAST = 130;
const HOMES = [['home-1', 3540], ['home-2', 3700], ['home-3', 3860]], SALVOS = [1, 2, 3, 4];
/** The gun sight gives a distance: raising it carries farther. The wind is not on the sight. */
export const rangeOf = s => 1000 + 1800 * Math.max(0, Math.min(1, (s.player.y - s.player.aimY) / 420));
export const windAt = t => 150 + 40 * Math.sin(t / 23); // Metres of drift to the east, always; it breathes slowly.
const landed = (s, n) => flagged(s, `impact-${n}`), fired = s => SALVOS.filter(n => done(s, `salvo-${n}`)).length, padOf = s => PADS.reduce((a, b) => Math.abs(b - s.player.x) < Math.abs(a - s.player.x) ? b : a);
const homesHit = s => HOMES.filter(([id]) => s.sortie.parts[id].destroyed).length, station = s => s.sortie.parts.station, over = s => station(s).destroyed || landed(s, 4) || flagged(s, 'late');

export const CT22_RULES = contract({
  id: 'CT22', after: 'MI14', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ fuel: completed.MI17?.fuelKept ?? 0 }),
  unlocked: 'Le bureau prête une BL-9 Baliste. Quatre obus, une bêche, pas de fenêtre sur l’objectif.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Quartier prévenu avant le tir' : 'Tir sans avertissement',
  opening: () => 'Commandement : « La station est au-delà de la digue. Le quartier ouvrier est adossé derrière, c’est lui qui la chauffe. Ajustez. Ce mot est important. »',
  parts: [
    ...PADS.map((x, i) => painted(`pad-${i + 1}`, x, 150, 26, 900, ['nacre-sites/quays/deck-slat'], `POSITION ${i + 1}`, 'none', { art: 'pad' })),
    painted('lamp', 620, 80, 110, 160, ['mi18-antenne-1', 'mi18-antenne-2', 'mi18-antenne-3'], 'FANAL DE LA DIGUE', 'warn', { drawH: 118 }),
    painted('dike', 2460, 380, 150, 9000, ['pl05-1'], 'DIGUE DE L’OBSERVATOIRE', 'none', { drawH: 170 }),
    painted('station', STATION, 200, 170, 620, ['pl05-6'], 'STATION DE CONTINUITÉ', 'none', { drawH: 210 }),
    ...HOMES.map(([id, x]) => painted(id, x, 130, 100, 260, ['pl05-5'], 'LOGEMENTS OUVRIERS', 'none', { drawH: 104 })),
  ],
  people: () => [{ id: 'observer', name: 'Nell Ivar, observatrice', x: 720, slots: 1, state: 'here' }],
  gauges: { ...Object.fromEntries(SALVOS.flatMap(n => [[`x-${n}`, { start: 0, min: 0, max: 5200 }], [`pad-${n}`, { start: 0, min: 0, max: 3000 }]])) }, flags: ['late', ...SALVOS.map(n => `impact-${n}`), 'counter'],
  alerts: [{ id: 'relief', delay: 6, units: [['rifle', 200], ['buggy', 140, 'gunner', 'AUTOCANON DE RELÈVE']], when: s => flagged(s, 'late') && !station(s).destroyed, reason: 'late', warning: 'Commandement : « La relève prend la batterie. La vôtre n’a pas suffi. »', arrival: 'Relève : « Descendez de l’affût ! C’est notre tir ! »', cleared: 'L’affût est toujours à vous.' }],
  clocks: [{ id: 'relief', label: 'RELÈVE DE LA BATTERIE', duration: 200, start: s => s.decision.resolved, stop: s => station(s).destroyed || landed(s, 4), expire: (s, api) => api.flag('late') }],
  jobs: () => [
    { id: 'talk', at: 'observer', time: 3, label: 'Prendre le relevé de l’observatrice', when: s => !s.sortie.people.observer.destroyed, say: 'Nell Ivar : « Deux mille quatre depuis la première position. Et le vent pousse vers les maisons. De combien, je ne sais pas. Alors tirez court, le premier. Court, il n’y a que la glace. »' },
    { id: 'decision', at: 'observer', dx: 60, needs: ['talk'], decision: true, label: 'Décider pour le quartier ouvrier' },
    { id: 'warn', at: 'lamp', time: 9, label: 'Prévenir le quartier au fanal', when: s => choiceOf(s) === 'defy' && !s.sortie.parts.lamp.destroyed, say: 'Nell Ivar : « Une fenêtre s’éteint. Deux. … Ils ont compris. Ils laissent les poêles allumés, regardez. Pour que la station ne s’en aperçoive pas. »' },
    ...SALVOS.map(n => ({ id: `salvo-${n}`, at: padOf, time: 6, label: s => `Planter la bêche et tirer · hausse ${Math.round(rangeOf(s))} m`, needs: n > 1 ? [`salvo-${n - 1}`] : [], when: s => s.decision.resolved && (choiceOf(s) === 'obey' || done(s, 'warn') || s.sortie.parts.lamp.destroyed) && !over(s) && (n === 1 || landed(s, n - 1)),
      done(s, api) { api.gauge(`x-${n}`, s.player.x + rangeOf(s) + windAt(s.elapsed)); api.gauge(`pad-${n}`, padOf(s)); s.cameraShake = 1; }, say: n === 1 ? 'Nell Ivar : « Parti. Quatre secondes. »' : `Nell Ivar : « Parti. Obus ${n} sur quatre. »` })),
    { id: 'report', at: 'observer', dx: -20, time: 3, label: 'Rendre l’affût', when: s => s.decision.resolved && over(s) && (!s.sortie.alerts.relief.triggeredAt || s.sortie.alerts.relief.clearedAt !== null), say: s => `Commandement : « ${station(s).destroyed ? 'Station détruite.' : 'La station est debout.'} ${homesHit(s) ? 'Et vous avez ajusté trop long. On ne l’écrira pas comme ça.' : 'Quartier intact. Ce n’était pas demandé, mais bon.'} »` },
  ],
  tick(s, dt, api) {
    for (const n of SALVOS) if (done(s, `salvo-${n}`) && !landed(s, n) && s.elapsed >= s.sortie.jobs[`salvo-${n}`].completedAt + FLIGHT) {
      api.flag(`impact-${n}`); const x = s.sortie.gauges[`x-${n}`], gap = Math.round(x - STATION);
      if (Math.abs(gap) < BLAST) api.hurt('station', 330); else for (const [id, at] of HOMES) if (Math.abs(at - x) < BLAST) api.wreck(id);
      api.radio(station(s).destroyed ? 'Nell Ivar : « Elle tombe. Elle tombe lentement. … Voilà. »' : Math.abs(gap) < BLAST ? 'Nell Ivar : « Dessus ! Encore un, la même hausse. Mais bougez d’abord, ils vous ont vu. »' : `Nell Ivar : « ${gap < 0 ? 'Court' : 'Long'} de ${Math.abs(gap)}. ${homesHit(s) && gap > 0 ? 'C’étaient des maisons. Corrigez. S’il vous plaît, corrigez.' : 'Corrigez la hausse d’autant.'} »`);
    }
    const n = fired(s), pad = n > 1 && s.sortie.gauges[`pad-${n}`] === s.sortie.gauges[`pad-${n - 1}`]; // Two rounds from one pad draw the counter-battery.
    if (pad && !flagged(s, 'counter') && s.elapsed >= s.sortie.jobs[`salvo-${n}`].completedAt + 7) { api.flag('counter'); if (Math.abs(s.player.x - s.sortie.gauges[`pad-${n}`]) < 210) { api.strike(190, s.player.x); api.limp(20); api.radio('Tess : « Contre-batterie ! Ils avaient ta position au mètre ! Je t’avais dit de changer de place ! … Je ne l’avais pas dit ? Change de place ! »'); } else api.radio('Tess : « Contre-batterie sur la position vide. Bien. Très bien. »'); }
  },
  facts: s => ({ stationDestroyed: station(s).destroyed, homesHit: homesHit(s), warned: done(s, 'warn'), householdsLost: done(s, 'warn') ? 0 : homesHit(s) * 6, shells: fired(s), late: flagged(s, 'late') }),
  objectives: s => { const f = s.campaign; return [['choice', 'Prendre le relevé et décider pour le quartier', s.decision.resolved], ['fire', 'Abattre la station ou épuiser les quatre obus', over(s)], ['report', 'Rendre l’affût', f.reportTransmitted]]; },
  lines: s => { const n = SALVOS.find(k => done(s, `salvo-${k}`) && !landed(s, k)), last = SALVOS.filter(k => landed(s, k)).at(-1), gap = last && Math.round(s.sortie.gauges[`x-${last}`] - STATION);
    return [`HAUSSE ${Math.round(rangeOf(s))} M · STATION À ${Math.round(STATION - padOf(s))} M DE LA POSITION`, n ? `OBUS EN VOL · ${Math.max(0, Math.ceil(s.sortie.jobs[`salvo-${n}`].completedAt + FLIGHT - s.elapsed))} S` : last ? Math.abs(gap) < BLAST ? 'DERNIER TIR : AU BUT' : `DERNIER TIR : ${gap < 0 ? 'COURT' : 'LONG'} DE ${Math.abs(gap)} M` : 'LE VENT ALLONGE LE TIR · COMMENCEZ COURT', `OBUS ${fired(s)} / 4 · LOGEMENTS ${3 - homesHit(s)} / 3`]; },
  decisionBody: () => 'Tirer maintenant laisse le plus de temps pour ajuster. Prévenir au fanal prend neuf secondes à découvert et vide les logements : un obus trop long ne tuera plus personne, il ne détruira que des maisons, en plein hiver. La relève vient dans deux cents secondes.',
  check(s, need) { for (const n of SALVOS) need(!landed(s, n) || s.sortie.flags[`impact-${n}`] >= s.sortie.jobs[`salvo-${n}`].completedAt + FLIGHT - 1e-6, 'impact sans tir'); need(!done(s, 'warn') || s.decision.choice === 'defy', 'fanal sans décision'); },
  crew: f => ({ tess: 'Tess : « La bêche a mordu à quarante centimètres. En dessous c’est de la glace noire, elle chante quand on tire. »', sami: f.householdsLost ? `Sami : « ${f.householdsLost} foyers. Nell a posé ses jumelles et elle est allée s’asseoir dans la neige. »` : f.homesHit ? 'Sami : « Personne dedans. Mais il fait moins trente, et ils n’ont plus de murs. »' : 'Sami : « Ils ont rallumé une fenêtre. Puis deux. Ils comptent, eux aussi. »', ilan: f.stationDestroyed ? 'Ilan : « Une station de moins. J’ai barré la ligne. J’ai appuyé trop fort. »' : 'Ilan : « La station est debout. Elle a fumé toute la nuit. »' }),
  outcomeText: f => `${f.stationDestroyed ? 'La station est détruite.' : 'La station est encore debout.'} Obus tirés : ${f.shells} sur quatre.${f.homesHit ? ` Bâtiments ouvriers touchés : ${f.homesHit}${f.householdsLost ? `, ${f.householdsLost} foyers perdus` : ', vides'}.` : ' Quartier intact.'}`,
  rows: f => [['STATION', f.stationDestroyed ? 'Détruite' : 'Debout'], ['LOGEMENTS', `${3 - f.homesHit} / 3`], ['FOYERS PERDUS', `${f.householdsLost}`]],
  archiveTitle: 'La batterie derrière la digue', archiveState: r => r.stationDestroyed ? 'Station détruite' : 'Station debout', peopleCaption: 'Sur la digue', situations: { here: 'À son poste' },
  story: r => [r.homesHit ? 'Compte rendu : « Impacts groupés, zone adjacente. » La zone adjacente avait des rideaux.' : r.stationDestroyed ? 'Le quartier chauffe moins, désormais : il n’a plus personne à chauffer que lui.' : 'La station a repris au matin. Le quartier l’a chauffée, comme d’habitude.', r.warned ? 'Sur la digue, on salue encore le fanal en passant. Deux doigts à la tempe. Personne n’explique pourquoi aux enfants.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.warned ? 2 : 0, parts: f.stationDestroyed ? 3 : 1, trust: { sami: f.householdsLost ? -4 : f.warned ? 3 : 1, ilan: f.stationDestroyed ? 2 : 0 } }),
});
