# 0.29 — Adversaires et reconstitutions

Les 36 ennemis de la bible qui n'avaient qu'une fiche agissent maintenant dans le jeu. Ils se rencontrent dans huit reconstitutions, onglet **Simulations** : un terrain par doctrine, trois minutes environ, sans effet sur le dossier de campagne.

## Les huit terrains

| Terrain | Lieu | Adversaires |
| --- | --- | --- |
| 01 La route du talus | Sereis | EN03, EN04, EN05, EN06, EN34 |
| 02 Un pied, puis l'autre | Orthe | EN07, EN08, EN09, EN36 |
| 03 L'atelier qui se répare | Kharon | EN11, EN12, EN14, EN15, EN16, EN35 |
| 04 Le quai qu'on menace | Nacre | EN17, EN18, EN19, EN20 |
| 05 La craie et la crête | Vesper | EN21, EN22, EN23, EN24 |
| 06 La limite chantée | Thyr | EN25, EN26, EN27, EN28 |
| 07 Trois files | Méridien | EN29, EN30, EN37, EN38, EN39 |
| 08 Ceux qui effacent | Orthe | EN31, EN32, EN33, EN40 |

## Règles

- Chaque menace a un signe avant et une réponse qui n'est pas seulement un tir. La fiche du terrain donne les deux.
- Une unité n'agit que sur ce qu'elle voit. Un mur debout, une fumée ou un voile coupe la vue, pour les tirs comme pour les désignations.
- Un homme seul ou gravement touché peut se rendre. Il sort de la ligne de tir, s'écarte et ne reprend pas le combat. Un pied ou une explosion l'atteint encore, et le bilan le note.
- Une unité tuée n'est pas toujours une solution : le détonateur lâche son circuit, la mort du commissaire fait venir la garnison, détruire le camion tue ceux qui sont dedans.
- Le bilan dit ce que chacun est devenu : neutralisé, rendu, parti, apaisé, immobilisé, désarmé ou laissé derrière.

## Images

Les boucles des 40 ennemis existaient déjà dans `assets/production/mouvements-catalogue/unites`. Elles sont reprises telles quelles, sans nouvelle génération. Chaque terrain ne charge que les siennes.

## Ce qui manque

- Ces adversaires ne sont pas encore placés dans les missions de campagne ni dans les contrats : cela demande un champ de sauvegarde et son validateur.
- La capture et le départ escorté d'un homme rendu n'existent pas.
- Personne n'a encore joué ces terrains à la main. Dégâts, délais et distances sont une première proposition, vérifiée par des parties automatiques.
