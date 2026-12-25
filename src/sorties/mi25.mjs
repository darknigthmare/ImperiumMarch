/** MI25 — « Le pain des autres ». A battery hides behind a silo; three quarters wait for two portions. */
import { done, alertReady, alertCleared, choiceOf } from './engine.mjs';
import { mission, painted, plural } from './kit.mjs';

const MACHINES = [1500, 1960, 2420], QUARTERS = [{ id: 'rive', name: 'Rive-Haute', x: 4560 }, { id: 'sillon', name: 'Sillon-Six', x: 4820 }, { id: 'briques', name: 'Les Briques', x: 5080 }];
const standing = s => MACHINES.filter((_, i) => !s.sortie.parts[`harvester-${i + 1}`].destroyed).length;
const portions = s => { const silo = s.sortie.parts.silo; return silo.destroyed ? 0 : silo.hp > silo.maxHp * .6 && standing(s) >= 2 ? 2 : 1; };
const poured = s => QUARTERS.filter(q => done(s, `pour-${q.id}`));
const quiet = s => done(s, 'feed') || alertCleared(s, 'battery');

export const MI25_RULES = mission({
  id: 'MI25',
  context: ({ completed = {} } = {}) => ({ pact: completed.MI23?.pact ?? 'none', reach: completed.MI24?.reach ?? 'none' }),
  locked: 'Notez les réponses à l’émission d’Ilex avant de descendre sur Méridien.', unlocked: 'Méridien mange pour huit mondes. Un secteur entier est à la ration punitive.',
  decisionLabel: f => f.figuresPosted ? 'Chiffres affichés' : 'Chiffres gardés par Jo',
  opening: ({ campaign: { context } }) => context.reach === 'worlds' ? 'Jo : « J’ai entendu votre émission. Très bien. Maintenant j’ai trois quartiers, deux silos sur le papier et un pour de vrai. Vous faites quoi, mercredi ? »' : 'Jo : « On m’a dit que vous parliez à la radio. Ici elle ne marche plus depuis la semaine dernière. Les gens ont faim quand même. »',
  parts: [
    ...MACHINES.map((x, i) => painted(`harvester-${i + 1}`, x, 168, 116, 260, ['mi25-1', 'mi25-2', 'mi25-3'], `MOISSONNEUSE ${i + 1}`)),
    { id: 'silo', x: 3760, w: 116, h: 236, hp: 420, screen: true, art: 'painted', sprites: ['pl07-5'], job: 'none', label: 'SILO — 40 JOURS POUR UN QUARTIER' },
    painted('feed', 4180, 96, 74, 160, ['rack'], 'ALIMENTATION DE LA BATTERIE', 'feed'),
    ...QUARTERS.map(q => painted(`hopper-${q.id}`, q.x, 120, 112, 300, ['pl07-4'], q.name.toLocaleUpperCase('fr-FR'), `pour-${q.id}`)),
    painted('board', 4360, 74, 96, 200, ['mi30-1', 'mi30-2', 'mi30-3'], 'TABLEAU DES RATIONS', 'half'),
  ],
  people: () => [{ id: 'jo', name: 'Jo Aster', x: 1040, slots: 0, state: 'here', crew: true }],
  gauges: {}, flags: ['burnt'],
  defended: s => alertReady(s, 'requisition') && !alertCleared(s, 'requisition') ? MACHINES.map((_, i) => `harvester-${i + 1}`) : [],
  alerts: [
    { id: 'sillon', delay: 1, units: [['rifle', 2960, 'militia', 'MILICE DU SILLON'], ['rifle', 3080, 'militia', 'MILICE DU SILLON']], when: s => s.player.x > 2100, reason: 'route', arrival: s => done(s, 'pass') ? 'Milicienne : « Jo a téléphoné. Passez à gauche des betteraves. À GAUCHE. »' : 'Milicienne : « Encore un marcheur. Le dernier a pris les semences. »', cleared: 'Sami : « C’étaient des cultivateurs. Avec des fusils de cultivateurs. »' },
    { id: 'requisition', delay: 7, units: [['rifle', 520, 'commissar'], ['rocket', 400], ['rifle', 300], ['drone', 460]], when: s => s.player.x > 2300, reason: 'quota', warning: 'Haut-parleur : « Matériel agricole réquisitionné. Le quota du centre n’est pas atteint. »', arrival: 'Jo : « Ils brûlent ce qu’ils ne peuvent pas emporter. C’est dans la procédure. J’ai la procédure. »', cleared: 'La réquisition s’arrête là.' },
    { id: 'battery', delay: 1, units: [['turret', 3960, undefined, 'BATTERIE DU SILO']], when: s => s.player.x > 3000, reason: 'silo', arrival: 'Tess : « Elle est collée derrière le silo. Si tu tires d’ici, tu tires dans le pain. »', cleared: 'La batterie est muette.' },
  ],
  stoodDown: (s, id) => id === 'sillon' && done(s, 'pass') || id === 'battery' && done(s, 'feed'),
  jobs: () => [
    { id: 'pass', at: 'jo', time: 3, label: 'Demander un laissez-passer à Jo', say: 'Jo : « Tenez. C’est mon écriture, ils la connaissent. Ne leur dites pas pour les chiffres. »' },
    ...MACHINES.map((x, i) => ({ id: `harvester-${i + 1}`, at: `harvester-${i + 1}`, time: 2.5, label: `Débloquer la moissonneuse ${i + 1}`, when: s => !s.sortie.parts[`harvester-${i + 1}`].destroyed, say: ['Conducteur : « Elle a calé quand vous êtes arrivé. Moi aussi. »', 'Tess : « Une courroie. Ça fait trois ans que je n’ai pas réparé quelque chose qui ne tire pas. »', 'Conductrice : « Encore six rangs avant la pluie. Restez, ou poussez-vous. »'][i] })),
    { id: 'feed', at: 'feed', time: 4, label: 'Couper l’alimentation de la batterie', when: s => !s.sortie.parts.feed.destroyed && alertReady(s, 'battery') && !alertCleared(s, 'battery'), say: 'Tess : « Coupé. Les servants ont levé les mains. Il y en a un qui demande s’il peut avoir du pain. »' },
    { id: 'decision', at: 'board', decision: true, label: 'Lire le tableau des rations avec Jo', when: s => quiet(s) },
    { id: 'half', at: 'board', time: 4, label: 'Afficher : demi-ration pour trois quartiers', when: s => choiceOf(s) === 'defy' && portions(s) === 2 && !poured(s).length, say: 'Jo : « Demi-ration partout. Tout le monde aura faim et tout le monde saura pourquoi. Je n’ai jamais essayé. »' },
    ...QUARTERS.map(q => ({ id: `pour-${q.id}`, at: `hopper-${q.id}`, time: 3, label: `Ouvrir la vanne vers ${q.name}`, when: s => s.decision.resolved && !done(s, 'half') && poured(s).length < portions(s), say: { rive: 'Jo : « Rive-Haute. Deux écoles, un hôpital. C’est toujours eux qu’on cite. »', sillon: 'Jo : « Sillon-Six. Ils ont planté ce blé. Ça ne leur donne pas de priorité, j’ai vérifié. »', briques: 'Jo : « Les Briques. C’est eux, la ration punitive. Une grève, au printemps. »' }[q.id] })),
    { id: 'report', at: 5300, time: 3, label: 'Noter qui mange et qui attend', when: s => s.decision.resolved && (done(s, 'half') || poured(s).length >= portions(s)), say: s => done(s, 'half') ? 'Sami : « Trois quartiers, une moitié chacun. J’ai mis la même encre pour les trois. »' : `Jo : « ${QUARTERS.filter(q => !done(s, `pour-${q.id}`)).map(q => q.name).join(' et ')}. Dites-le-leur vous-même, une fois. Moi je l’ai dit toutes les autres. »` },
  ],
  onLost(s, part, api) { if (part.id === 'silo') { api.flag('burnt'); api.radio('Jo : « C’était le mois prochain. Ce que vous venez de casser, c’était le mois prochain. »'); } },
  facts: s => { const half = done(s, 'half'), fed = poured(s).map(q => q.name); return { harvestersAlive: standing(s), siloPercent: Math.round(s.sortie.parts.silo.hp / s.sortie.parts.silo.maxHp * 100), portions: portions(s), figuresPosted: choiceOf(s) === 'defy', shared: half, fed, hungry: half ? [] : QUARTERS.map(q => q.name).filter(n => !fed.includes(n)), battery: done(s, 'feed') ? 'stopped' : alertCleared(s, 'battery') ? 'destroyed' : 'active', militiaKilled: s.enemies.filter(e => e.id.startsWith('sortie-sillon') && e.dead).length }; },
  objectives: s => { const f = s.campaign; return [['battery', 'Faire taire la batterie du silo', quiet(s)], ['choice', 'Lire les chiffres avec Jo', s.decision.resolved], ['report', 'Répartir et noter qui attend', f.reportTransmitted]]; },
  lines: s => { const f = s.campaign; return [`SILO ${f.siloPercent} % · ${plural(f.portions, 'PORTION')} POUR 3 QUARTIERS`, `${f.harvestersAlive} / 3 MOISSONNEUSES`, { active: 'BATTERIE DERRIÈRE LE SILO', stopped: 'BATTERIE COUPÉE', destroyed: 'BATTERIE DÉTRUITE' }[f.battery]]; },
  decisionBody: s => `Jo connaît le chiffre et le cache : il reste ${plural(portions(s), 'portion')} pour trois quartiers. S’il se tait, il choisit seul qui mange, comme chaque semaine. Si le tableau est affiché, chacun saura qu’un autre a été servi ; il devient aussi possible de couper les portions en deux, si le silo tient encore.`,
  check(s, need) { need(!(done(s, 'half') && poured(s).length), 'portion servie deux fois'); need(poured(s).length <= 2, 'portion inventée'); need(!done(s, 'half') || choiceOf(s) === 'defy', 'partage sans chiffres'); need((s.sortie.flags.burnt !== null) === s.sortie.parts.silo.destroyed, 'silo perdu sans date'); },
  crew: f => ({ tess: f.siloPercent > 80 ? 'Tess : « Pas une rayure sur le silo. Regarde. Non, regarde vraiment. »' : 'Tess : « J’ai colmaté avec des sacs. Le grain coule quand même. »', sami: f.shared ? 'Sami : « "Demi-ration." Personne n’a crié. J’attendais que quelqu’un crie. »' : `Sami : « ${f.hungry.join(', ')}. C’est écrit. C’est tout ce que je sais faire. »`, ilan: f.militiaKilled ? 'Ilan : « La milicienne avait un déjeuner dans sa poche. Pour deux. »' : 'Ilan : « Chez nous on disait que Méridien mangeait trop. On le disait en mangeant. »' }),
  order: { status: 'Méridien, plaine du Sillon. Récolte en cours, ration punitive aux Briques.', description: 'Une batterie s’est installée derrière le seul silo plein. La milice locale tire sur les marcheurs par habitude. Jo Aster répartit le pain et ne dit pas tout.', task: 'Protéger les moissonneuses, faire taire la batterie sans toucher le silo, puis répartir le grain.', caution: 'Vos tirs venus de l’ouest frappent le silo. En dessous de 60 % ou avec une seule moissonneuse, il ne reste qu’une portion.' },
  briefing: campaign => campaign?.completed?.MI24?.namesExposed ? 'Des noms de Méridien ont été lus à l’antenne. Certains attendent au bord de la route.' : 'Personne ici ne connaît votre visage.',
  outcomeText: f => `${f.shared ? 'Trois quartiers à demi-ration.' : `${f.fed.length ? `Servi : ${f.fed.join(', ')}. ` : ''}Sans grain : ${f.hungry.join(', ')}.`} Silo à ${f.siloPercent} %, ${f.harvestersAlive} moissonneuses sur 3.`,
  rows: f => [['SILO', `${f.siloPercent} %`], ['MOISSONNEUSES', `${f.harvestersAlive} / 3`], ['BATTERIE', { active: 'Active', stopped: 'Coupée', destroyed: 'Détruite' }[f.battery]], ['QUARTIERS SERVIS', f.shared ? '3 à moitié' : f.fed.join(', ') || 'Aucun'], ['CHIFFRES', f.figuresPosted ? 'Affichés' : 'Gardés par Jo']],
  archiveTitle: 'Le tableau de Jo', archiveState: r => r.shared ? 'Partagé' : `${r.fed.length} sur 3`,
  story: r => ['Tableau du Sillon, colonne de droite : « Besoin : 3. Reçu : 2. Écart : à ne pas communiquer. »', r.figuresPosted ? 'La colonne de droite est affichée à la porte du silo.' : 'La colonne de droite est restée dans la poche de Jo.', ...(r.militiaKilled ? [`${plural(r.militiaKilled, 'membre')} de la milice du Sillon tué${r.militiaKilled > 1 ? 's' : ''} sur son propre champ.`] : [])],
  consequences: f => ({ suspicion: 3, parts: 1 + (f.battery === 'stopped' ? 1 : 0), trust: { sami: f.figuresPosted ? 3 : -1, ilan: f.militiaKilled ? -3 : 2, tess: f.siloPercent > 60 ? 2 : -3 } }),
});
