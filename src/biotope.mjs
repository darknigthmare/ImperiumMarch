/**
 * Living things of eight worlds (the animals of Thyr stay in MI09). `w`/`h` is the body, `sheet` the painted width.
 * `tell` is what can be seen first, `answer` what can be done about it. Nothing here has to be killed.
 */
const animal = (name, w, h, hp, sheet, more, tell, answer) => ({ name, w, h, hp, sheet, speed: 60, up: 0, ...more, tell, answer });
const plant = (name, w, h, hp, sheet, more, tell, answer) => ({ name, w, h, hp, sheet, up: 0, plant: true, ...more, tell, answer });
export const FAUNA = Object.freeze({
  FU01: animal('Scarabée de scorie', 22, 14, 8, 30, { speed: 70 }, 'Le groupe vient quand la coque dépasse la chaleur d’un poêle.', 'Refroidissez à l’arrêt : ils repartent seuls. Un tir les disperse vers les maisons.'),
  FU02: animal('Courantier cendré', 58, 52, 40, 78, { speed: 190 }, 'Ils s’arrêtent au bord de la route et regardent les pieds.', 'Arrêtez-vous. Ils traversent en quelques secondes.'),
  FU03: animal('Vrille des galeries', 78, 40, 90, 104, { hides: true }, 'Le sol se bombe après cinq pas au même endroit.', 'Changez de place, ou marchez sur les racines de verre.'),
  FU04: animal('Raie de brume', 92, 44, 30, 118, { speed: 46, up: 200 }, 'Elles planent toujours au-dessus du même banc de brume.', 'Là où elles sont, personne ne voit au travers. Ni vous, ni eux.'),
  FU05: animal('Crabe-porte', 92, 62, 220, 118, { speed: 34 }, 'Il lève les pinces quand on lui bouche la sortie.', 'Reculez, attendez. Il déplace sa porte lui-même.'),
  FU06: animal('Anguille de nacre', 74, 20, 40, 92, { speed: 105, water: true }, 'L’eau s’éclaire quand elle remonte vers une fuite de courant.', 'Coupez le courant, ou sortez les pieds de l’eau.'),
  FU10: animal('Mante de basalte', 58, 40, 60, 78, { speed: 80 }, 'Elle s’approche d’une coque chaude qui ne bouge plus.', 'Marchez, ou ouvrez le bac de refroidissement : elle le préfère.'),
  FU11: animal('Ver de fournaise', 86, 62, 160, 118, { hides: true }, 'Un cercle fume, puis il sort.', 'Il suit la fuite. Fermez la conduite, il redescend.'),
  FU12: animal('Voilier de suie', 78, 48, 25, 98, { speed: 130, up: 170 }, 'Il s’écarte de la conduite avant chaque jet.', 'Quand il part, ne passez pas.'),
  FU13: animal('Harponneige', 118, 34, 120, 146, { hides: true, speed: 150 }, 'Une ombre s’arrête sous un pied chaud et immobile.', 'Bougez avant quatre secondes, ou refroidissez la machine.'),
  FU14: animal('Bœuf de givre', 92, 60, 160, 124, { speed: 44 }, 'Le troupeau se fige au bruit du métal.', 'Allez lentement, sans tirer. S’il panique, la glace casse.'),
  FU15: animal('Luciole salée', 14, 14, 4, 24, { speed: 40, up: 70 }, 'Elles se groupent là où l’air sort tiède.', 'Suivez-les : c’est une cavité où l’on peut s’abriter.'),
  FU16: animal('Lièvre de silice', 30, 24, 12, 42, { speed: 150 }, 'Il ne bouge plus. Il croit qu’on ne le voit pas.', 'Ce n’est pas une cible. Laissez-lui dix mètres.'),
  FU17: animal('Résonneuse', 62, 40, 120, 78, { fixed: true }, 'Elle répète les pas trop rapprochés, plus fort.', 'Espacez vos pas près d’elle. Un choc la referme.'),
  FU18: animal('Aile-miroir', 84, 56, 45, 112, { speed: 330, up: 250 }, 'Elle tourne, puis vise ce qui brille.', 'Cessez le tir quatre secondes, ou passez sous un toit.'),
  FU19: animal('Broute-canal', 112, 66, 200, 144, { speed: 30 }, 'Il avance avec sa gardienne et nettoie l’eau.', 'Pas d’explosion près de lui. Le canal en dépend.'),
  FU20: animal('Pique-grain', 20, 18, 6, 30, { speed: 210, up: 96 }, 'La nuée quitte le silo avant qu’une machine arrive.', 'Regardez d’où elle vient. Un tir la jette dans vos optiques.'),
  FU21: animal('Rat des digues', 24, 12, 6, 32, { speed: 90 }, 'Ils sortent de la conduite, tous à la fois.', 'L’eau arrive dans dix secondes. Prévenez les gens.'),
  FU22: animal('Corneille d’ardoise', 22, 18, 6, 34, { speed: 230, up: 118 }, 'Elles s’envolent avant le tir de la terrasse.', 'Quand elles partent, déplacez-vous.'),
  FU23: animal('Martre des gaines', 38, 16, 14, 52, { speed: 120 }, 'Elle quitte un mur devenu trop chaud.', 'Quelque chose tourne derrière. Cherchez là d’où elle vient.'),
  FU24: animal('Nageur de citerne', 40, 12, 20, 58, { speed: 36, water: true }, 'Il remonte et ralentit quand l’eau change.', 'Fermez la purge tant qu’il en reste.'),
});
export const FLORA = Object.freeze({
  FL01: plant('Lichen de cendre', 84, 26, 30, 104, { foot: true }, 'Une croûte orange tient la poussière au sol.', 'Écrasée, elle libère un nuage pour dix secondes.'),
  FL02: plant('Roseau de suie', 96, 92, 50, 108, { foot: true, shot: true, screen: true }, 'Un homme debout y disparaît.', 'Approchez pour voir. Brûlé, il rend tout ce qu’il a filtré.'),
  FL03: plant('Racine de verre noir', 120, 20, 160, 138, { foot: true }, 'Là où elle affleure, le talus tient.', 'Posez vos pieds dessus. Cassée, le sol cède.'),
  FL04: plant('Mangrove à haubans', 60, 150, 240, 270, { shot: true, screen: true }, 'Ses racines tiennent la passerelle.', 'Passez entre les troncs. Coupée, la passerelle part avec elle.'),
  FL05: plant('Ruban lumineux', 80, 40, 30, 96, { foot: true, glows: true }, 'Il s’allume quand quelque chose nage à côté.', 'Lisez l’eau avant d’y poser le pied. Il éclaire aussi pour les autres.'),
  FL06: plant('Fleur de sel', 50, 34, 20, 66, { foot: true }, 'Elle pousse à la limite ordinaire de l’eau.', 'De l’eau au-dessus d’elle : une pompe est en faute.'),
  FL08: plant('Vigne respirante', 96, 120, 90, 120, { shot: true, cell: 'thyr/plants/vine' }, 'L’air ne pique plus à son pied.', 'Mettez les gens dessous. Elle s’use à filtrer : coupez la fumée à sa source.'),
  FL09: plant('Herbe d’écho', 84, 60, 40, 88, { foot: true, cell: 'thyr/plants/grass' }, 'Elle penche du côté de ce qui marche.', 'Arrêtez-vous pour la lire. Sous vos propres pas, elle ne dit plus rien.'),
  FL10: plant('Fougère de fonte', 84, 60, 60, 112, { foot: true }, 'Elle se couche du côté du jet, deux secondes avant.', 'Attendez qu’elle se relève.'),
  FL11: plant('Mousse de scorie', 128, 18, 60, 146, { foot: false }, 'Les pas n’y font plus de bruit.', 'Dessous, la croûte est mince : ne piétinez pas.'),
  FL12: plant('Bulbe soufré', 60, 46, 16, 86, { foot: true, shot: true }, 'La poche est pleine et tendue.', 'Contournez, ou percez-le de loin. Le nuage suit le vent.'),
  FL13: plant('Saule de glace', 80, 90, 90, 190, { foot: false }, 'Il ne pousse que là où ça dégèle.', 'Le sol est mou à son pied. N’y pesez pas.'),
  FL14: plant('Mousse aurore', 110, 20, 60, 124, { foot: false, glows: true }, 'Elle luit sous la glace fine.', 'Sa lumière dessine les fissures. Elle ne dit pas l’épaisseur.'),
  FL15: plant('Lichen de sel froid', 70, 34, 40, 90, { foot: true }, 'Une colonie très lente, près des refuges.', 'On y lit le niveau d’avant. Évitez-la.'),
  FL16: plant('Jardin de silice', 96, 42, 50, 118, { foot: true }, 'Les lamelles avalent le son.', 'Passez au-dessus. Quelqu’un les cultive.'),
  FL17: plant('Roseau prismatique', 84, 96, 60, 100, { screen: true }, 'L’image derrière se dédouble.', 'Ne tirez pas à travers. Approchez, ou écoutez.'),
  FL18: plant('Racine d’accord', 126, 20, 120, 146, { foot: true }, 'Elle porte la piste des skiffs.', 'Enjambez-la. Votre trousse ne la réparera pas.'),
  FL19: plant('Blé de veille', 84, 66, 24, 92, { foot: true, screen: true }, 'Il cache un homme accroupi, et il nourrit la vallée.', 'Suivez le bord du champ. Chaque pied se compte.'),
  FL20: plant('Jonc d’irrigation', 56, 60, 40, 74, { foot: true }, 'Il se couche quand le débit monte.', 'Couché, il annonce l’eau.'),
  FL21: plant('Arbre-pompe', 56, 150, 260, 270, { shot: true }, 'Ses racines tiennent la digue.', 'Ne le touchez pas : sans lui, l’eau passe plus loin.'),
  FL22: plant('Lierre de façade', 90, 90, 40, 104, { shot: true }, 'Des feuilles vertes, des feuilles brûlées.', 'Brûlées, on a tiré ici il y a peu. Des gens habitent derrière.'),
  FL23: plant('Platane de terrasse', 56, 170, 300, 290, { shot: true, screen: true }, 'On se retrouve dessous. La terrasse ne voit pas au travers.', 'Servez-vous de son ombre. Ses racines portent la place.'),
  FL24: plant('Lentille des citernes', 100, 14, 30, 126, { water: true }, 'Verte, l’eau est bonne. Brune, elle change.', 'La couleur ne prouve rien. Allez voir la vanne.'),
});
export const LIVING = Object.freeze({ ...FAUNA, ...FLORA });
