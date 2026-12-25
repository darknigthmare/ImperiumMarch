/** CT12 — « Les prisonniers du ravin ». Four captives, a site one does not enter, and people with good reasons to hate. */
import { done, flagged, choiceOf, alertReady } from './engine.mjs';
import { contract, painted, plural } from './kit.mjs';

const MEN = [{ id: 'corso', name: 'Sergent Corso Brandt', x: 2780 }, { id: 'lenz', name: 'Lenz, dix-neuf ans', x: 2830 }, { id: 'ottar', name: 'Ottar, conducteur', x: 2880 }, { id: 'mirek', name: 'Mirek, blessé au pied', x: 2930 }];
const SITE = [1980, 2360], alive = s => MEN.filter(m => !s.sortie.people[m.id].destroyed), out = s => MEN.filter(m => s.sortie.people[m.id].state === 'safe'), moving = s => done(s, 'open') && MEN.some(m => ['here', 'walking'].includes(s.sortie.people[m.id].state) && !s.sortie.people[m.id].destroyed);

export const CT12_RULES = contract({
  id: 'CT12', after: 'MI21', escortRange: 760, exitJob: 'report',
  context: ({ completed = {} } = {}) => ({ declared: completed.MI21?.declared === true }),
  unlocked: 'Hadr demande un pilote qui sait s’arrêter devant un seuil.',
  decisionLabel: f => f.choiceMade === 'defy' ? 'Captifs confiés à la garde de Hadr' : 'Captifs rendus au poste impérial',
  opening: ({ campaign: { context } }) => context.declared ? 'Hadr : « Tu as dit ton nom en entrant, l’autre fois. Dis-le encore. Il y a quatre soldats dans le ravin, et des gens qui veulent les y laisser. »' : 'Hadr : « L’autre fois, tu es entré sans te nommer. Je l’ai retenu. Quatre soldats dans le ravin. On va les tuer demain. Je ne veux pas de ça chez moi. »',
  parts: [
    painted('threshold', 1720, 84, 120, 300, ['mi21-1', 'mi21-2', 'mi21-3'], 'SEUIL KHELT', 'name', { drawH: 130 }),
    painted('garden', 2110, 180, 140, 500, ['mi22-1'], 'CERCLE DES ÉCOLES', 'none', { drawH: 160 }),
    painted('cage', 2860, 260, 130, 420, s => [done(s, 'open') ? 'mi31-3' : 'mi31-1'], 'ENCLOS DU RAVIN', 'open', { drawH: 150 }),
    painted('post', 3620, 170, 150, 500, ['mi19-3'], 'POSTE IMPÉRIAL', 'none', { drawH: 150 }),
    painted('camp', 1300, 190, 140, 500, ['mi23-1'], 'GARDE DE HADR', 'none', { drawH: 110 }),
  ],
  people: () => [{ id: 'hadr', name: 'Hadr des Éclats', x: 1100, slots: 1, state: 'here' }, ...MEN.map(m => ({ ...m, slots: 1, state: 'held' }))], looks: { hadr: s => s.decision.resolved ? 'hadr-ecoute' : 'hadr-halte' },
  flags: ['trespass', 'parley'],
  defended: s => alertReady(s, 'mob') && !done(s, 'parley') && !s.sortie.alerts.mob.clearedAt ? ['cage'] : [],
  alerts: [{ id: 'mob', delay: 7, units: [['rifle', 3320, 'radical', 'FAMILLES DU RAVIN'], ['rifle', 3420, 'radical', 'FAMILLES DU RAVIN'], ['rocket', 3520, 'radical', 'FAMILLES DU RAVIN']], when: s => done(s, 'seen') || done(s, 'open'), reason: 'captives', warning: 'Sami : « Des gens armés, à l’est. Pas des soldats. Ils viennent pour les prisonniers. Ils ont des photos sur eux. »', arrival: 'Une femme : « Rendez-les-nous ! Ils ont eu Dov, et Lina, et le petit ! Vous ne savez pas ce qu’ils ont fait ! »', cleared: 'Le ravin est silencieux.' }],
  stoodDown: s => done(s, 'parley'),
  onStep(s, foot, api) { if (!done(s, 'name') && !flagged(s, 'trespass') && foot.x > SITE[0] && foot.x < SITE[1]) { api.flag('trespass'); api.radio('Hadr : « Tu marches dans l’école. Je t’avais prévenu qu’il y avait un seuil. »'); } },
  jobs: () => [
    { id: 'name', at: 'threshold', time: 3, label: 'Dire son nom au seuil', when: s => !s.sortie.parts.threshold.destroyed && !flagged(s, 'trespass'), say: 'Hadr : « Sera Vey. Bien. Marche au milieu. Les bords sont pour les petits. »' },
    { id: 'seen', at: 'cage', dx: -170, time: 3, label: 'Compter les captifs', when: s => !s.sortie.parts.cage.destroyed, say: 'Corso Brandt : « Quatre. Matricules à disposition. Et si vous pouviez… Mirek ne sent plus son pied. »' },
    { id: 'parley', at: 'cage', dx: 170, time: 6, needs: ['seen'], label: 'Écouter les noms de ceux qui sont morts', when: s => alertReady(s, 'mob') && !s.sortie.alerts.mob.clearedAt, say: 'La femme : « Dov Arrel. Lina Arrel. Tam Arrel, cinq ans. » Corso Brandt, bas : « C’était nous. C’était notre secteur. Oui. »' },
    { id: 'decision', at: 'cage', needs: ['seen'], decision: true, label: 'Décider où vont les captifs' },
    { id: 'open', at: 'cage', dx: 60, time: 4, label: 'Ouvrir l’enclos', when: s => s.decision.resolved && alive(s).length > 0 && (done(s, 'parley') || s.sortie.alerts.mob.clearedAt !== null), done(s, api) { for (const m of MEN) api.free(m.id); }, say: s => choiceOf(s) === 'defy' ? 'Lenz : « Chez les… chez eux ? Ils vont nous faire quoi ? » Corso Brandt : « Marche, Lenz. »' : 'Corso Brandt : « Au poste. On sera interrogés. Reclassés, sans doute. Merci quand même. »' },
    { id: 'report', at: s => choiceOf(s) === 'defy' ? 1500 : 3420, time: 3, label: 'Faire signer l’arrivée', when: s => s.decision.resolved && !moving(s) && (done(s, 'open') || !alive(s).length), say: s => !out(s).length ? 'Hadr : « Personne ne signe pour personne. Rentre. »' : choiceOf(s) === 'defy' ? 'Hadr : « Ils mangeront. Ils diront ce qu’ils ont fait, devant ceux à qui ils l’ont fait. Après, on verra. Après, c’est long. »' : 'Officier du poste : « Quatre pertes récupérées. Signez. Non, ici : “sans contact avec la population”. »' },
  ],
  tick(s, dt, api) { if (done(s, 'open')) for (const m of MEN) if (s.sortie.people[m.id].state === 'here' && Math.abs(s.player.x - s.sortie.people[m.id].x) > 230) api.walk(m.id, choiceOf(s) === 'defy' ? 1400 : 3540); }, // They wait for the walker to clear the gate.
  onLost(s, part, api) { if (part.id === 'cage') for (const m of MEN) { api.free(m.id); if (!done(s, 'open')) api.lose(m.id); } },
  facts: s => { const mob = s.enemies.filter(e => e.dead).length; return { captivesOut: out(s).length, captivesLost: 4 - alive(s).length, custody: !out(s).length ? 'none' : choiceOf(s) === 'defy' ? 'khelt' : 'empire', namesHeard: done(s, 'parley'), familiesKilled: mob, trespass: flagged(s, 'trespass') }; },
  objectives: s => { const f = s.campaign; return [['seen', 'Atteindre l’enclos et compter les captifs', done(s, 'seen')], ['choice', 'Décider où ils vont', s.decision.resolved], ['bring', 'Les conduire vivants', f.captivesOut + f.captivesLost, 4], ['report', 'Faire signer l’arrivée', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`CAPTIFS : ${4 - f.captivesLost} VIVANTS · ${f.captivesOut} REMIS`, f.trespass ? 'SITE FRANCHI SANS SE NOMMER' : done(s, 'name') ? 'PASSAGE ACCORDÉ PAR LE SEUIL' : 'LE SEUIL ATTEND UN NOM', f.namesHeard ? 'LES FAMILLES ONT PARLÉ' : f.familiesKilled ? `MORTS DANS LES FAMILLES : ${f.familiesKilled}` : 'FAMILLES DU RAVIN : ARMÉES']; },
  decisionBody: () => 'Le poste impérial est à deux pas. Il les reprendra, effacera la patrouille du registre et les renverra ailleurs. Hadr propose une garde khelte : un toit, à manger, et des gens à qui répondre. Les captifs préfèrent le poste. Les familles ne veulent ni l’un ni l’autre.',
  check(s, need) { need(!flagged(s, 'trespass') || s.sortie.jobs.name.completedAt === null, 'intrusion après déclaration'); for (const m of MEN) need(s.sortie.people[m.id].departedAt === null || done(s, 'open'), 'captif parti sans ouverture'); },
  crew: f => ({ tess: f.familiesKilled ? 'Tess : « Il y avait une photo par terre. Je l’ai rendue à Hadr. Je ne savais pas à qui d’autre. »' : 'Tess : « Corso a dit oui. Devant elle. Il aurait pu se taire. »', sami: f.namesHeard ? 'Sami : « Dov, Lina, Tam Arrel. Je les ai écrits avant les matricules. »' : 'Sami : « J’ai quatre matricules. Il me manque les autres noms. »', ilan: f.trespass ? 'Ilan : « Hadr a fait refaire le tracé. On passe plus loin, maintenant. »' : 'Ilan : « Seuil respecté. Le passage reste ouvert. »' }),
  outcomeText: f => `Captifs sauvés : ${f.captivesOut} sur quatre. ${f.custody === 'khelt' ? 'Hadr les garde.' : f.custody === 'empire' ? 'Le poste impérial les a repris.' : ''} ${f.familiesKilled ? 'Des membres des familles sont morts.' : 'Personne n’a été tué dans les familles.'}`,
  rows: f => [['CAPTIFS REMIS', `${f.captivesOut} / 4`], ['GARDE', { khelt: 'Khelte', empire: 'Impériale', none: 'Aucune' }[f.custody]], ['FAMILLES DU RAVIN', f.familiesKilled ? plural(f.familiesKilled, 'mort') : f.namesHeard ? 'Entendues' : 'Dispersées']],
  archiveTitle: 'Les prisonniers du ravin', archiveState: r => ({ khelt: 'Garde khelte', empire: 'Rendus', none: 'Perdus' })[r.custody], peopleCaption: 'Le ravin', situations: { here: 'Sur place', held: 'Dans l’enclos', safe: 'Remis vivant' },
  story: r => [r.custody === 'khelt' ? 'Lenz apprend à compter par douze. Il se trompe à onze. On le fait recommencer, sans colère.' : r.custody === 'empire' ? 'Registre du poste : « Patrouille 14, retour d’exercice. »' : 'L’enclos est resté ouvert. Personne ne s’en sert.', r.namesHeard ? 'Dov Arrel. Lina Arrel. Tam Arrel, cinq ans.' : ''].filter(Boolean),
  consequences: f => ({ suspicion: f.custody === 'empire' ? 0 : 2, parts: f.captivesOut ? 2 : 0, trust: { sami: f.namesHeard ? 3 : f.familiesKilled ? -3 : 0, tess: f.captivesOut === 4 ? 2 : -1 } }),
});
