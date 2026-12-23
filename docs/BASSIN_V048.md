# Bassin, son et écran — 0.48

## Carte du bassin

La campagne s’ouvre sur les huit mondes, posés sur l’anneau de la Ligne. Un jour de transit occupe toujours le même arc : la carte est donc à l’échelle du calendrier.

- Chaque globe est calculé au premier affichage, par bandes entre les images, sans fichier : relief, mers, calottes, nuages, bord d’atmosphère, face de nuit. Les villes de Vesper, Méridien et Orthe et les laves de Kharon s’y voient.
- L’anneau autour d’un monde porte un segment par mission, vert quand le rapport est classé. Une liaison n’est pleine, et parcourue, que si un rapport ouvre ses deux bouts.
- Choisir un monde montre ses quatre ordres, ses dates et ses contrats ouverts. La carte n’ouvre aucune mission : les rapports décident, comme avant.
- Huit vrais boutons, utilisables au clavier et par un lecteur d’écran. La réduction des mouvements fige le ciel. Sur téléphone, la carte glisse jusqu’au monde choisi.

## Son

- Un bruit vient de son côté, faiblit et s’assourdit avec la distance réelle au marcheur.
- Chaque monde a son écho : court sous les arbres de Thyr, long dans les cristaux d’Ilex.
- Tirs, pas et explosions ont un second corps grave ; celui des pas suit la masse du châssis.
- Moteur du marcheur (vitesse, chaleur), vent et pluie suivent les états déjà affichés à l’écran.
- La musique a quatre voix : nappe, thème, pulsation, percussions. Les thèmes écrits restent reconnaissables ; chaque monde a sa tonalité. Pulsation et percussions montent quand une unité présente est proche, quand on tire sur vous ou quand une alerte court.
- Un réglage sépare la musique du volume général.
- Rien n’est écrit dans la partie ; aucun fichier son, aucune voix enregistrée.

Mesure dans Chromium (`npm run check:sound`, `docs/validation/v048-sound/report.json`) : côtés séparés, lointain plus sourd et plus faible, barrage sans saturation. Personne n’a écouté ce mixage sur de vraies enceintes : c’est à faire par vous.

## Écran de jeu

- Le titre de mission ne passe plus sous le visage à la radio ni sur les panneaux.
- La ligne de route était cachée par la barre des touches ; elle est en haut, sur fond sombre.
- Le rappel des touches s’efface en marche après quarante secondes et revient à l’arrêt. Un réglage le garde affiché.
- Un voile léger derrière les ordres et la radio les rend lisibles sur les ciels clairs.

## Fiches de MI16

Huit critères décrivaient une MI16 différente de celle publiée. À votre demande, ils décrivent maintenant la mission du jeu et sont essayés (`docs/RECETTE_V039.md`).

## Limites

Le premier affichage écrit la musique en quelques secondes : la nappe entre donc un peu après le début. Après une pause, elle repart du début.
