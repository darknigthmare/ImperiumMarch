# 0.28 — Atelier d'équipement

Le Hangar permet de monter une arme d'appoint à la place des roquettes, et un module par emplacement : pieds, coque, réacteur, capteurs. Chaque pièce arrive avec un rapport de campagne.

## Règles

- `src/equipment.mjs` est le catalogue : masse, stock, chaleur, effet et coût. `carryLimit` donne la masse admise : 5, 7, 9 ou 12 points selon le poids du châssis.
- `src/arms-simulation.mjs` porte les tirs et les effets. Les projectiles passent par les collisions du canon principal : une torpille touche une digue, une plaque arrête aussi vos obus.
- Un châssis nu n'a pas de champ `loadout`. Les anciennes reprises se relisent sans changement et le dossier reste v16.
- Une sortie en cours garde son équipement dans sa reprise. Le choix du Hangar est une préférence locale ; il n'est pas exporté avec le dossier.
- Une épreuve prête sa machine telle quelle, sans équipement.
- La date affichée au début d'une mission vient désormais de `src/calendar.mjs`. Celles écrites dans les textes de MI16 à MI31 contredisaient le briefing.

## Ce qui change de conception

| Fiche | Dans le jeu |
| --- | --- |
| MD02 | porte sur la vase et l'eau, pas sur la glace fragile |
| MD08 | absorbe une surchauffe, ne redresse pas la machine |
| AR06 | immobilise une unité, pas un sous-système |
| AR13 | fait taire les drones proches, pas les capteurs |

## Ce qui reste conçu

AR17 (déminage) et AR18 (toits) attendent des mines et des toits simulés. MD10 et MD12 à MD16 touchent aux preuves, aux passagers et aux pièces : ils demandent une règle de campagne.

## Non vérifié

Aucune sortie n'a été jouée par une personne avec ces pièces. Dégâts, stocks et masses sont une première proposition.
