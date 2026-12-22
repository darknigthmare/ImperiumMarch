/**
 * Reconstructions run on the training table of La Veilleuse: one ground per doctrine. They stand apart from the campaign
 * file, like the three operations. `after` names the alert that brings a unit in; `when` is the walker position that starts it.
 */
const ground = (number, name, planetId, planet, biome, faction, accent, sky, texts, engagement, more = {}) => ({
  id: `EX${number}`, number, exercise: true, name, planetId, planet, biome, length: 4500, duration: '3–5 min', faction, accent, sky, ...texts,
  type: 'engagement', evidenceX: 2000, decisionX: 2000, extractionX: 4240, civilianPositions: [], supplyPositions: [2000], enemyPlan: [],
  decision: { title: name, body: name, obey: 'Continuer', defy: 'Continuer' }, intro: `${planet.toUpperCase()} // RECONSTITUTION ${number}`, engagement, ...more });
export const EXERCISES = Object.freeze([
  ground('01', 'La route du talus', 'PL05', 'Sereis', 'TALUS DE GARNISON', 'Garnison d’Orthe', '#b6cdd6', ['#2b3b4a', '#6f8794', '#b9c8cc'], {
    difficulty: 'LIRE LE SOL', description: 'Une garnison qui sait se servir du terrain : des charges sous les pas, un observateur, une tranchée, une terrasse.',
    briefing: '« J’ai remis les positions du rapport. Ne cours pas. Regarde où tu poses. » — Tess Ardan',
    hint: 'Une charge se tire de loin. Un cercle au sol tombe deux secondes et demie après. La terrasse dépend du bloc électrique posé dessous.' }, {
    units: [{ type: 'EN03', x: 1180 }, { type: 'rifle', x: 1420, squad: 'a', cover: 'mur-1' }, { type: 'EN04', x: 1880 }, { type: 'EN05', x: 2330, squad: 'b' }, { type: 'EN05', x: 2470, squad: 'b' }, { type: 'rifle', x: 2560, squad: 'b', cover: 'mur-2' }, { type: 'EN06', x: 2760 }, { type: 'EN34', x: 3480, perch: 150 }],
    sites: [{ id: 'mur-1', kind: 'wall', x: 1370, w: 60, h: 46, hp: 170 }, { id: 'mur-2', kind: 'wall', x: 2510, w: 60, h: 46, hp: 170 }, { id: 'alimentation', kind: 'feed', x: 3330, w: 44, h: 54, hp: 110, label: 'ALIMENTATION' }],
    goals: [{ id: 'observer', units: ['EN04'], label: 'Faire cesser les désignations de l’observateur' }, { id: 'terrace', units: ['EN34'], label: 'Fermer l’obturateur de la terrasse' }] }),
  ground('02', 'Un pied, puis l’autre', 'PL08', 'Orthe', 'VOIE DES CASERNES', 'Cohorte', '#c9b59a', ['#2d2f38', '#6c6470', '#b7a794'], {
    difficulty: 'ROMPRE LE RYTHME', description: 'La Cohorte ne vise pas la coque. Elle vise la marche. Une charge avance vers la passerelle par où six personnes doivent partir.',
    briefing: '« Ils comptent tes pas à voix haute. Alors change de compte. » — Sera Vey, journal de bord',
    hint: 'Déplacez l’appui désigné. Rechargez à couvert ou hors de vue du tireur. Arrêtez la charge avant la passerelle.' }, {
    units: [{ type: 'EN08', x: 1330, squad: 'c', lead: true }, { type: 'rifle', x: 1250, squad: 'c' }, { type: 'rifle', x: 1420, squad: 'c' }, { type: 'EN09', x: 2250, squad: 'd' }, { type: 'rocket', x: 2300, squad: 'd' }, { type: 'EN07', x: 2980 }, { type: 'EN36', x: 4060, when: 2350, site: 'passerelle' }],
    sites: [{ id: 'muret', kind: 'wall', x: 1960, w: 80, h: 70, hp: 260 }, { id: 'passerelle', kind: 'bridge', x: 3420, w: 150, h: 70, hp: 300, label: 'PASSERELLE' }],
    people: [{ x: 3300, to: 3560, n: 6, when: 2350, role: 'leave' }],
    goals: [{ id: 'charge', units: ['EN36'], site: 'passerelle', label: 'Arrêter la charge avant la passerelle' }] }),
  ground('03', 'L’atelier qui se répare', 'PL04', 'Kharon', 'COUR DE SÉCURITÉ ORISON', 'Consortium Orison', '#d08a5c', ['#2a2227', '#6d4238', '#c07a4d'], {
    difficulty: 'COUPER LA CHAÎNE', description: 'Rien ici ne vous arrête seul. Un technicien relève la tourelle, un chien vous marque, un essaim transmet votre route.',
    briefing: '« Ne tire pas sur la machine. Tire sur ce qui la remet debout. » — Tess Ardan',
    hint: 'Le câble du technicien se coupe d’un tir. Trois pas décrochent un drone de soudure. Le portique cache de l’essaim.' }, {
    units: [{ type: 'EN16', x: 1020 }, { type: 'EN16', x: 1260 }, { type: 'turret', x: 1760, squad: 'e' }, { type: 'EN12', x: 1840, squad: 'e' }, { type: 'EN11', x: 2180 }, { type: 'EN11', x: 2360 }, { type: 'EN15', x: 2640 }, { type: 'EN14', x: 2920 }, { type: 'EN35', x: 3420 }, { type: 'drone', x: 3900, after: 'track' }, { type: 'drone', x: 4060, after: 'track' }],
    sites: [{ id: 'portique', kind: 'roof', x: 3440, w: 300, h: 250, hp: 900, label: 'PORTIQUE' }],
    goals: [{ id: 'turret', units: ['EN12', 'turret'], label: 'Mettre fin aux réparations de la tourelle' }, { id: 'jammer', units: ['EN14'], label: 'Faire taire le brouilleur' }] }),
  ground('04', 'Le quai qu’on menace', 'PL02', 'Nacre', 'QUAI DE RIVE-COURTE', 'Flotte des Brisants', '#82c9c8', ['#132b38', '#406a72', '#b2c5b9'], {
    difficulty: 'S’ARRÊTER À TEMPS', description: 'Harpon, abordage, tirs depuis le quai. Au bout, un homme tient un détonateur et cinq personnes sont dans la barge.',
    briefing: '« Il veut partir vivant. C’est la seule chose qu’on ait à lui vendre. » — Sami Pell',
    hint: 'Quand il compte, immobilisez-vous. Avancez par petites poussées jusqu’au boîtier et isolez le circuit.' }, {
    units: [{ type: 'EN17', x: 1260 }, { type: 'EN18', x: 1780 }, { type: 'EN18', x: 1980 }, { type: 'EN19', x: 2560, perch: 92 }, { type: 'EN20', x: 3560, site: 'barge' }],
    sites: [{ id: 'circuit', kind: 'circuit', x: 3240, w: 34, h: 44, hp: 90, work: 3, prompt: 'Isoler le circuit de mise à feu', label: 'BOÎTIER' }, { id: 'barge', kind: 'barge', x: 3780, w: 210, h: 74, hp: 420, label: 'BARGE' }],
    people: [{ x: 3780, n: 5, role: 'aboard' }],
    goals: [{ id: 'barge', units: ['EN20'], site: 'barge', label: 'Rendre la barge à ses cinq occupants' }] }),
  ground('05', 'La craie et la crête', 'PL01', 'Vesper', 'TALUS DES SILOS', 'Ligue des Rives', '#e9ad67', ['#1c2a37', '#8e6b5e', '#dab38b'], {
    difficulty: 'COMPRENDRE LA CIBLE', description: 'La Ligue ne veut pas les maisons. Elle veut le stock. Un homme, lui, veut le grenier, et ne reçoit d’ordre de personne.',
    briefing: '« Ma craie, je sais la lire. L’autre, là-bas, il ne marque rien. » — Rada Moll',
    hint: 'Un relais permet de parler au guetteur, tant que vous n’avez pas tiré. Une charge posée se détruit d’un tir. La maison est habitée, et elle est dans l’axe.' }, {
    units: [{ type: 'EN21', x: 1380 }, { type: 'rifle', x: 1720, squad: 'f', after: 'signal' }, { type: 'rocket', x: 1840, squad: 'f', after: 'signal' }, { type: 'rifle', x: 1900, squad: 'f', after: 'signal' }, { type: 'EN22', x: 2920, when: 1650, site: 'stock' }, { type: 'EN23', x: 3080, perch: 64 }, { type: 'EN24', x: 4120, when: 2700, site: 'grenier' }],
    sites: [{ id: 'relais', kind: 'parley', x: 760, w: 30, h: 56, hp: 90, work: 3, prompt: 'Parler au guetteur', label: 'RELAIS' }, { id: 'stock', kind: 'stock', x: 2260, w: 110, h: 60, hp: 260, label: 'STOCK MILITAIRE' }, { id: 'maison', kind: 'home', x: 2520, w: 120, h: 78, hp: 260, label: 'HABITÉ' }, { id: 'grenier', kind: 'granary', x: 3520, w: 120, h: 130, hp: 320, label: 'GRENIER COMMUN' }],
    goals: [{ id: 'stock', units: ['EN22'], site: 'stock', label: 'Protéger le stock du saboteur' }, { id: 'granary', units: ['EN24'], site: 'grenier', label: 'Intercepter l’homme qui court au grenier' }] }),
  ground('06', 'La limite chantée', 'PL03', 'Thyr', 'SEUIL DES VEILLEURS', 'Khelt', '#b1bf7a', ['#172c31', '#48635c', '#a5b68b'], {
    difficulty: 'SAVOIR ATTENDRE', description: 'Quatre façons khelt de dire non. Aucune ne demande que quelqu’un meure.',
    briefing: '« Ils ont chanté avant de tirer. Personne ne l’avait mis dans un rapport. » — Sami Pell',
    hint: 'Parlez à la borne, ou traversez sans vous arrêter. Ne gardez pas le même appui plus de quatre secondes. Derrière le voile, attendez.' }, {
    units: [{ type: 'EN25', x: 1520, zone: [1120, 1760] }, { type: 'EN27', x: 1960 }, { type: 'EN26', x: 2480 }, { type: 'EN28', x: 3240, when: 2500 }],
    sites: [{ id: 'borne', kind: 'marker', x: 1040, w: 30, h: 60, hp: 90, work: 3, prompt: 'Dire le motif du passage', label: 'BORNE' }],
    people: [{ x: 3300, to: 3900, n: 5, when: 2500, role: 'leave' }],
    goals: [{ id: 'veil', units: ['EN28'], label: 'Laisser finir la retraite derrière le voile' }] }),
  ground('07', 'Trois files', 'PL07', 'Méridien', 'PLACE DE LA PESÉE', 'Garnison et Sillon', '#d9b86a', ['#3b3a35', '#8a7c5c', '#d5bd84'], {
    difficulty: 'NE PAS TIRER DANS LA FILE', description: 'Une pompe gardée, une route barrée, puis trois façons de vider une place : le registre, le camion, le chien.',
    briefing: '« Il ne crie pas. Il lit des numéros. C’est pour ça que personne ne court. » — Ilan',
    hint: 'Restez près du commissaire et il s’arrête de lire. Le haut-parleur, la barrière et la borne se coupent sans toucher personne.' }, {
    units: [{ type: 'EN29', x: 1130, site: 'pompe' }, { type: 'EN30', x: 1980 }, { type: 'EN37', x: 2480 }, { type: 'rifle', x: 2960, squad: 'g', after: 'martyr' }, { type: 'rifle', x: 3040, squad: 'g', after: 'martyr' }, { type: 'EN38', x: 3420 }, { type: 'EN39', x: 2900, when: 2650 }],
    sites: [{ id: 'pompe', kind: 'pump', x: 1040, w: 54, h: 62, hp: 160, work: 3, prompt: 'Montrer que la pompe tourne', label: 'POMPE' }, { id: 'bracelets', kind: 'bracelets', x: 2760, w: 30, h: 52, hp: 90, work: 3, prompt: 'Couper les bracelets de conduite', label: 'BORNE DE CONDUITE' }],
    people: [{ x: 2370, n: 4, role: 'read', gap: -26 }, { x: 3280, n: 4, role: 'load', gap: -24 }, { x: 3010, to: 3760, n: 1, when: 2650, role: 'flee' }],
    goals: [{ id: 'register', units: ['EN37'], label: 'Arrêter la lecture du registre' }, { id: 'truck', units: ['EN38'], label: 'Empêcher le camion de partir plein' }] }),
  ground('08', 'Ceux qui effacent', 'PL08', 'Orthe', 'ARCHIVES BASSES', 'Bureau de Purge', '#c9b59a', ['#24262e', '#5d5664', '#a99a8a'], {
    difficulty: 'GARDER CE QUI RESTE', description: 'Des dossiers brûlent, des soldats sans insigne lèvent les mains, votre machine reçoit un ordre qui n’est pas le vôtre.',
    briefing: '« Ils n’ont pas de nom sur la manche. Regarde où sont les armes. » — Sera Vey, journal de bord',
    hint: 'Dépassez l’agent pour lui couper la sortie. Restez à distance d’une reddition tant que les armes sont portées. E passe la machine en mode local.' }, {
    units: [{ type: 'EN31', x: 1240, site: 'archives', exit: 1900 }, { type: 'EN32', x: 2300 }, { type: 'EN33', x: 3040 }, { type: 'EN40', x: 3640 }],
    sites: [{ id: 'archives', kind: 'archive', x: 1150, w: 90, h: 76, hp: 240, docs: 6, label: 'DOSSIERS' }, { id: 'aiguillage', kind: 'lever', x: 3480, w: 34, h: 50, hp: 70, work: 2.5, prompt: 'Bloquer l’aiguillage', label: 'AIGUILLAGE' }],
    people: [{ x: 3560, n: 6, role: 'sort', gap: -22 }],
    goals: [{ id: 'papers', units: ['EN31'], site: 'archives', label: 'Arrêter la destruction des dossiers' }, { id: 'sorter', units: ['EN40'], label: 'Arrêter le tri de la file' }] }),
  ground('09', 'La rocade', 'PL08', 'Orthe', 'ROCADE DES CASERNES', 'Colonne d’Orthe', '#c9b59a', ['#2d2f38', '#6c6470', '#b7a794'], {
    difficulty: 'DÉMONTER UNE COLONNE', description: 'Un transport, un char, un lanceur, un aéronef. Aucun ne se bat comme les autres, et chacun a une pièce qui suffit.',
    briefing: '« Un blindage, c’est ce qu’ils veulent que tu regardes. » — Tess Ardan',
    hint: 'Visez la pièce encadrée. Moteur du transport avant la rampe, chenilles du char, vérins du lanceur quand ils sont posés, optique de l’aéronef.' }, {
    units: [{ type: 'VE05', x: 1720, squad: 'h', when: 420 }, { type: 'rifle', x: 1720, squad: 'h', after: 'ramp' }, { type: 'rifle', x: 1760, squad: 'h', after: 'ramp' }, { type: 'rocket', x: 1800, squad: 'h', after: 'ramp' }, { type: 'VE03', x: 2480 }, { type: 'VE04', x: 3300 }, { type: 'VE06', x: 3900, when: 2750 }],
    sites: [{ id: 'muret', kind: 'wall', x: 1960, w: 80, h: 70, hp: 260 }],
    goals: [{ id: 'tank', units: ['VE03'], label: 'Mettre le char hors d’état' }, { id: 'launcher', units: ['VE04'], label: 'Coucher le lanceur' }] }),
  ground('10', 'Le banc aux rochers', 'PL02', 'Nacre', 'BANC DE BASSE-MER', 'Flotte des Brisants', '#82c9c8', ['#132b38', '#406a72', '#b2c5b9'], {
    difficulty: 'TENIR DEBOUT', description: 'Une moto qui tourne, un patin qui harponne, une barge qui tire. Tout, ici, veut coucher la machine.',
    briefing: '« Sur l’eau, on ne tue pas un marcheur. On le fait tomber. » — Vann Ostre, par radio',
    hint: 'Contre un rocher, la moto ne peut plus tourner. Ancrez-vous quand un câble se tend. Cassez les treuils un par un.' }, {
    units: [{ type: 'VE09', x: 1500 }, { type: 'VE07', x: 2560, when: 1500 }, { type: 'VE09', x: 2900, when: 2350 }, { type: 'VE08', x: 3620, zone: [3420, 4020] }],
    sites: [{ id: 'rocher-1', kind: 'rock', x: 1180, w: 90, h: 74, hp: 900 }, { id: 'rocher-2', kind: 'rock', x: 2440, w: 110, h: 60, hp: 900 }, { id: 'rocher-3', kind: 'rock', x: 2720, w: 80, h: 70, hp: 900 }],
    goals: [{ id: 'skimmer', units: ['VE07'], label: 'Arrêter le patin' }, { id: 'winches', units: ['VE08'], label: 'Casser les deux treuils de la barge' }] }),
  ground('11', 'Le chantier sans ouvriers', 'PL04', 'Kharon', 'FOSSE D’ESSAI ORISON', 'Consortium Orison', '#d08a5c', ['#2a2227', '#6d4238', '#c07a4d'], {
    difficulty: 'ÉCOUTER LE SOL', description: 'Un fourgon qui fabrique ses gardes, une foreuse qui vient par-dessous. Personne à bord, ni de l’un ni de l’autre.',
    briefing: '« Ils ont retiré les gens. Ils ont gardé les cadences. » — Aline Serrat',
    hint: 'La trappe n’est à portée que lorsqu’elle s’ouvre. Quittez le cercle qui tremble. Le bloc électrique arrête la foreuse.' }, {
    units: [{ type: 'VE10', x: 1650, squad: 'm' }, { type: 'drone', x: 1650, squad: 'm', after: 'berceau-1' }, { type: 'drone', x: 1650, squad: 'm', after: 'berceau-2' }, { type: 'drone', x: 1650, squad: 'm', after: 'berceau-3' }, { type: 'VE11', x: 3000, when: 2250, site: 'courant' }, { type: 'turret', x: 3820 }],
    sites: [{ id: 'courant', kind: 'feed', x: 3380, w: 44, h: 54, hp: 160, label: 'COURANT' }],
    goals: [{ id: 'carrier', units: ['VE10'], label: 'Arrêter le porte-drones' }, { id: 'drill', units: ['VE11'], label: 'Arrêter la foreuse' }] }),
  ground('12', 'Douze filtres', 'PL07', 'Méridien', 'CHEMIN DU SILLON', 'Équipes de secours', '#d9b86a', ['#3b3a35', '#8a7c5c', '#d5bd84'], {
    difficulty: 'OUVRIR LA VOIE', description: 'Un fourgon de filtres vous suit. Devant, des gravats, des drones, et des paysans qui ont armé leur moissonneuse.',
    briefing: '« Casse la pompe si tu dois. Pas la transmission. On sème dans vingt jours. » — Ilan',
    hint: 'Le fourgon s’arrête devant chaque obstacle. Tirez les gravats, éloignez les drones. Sur le Sillon, la cabine suffit.' }, {
    units: [{ type: 'drone', x: 1450 }, { type: 'VE13', x: 2560 }, { type: 'drone', x: 3250 }, { type: 'rocket', x: 3420 }],
    sites: [{ id: 'gravats-1', kind: 'debris', x: 1180, w: 100, h: 46, hp: 150, label: 'GRAVATS' }, { id: 'gravats-2', kind: 'debris', x: 3060, w: 110, h: 50, hp: 170, label: 'GRAVATS' }],
    rigs: [{ type: 'VE01', x: 20, to: 3960, when: 520 }],
    goals: [{ id: 'filters', units: [], rig: 'VE01', label: 'Faire passer le fourgon de filtres' }, { id: 'reaper', units: ['VE13'], label: 'Faire ouvrir le chemin au Sillon' }] }),
  ground('13', 'Ce qui chante', 'PL06', 'Ilex', 'PISTES RÉSONANTES', 'Khelt et Rives', '#a9c7c9', ['#1d2a38', '#4f6f7c', '#b3c9c4'], {
    difficulty: 'MARCHER AUTREMENT', description: 'Un skiff porte six supports d’archives, un porte-arche le couvre. Au bout, une nacelle attend une aire libre pour six personnes.',
    briefing: '« Leurs pistes ne supportent pas notre pas. Alors enjambe, et ne les suis pas de près. » — Leth, par radio',
    hint: 'Restez devant, loin du porte-arche. Enjambez les pistes. Près de l’aire, chassez les tireurs puis reculez.' }, {
    units: [{ type: 'rifle', x: 1560 }, { type: 'rocket', x: 1660 }, { type: 'rifle', x: 2320 }, { type: 'drone', x: 2420 }, { type: 'rifle', x: 3560 }, { type: 'rocket', x: 3660 }],
    sites: [{ id: 'piste-1', kind: 'track', x: 1150, w: 40, h: 16, hp: 100, label: 'PISTE' }, { id: 'piste-2', kind: 'track', x: 1960, w: 40, h: 16, hp: 100, label: 'PISTE' }, { id: 'piste-3', kind: 'track', x: 2700, w: 40, h: 16, hp: 100, label: 'PISTE' }, { id: 'aire', kind: 'pad', x: 3560, w: 200, h: 8, hp: 0, label: 'AIRE' }],
    rigs: [{ type: 'VE14', x: -190, to: 3000, when: 640 }, { type: 'VE15', x: 10, to: 3000, when: 640 }, { type: 'VE18', x: 3560, to: 3560, when: 3000 }],
    people: [{ x: 3700, n: 6, role: 'lift', gap: 22 }],
    goals: [{ id: 'archives', units: [], rig: 'VE14', label: 'Couvrir le skiff jusqu’à l’abri' }, { id: 'lift', units: [], rig: 'VE18', label: 'Dégager l’aire pour la nacelle' }] }),
  ground('14', 'Le Décret', 'PL08', 'Orthe', 'GRANDE CHAUSSÉE', 'Force de siège', '#c9b59a', ['#24262e', '#5d5664', '#a99a8a'], {
    difficulty: 'UNE CHOSE À LA FOIS', description: 'Un croiseur sur six jambes. Il perd ses canons, puis son pas, puis sa voix. Ensuite il reste huit personnes.',
    briefing: '« Il y a quelqu’un derrière chaque hublot. Garde ça pour la fin. » — Sera Vey, journal de bord',
    hint: 'Les pièces encadrées sont les seules qui cèdent. Ancrez-vous quand la jambe se lève. Sortez des cercles du relais.' }, {
    units: [{ type: 'rifle', x: 1420 }, { type: 'rifle', x: 1520 }, { type: 'VE16', x: 2900 }],
    sites: [{ id: 'muret', kind: 'wall', x: 1900, w: 90, h: 70, hp: 320 }],
    goals: [{ id: 'cruiser', units: ['VE16'], label: 'Faire taire le croiseur' }, { id: 'crew', units: [], role: 'crew', label: 'Laisser sortir l’équipage' }] }, { supplyPositions: [1300, 2250], difficulty: 'UNE CHOSE À LA FOIS' }),
]);
export const EXERCISE_IDS = EXERCISES.map(item => item.id);
