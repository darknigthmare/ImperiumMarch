/** MI18 — « La neige a gardé la date ». Three batteries feed an antenna that feeds an archive. */
import { done, flagged, alertCleared, choiceOf } from './engine.mjs';
import { mission, painted, plural, countDone } from './kit.mjs';

const CELLS = [2040, 2260, 2480], VOLUMES = ['vol-1', 'vol-2', 'vol-3', 'vol-4'];
const YEARS = ['Secours demandés', 'Semis ordonnés', 'Températures relevées', 'Signatures'];
const alive = s => CELLS.filter((_, i) => !s.sortie.parts[`cell-${i + 1}`].destroyed).length;
const powered = s => done(s, 'antenna') && !flagged(s, 'blackout') && !s.sortie.parts.antenna.destroyed;

export const MI18_RULES = mission({
  id: 'MI18',
  context: ({ completed = {} } = {}) => ({ fuel: completed.MI17?.fuelKept ?? 0, sheltered: completed.MI17?.sheltered.length ?? 0 }),
  locked: 'Atteignez l’observatoire de Sereis avant d’ouvrir ses archives.',
  unlocked: 'Ove Sarn garde cinquante ans de relevés hors du réseau impérial. L’antenne est couchée et les batteries gèlent.',
  decisionLabel: f => f.published ? 'Dates publiées' : f.choiceMade === 'defy' ? 'Publication décidée, jamais émise' : 'Dates gardées sous silence',
  opening: () => 'Ove : « Les machines d’abord. Je sais ce que vous pensez de moi. Pensez-le en travaillant, il reste trois batteries. »',
  parts: [
    painted('antenna', 1480, 150, 140, 340, ['mi18-antenne-1', 'mi18-antenne-2', 'mi18-antenne-3'], 'ANTENNE'),
    ...CELLS.map((x, i) => ({ id: `cell-${i + 1}`, x, w: 88, h: 62, hp: 190, wall: true, art: 'painted', job: 'none', label: `BATTERIE ${i + 1}`, sprites: s => [flagged(s, 'blackout') ? 'mi18-batteries-3' : s.sortie.gauges.charge < 45 ? 'mi18-batteries-2' : 'mi18-batteries-1'] })),
    painted('archive', 2880, 110, 76, 420, s => [VOLUMES.every(id => done(s, id)) ? 'mi18-archive-3' : powered(s) ? 'mi18-archive-2' : 'mi18-archive-1'], 'ARCHIVE D’OVE', 'none'),
    painted('refuge', 3230, 200, 128, 700, ['pl05-5'], 'REFUGE · CAHIERS', 'notebooks'),
    { id: 'pit', x: 3980, w: 420, h: 16, hp: 5000, wall: true, art: 'pit', job: 'pit', label: 'COUPE DE DÉGEL · « ALÉA CLIMATIQUE »' },
  ],
  people: () => [{ id: 'ove', name: 'Ove Sarn', x: 2990, slots: 0, state: 'here', crew: true }], flags: ['blackout'],
  gauges: { charge: { start: 100, min: 0, max: 100 } },
  defended: s => done(s, 'antenna') && !flagged(s, 'blackout') ? CELLS.map((_, i) => `cell-${i + 1}`) : [],
  alerts: [
    { id: 'purge', delay: 14, units: [['rifle', 3480, 'purge'], ['rifle', 3640, 'purge'], ['drone', 3380]], when: s => done(s, 'antenna'), reason: 'signal', warning: 'Jun : « L’antenne s’entend de loin. Deux agents de purge et un drone, par l’est. »',
      arrival: 'Ove : « Ils brûlent le papier d’abord, les batteries ensuite. Ils sont méthodiques. Moi aussi. »', cleared: 'Équipe de purge arrêtée.' },
    { id: 'cohort', delay: 7, units: [['buggy', 1640], ['rocket', 1500], ['rifle', 1420]], when: s => done(s, 'broadcast'), reason: 'broadcast', warning: 'Jun : « Tout Sereis a les dates. La Cohorte aussi, avec notre position dessous. »', arrival: 'Jun : « Ils arrivent par l’ouest. Ils ne viennent pas pour les cahiers. »', cleared: 'La Cohorte se replie.' },
  ],
  jobs: context => [
    { id: 'antenna', at: 'antenna', time: 5, label: 'Relever et orienter l’antenne', say: 'Ove : « Maintenant elles se vident. Copiez dans l’ordre que vous voulez, elles ne font pas de différence. »' },
    { id: 'couple', at: 'cell-2', time: 5, needs: ['antenna'], label: context.fuel ? 'Coupler le générateur du marcheur, avec une caisse de carburant' : 'Coupler le générateur du marcheur', when: s => powered(s) && alive(s) > 0,
      done(s, api) { api.gauge('charge', s.sortie.gauges.charge + 25 + Math.min(context.fuel, 2) * 10); api.heat(38); }, say: 'Tess : « Je leur donne le nôtre. Tu ne tires pas pendant une minute, tu n’auras pas de quoi refroidir. »' },
    ...VOLUMES.map((id, i) => ({ id, at: 'archive', time: 5, needs: i ? [VOLUMES[i - 1]] : ['antenna'], label: `Copier le volume ${i + 1} · ${YEARS[i]}`, when: s => powered(s) && !s.sortie.parts.archive.destroyed,
      say: ['Sami : « Les demandes de secours. Treizième jour du mois, dix-neuf mondes. »', 'Sami : « Les ordres de semis. Onzième jour. Deux jours avant que quelqu’un demande de l’aide. »', 'Ove : « Aucune tempête cette semaine-là. J’y étais. J’ai tenu le thermomètre. »', 'Sami : « Ce sont les mêmes mains qui signent les deux registres. »'][i] })),
    { id: 'notebooks', at: 'refuge', time: 2, label: 'Prendre les cahiers papier d’Ove', say: 'Ove : « Sans eux je ne pars pas. Avec eux, je discute. »' },
    { id: 'pit', at: 'pit', time: 5, label: 'Relever les plaquettes de la coupe de dégel', say: 'Sami : « Quarante et une plaquettes. Alignées. Une tempête n’aligne rien. »' },
    { id: 'decision', at: 'archive', dx: 70, decision: true, needs: ['pit'], label: 'Décider du sort des dates', when: s => done(s, 'vol-1') || flagged(s, 'blackout') },
    { id: 'broadcast', at: 'archive', dx: 20, time: 8, label: 'Émettre les dates en clair', when: s => choiceOf(s) === 'defy' && powered(s) && done(s, 'vol-1'), say: 'Jun : « C’est parti. On ne peut pas reprendre une date. »' },
    { id: 'seal', at: 'archive', dx: 20, time: 3, label: 'Mettre la copie sous scellé', when: s => choiceOf(s) === 'obey', say: 'Ove : « Vous l’avez, et personne ne sait que vous l’avez. C’est une façon de la perdre. »' },
    { id: 'report', at: 'refuge', time: 3, label: 'Signer le cahier de sortie', when: s => done(s, 'broadcast') || done(s, 'seal') || choiceOf(s) === 'defy' && !powered(s), say: s => done(s, 'broadcast') ? 'Ove : « Il y a des gens chez moi dont l’adresse vient de partir avec les dates. Je l’inscris aussi. »' : 'Ove : « Rien émis. J’écris "rien émis". »' },
  ],
  tick(s, dt, api) {
    if (!done(s, 'antenna') || flagged(s, 'blackout') || done(s, 'report')) return;
    api.gauge('charge', s.sortie.gauges.charge - dt * .9);
    if (s.sortie.gauges.charge <= 0 || !alive(s)) { api.flag('blackout'); api.gauge('charge', 0); api.radio('Ove : « Plus de courant. Ce qui est copié est copié. »'); }
  },
  onLost(s, item, api) { if (item.id.startsWith('cell-')) { api.gauge('charge', s.sortie.gauges.charge - 24); api.radio(`Tess : « Une batterie en moins. ${plural(alive(s), 'restante')}. »`); } if (item.id === 'antenna') api.flag('blackout'); },
  facts: s => { const volumes = countDone(s, VOLUMES); return { volumesCopied: volumes, batteriesAlive: alive(s), charge: Math.round(s.sortie.gauges.charge), blackout: flagged(s, 'blackout'), antennaAlive: !s.sortie.parts.antenna.destroyed, pitRead: done(s, 'pit'), tagsFound: done(s, 'pit') ? 41 : 0,
    notebooksKept: done(s, 'notebooks'), published: done(s, 'broadcast'), pt05Acquired: volumes >= 3 && done(s, 'pit'), exposedRefugees: done(s, 'broadcast') ? s.campaign.context.sheltered : 0, purgeStopped: alertCleared(s, 'purge'), oveAlive: !s.sortie.people.ove.destroyed }; },
  objectives: s => { const f = s.campaign; return [['antenna', 'Rétablir l’antenne', done(s, 'antenna')], ['copy', 'Copier l’archive avant la coupure', f.blackout ? 1 : Math.min(1, f.volumesCopied)], ['pit', 'Relever la coupe de dégel', f.pitRead], ['choice', 'Publier les dates ou les taire', s.decision.resolved], ['report', 'Signer le cahier de sortie', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`CHARGE ${f.charge} % · ${f.batteriesAlive} / 3 BATTERIES`, `${f.volumesCopied} / 4 VOLUMES COPIÉS${f.notebooksKept ? ' · CAHIERS PRIS' : ''}`, f.pitRead ? '41 PLAQUETTES RELEVÉES' : 'COUPE DE DÉGEL NON LUE']; },
  decisionBody: s => { const f = s.campaign; return `${plural(f.volumesCopied, 'volume')} sur quatre ${f.volumesCopied > 1 ? 'sont copiés' : 'est copié'}, et quarante et une plaquettes ont été relevées. Émettre les dates les met hors de portée de la purge. L’émission porte aussi la position de l’observatoire, où ${s.campaign.context.sheltered ? `${plural(s.campaign.context.sheltered, 'fuyard')} de la colonne ${s.campaign.context.sheltered > 1 ? 'dorment' : 'dort'}` : 'Ove vit seul'}. Se taire garde l’adresse secrète et laisse la fosse sans nom. ${f.blackout ? 'Il n’y a plus de courant : rien ne partira ce soir.' : ''}`; },
  check(s, need) {
    const g = s.sortie.gauges.charge, scene = s.sortie; need(scene.flags.blackout !== null || done(s, 'antenna') || g === 100, 'batteries vidées sans antenne');
    for (const id of [...VOLUMES, 'broadcast']) need(scene.jobs[id].completedAt === null || scene.flags.blackout === null || scene.jobs[id].completedAt <= scene.flags.blackout, 'copie sans courant');
    if (scene.flags.blackout !== null) need(g === 0 || scene.parts.antenna.destroyed, 'coupure sans cause');
  },
  crew: f => ({ tess: `Tess : « ${plural(f.batteriesAlive, 'batterie')} debout. Elles ont mieux tenu que nous. »`, sami: f.pt05Acquired ? 'Sami : « Onze avant treize. C’est toute l’affaire. Un enfant peut la lire. »' : 'Sami : « Il me manque une colonne. Avec trois volumes, ils parleront de coïncidence. »',
    ilan: f.exposedRefugees ? 'Ilan : « On les a fait entrer hier. Ce soir on donne l’adresse. »' : f.published ? 'Ilan : « Maintenant tout le monde sait compter jusqu’à treize. »' : 'Ilan : « On a la date, et on la garde dans un tiroir. Ça me rappelle quelqu’un. »' }),
  order: { status: 'Observatoire d’Ove Sarn, Sereis. Les relevés n’ont jamais transité par le réseau impérial.', description: 'Trois batteries alimentent l’antenne et l’archive. Elles se vident dès que l’antenne se relève. À l’est, le dégel a ouvert une coupe que l’ordre de zone classe en aléa climatique.', task: 'Relever l’antenne, copier quatre volumes, lire la coupe, décider.', caution: 'La purge vise les batteries. Chaque batterie perdue emporte un quart de la charge. Ce qui est copié survit à tout.' },
  briefing: campaign => { const n = campaign?.completed?.MI17?.fuelKept ?? 0; return n ? `${plural(n, 'caisse')} de carburant sont arrivées avec vous : le générateur donnera davantage.` : 'Vous êtes arrivés sans carburant. Le générateur du marcheur donnera le minimum.'; },
  outcomeText: f => `${plural(f.volumesCopied, 'volume')} sur quatre copiés. ${f.pt05Acquired ? 'PT05 est constituée : les semis précèdent les secours de deux jours.' : 'PT05 reste incomplète.'} ${f.published ? `Les dates sont publiques${f.exposedRefugees ? `, l’adresse de ${plural(f.exposedRefugees, 'fuyard')} aussi` : ''}.` : 'Rien n’a été émis.'}`,
  rows: f => [['VOLUMES', `${f.volumesCopied} / 4`], ['BATTERIES', `${f.batteriesAlive} / 3`], ['COUPE DE DÉGEL', f.pitRead ? '41 plaquettes' : 'Non lue'], ['ÉMISSION', f.published ? 'Dates publiées' : 'Aucune'], ['PIÈCE PT05', f.pt05Acquired ? 'Constituée' : 'Incomplète'], ['CAHIERS PAPIER', f.notebooksKept ? 'Emportés' : 'Restés au refuge']],
  archiveTitle: 'Les relevés d’Ove Sarn', archiveState: r => r.pt05Acquired ? 'PT05 constituée' : 'Relevés partiels',
  story: r => [r.volumesCopied >= 2 ? 'Volume 2 : « Onzième jour : semis ordonnés. » Volume 1 : « Treizième jour : secours demandés. »' : 'Les ordres de semis n’ont pas été copiés.', r.pitRead ? 'Coupe de dégel : quarante et une plaquettes sur piquets, espacées de soixante centimètres. Ordre de zone : « Aléa climatique. Remblayer avant visite. »' : 'La coupe de dégel n’a pas été lue.', r.notebooksKept ? 'Dernière page du cahier de l’hiver EC 19 : « Vent nul. Vent nul. Vent nul. »' : 'Les cahiers papier sont restés au refuge.'],
  consequences: f => ({ suspicion: f.published ? 12 : 2, parts: f.batteriesAlive === 3 ? 2 : 1, trust: { sami: f.pt05Acquired ? 5 : -2, ilan: f.exposedRefugees ? -4 : f.published ? 3 : -1, tess: f.batteriesAlive - 1, jun: f.published ? 3 : 0 } }),
});
