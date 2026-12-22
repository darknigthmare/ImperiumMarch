/** MI21 — « Entrer sans laisser d’empreinte ». The ground answers every foot; three beacons teach the walker to be quiet. */
import { done, flagged, alertReady, choiceOf } from './engine.mjs';
import { mission, painted, plural, countDone } from './kit.mjs';

const BEACONS = [1360, 2320, 3280], GARDENS = [1860, 2820, 3780], FROM = 1000, TO = 4300;
const sector = x => BEACONS.findIndex((at, i) => x >= at - 160 && x < (BEACONS[i + 1] ?? TO + 160) - 160);
const tuned = (s, x) => { const i = sector(x); return i >= 0 && done(s, `beacon-${i + 1}`); };
const alive = s => GARDENS.filter((_, i) => !s.sortie.parts[`garden-${i + 1}`].destroyed).length;

export const MI21_RULES = mission({
  id: 'MI21',
  context: ({ completed = {} } = {}) => ({ leth: completed.MI11?.te01Acquired === true, families: completed.MI19?.evacuated ?? 0, edda: completed.MI20?.edda ?? 'unmet' }),
  locked: 'Quittez la banquise de Sereis avant de demander asile à Ilex.',
  unlocked: 'Ilex. Une cité khelte accepte de vous entendre. Pas encore de vous recevoir.',
  decisionLabel: f => f.declared ? 'Origine de la machine déclarée' : 'Origine de la machine tue',
  opening: ({ campaign: { context } }) => context.leth ? 'Leth, par radio : « Ils savent que vous venez. Ils sentent vos pieds depuis hier. Marchez, arrêtez-vous, marchez. Comme quelqu’un qui a honte. »' : 'Ish : « Votre machine parle fort. Elle dit toujours la même chose. Faites-la taire, ensuite nous verrons. »',
  parts: [
    ...BEACONS.map((x, i) => painted(`beacon-${i + 1}`, x, 74, 118, 260, ['mi21-1', 'mi21-2', 'mi21-3'], `VOIE SIGNALÉE ${i + 1}`)),
    ...GARDENS.map((x, i) => painted(`garden-${i + 1}`, x, 104, 132, 180, s => [s.sortie.parts[`garden-${i + 1}`].hp < 120 ? 'mi22-3' : 'mi22-1'], `ARCHIVE VIVANTE ${i + 1}`, 'none')),
    painted('feed', 2560, 96, 74, 200, ['rack'], 'ALIMENTATION DE L’AUTOMATE', 'feed'),
    painted('gate', 4900, 240, 148, 900, ['pl06-3'], 'SEUIL DE LA CITÉ', 'none'),
  ],
  people: () => [{ id: 'ish', name: 'Ish des Tisserands', x: 4760, slots: 0, state: 'here', crew: true }, { id: 'hadr', name: 'Hadr des Éclats', x: 5040, slots: 0, state: 'here', crew: true }],
  looks: { ish: 'en25', hadr: s => done(s, 'plate') ? 'hadr-restitution' : s.decision.resolved ? 'hadr-ecoute' : 'hadr-halte' },
  flags: ['broken'], gauges: { hum: { start: 0, min: 0, max: 100 } },
  defended: s => alertReady(s, 'intruder') && !done(s, 'feed') ? GARDENS.map((_, i) => `garden-${i + 1}`) : [],
  alerts: [{ id: 'intruder', delay: 6, units: [['buggy', 4240, 'gunner', 'AUTOMATE INTRUS']], when: s => s.player.x > 1900, reason: 'route', warning: 'Jun : « Quelque chose marche devant vous. Lourd, régulier. Personne dedans. »', arrival: 'Ish : « Celui-là est arrivé avant vous. Même fabricant. Vous comprenez notre hésitation. »', cleared: 'Automate arrêté.' }],
  stoodDown: (s, id) => id === 'intruder' && done(s, 'feed'),
  jobs: context => [
    ...BEACONS.map((x, i) => ({ id: `beacon-${i + 1}`, at: `beacon-${i + 1}`, time: 3, label: `Accorder la balise ${i + 1}`, say: ['Tess : « Un pied, une pause, un pied. Elle répond moins fort. »', 'Ish : « Là-dessous il y a une école. Elle est vide à cette heure. »', 'Tess : « Je n’ai jamais demandé à une machine d’être polie. Ça se règle, figure-toi. »'][i] })),
    { id: 'feed', at: 'feed', time: 4, label: 'Couper l’alimentation de l’automate', when: s => alertReady(s, 'intruder') && !s.enemies[0]?.dead, say: 'Tess : « Coupé. Il s’est arrêté au milieu d’un pas. Tu peux le faire aussi sans tirer, tu vois. »' },
    { id: 'listen', at: 'ish', time: 3, label: 'Écouter ce que la cité sait de votre machine', say: 'Ish : « La même silhouette a scellé le jardin de la rive basse. Quarante porteurs dessous. Nous ne savons pas votre nom, nous connaissons vos hanches. »' },
    { id: 'decision', at: 'ish', dx: 40, decision: true, needs: ['listen'], label: 'Répondre à Ish' },
    { id: 'plate', at: 'hadr', dx: -20, time: 4, label: 'Démonter la plaque de série et la déposer', when: s => choiceOf(s) === 'defy', say: 'Hadr : « Votre dette a un numéro, maintenant. C’est plus que ce que les autres ont laissé. »' },
    { id: 'mask', at: 'hadr', dx: -20, time: 2, label: 'Couvrir la plaque de série', when: s => choiceOf(s) === 'obey', say: 'Tess : « Je mets un chiffon dessus. Un chiffon. Voilà où on en est. »' },
    { id: 'report', at: 'gate', dx: 170, time: 3, label: 'Recevoir la réponse de la cité', when: s => done(s, 'plate') || done(s, 'mask'), say: s => alive(s) === 3 ? 'Ish : « Trois archives debout. Entrez par la porte. Pas par le toit. »' : 'Ish : « Vous avez cassé des voix en venant demander asile. Vous dormirez dehors, et vous mangerez avec nous. Ce sont deux choses. »' },
  ],
  onStep(s, foot, api) {
    if (foot.x < FROM || foot.x > TO || done(s, 'report')) return;
    api.gauge('hum', s.sortie.gauges.hum + 34 / s.walker.legs * (tuned(s, foot.x) ? .3 : 1));
    if (s.sortie.gauges.hum < 100) return;
    const near = GARDENS.map((x, i) => [Math.abs(x - s.player.x), `garden-${i + 1}`]).filter(([, id]) => !s.sortie.parts[id].destroyed).sort((a, b) => a[0] - b[0])[0];
    api.gauge('hum', 40); if (!near) return;
    api.hurt(near[1], 90); api.flag('broken'); api.radio(s.sortie.parts[near[1]].destroyed ? 'Ish : « Elle chantait depuis onze générations. Notez-le en années humaines, si ça vous aide. »' : 'Ish : « Arrêtez. Le sol tremble. Laissez-le finir. »');
  },
  tick(s, dt, api) {
    const loud = s.player.fireCooldown > 0 && s.player.x > FROM && s.player.x < TO && !done(s, 'report') ? 9 : 0;
    api.gauge('hum', Math.min(99, s.sortie.gauges.hum + dt * (loud - 11)));
  },
  facts: s => { const n = alive(s); return { beaconsTuned: countDone(s, ['beacon-1', 'beacon-2', 'beacon-3']), gardensAlive: n, gardensLost: 3 - n, declared: done(s, 'plate'), masked: done(s, 'mask'), automaton: s.enemies[0]?.dead ? 'destroyed' : done(s, 'feed') ? 'stopped' : alertReady(s, 'intruder') ? 'active' : 'unmet',
    access: done(s, 'report') ? n === 3 ? 'gate' : n > 0 ? 'outside' : 'refused' : 'pending', diplomacyOpen: n > 0, hum: Math.round(s.sortie.gauges.hum) }; },
  objectives: s => { const f = s.campaign; return [['listen', 'Atteindre le seuil et écouter la cité', done(s, 'listen')], ['answer', 'Répondre de la machine', f.declared || f.masked], ['report', 'Recevoir la réponse de la cité', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`SOL ${f.hum > 74 ? '— ARRÊTEZ-VOUS' : f.hum > 45 ? 'AGITÉ' : 'CALME'} · ${f.hum} %`, `${f.beaconsTuned} / 3 VOIES ACCORDÉES · ${f.gardensAlive} / 3 ARCHIVES VIVANTES`, { unmet: 'VOIE LIBRE', active: 'AUTOMATE INTRUS EN MARCHE', stopped: 'AUTOMATE COUPÉ', destroyed: 'AUTOMATE DÉTRUIT' }[f.automaton]]; },
  decisionBody: s => `La cité a reconnu votre châssis : la même silhouette a scellé un jardin et quarante porteurs. ${s.campaign.gardensLost ? `Vous venez aussi de perdre ${plural(s.campaign.gardensLost, 'archive vivante', 'archives vivantes')}. ` : ''}Déclarer l’origine de la machine oblige à laisser la plaque de série à Hadr : elle devient une dette, avec un numéro. Vous taire ouvre la porte plus vite, jusqu’au jour où quelqu’un soulèvera le chiffon.`,
  check(s, need) { need(s.sortie.gauges.hum < 100, 'sol saturé'); need(!flagged(s, 'broken') || GARDENS.some((_, i) => s.sortie.parts[`garden-${i + 1}`].hp < 180), 'fracture sans dégât'); },
  crew: f => ({ tess: f.beaconsTuned === 3 ? 'Tess : « Trois balises, trois réglages. Elle n’a jamais marché aussi bien. C’est vexant. »' : 'Tess : « On a traversé leur école avec des sabots. »', sami: f.declared ? 'Sami : « La plaque est chez eux. Sur notre inventaire, j’ai écrit "rendue". »' : 'Sami : « Ils ont vu le chiffon. Ils n’ont rien dit. C’est pire. »', ilan: f.gardensLost ? 'Ilan : « Je n’ai rien entendu casser. C’est Ish qui me l’a dit. »' : 'Ilan : « J’ai compté mes pas. Ça ne m’était jamais arrivé. »' }),
  order: { status: 'Ilex, plaine de silice. Une cité khelte vous laisse approcher.', description: 'Le sol transmet chaque appui aux archives vivantes enterrées sous la voie. Trois balises peuvent l’apaiser. Un automate impérial est entré avant vous.', task: 'Marcher par à-coups, arrêter l’automate, répondre de votre machine au seuil.', caution: 'Si le sol sature, l’archive la plus proche se fend. Tirer l’agite autant que marcher.' },
  briefing: campaign => campaign?.completed?.MI11?.te01Acquired ? 'Leth a parlé pour vous. Sa parole n’engage pas la cité.' : 'Personne ici ne parle pour vous.',
  outcomeText: f => `${f.gardensAlive} archives vivantes sur 3. ${f.declared ? 'La plaque de série est déposée chez Hadr.' : 'L’origine de la machine est restée cachée.'} ${{ gate: 'La cité ouvre sa porte.', outside: 'La cité vous accueille dehors.', refused: 'La cité vous nourrit et ne vous ouvre pas.', pending: '' }[f.access]}`,
  rows: f => [['ARCHIVES VIVANTES', `${f.gardensAlive} / 3`], ['VOIES ACCORDÉES', `${f.beaconsTuned} / 3`], ['AUTOMATE', { destroyed: 'Détruit', stopped: 'Coupé sans tir', active: 'En marche', unmet: 'Non vu' }[f.automaton]], ['PLAQUE DE SÉRIE', f.declared ? 'Déposée' : 'Couverte'], ['ACCÈS', { gate: 'Par la porte', outside: 'Dehors', refused: 'Refusé', pending: 'En attente' }[f.access]]],
  archiveTitle: 'Le seuil d’Ilex', archiveState: r => ({ gate: 'Reçus', outside: 'Tolérés', refused: 'Refusés' })[r.access],
  story: r => ['Relevé d’Ish : « Silhouette connue. Six à sept secondes entre deux appuis. Elle essaie. »', r.declared ? 'Registre d’Hadr : « Plaque reçue. Dette inscrite. Porteurs concernés : quarante. »' : 'Registre d’Hadr : « Plaque couverte d’un tissu. Nous n’avons pas demandé. »'],
  consequences: f => ({ suspicion: 0, parts: f.automaton === 'stopped' ? 3 : 1, trust: { tess: f.beaconsTuned, sami: f.declared ? 3 : -2, ilan: f.gardensLost ? -3 : 3 } }),
});
