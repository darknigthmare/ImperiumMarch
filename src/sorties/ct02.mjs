/** CT02 — « Le wagon sans numéro ». Three wagons, one weight, twelve filters and two lists that both add up. */
import { done, flagged, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const WAGONS = [{ id: 'a', x: 1300, tare: '12 t', plate: 'WAGON 311' }, { id: 'b', x: 1700, tare: '14 t', plate: 'WAGON 208' }, { id: 'c', x: 2100, tare: '19 t', plate: 'WAGON SANS PLAQUE' }];
const GOAL = { obey: 3200, defy: 2760 }, load = s => { const w = s.sortie.parts['wagon-c']; return w.destroyed ? 0 : Math.max(3, Math.ceil(12 * w.hp / w.maxHp)); };
const wrong = s => done(s, 'open-a') || done(s, 'open-b');

export const CT02_RULES = contract({
  id: 'CT02', after: 'MI02', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ recordFiled: completed.MI02?.recordFiled === true }),
  unlocked: 'Sami a compté les essieux. Il en manque quatre au manifeste.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Filtres livrés aux dortoirs' : 'Filtres livrés au dispensaire',
  opening: ({ campaign: { context } }) => context.recordFiled ? 'Sami : « Depuis notre rapport sur le train, ils effacent les plaques. Il y a douze filtres dans un wagon qui n’existe plus. »' : 'Sami : « Un wagon en moins au manifeste. Un wagon en trop sur la voie. Douze filtres. Je sais compter jusqu’à douze. »',
  parts: [
    painted('desk', 860, 60, 74, 160, ['vesper/outposts/record-terminal'], 'BUREAU DE TRIAGE', 'manifest', { drawH: 84 }),
    ...WAGONS.map(w => ({ id: `wagon-${w.id}`, x: w.x, w: 230, h: 96, hp: 600, wall: true, art: 'painted', sprites: s => [s.sortie.parts[`wagon-${w.id}`].hp > 300 ? 'transport/wagons/ore-intact' : 'transport/wagons/ore-damaged'], job: `open-${w.id}`, label: w.plate, drawH: 118, rail: true,
      speed: 78, moving: (s, part) => Math.abs(part.x - s.player.x) < 560 })),
    painted('dorm', 2900, 170, 156, 300, s => [flagged(s, 'dorm') ? 'vesper/housing/active' : 'vesper/housing/disabled'], 'DORTOIRS DES CALES-BASSES', 'none'),
    painted('clinic', 3360, 170, 184, 300, s => [flagged(s, 'clinic') ? 'vesper/dispensary/active' : 'vesper/dispensary/disabled'], 'DISPENSAIRE SUD', 'none'),
  ],
  people: () => [{ id: 'nour', name: 'Nour Hadj, surveillante des dortoirs', x: 2640, slots: 1, state: 'here' }, { id: 'velk', name: 'Docteure Velk, dispensaire sud', x: 3120, slots: 1, state: 'here' }],
  flags: ['seal', 'dorm', 'clinic', 'cabin'],
  defended: s => s.sortie.alerts.guards.readyAt !== null && s.sortie.parts['wagon-c'].departedAt !== null ? ['wagon-c'] : [],
  alerts: [{ id: 'guards', delay: 5, units: [['rifle', 2480], ['rocket', 2600], ['rifle', 2320], ['buggy', 3000]], when: s => flagged(s, 'seal') || done(s, 'coupling'), reason: 'seal',
    warning: 'Sami : « Un scellé rompu, ça sonne au poste. Cinq secondes. »', arrival: 'Garde-voie : « Personne n’ouvre un wagon qui n’existe pas ! »', cleared: 'La voie est libre.' }],
  jobs: () => [
    { id: 'manifest', at: 'desk', time: 3, label: 'Lire le registre des pesées', when: s => !s.sortie.parts.desk.destroyed, say: 'Sami : « Un filtre plein pèse son poids de plomb. Le lot fait sept tonnes. Un wagon vide, douze. Je te laisse l’addition. »' },
    ...WAGONS.map(w => ({ id: `open-${w.id}`, at: `wagon-${w.id}`, time: 3, label: `Ouvrir le ${w.plate.toLowerCase()} (essieux : ${w.tare})`, when: s => !s.sortie.parts[`wagon-${w.id}`].destroyed && !done(s, 'open-c'),
      done(s, api) { if (w.id !== 'c') api.flag('seal'); }, say: w.id === 'c' ? 'Sami : « Douze. Emballés, datés, neufs. Quelqu’un a peint par-dessus le numéro avec un pinceau à radiateur. »' : w.id === 'a' ? 'Sami : « Du vent. Un wagon plein de vent, avec un scellé dessus. »' : 'Sami : « Des bottes gauches. Deux tonnes de bottes gauches. »' })),
    { id: 'decision', at: 'wagon-c', dx: 60, decision: true, label: 'Décider où va la réserve', when: s => done(s, 'open-c') },
    { id: 'coupling', at: 'wagon-c', dx: -90, time: 4, label: 'Libérer le frein du wagon', when: s => s.decision.resolved && !s.sortie.parts['wagon-c'].destroyed, done: (s, api) => api.move('wagon-c', GOAL[choiceOf(s)]), say: 'Tess : « Frein libéré. Il roule tout seul, ou presque. Reste à côté, sinon il s’arrête. »' },
    { id: 'unload', at: 'wagon-c', dx: 50, time: 5, label: s => choiceOf(s) === 'defy' ? 'Décharger aux dortoirs' : 'Décharger au dispensaire', when: s => s.sortie.parts['wagon-c'].arrivedAt !== null && !s.sortie.parts['wagon-c'].destroyed,
      done: (s, api) => api.flag(choiceOf(s) === 'defy' ? 'dorm' : 'clinic'), say: s => choiceOf(s) === 'defy' ? 'Nour : « Cent dix lits. Ce soir, je n’ouvre pas les fenêtres sur la cendre. »' : 'Velk : « Neuf pour la salle, et le reste… Non. Donnez le reste en face. Je ne veux pas les voir par la fenêtre. »' },
    { id: 'cabin', at: s => choiceOf(s) === 'defy' ? 3280 : 2820, time: 4, label: 'Donner les filtres du marcheur à l’autre liste', when: s => done(s, 'unload'), done(s, api) { api.flag('cabin'); api.heat(55); },
      say: s => choiceOf(s) === 'defy' ? 'Velk : « Ça sort de votre machine ? C’est encore chaud. Je prends. Évidemment que je prends. »' : 'Nour : « Trois et trois, six. Une chambrée sur deux. Je ferai des tours. Je fais toujours des tours. »' },
    { id: 'report', at: 3560, time: 3, label: 'Remettre les deux listes à Sami', when: s => done(s, 'unload') || s.sortie.parts['wagon-c'].destroyed, say: s => s.sortie.parts['wagon-c'].destroyed ? 'Sami : « Zéro filtre, deux listes. Je garde les listes. »' : 'Sami : « Je garde les deux demandes. Celle qu’on a servie et celle qu’on n’a pas servie. Surtout la deuxième. »' },
  ],
  onLost(s, part, api) { if (part.id === 'wagon-c') api.radio('Sami : « Le wagon brûle. Un filtre, ça brûle très bien. C’est le comble. »'); },
  facts: s => { const n = done(s, 'unload') ? load(s) : 0, own = flagged(s, 'cabin') ? 3 : 0, defy = choiceOf(s) === 'defy', main = defy ? n : Math.min(9, n), rest = n - main;
    return { filtersFound: n, filtersDormitories: defy ? n : rest + own, filtersClinic: defy ? own : main, wrongWagon: wrong(s), cabinGiven: flagged(s, 'cabin') }; },
  objectives: s => { const f = s.campaign; return [['find', 'Trouver le wagon des filtres', done(s, 'open-c')], ['choice', 'Décider où va la réserve', s.decision.resolved], ['unload', 'Mener le wagon et décharger', done(s, 'unload') || s.sortie.parts['wagon-c'].destroyed], ['report', 'Remettre les deux listes', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [done(s, 'open-c') ? s.sortie.parts['wagon-c'].destroyed ? 'WAGON DÉTRUIT' : `${load(s)} FILTRES INTACTS` : 'FILTRES : LOT DE 7 TONNES', `DISPENSAIRE ${f.filtersClinic} / 9`, `DORTOIRS ${f.filtersDormitories} / 12`]; },
  decisionBody: () => 'Douze filtres. Le dispensaire en demande neuf pour une salle de quarante malades, et rendra le reste. Les dortoirs en demandent douze pour cent dix personnes qui toussent, mais debout. Les deux demandes sont justes. Les deux sont datées d’hier.',
  check(s, need) { need(!flagged(s, 'seal') || wrong(s), 'scellé rompu sans ouverture'); need(!flagged(s, 'cabin') || done(s, 'cabin'), 'filtres donnés sans démontage'); need(!(flagged(s, 'dorm') && flagged(s, 'clinic')), 'deux livraisons d’un seul wagon'); },
  crew: f => ({ tess: f.cabinGiven ? 'Tess : « La cabine sent le poste de triage. Je remplace les filtres demain. Non. Après-demain. »' : 'Tess : « Belle suspension, ce wagon. On devrait en effacer plus souvent. »', sami: 'Sami : « Deux feuilles, deux signatures. Je les ai rangées l’une contre l’autre. »', ilan: 'Ilan : « Quatre essieux de plus sur ma carte. Officiellement, zéro. »' }),
  outcomeText: f => f.filtersFound ? `${f.filtersClinic} filtres au dispensaire, ${f.filtersDormitories} aux dortoirs.` : 'Aucun filtre n’a été livré.',
  rows: f => [['DISPENSAIRE', `${f.filtersClinic} / 9`], ['DORTOIRS', `${f.filtersDormitories} / 12`], ['FILTRES DE CABINE', f.cabinGiven ? 'Donnés' : 'Gardés']],
  archiveTitle: 'Le wagon sans numéro', archiveState: r => r.filtersFound ? `${r.filtersFound} filtres` : 'Perdu', peopleCaption: 'Les deux demandes', situations: { here: 'À son poste' },
  story: r => ['Demande du dispensaire : neuf. Demande des dortoirs : douze. Réserve : douze.', r.filtersClinic + r.filtersDormitories > 12 ? 'Quelqu’un a trouvé trois filtres de plus. Ils n’étaient sur aucune liste.' : r.filtersFound ? 'Une des deux feuilles porte la mention « servi ». L’autre porte la même date.' : 'Aucune des deux feuilles ne porte la mention « servi ».'],
  consequences: f => ({ suspicion: f.wrongWagon ? 3 : 1, parts: f.filtersFound ? 2 : 0, trust: { sami: f.filtersFound ? 3 : 0, tess: f.cabinGiven ? 1 : 0 } }),
});
