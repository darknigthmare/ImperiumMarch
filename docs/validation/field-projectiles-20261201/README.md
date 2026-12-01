# Accessoires de terrain, projectiles et réemplois

Vues de diagnostic Canvas réalisées le 1er décembre 2026 avec Node et `@napi-rs/canvas`. Les coordonnées des objets ont été rapprochées pour la lecture.

| Vue | Scène et contrôles |
| --- | --- |
| [Accessoires](field-props.png) | Les méthodes de dessin d’OP01 affichent le relais intact, une copie de diagnostic du relais détruit, le terminal et la caisse. Les quatre appels utilisent les quatre découpes mesurées. Le terminal garde ses lignes de couleur. Une taille de PNG invalide et un échec de dessin ont déclenché le repli, puis un décodage valide a réussi. |
| [Projectiles et réemplois](effects-and-reuse.png) | En haut à gauche, quatre segments grossis montrent les teintes alliées et hostiles. Les deux tirs au centre proviennent des commandes de feu d’OP01 après huit pas à 60 Hz, avec sept points de traînée pour la roquette. En arrière-plan, 24 bouffées occupent quatre emplacements sur chacune des six silhouettes de Vesper. La rangée inférieure montre les six âges de la fumée, puis le feuillage de premier plan de Thyr, teinté dans sa palette sombre. Les autres lots de décor étaient désactivés pour isoler ces appels. |

L’état de la simulation est resté identique avant et après dessin. Les deux tests ciblés des empreintes, des cadres source, de la sélection et des extrémités des tirs se lancent avec `node --test tests/painted-field-projectiles.test.mjs`.
