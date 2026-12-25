/** CT01 — « Un compresseur pour douze étages ». A caved-in gallery, one winch, and a roof that remembers every pull. */
import { done, alertReady, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const PROPS = [1760, 2040], shored = s => done(s, 'prop-1') && done(s, 'prop-2');
const inside = s => ['ilo', 'beck'].map(id => s.sortie.people[id]).filter(p => !p.destroyed && ['here', 'walking'].includes(p.state) && p.x < 2420);
const floorsOf = part => part.destroyed || part.arrivedAt === null ? 0 : part.hp > part.maxHp * .6 ? 12 : 7;

export const CT01_RULES = contract({
  id: 'CT01', after: 'MI01', capacity: 1, escortRange: 760, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ pipeIntact: completed.MI01?.pipeIntact !== false }),
  unlocked: 'La coopérative vous attend à la galerie neuf.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Galerie étayée avant la traction' : 'Compresseur tiré sans étayage',
  opening: ({ campaign: { context } }) => context.pipeIntact ? 'Rada Moll : « L’eau, on l’a gardée. L’air, on l’a perdu cette nuit. Le compresseur est là-dessous, avec deux gars. »' : 'Rada Moll : « La conduite, puis le plafond. On va finir par habiter dehors. Le compresseur est là-dessous, avec deux gars. »',
  halls: [{ from: 1480, to: 2400, sign: 'GALERIE 9' }],
  parts: [
    painted('winch', 1560, 96, 64, 200, ['vesper/civilworks/slab-winch'], 'TREUIL DE LA COOPÉRATIVE', 'pull', { drawH: 70 }),
    ...PROPS.map((x, i) => painted(`post-${i + 1}`, x, 40, 150, 200, ['vesper-scenery/viaduct/stanchion'], 'ÉTAI POSÉ', `prop-${i + 1}`, { shown: s => done(s, `prop-${i + 1}`), drawH: 210 })),
    { id: 'compressor', x: 2200, w: 132, h: 108, hp: 640, wall: true, art: 'painted', sprites: ['mi26-1'], job: 'pull', label: 'COMPRESSEUR DE LA GALERIE 9', speed: 74,
      moving: (s, part) => Math.abs(part.x - s.player.x) < 620 },
    painted('riser', 3540, 80, 120, 260, ['vesper/machinery/radio-unavailable', 'vesper/machinery/radio-unavailable', 'vesper/machinery/radio-available'], 'COLONNE D’AIR DES DOUZE ÉTAGES', 'report', { drawH: 150 }),
  ],
  people: () => [
    { id: 'rada', name: 'Rada Moll, chef de coopérative', x: 960, slots: 1, state: 'here' },
    { id: 'ilo', name: 'Ilo Sarn, mineur', x: 2300, slots: 1, state: 'held' }, { id: 'beck', name: 'Beck Aro, mineur, jambe prise', x: 2110, slots: 1, state: 'held' },
  ],
  defended: s => alertReady(s, 'patrol') && s.sortie.parts.compressor.departedAt !== null ? ['compressor'] : [],
  alerts: [{ id: 'patrol', delay: 9, units: [['rifle', 2960], ['rifle', 3080], ['rocket', 3240], ['rifle', 3340]], when: s => done(s, 'pull') || done(s, 'prop-1'), reason: 'noise',
    warning: 'Sami : « Patrouille des Conduites. Ils ont entendu le treuil, et un compresseur non déclaré, ça se saisit. »', arrival: 'Sergent : « Matériel hors registre ! Éloignez-vous de la machine ! »', cleared: 'La route de la colonne est libre.' }],
  clocks: [{ id: 'roof', label: 'LE PLAFOND CÈDE', duration: 24, start: s => done(s, 'pull') && !shored(s), stop: s => !inside(s).length && s.sortie.parts.compressor.x > 2420,
    expire(s, api) { for (const p of inside(s)) api.lose(p.id); if (s.sortie.parts.compressor.x < 2420) api.wreck('compressor'); api.radio('Rada : « Le plafond ! Le… Bon. Bon. Qui est dehors ? Comptez-moi qui est dehors. »'); } }],
  jobs: () => [
    { id: 'talk', at: 'rada', time: 3, label: 'Demander ce qui tient encore', when: s => !s.sortie.people.rada.destroyed, say: 'Rada : « Rien. Mais il y a deux étais neufs dans la remise. Avec, c’est propre et c’est long. Sans, c’est rapide. Beck a la jambe dessous. »' },
    { id: 'decision', at: 'winch', decision: true, label: 'Décider comment tirer' },
    ...PROPS.map((x, i) => ({ id: `prop-${i + 1}`, at: x, time: 5, label: `Dresser l’étai ${i + 1}`, needs: i ? ['prop-1'] : [], when: s => choiceOf(s) === 'defy' && !done(s, 'pull'), say: i ? 'Tess : « Deux. Ça ne craque plus. Enfin, ça craque moins. »' : 'Tess : « Un étai. Encore un, et on tire sans prier. »' })),
    { id: 'pull', at: 'winch', dx: 40, time: 6, label: 'Tirer le compresseur au treuil', when: s => s.decision.resolved && !s.sortie.parts.winch.destroyed && (choiceOf(s) === 'obey' || shored(s)),
      done(s, api) { api.free('ilo'); api.free('beck'); api.walk('ilo', 2680); api.move('compressor', 3420); }, say: 'Ilo : « Ça bouge ! Beck, retire-toi ! Beck ? Il ne peut pas. Il ne peut pas marcher ! »' },
    { id: 'lift', at: 'beck', time: 3, label: 'Hisser Beck dans la cabine (1 place)', when: s => s.sortie.people.beck.state === 'here' && !s.sortie.people.beck.destroyed, done: (s, api) => api.board('beck'), say: 'Beck : « Doucement. Non, pas doucement, vite. Vite et doucement. »' },
    { id: 'report', at: 'riser', time: 4, label: 'Raccorder la colonne et rendre compte', when: s => done(s, 'pull') && (s.sortie.parts.compressor.destroyed || s.sortie.parts.compressor.arrivedAt !== null) && !inside(s).length,
      done(s, api) { if (s.sortie.people.beck.state === 'aboard') api.handOver('beck'); }, say: s => s.sortie.parts.compressor.destroyed ? 'Rada : « Pas de compresseur. Je vais demander aux étages du haut de descendre. Ils vont dire non. »' : 'Rada : « Premier étage. Deuxième. Attendez. Troisième. Oh, écoutez ça. Ça souffle. »' },
  ],
  onLost(s, part, api) { if (part.id === 'compressor') api.radio('Rada : « C’était le seul. »'); if (part.id === 'winch' && !done(s, 'pull')) { api.wreck('compressor'); api.fail('Le treuil est détruit. La galerie neuf reste fermée.'); } },
  facts: s => { const p = s.sortie.people, c = s.sortie.parts.compressor; return { compressorDelivered: c.arrivedAt !== null && !c.destroyed, floors: floorsOf(c), galleryShored: shored(s), minersOut: ['ilo', 'beck'].filter(id => ['safe', 'aboard', 'handed'].includes(p[id].state)).length }; },
  objectives: s => { const f = s.campaign; return [['choice', 'Rejoindre le treuil et décider', s.decision.resolved], ['pull', 'Dégager le compresseur', done(s, 'pull')], ['miners', 'Sortir Ilo et Beck', f.minersOut, 2], ['report', 'Raccorder la colonne d’air', f.reportTransmitted]]; },
  lines: s => { const c = s.sortie.parts.compressor; return [c.destroyed ? 'COMPRESSEUR PERDU' : `COMPRESSEUR ${Math.round(c.hp / c.maxHp * 100)} %`, `${s.campaign.minersOut} / 2 MINEURS SORTIS`, shored(s) ? 'GALERIE ÉTAYÉE' : 'GALERIE NON ÉTAYÉE']; },
  decisionBody: () => 'Le câble est passé. Tirer maintenant prend six secondes et déchausse le plafond : il restera moins d’une demi-minute pour sortir deux hommes, dont un qui ne marche pas. Étayer demande deux montages, dix secondes chacun compté avec la mise en place, et donne à la patrouille le temps d’arriver avant la machine.',
  check(s, need) { need(s.sortie.people.beck.state !== 'aboard' || done(s, 'lift'), 'blessé sans levage'); need(s.sortie.parts.compressor.departedAt === (done(s, 'pull') ? s.sortie.jobs.pull.completedAt : null), 'compresseur sans traction'); },
  crew: f => ({ tess: f.compressorDelivered ? 'Tess : « Douze étages sur un compresseur de galerie. Il va hurler nuit et jour. Ils vont adorer. »' : 'Tess : « J’ai fait la liste des pièces à retrouver. C’est la liste d’un compresseur entier. »', sami: f.minersOut === 2 ? 'Sami : « Deux noms de moins sur la liste du soir. Rada a rayé tellement fort que la feuille s’est déchirée. »' : 'Sami : « Rada m’a demandé d’écrire l’heure. L’heure exacte. Je l’ai écrite. »', ilan: 'Ilan : « Galerie neuf, fermée. J’ai changé la carte. »' }),
  outcomeText: f => `${f.compressorDelivered ? `Le compresseur alimente ${f.floors} étages.` : 'Le compresseur est perdu.'} ${f.minersOut} mineur${f.minersOut > 1 ? 's sont sortis' : ' est sorti'} sur deux.`,
  rows: f => [['ÉTAGES VENTILÉS', `${f.floors} / 12`], ['MINEURS SORTIS', `${f.minersOut} / 2`], ['GALERIE', f.galleryShored ? 'Étayée' : 'Effondrée']],
  archiveTitle: 'Un compresseur pour douze étages', archiveState: r => `${r.floors} étages`, peopleCaption: 'La coopérative', situations: { here: 'À la galerie', handed: 'Remis aux siens' },
  story: r => [r.compressorDelivered ? r.floors === 12 ? 'La colonne souffle jusqu’au toit. Au douzième, une femme a tenu un mouchoir devant la grille pour être sûre.' : 'L’air monte jusqu’au septième. Au-dessus, on descend dormir chez les autres.' : 'La colonne est froide. Les étages du haut ont gardé leurs matelas, par principe.'],
  consequences: f => ({ suspicion: 2, parts: f.floors === 12 ? 3 : f.floors ? 2 : 0, trust: { tess: f.compressorDelivered ? 3 : -1, sami: f.minersOut === 2 ? 2 : -2 } }),
});
