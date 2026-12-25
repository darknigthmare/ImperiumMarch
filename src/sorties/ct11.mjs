/** CT11 — « Le jardin des voix faibles ». Three jammers grip an archive; every removal makes it ring. */
import { done, choiceOf } from './engine.mjs';
import { contract, painted } from './kit.mjs';

const JAMS = [1880, 2240, 2600], VOICES = ['LE COMPTE DES SOURCES', 'LA BERCEUSE DES DOUZE', 'LES NOMS DU PREMIER GEL'];
const voices = s => VOICES.length - s.sortie.gauges.broken, pulled = s => JAMS.filter((_, i) => done(s, `pull-${i + 1}`) || s.sortie.parts[`jam-${i + 1}`].destroyed).length;

export const CT11_RULES = contract({
  id: 'CT11', after: 'MI22', exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ lethAlive: completed.MI11?.lethAlive !== false, tavaAlive: completed.MI22?.tavaAlive !== false }),
  unlocked: 'Une archive khelte ne répond plus depuis qu’on a planté trois mâts autour d’elle.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Brouilleurs désaccordés un à un' : 'Brouilleurs arrachés au treuil',
  opening: ({ campaign: { context } }) => context.lethAlive ? 'Leth : « Trois mâts de l’Empire autour d’un jardin. Il parle encore, mais si bas que je l’invente peut-être. Marche doucement. »' : 'Isha : « Leth m’avait montré où écouter. Trois mâts de l’Empire, et depuis, presque rien. Marchez doucement, il s’effraie. »',
  parts: [
    ...JAMS.map((x, i) => painted(`jam-${i + 1}`, x, 74, 156, 190, ['mi24-1', 'mi24-2', 'mi24-3'], `BROUILLEUR ${i + 1}`, `pull-${i + 1}`, { drawH: 168, shown: s => !(done(s, `pull-${i + 1}`) && choiceOf(s) === 'obey') })),
    painted('archive', 2420, 170, 150, 600, s => [voices(s) === 3 ? 'mi22-1' : voices(s) ? 'mi22-2' : 'mi22-3'], 'JARDIN DES VOIX FAIBLES', 'listen', { drawH: 170 }),
    painted('stone', 1200, 90, 120, 260, ['mi21-1', 'mi21-2', 'mi21-3'], 'PIERRE D’ÉCOUTE', 'tune', { drawH: 130 }),
  ],
  people: s => [{ id: 'guide', name: s?.lethAlive === false ? 'Isha, élève de Leth' : 'Leth, interprète', x: 980, slots: 1, state: 'here' }], looks: { guide: 'en25' },
  gauges: { ring: { start: 0, min: 0, max: 100 }, broken: { start: 0, min: 0, max: 3 } },
  alerts: [{ id: 'crew', delay: 9, units: [['rifle', 3180, 'purge'], ['rifle', 3300, 'purge'], ['drone', 3080]], when: s => pulled(s) > 0, reason: 'mast', warning: 'Sami : « Un mât qui se tait, ça se voit au tableau. Une équipe d’entretien arrive. Avec des fusils, pour l’entretien. »', arrival: 'Équipe : « Reculez du dispositif ! »', cleared: 'L’équipe d’entretien ne remontera pas ses mâts.' }],
  onStep(s, foot, api) { if (pulled(s) && Math.abs(foot.x - 2420) < 420) api.gauge('ring', s.sortie.gauges.ring + 3); },
  jobs: () => [
    { id: 'tune', at: 'stone', time: 4, label: 'Poser la main de la machine sur la pierre', when: s => !s.sortie.parts.stone.destroyed, say: 'Le guide fait signe de se taire. Tess : « Ça vibre dans les genoux. C’est normal que ça vibre dans les genoux ? »' },
    { id: 'decision', at: 1560, decision: true, label: 'Choisir comment retirer les mâts' },
    ...JAMS.map((x, i) => ({ id: `pull-${i + 1}`, at: `jam-${i + 1}`, time: s => choiceOf(s) === 'defy' ? 7 : 2, label: s => `${choiceOf(s) === 'defy' ? 'Désaccorder' : 'Arracher'} le brouilleur ${i + 1}`, when: s => s.decision.resolved && !s.sortie.parts[`jam-${i + 1}`].destroyed, done: (s, api) => api.gauge('ring', s.sortie.gauges.ring + (choiceOf(s) === 'defy' ? 22 : 52)),
      say: ['Tess : « Un. Il a répondu. Pas le mât. Le jardin. »', 'Tess : « Deux. Ça monte. Attends que ça redescende. Attends. »', 'Tess : « Trois. Maintenant on ne bouge plus. »'][i] })),
    { id: 'listen', at: 'archive', time: 6, label: 'Écouter ce qui reste', when: s => pulled(s) === 3 && s.sortie.gauges.ring < 40, say: s => voices(s) === 3 ? 'Une voix, puis une autre : « L’eau du haut, douze. L’eau du bas, douze. L’eau qu’on ne montre pas, une. »' : voices(s) ? 'Une voix s’arrête au milieu d’un mot. Une autre la finit.' : 'Il n’y a que le vent. Il est très régulier.' },
    { id: 'report', at: 'guide', dx: 70, time: 3, label: 'Rapporter les voix entendues', when: s => done(s, 'listen') && !s.sortie.people.guide.destroyed, say: s => voices(s) === 3 ? 'Le guide compte sur ses doigts, recommence, et s’assied par terre.' : 'Le guide demande laquelle manque. Il hoche la tête avant la réponse.' },
    { id: 'alone', at: 3400, time: 3, label: 'Classer l’écoute sans le guide', when: s => done(s, 'listen') && s.sortie.people.guide.destroyed },
  ],
  tick(s, dt, api) {
    api.gauge('ring', s.sortie.gauges.ring - dt * 5);
    if (s.sortie.gauges.ring >= 95 && voices(s) > 0) { const name = VOICES[s.sortie.gauges.broken]; api.gauge('broken', s.sortie.gauges.broken + 1); api.gauge('ring', 45); api.radio(`Tess : « Une plaque vient de se fendre. Il y avait écrit… attends, Sami traduit : ${name.toLowerCase()}. »`); }
  },
  onHit(s, part, api) { if (part.id.startsWith('jam')) api.gauge('ring', s.sortie.gauges.ring + 6); if (part.id === 'archive') api.gauge('ring', s.sortie.gauges.ring + 20); },
  onLost(s, part, api) { if (part.id.startsWith('jam') && !done(s, part.id.replace('jam', 'pull'))) api.gauge('ring', s.sortie.gauges.ring + 55); if (part.id === 'archive') { api.gauge('broken', 3); api.radio('Tess : « Le jardin. Non, non, c’était le jardin. »'); if (!done(s, 'listen')) api.fail('L’archive est détruite. Les trois voix se taisent.'); } },
  facts: s => ({ jammersRemoved: pulled(s), voicesKept: voices(s), tuned: done(s, 'tune'), heard: done(s, 'listen'), reportTransmitted: done(s, 'report') || done(s, 'alone') }),
  objectives: s => { const f = s.campaign; return [['choice', 'Choisir comment retirer les mâts', s.decision.resolved], ['pull', 'Retirer les trois brouilleurs', f.jammersRemoved, 3], ['listen', 'Écouter ce qui reste', f.heard], ['report', 'Rapporter les voix', f.reportTransmitted]]; },
  lines: s => [`RÉSONANCE ${Math.round(s.sortie.gauges.ring)} / 95`, `${voices(s)} / 3 VOIX ENTIÈRES`, `BROUILLEURS ${pulled(s)} / 3`],
  decisionBody: () => 'Au treuil, un mât part en deux secondes et tout le jardin sonne. Trois d’affilée, et des plaques se fendent. Désaccorder un mât demande sept secondes d’immobilité, sous le nez de l’équipe qui viendra le remettre. Dans les deux cas, chacun de vos pas compte.',
  check(s, need) { need(Number.isInteger(s.sortie.gauges.broken), 'voix fendue à moitié'); need(s.sortie.gauges.broken === 0 || pulled(s) > 0 || s.sortie.parts.archive.hp < s.sortie.parts.archive.maxHp, 'voix perdue sans résonance'); },
  crew: f => ({ tess: f.voicesKept === 3 ? 'Tess : « J’ai coupé la ventilation pour écouter. Je l’ai rallumée deux heures après. J’avais oublié. »' : 'Tess : « J’ai gardé un éclat. Il ne dit rien. Je le garde quand même. »', sami: f.voicesKept ? 'Sami : « L’eau qu’on ne montre pas, une. J’ai écrit la phrase. Personne ici ne sait où elle est, et tout le monde a souri. »' : 'Sami : « Page réservée. Vide. »', ilan: 'Ilan : « Le jardin est sur la carte. Tava m’a demandé de mettre un point plus petit. »' }),
  outcomeText: f => `Voix entières : ${f.voicesKept} sur trois. Les trois brouilleurs sont à terre.`,
  rows: f => [['VOIX ENTIÈRES', `${f.voicesKept} / 3`], ['BROUILLEURS', `${f.jammersRemoved} / 3 retirés`], ['MÉTHODE', f.choiceMade === 'defy' ? 'Désaccordés' : 'Arrachés']],
  archiveTitle: 'Le jardin des voix faibles', archiveState: r => `${r.voicesKept} voix`, peopleCaption: 'Au jardin', situations: { here: 'Au jardin' },
  story: r => [r.voicesKept === 3 ? 'Des enfants viennent réciter le compte des sources. Ils disent « une » plus bas que les autres.' : r.voicesKept ? 'On a posé un caillou devant chaque plaque fendue. On passe devant sans le contourner.' : 'On vient encore s’asseoir là. C’est un bon endroit pour s’asseoir.'],
  consequences: f => ({ suspicion: 1, parts: 1, trust: { sami: f.voicesKept - 1, tess: f.voicesKept === 3 ? 2 : 0 } }),
});
