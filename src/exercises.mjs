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
  ground('15', 'Le bassin qui respire', 'PL01', 'Vesper', 'BASSIN FILTRANT', 'Vie sauvage', '#e9ad67', ['#1c2a37', '#8e6b5e', '#dab38b'], {
    difficulty: 'S’ARRÊTER POUR VOIR', description: 'Un bassin de décantation que plus personne n’entretient, sauf ce qui y vit. Un homme attend dans les roseaux.',
    briefing: '« Tu veux savoir si l’eau est bonne ? Regarde qui la boit. » — Rada Moll',
    hint: 'À l’arrêt et sans tirer, vous relevez une espèce proche. Laissez passer les courantiers. Ne piétinez pas le même endroit.' }, {
    units: [{ type: 'rifle', x: 2500 }], sites: [{ id: 'maison', kind: 'home', x: 1330, w: 120, h: 78, hp: 260, label: 'HABITÉ' }],
    nature: { life: [{ type: 'FL01', x: 560, n: 3, gap: 150 }, { type: 'FU01', x: 960, n: 6, gap: 22, to: 1290 }, { type: 'FU02', x: 1700, n: 4, gap: 74, to: 380 }, { type: 'FL02', x: 2210, n: 3, gap: 88 }, { type: 'FL03', x: 2860, n: 3, gap: 170 }, { type: 'FU03', x: 3180 }] },
    goals: [{ id: 'cross', life: 'FU02', label: 'Laisser traverser les courantiers' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
  ground('16', 'Ce que l’eau attire', 'PL02', 'Nacre', 'CHENAL AUX RUBANS', 'Vie sauvage', '#82c9c8', ['#132b38', '#406a72', '#b2c5b9'], {
    difficulty: 'LIRE L’EAU', description: 'Un câble fuit dans le chenal. Les anguilles suivent le courant, la brume suit les raies, et une porte refuse de bouger.',
    briefing: '« Ma mère disait : si ça brille, retire ton pied. » — Mara',
    hint: 'La fuite est au milieu du chenal : coupez-la. Devant le crabe, reculez et attendez. La mangrove tient la passerelle.' }, {
    units: [], sites: [{ id: 'fuite', kind: 'leak', x: 1760, w: 40, h: 56, hp: 120, work: 3, prompt: 'Couper le courant', label: 'FUITE' }, { id: 'passerelle', kind: 'bridge', x: 2760, w: 150, h: 70, hp: 300, label: 'PASSERELLE' }],
    people: [{ x: 2640, to: 2960, n: 4, when: 2250, role: 'leave' }],
    nature: { hazards: [{ kind: 'fog', home: 860, x: 860, drift: 160 }, { kind: 'water', zone: [1400, 2100] }],
      life: [{ type: 'FU04', x: 760, n: 3, gap: 110 }, { type: 'FL06', x: 1130, n: 3, gap: 84, link: 'fuite' }, { type: 'FL05', x: 1500, n: 4, gap: 150 }, { type: 'FU06', x: 1860, n: 2, gap: 90, zone: [1430, 2070], link: 'fuite' }, { type: 'FL04', x: 2560, link: 'passerelle' }, { type: 'FU05', x: 3420, to: 3580 }] },
    goals: [{ id: 'leak', life: 'FU06', site: 'fuite', label: 'Couper le courant dans l’eau' }, { id: 'crab', life: 'FU05', label: 'Laisser le crabe déplacer sa porte' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
  ground('17', 'Chaud, froid', 'PL04', 'Kharon', 'CONDUITES BASSES', 'Vie sauvage', '#d08a5c', ['#2a2227', '#6d4238', '#c07a4d'], {
    difficulty: 'SUIVRE LA CHALEUR', description: 'Les conduites percées ont fait un pays. Ce qui y vit cherche la chaleur, et vous en portez.',
    briefing: '« Le voilier part, je m’arrête. Dix ans que je fais ça. » — Aline Serrat',
    hint: 'La fougère se couche et le voilier s’écarte avant chaque jet. Le bac froid attire les mantes. La vanne au bout fait redescendre le ver.' }, {
    units: [], sites: [{ id: 'bac', kind: 'cooler', x: 2330, w: 130, h: 26, hp: 200, work: 3, prompt: 'Ouvrir le bac de refroidissement', label: 'BAC FROID' }, { id: 'conduite', kind: 'conduit', x: 3500, w: 60, h: 60, hp: 240, work: 3, prompt: 'Fermer la conduite', label: 'CONDUITE' }],
    nature: { hazards: [{ kind: 'steam', x: 1160, period: 8.5 }, { kind: 'steam', x: 3300, period: 9, offset: 3, site: 'conduite' }],
      life: [{ type: 'FL10', x: 820, n: 3, gap: 120 }, { type: 'FU12', x: 1160, n: 2, gap: 60 }, { type: 'FL11', x: 1580, n: 2, gap: 190 }, { type: 'FU10', x: 2060, n: 2, gap: 80, link: 'bac' }, { type: 'FL12', x: 2620, n: 3, gap: 120 }, { type: 'FU11', x: 3200, zone: [2950, 3700], link: 'conduite' }] },
    goals: [{ id: 'mantis', life: 'FU10', label: 'Attirer les mantes vers le froid' }, { id: 'worm', life: 'FU11', site: 'conduite', label: 'Fermer la conduite que suit le ver' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
  ground('18', 'Sous la glace fine', 'PL05', 'Sereis', 'LAC DE DÉGEL', 'Vie sauvage', '#b6cdd6', ['#2b3b4a', '#6f8794', '#b9c8cc'], {
    difficulty: 'NE PAS PESER', description: 'Un troupeau passe, la glace est mince, et cinq personnes cherchent un creux où tenir la nuit.',
    briefing: '« Les lucioles, c’est de l’air. L’air, c’est un toit. » — Tess Ardan',
    hint: 'N’ouvrez pas le feu près du troupeau. Sur la glace, ne restez pas immobile plus de trois secondes. Relevez les lucioles : les autres suivront.' }, {
    units: [], sites: [{ id: 'creux', kind: 'den', x: 3190, w: 170, h: 96, hp: 0, label: 'CREUX TIÈDE' }],
    people: [{ x: 3480, to: 3170, n: 5, role: 'shelter' }],
    nature: { hazards: [{ kind: 'ice', zone: [2040, 2800] }],
      life: [{ type: 'FL15', x: 560, n: 3, gap: 120 }, { type: 'FL13', x: 960, n: 2, gap: 260 }, { type: 'FU14', x: 1580, n: 4, gap: 108, to: 420 }, { type: 'FL14', x: 2120, n: 4, gap: 180 }, { type: 'FU13', x: 2400, zone: [2040, 2800] }, { type: 'FU15', x: 3190, n: 7, up: 80 }] },
    goals: [{ id: 'herd', life: 'FU14', label: 'Laisser passer le troupeau' }, { id: 'shelter', units: [], role: 'shelter', label: 'Trouver un abri aux cinq personnes' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
  ground('19', 'Le jardin écoute', 'PL06', 'Ilex', 'JARDIN DE SILICE', 'Vie sauvage', '#c9a7d8', ['#2c2438', '#7a6488', '#cdb4c6'], {
    difficulty: 'PASSER SANS BRISER', description: 'Un jardin cultivé pour avaler le bruit. Des fusils de l’autre côté, une piste au milieu, un prédateur au-dessus.',
    briefing: '« Six ans pour une lamelle. Vous, vous avez deux secondes. » — Tava',
    hint: 'Marchez par poussées : des pas espacés ne réveillent pas les résonneuses. Après un tir, passez sous l’arche ou attendez quatre secondes.' }, {
    units: [{ type: 'rifle', x: 1640 }, { type: 'drone', x: 3520 }, { type: 'rifle', x: 3740 }], sites: [{ id: 'piste', kind: 'track', x: 3010, w: 60, h: 14, hp: 60, label: 'PISTE' }, { id: 'arche', kind: 'roof', x: 3330, w: 260, h: 250, hp: 900, label: 'COUVERT' }],
    nature: { life: [{ type: 'FU16', x: 680, n: 3, gap: 190 }, { type: 'FL17', x: 1250, n: 3, gap: 90 }, { type: 'FU17', x: 1960, n: 3, gap: 130 }, { type: 'FL16', x: 2380, n: 5, gap: 104 }, { type: 'FL18', x: 2920, link: 'piste' }, { type: 'FU18', x: 3400 }] },
    goals: [{ id: 'garden', life: 'FL16', keep: 3, label: 'Garder trois massifs du jardin' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
  ground('20', 'Avant l’eau', 'PL07', 'Méridien', 'CANAL DE LA DERNIÈRE HERSE', 'Vie sauvage', '#d9b86a', ['#3b3a35', '#8a7c5c', '#d5bd84'], {
    difficulty: 'CROIRE LES BÊTES', description: 'Une nuée quitte le silo, un broute-canal avance, des rats sortent d’un tuyau. Chacun annonce quelque chose.',
    briefing: '« Quand les rats montent, on monte. On discute après. » — Ilan',
    hint: 'Le blé nourrit des gens : longez-le. Ne tirez pas près du broute-canal. Après les rats, vous avez dix secondes pour prévenir ceux du canal.' }, {
    units: [{ type: 'VE13', x: 1900 }], sites: [{ id: 'silo', kind: 'granary', x: 1360, w: 120, h: 130, hp: 320, label: 'SILO' }],
    people: [{ x: 2330, n: 1, role: 'keeper' }, { x: 3310, to: 3510, n: 4, role: 'warned' }],
    nature: { hazards: [{ kind: 'water', zone: [2440, 3480] }, { kind: 'surge', zone: [2960, 3480], tree: 3620, when: 2960 }],
      life: [{ type: 'FL19', x: 560, n: 5, gap: 104 }, { type: 'FU20', x: 1300, n: 9, gap: 14, up: 148 }, { type: 'FU19', x: 2440, to: 2860 }, { type: 'FL20', x: 2560, n: 4, gap: 230 }, { type: 'FU21', x: 3180, n: 5, gap: 24, to: 3720 }, { type: 'FL21', x: 3620 }] },
    goals: [{ id: 'canal', life: 'FU19', label: 'Laisser nettoyer le canal' }, { id: 'warn', units: [], role: 'warned', label: 'Prévenir ceux du canal' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
  ground('21', 'Les bêtes de la ville', 'PL08', 'Orthe', 'QUARTIER DES CITERNES', 'Vie urbaine', '#c9b59a', ['#2d2f38', '#6c6470', '#b7a794'], {
    difficulty: 'ÉCOUTER LES MURS', description: 'Du lierre brûlé, des corneilles qui se lèvent, une martre en plein jour. La ville sait avant le registre.',
    briefing: '« Ils ont des capteurs partout. Nous, on a des corneilles. » — Sera Vey, journal de bord',
    hint: 'Les corneilles partent avant le tir de la terrasse. La martre montre le mur qui chauffe. Fermez la purge avant que la citerne se taise.' }, {
    units: [{ type: 'EN34', x: 2480, perch: 150 }], sites: [{ id: 'maison-1', kind: 'home', x: 640, w: 120, h: 78, hp: 260, label: 'HABITÉ' }, { id: 'maison-2', kind: 'home', x: 1040, w: 120, h: 78, hp: 260, label: 'HABITÉ' }, { id: 'groupe', kind: 'generator', x: 1190, w: 44, h: 56, hp: 140, work: 3, prompt: 'Arrêter le générateur caché', label: 'GÉNÉRATEUR', hidden: true }, { id: 'alimentation', kind: 'feed', x: 2330, w: 44, h: 54, hp: 110, label: 'ALIMENTATION' }, { id: 'vanne', kind: 'valve', x: 3640, w: 50, h: 60, hp: 200, work: 3, prompt: 'Fermer la purge', label: 'PURGE' }],
    nature: { hazards: [{ kind: 'water', zone: [2960, 3560], tank: true }, { kind: 'purge', when: 2560, site: 'vanne', time: 40 }],
      life: [{ type: 'FL22', x: 640, n: 2, gap: 400 }, { type: 'FU23', x: 1100, to: 560, link: 'groupe' }, { type: 'FL23', x: 1660 }, { type: 'FU22', x: 2380, n: 5, gap: 34, up: 196 }, { type: 'FL24', x: 3040, n: 4, gap: 140 }, { type: 'FU24', x: 3120, n: 5, gap: 80, zone: [3000, 3520] }] },
    goals: [{ id: 'heat', life: 'FU23', site: 'groupe', label: 'Trouver ce qui chauffe le mur' }, { id: 'purge', life: 'FU24', site: 'vanne', label: 'Fermer la purge de la citerne' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
  ground('22', 'À genoux', 'PL04', 'Kharon', 'GALERIE DES CONDUITES', 'La machine', '#d08a5c', ['#2a2227', '#6d4238', '#c07a4d'], {
    difficulty: 'CHOISIR SA HAUTEUR', description: 'Une galerie faite pour des gens debout. Votre marcheur n’en est pas un.',
    briefing: '« Mets-la à genoux. Elle en a, des genoux, sers-t’en. » — Tess Ardan',
    hint: 'Haut et bas se règlent en marchant. Trop grande même accroupie ? Le treuil lève la poutre. Trop basse pour le muret ? Il se casse.' }, {
    units: [{ type: 'rifle', x: 1560, cover: 'mur-1' }, { type: 'turret', x: 2560, perch: 120 }, { type: 'rifle', x: 3420, cover: 'mur-2' }, { type: 'drone', x: 3700 }],
    sites: [{ id: 'treuil-1', kind: 'winch', x: 960, w: 60, h: 60, hp: 0, work: 9, prompt: 'Lever la conduite au treuil', label: 'TREUIL' }, { id: 'mur-1', kind: 'wall', x: 1500, w: 60, h: 46, hp: 170 }, { id: 'muret', kind: 'debris', x: 2210, w: 90, h: 58, hp: 260 }, { id: 'treuil-2', kind: 'winch', x: 2860, w: 60, h: 60, hp: 0, work: 9, prompt: 'Lever la poutre au treuil', label: 'TREUIL' }, { id: 'mur-2', kind: 'wall', x: 3360, w: 60, h: 46, hp: 170 }],
    gates: [{ id: 'conduite', kind: 'lintel', name: 'la conduite', x: 1190, w: 150, clear: 170, site: 'treuil-1' }, { id: 'muret', kind: 'hurdle', name: 'le muret', x: 2210, w: 80, clear: 62, site: 'muret' }, { id: 'poutre', kind: 'lintel', name: 'la poutre', x: 3080, w: 170, clear: 205, site: 'treuil-2' }],
    goals: [{ id: 'pipe', gate: 'conduite', label: 'Passer sous la conduite' }, { id: 'hurdle', gate: 'muret', label: 'Franchir le muret' }, { id: 'beam', gate: 'poutre', label: 'Passer sous la poutre' }] }),
  ground('23', 'Ce que porte le quai', 'PL02', 'Nacre', 'VIEUX QUAIS', 'Le sol', '#8fb9ad', ['#233238', '#5f7f82', '#b3c3bb'], {
    difficulty: 'PESER AVANT DE POSER', description: 'De la boue, un quai fatigué, puis un plancher. Sous le plancher, six personnes dorment.',
    briefing: '« Une machine légère passe. Une lourde demande. » — Mara',
    hint: 'La sonde donne la charge admise par appui. Accroupi, le pied tape moins fort. L’étai prend cinq secondes et double presque la charge.' }, {
    units: [{ type: 'drone', x: 2160 }, { type: 'rifle', x: 3560 }],
    sites: [{ id: 'sonde-1', kind: 'gauge', x: 1010, w: 30, h: 50, hp: 0, work: 1.5, prompt: 'Sonder le quai', label: 'SONDE' }, { id: 'etai-1', kind: 'prop', x: 1160, w: 70, h: 50, hp: 0, work: 5, prompt: 'Étayer le quai', label: 'ÉTAIS' }, { id: 'sonde-2', kind: 'gauge', x: 2280, w: 30, h: 50, hp: 0, work: 1.5, prompt: 'Sonder le plancher', label: 'SONDE' }, { id: 'etai-2', kind: 'prop', x: 2430, w: 70, h: 50, hp: 0, work: 5, prompt: 'Étayer le plancher', label: 'ÉTAIS' }],
    people: [{ x: 2670, n: 6, gap: 46, role: 'sleep', deck: 'plancher' }],
    soil: { slope: true, patches: [{ kind: 'mud', zone: [520, 900] }, { kind: 'rubble', zone: [3180, 3480] }], decks: [{ id: 'quai', name: 'le quai', zone: [1300, 1740], limit: 26, probe: 'sonde-1', prop: 'etai-1' }, { id: 'plancher', name: 'le plancher', zone: [2570, 2990], limit: 22, probe: 'sonde-2', prop: 'etai-2' }] },
    goals: [{ id: 'quay', deck: 'quai', label: 'Traverser le quai' }, { id: 'floor', deck: 'plancher', label: 'Traverser le plancher habité' }] }),
  ground('24', 'L’angle', 'PL08', 'Orthe', 'GLACIS DES CASERNES', 'Garnison d’Orthe', '#c9b59a', ['#2d2f38', '#6c6470', '#b7a794'], {
    difficulty: 'CHERCHER LE DROIT FIL', description: 'Trois plaques inclinées et un émetteur qui vide les jambes. Tirer plus ne sert à rien. Tirer autrement, si.',
    briefing: '« Un obus, c’est comme une question. Si tu la poses de travers, elle glisse. » — Tess Ardan',
    hint: 'RICOCHET : approchez ou montez pour tirer de plus haut. La charge creuse perce de travers. Priorité aux jambes avant l’impulsion.' }, {
    units: [{ type: 'turret', x: 1360, skin: { hp: 90, grade: 26, tilt: 56 } }, { type: 'turret', x: 2240, skin: { hp: 130, grade: 48, tilt: 25 } }, { type: 'turret', x: 3480, skin: { hp: 80, grade: 26, tilt: 68 } }],
    sites: [{ id: 'mur-1', kind: 'wall', x: 1780, w: 80, h: 70, hp: 260 }, { id: 'emetteur', kind: 'emitter', x: 2920, w: 52, h: 110, hp: 220, label: 'ÉMETTEUR' }],
    soil: { slope: true, patches: [{ kind: 'steel', zone: [3080, 3340] }], pulses: [{ site: 'emetteur', range: 640, drain: 70, period: 6.5, first: 6 }] },
    goals: [{ id: 'plates', units: ['turret'], label: 'Faire taire les trois plaques' }] }),
  ground('25', 'Semé', 'PL03', 'Thyr', 'CHEMIN DES PIERRES', 'Les mains', '#a9c58a', ['#20302a', '#4f6b52', '#a8b98a'], {
    difficulty: 'REGARDER LA TERRE', description: 'Trois champs de mines, un détonateur tenu à la main, et cinq personnes qui attendent derrière vous.',
    briefing: '« Arrête-toi. Écoute. Si ça ne sonne pas, regarde quand même la terre. » — Tess Ardan',
    hint: 'À l’arrêt, une seconde, le métal répond. Le bois se voit : la terre est retournée. E relève une mine. Coupez le détonateur avant les fils.' }, {
    units: [{ type: 'rifle', x: 2080 }, { type: 'drone', x: 2420 }, { type: 'rifle', x: 3760 }],
    sites: [{ id: 'pierre-1', kind: 'stone', x: 820, w: 40, h: 60, hp: 0, work: 2, prompt: 'Lire la pierre', label: 'PIERRE' }, { id: 'pierre-2', kind: 'stone', x: 2290, w: 40, h: 60, hp: 0, work: 2, prompt: 'Lire la pierre', label: 'PIERRE' }, { id: 'detonateur', kind: 'box', x: 3480, w: 44, h: 44, hp: 90, label: 'DÉTONATEUR' }],
    people: [{ x: 1060, to: 3560, n: 5, role: 'lane' }],
    field: { lane: [1240, 3240], box: 'detonateur', mines: [['metal', 1290], ['wood', 1500], ['metal', 1680], ['wood', 2560], ['metal', 2660], ['wired', 3020], ['wired', 3150]],
      stones: [{ id: 'pierre-1', zone: [1430, 1570], sure: 85, text: '« Ici le bois dort. »' }, { id: 'pierre-2', zone: [2440, 2700], sure: 60, text: '« Deux qui dorment », ou « deux qui attendent ».' }] },
    goals: [{ id: 'lane', lane: true, label: 'Ouvrir le couloir' }, { id: 'walk', units: [], role: 'lane', label: 'Faire passer les cinq personnes' }] }),
  ground('26', 'Par le toit', 'PL08', 'Orthe', 'QUARTIER DES CITERNES', 'Les mains', '#c9b59a', ['#2d2f38', '#6c6470', '#b7a794'], {
    difficulty: 'FAIRE LE CALME', description: 'Sept personnes sur deux toits, trois blessés dans la rue. Personne ne descend tant qu’on tire.',
    briefing: '« D’abord le silence. Après les gens. » — Aline Serrat',
    hint: 'L’escalier de secours se redresse à l’arrêt. Le câble va plus vite, mais vous cloue sur place. Les blessés marchent près de la coque, lentement.' }, {
    units: [{ type: 'rifle', x: 1180 }, { type: 'drone', x: 1660 }, { type: 'drone', x: 2520 }, { type: 'rifle', x: 2840 }, { type: 'drone', x: 3560 }],
    sites: [{ id: 'escalier-1', kind: 'stairs', x: 1530, w: 60, h: 60, hp: 0, work: 6, prompt: 'Redresser l’escalier', label: 'ESCALIER' }, { id: 'escalier-2', kind: 'stairs', x: 2670, w: 60, h: 60, hp: 0, work: 6, prompt: 'Redresser l’escalier', label: 'ESCALIER' }, { id: 'mur-1', kind: 'wall', x: 3090, w: 80, h: 58, hp: 400 }],
    people: [{ x: 1400, n: 4, role: 'roof', roof: 'toit-1' }, { x: 2540, n: 3, role: 'roof', roof: 'toit-2' }, { x: 3180, to: 3400, n: 3, gap: 30, role: 'wounded' }],
    field: { roofs: [{ id: 'toit-1', x: 1400, w: 210, h: 236, stairs: 'escalier-1', to: 1640 }, { id: 'toit-2', x: 2540, w: 190, h: 200, stairs: 'escalier-2', to: 2780 }] },
    goals: [{ id: 'roofs', units: [], role: 'roof', label: 'Faire descendre les deux toits' }, { id: 'wounded', units: [], role: 'wounded', label: 'Mettre les blessés à l’abri' }] }),
  ground('27', 'Ce qu’on ramène', 'PL07', 'Méridien', 'GARE DE TRI', 'Les mains', '#d9b86a', ['#3b3a35', '#8a7c5c', '#d5bd84'], {
    difficulty: 'GARDER LA PREUVE', description: 'Trois classeurs à copier, une épave en travers, un brouilleur. Une copie à bord encaisse les mêmes coups que vous.',
    briefing: '« Une preuve, c’est du papier. Le papier, ça brûle. » — Nima Sol',
    hint: 'Un choc fort voile la dernière copie : protégez la coque après chaque copie. L’épave se tire au treuil ou se casse. Le relais n’émet pas sous brouillage.' }, {
    units: [{ type: 'turret', x: 1420 }, { type: 'rocket', x: 2060 }, { type: 'EN14', x: 2620 }, { type: 'rifle', x: 3300 }, { type: 'drone', x: 3560, after: 'relay' }, { type: 'drone', x: 3720, after: 'relay' }],
    sites: [{ id: 'classeur-1', kind: 'papers', x: 860, w: 60, h: 60, hp: 0, work: 2.5, prompt: 'Copier le classeur', label: 'CLASSEUR 1' }, { id: 'classeur-2', kind: 'papers', x: 1780, w: 60, h: 60, hp: 0, work: 2.5, prompt: 'Copier le classeur', label: 'CLASSEUR 2' }, { id: 'epave', kind: 'wreck', x: 2330, w: 150, h: 96, hp: 620, work: 9, prompt: 'Tirer l’épave', label: 'ÉPAVE' }, { id: 'classeur-3', kind: 'papers', x: 3060, w: 60, h: 60, hp: 0, work: 2.5, prompt: 'Copier le classeur', label: 'CLASSEUR 3' }],
    gates: [{ id: 'epave', kind: 'hurdle', name: 'l’épave', detour: 'La tirer au treuil, ou la casser.', stop: 'Tess : « Ça ne s’enjambe pas. Tire-la, ou mets-la en morceaux. »', x: 2330, w: 150, clear: 400, site: 'epave' }],
    field: { papers: ['classeur-1', 'classeur-2', 'classeur-3'] },
    goals: [{ id: 'papers', papers: true, label: 'Copier les trois classeurs' }] }),
  ground('28', 'L’air des sous-bois', 'PL03', 'Thyr', 'SOUS-BOIS DES LIANES', 'Vie sauvage', '#a9c58a', ['#1d2f2b', '#46634f', '#a3b58c'], {
    difficulty: 'DE VIGNE EN VIGNE', description: 'On a mis le feu aux broussailles pour faire sortir six personnes. L’air tient sous les vignes. L’herbe, elle, dit qui arrive.',
    briefing: '« Sous la vigne, tu respires. Entre deux vignes, tu cours. » — Mara',
    hint: 'La fumée suit le vent. Étouffez les tas avec E ; éclatés, ils lâchent tout. Arrêtez-vous pour lire l’herbe d’écho : elle penche vers ce qui marche, même hors de vue.' }, {
    units: [{ type: 'rifle', x: 1980 }, { type: 'rifle', x: 2960 }, { type: 'EN03', x: 3080 }, { type: 'rifle', x: 3680 }],
    sites: [{ id: 'tas-1', kind: 'brush', x: 1240, w: 110, h: 58, hp: 130, work: 4, prompt: 'Étouffer le feu', label: 'FEU DE BROUSSAILLES' }, { id: 'tas-2', kind: 'brush', x: 2420, w: 110, h: 58, hp: 130, work: 4, prompt: 'Étouffer le feu', label: 'FEU DE BROUSSAILLES' }],
    people: [{ x: 1000, to: 3300, n: 6, when: 1420, role: 'halt' }],
    nature: { hazards: [{ kind: 'smoke', x: 1240, period: 13, site: 'tas-1' }, { kind: 'smoke', x: 2420, period: 13, first: 6, site: 'tas-2' }],
      life: [{ type: 'FL08', x: 1050 }, { type: 'FL09', x: 1440, n: 2, gap: 70 }, { type: 'FL08', x: 1700 }, { type: 'FL08', x: 2230 }, { type: 'FL09', x: 2560, n: 2, gap: 70 }, { type: 'FL08', x: 2760 }] },
    goals: [{ id: 'halts', units: [], role: 'halt', label: 'Faire passer les six personnes' }, { id: 'notes', notes: true, label: 'Relever les espèces' }] }),
]);
export const EXERCISE_IDS = EXERCISES.map(item => item.id);
