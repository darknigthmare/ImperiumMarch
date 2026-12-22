/** CT03 — « Quand la cloche ne sonne plus ». Fog on a dike: light is silent and short, a bell carries both ways. */
import { done, choiceOf, alertReady } from './engine.mjs';
import { contract, painted, plural } from './kit.mjs';

const GROUPS = [{ id: 'g1', x: 1060, name: 'Famille du premier batardeau', n: 4 }, { id: 'g2', x: 1240, name: 'Équipe de nuit de la saline', n: 3 }, { id: 'g3', x: 1420, name: 'Pensionnaires de la rive basse', n: 5 }];
const beacon = s => !s.sortie.parts.mast.destroyed && done(s, 'start');
const waiting = s => GROUPS.filter(g => s.sortie.people[g.id].state === 'here' && !s.sortie.people[g.id].destroyed), moving = s => GROUPS.some(g => s.sortie.people[g.id].state === 'walking' && !s.sortie.people[g.id].destroyed);
const across = s => GROUPS.filter(g => s.sortie.people[g.id].state === 'safe').reduce((n, g) => n + g.n, 0);

export const CT03_RULES = contract({
  id: 'CT03', after: 'MI06', escortRange: 820, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ housesDry: (completed.MI06?.homesUninhabitable ?? 0) === 0 }),
  unlocked: 'Mara Eren demande qu’on aille écouter ce qui ne sonne plus.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Cloche remise en branle' : 'Feu allumé sans la cloche',
  opening: ({ campaign: { context } }) => context.housesDry ? 'Mara : « Les maisons sont sèches, mais il en vient d’autres, de plus bas. Ils sont douze au bout de la digue. Ils attendent la cloche. »' : 'Mara : « Douze personnes au bout de la digue. Des gens que l’eau a déjà sortis de chez eux une fois. Ils attendent la cloche. »',
  parts: [
    painted('lens', 1820, 70, 70, 180, ['relay/consoles/post-idle', 'relay/consoles/post-working', 'relay/consoles/post-transmitted'], 'OPTIQUE DU FEU', 'glass', { drawH: 82 }),
    painted('mast', 2060, 110, 210, 520, s => [beacon(s) ? choiceOf(s) === 'defy' ? 'relay/relay-mast/live' : 'relay/relay-mast/reviewed' : 'relay/relay-mast/isolated'], 'BALISE DE BRUME', 'start', { drawH: 250 }),
    painted('generator', 2300, 118, 92, 260, ['nacre-sites/hydraulics/pump-normal'], 'GROUPE DE LA BALISE', 'motor', { drawH: 108 }),
    painted('refuge', 3520, 230, 170, 600, ['nacre-sites/shelters/refuge'], 'ABRI DU GRAND BATARDEAU', 'none'),
  ],
  people: () => GROUPS.map(g => ({ id: g.id, name: g.name, x: g.x, slots: g.n, group: g.n, hp: 90, state: 'here' })),
  gauges: { fog: { start: 100, min: 0, max: 100 } },
  defended: s => ['first', 'second'].some(id => alertReady(s, id) && s.sortie.alerts[id].clearedAt === null) ? ['mast', 'generator'] : [],
  alerts: [
    { id: 'first', delay: 4, units: [['buggy', 2920], ['rifle', 2760], ['rifle', 3040]], when: s => done(s, 'glass'), reason: 'light', warning: 'Mara : « Des patins sur la vase. Ils viennent toujours voir quand on touche à la balise. Le noir, c’est leur métier. »', arrival: 'Patineur : « Éteignez ça ! C’est chez nous, la nuit ! »', cleared: 'Les premiers patins sont repoussés.' },
    { id: 'second', delay: 7, units: [['buggy', 620], ['drone', 760], ['rifle', 520]], when: s => done(s, 'start') && choiceOf(s) === 'defy', reason: 'bell', warning: 'Tess : « On l’entend à deux kilomètres. Eux aussi. Derrière nous, cette fois. »', arrival: 'Tess : « Patins à l’ouest ! Entre eux et la digue ! »', cleared: 'La digue est libre des deux côtés.' },
  ],
  jobs: () => [
    { id: 'glass', at: 'lens', time: 4, label: 'Nettoyer et recaler l’optique', when: s => !s.sortie.parts.lens.destroyed, say: 'Tess : « Du sel, deux doigts de sel. Et une balle dans la lentille. Elle éclairera de travers. C’est mieux que rien. »' },
    { id: 'motor', at: 'generator', time: 5, needs: ['glass'], label: 'Relancer le groupe', when: s => !s.sortie.parts.generator.destroyed, say: 'Tess : « Il tourne. Il tousse, il tourne. »' },
    { id: 'decision', at: 'mast', decision: true, label: 'Choisir le signal', when: s => done(s, 'motor') },
    { id: 'start', at: 'mast', dx: -40, time: 3, label: s => choiceOf(s) === 'defy' ? 'Lancer la cloche' : 'Allumer le feu', when: s => s.decision.resolved && !s.sortie.parts.mast.destroyed,
      done(s, api) { if (choiceOf(s) === 'defy') for (const g of GROUPS) api.walk(g.id, 3400); }, say: s => choiceOf(s) === 'defy' ? 'Une voix, loin : « La cloche ! Mam’, la cloche ! Elle sonne faux, mais c’est elle ! »' : 'Mara : « Le feu porte à trente mètres, dans cette purée. Il faudra aller les chercher. Un groupe, puis l’autre. »' },
    ...GROUPS.map((g, i) => ({ id: `lead-${g.id}`, at: g.id, dx: 90, time: 3, label: `Guider : ${g.name} (${g.n})`, when: s => beacon(s) && choiceOf(s) === 'obey' && s.sortie.people[g.id].state === 'here' && !s.sortie.people[g.id].destroyed && !moving(s), done: (s, api) => api.walk(g.id, 3400),
      say: ['Un père : « Restez sur la lumière. Non, pas la mienne. La grosse. »', 'Une saunière : « On connaît la digue par cœur. C’est la brume qui a changé. »', 'Une vieille voix : « Moi, je vous suis au bruit. Ne vous arrêtez pas. »'][i] })),
    { id: 'report', at: 'refuge', dx: -60, time: 3, label: 'Compter les arrivants', when: s => (done(s, 'start') || s.sortie.parts.mast.destroyed) && !moving(s) && (!waiting(s).length || !beacon(s)), say: s => `Mara : « ${across(s)} arrivés. ${across(s) === 12 ? 'Douze. C’est bien douze ? Recomptez. Non, laissez, je recompte.' : 'J’attends encore un peu devant la porte.'} »` },
  ],
  tick(s, dt, api) { const target = beacon(s) ? choiceOf(s) === 'defy' ? 35 : 60 : 100, now = s.sortie.gauges.fog; if (now !== target) api.gauge('fog', now + Math.sign(target - now) * Math.min(Math.abs(target - now), dt * 6)); },
  onLost(s, part, api) { if (part.id === 'mast') api.radio('Mara : « Plus de feu, plus de cloche. Qu’ils ne bougent pas. Qu’ils ne bougent surtout pas. »'); if (part.id === 'generator' && !done(s, 'motor') || part.id === 'lens' && !done(s, 'glass')) api.fail('La balise ne peut plus être relancée. Personne ne s’engage sur la digue.'); },
  facts: s => ({ beaconOnline: beacon(s), bellRinging: beacon(s) && choiceOf(s) === 'defy', crossed: across(s), stranded: waiting(s).reduce((n, g) => n + g.n, 0), crossingLost: GROUPS.filter(g => s.sortie.people[g.id].destroyed).reduce((n, g) => n + g.n, 0) }),
  objectives: s => { const f = s.campaign; return [['repair', 'Remettre la balise en état', done(s, 'motor')], ['choice', 'Choisir le signal', s.decision.resolved], ['cross', 'Mener les douze à l’abri', f.crossed, 12], ['report', 'Compter les arrivants', f.reportTransmitted]].map(row => row[0] === 'cross' && f.crossingLost + f.stranded && f.reportTransmitted ? ['cross', 'Mener les douze à l’abri', 12, 12] : row); },
  lines: s => { const f = s.campaign; return [f.beaconOnline ? f.bellRinging ? 'LA CLOCHE SONNE' : 'FEU SEUL — TRENTE MÈTRES' : 'BALISE MUETTE', `${f.crossed} / 12 À L’ABRI`, `BRUME ${Math.round(s.sortie.gauges.fog)} %`]; },
  decisionBody: () => 'Le feu suffit au règlement de nuit : il se voit à trente mètres, et il faudra revenir chercher chaque groupe à pied. La cloche se fait entendre des douze à la fois. Elle se fait aussi entendre de tous ceux qui patinent sur la vase ce soir.',
  check(s, need) { for (const g of GROUPS) { const p = s.sortie.people[g.id], from = choiceOf(s) === 'defy' ? s.sortie.jobs.start.completedAt : s.sortie.jobs[`lead-${g.id}`].completedAt; need(p.departedAt === from, `départ sans signal : ${g.id}`); } },
  crew: f => ({ tess: f.bellRinging ? 'Tess : « Elle sonne un demi-ton trop bas. Personne ne s’est plaint. »' : 'Tess : « La cloche est réparable. Je leur ai laissé la clé, et un mot. »', sami: f.crossingLost ? `Sami : « ${plural(f.crossingLost, 'nom')} sur la digue. Mara les a dits à voix haute, dans l’ordre de l’appel. »` : 'Sami : « Douze passages de nuit. La route est rouverte. »', ilan: 'Ilan : « Je note la digue praticable, la nuit, par temps bouché. C’est la première. »' }),
  outcomeText: f => `${plural(f.crossed, 'personne')} à l’abri du batardeau${f.crossingLost ? `, ${f.crossingLost} perdues sur la digue` : ''}. ${f.beaconOnline ? f.bellRinging ? 'La cloche sonne de nouveau.' : 'Le feu brûle, la cloche attend.' : 'La balise est détruite.'}`,
  rows: f => [['PASSÉS', `${f.crossed} / 12`], ['BALISE', f.beaconOnline ? f.bellRinging ? 'Feu et cloche' : 'Feu seul' : 'Détruite'], ['RESTÉS SUR LA RIVE', f.stranded]],
  archiveTitle: 'Quand la cloche ne sonne plus', archiveState: r => r.bellRinging ? 'Elle sonne' : r.beaconOnline ? 'Feu seul' : 'Muette', peopleCaption: 'Les groupes de la digue', situations: { here: 'Resté sur la rive' },
  story: r => [r.bellRinging ? 'La cloche sonne toutes les quarante secondes. Au troisième soir, les enfants ne l’entendaient plus.' : r.beaconOnline ? 'Le gardien allume à la tombée du jour et marche devant, avec une lampe, jusqu’à l’abri.' : 'On a planté des piquets le long de la digue, à portée de main l’un de l’autre.'],
  consequences: f => ({ suspicion: f.bellRinging ? 2 : 0, parts: f.beaconOnline ? 2 : 1, trust: { sami: f.crossed === 12 ? 3 : -f.crossingLost, tess: f.beaconOnline ? 2 : 0 } }),
});
