# MI16 — Le rapport qui ne part pas

**Jouable au stade prototype depuis la 0.20.** S'ouvre après le premier rapport de MI15. C'est ici que Sera peut quitter la Continuité.

## Déroulé

1. Compter au poste de pesée (3 s). Rien ne se charge avant.
2. Écouter avec Jun (5 s), puis encore (5 s). La seconde écoute apprend pourquoi la colonne attend, et attire la Cohorte douze secondes plus tard. Un tir l'attire aussi.
3. Copier le bordereau des trois cent quarante charges du hangar voisin (3 s).
4. Remplir seize places : caisse de preuves 2, caisse de pièces 1, personne 1, brancard 2. Une personne appelée tient sa place pendant qu'elle marche et peut mourir en chemin.
5. Obtenir l'accord de Hela (3 s), puis dicter trois clauses. La première ferme la liste des gens, la deuxième ferme la soute, la troisième transmet le rapport.
6. Répondre : livrer avec la formule « continuité rétablie », ou couper la balise.
7. Rester ancré devant la rampe pendant sa fermeture (8 s), puis partir.

## La Cohorte

Trois unités arrivent par l'ouest et avancent vers la rampe. Au bout de 60 s sur place, leur charge ouvre la coque (−60) et blesse Kader et Milo. Une caisse de pièces rend 20 points. Au bout de 150 s, le quai est perdu. Un équipier blessé travaille plus lentement.

## Ce que le dossier garde

- `authority.defected` et `depots.sealed` deviennent vrais seulement après un refus et un départ réels.
- La cale reçoit les caisses et les personnes montées. L'état de Jun, Kader, Milo et Ilan suit leurs blessures. Le validateur recalcule ces trois faits depuis les rapports.
- Livrer donne quatre lots. Partir donne uniquement les caisses de pièces montées à bord.

## Écarts avec `MI16_TRANCHE_VERTICALE.md`

- Le poids est exprimé en places seulement, sans masse séparée.
- Les huit personnes nommées remplacent le tirage de candidats ; ceux de MI15 s'y ajoutent s'ils étaient à bord.
- Sera et Hela ne peuvent pas mourir dans cette mission.
- Depuis la 0.48, QA263, QA264, QA265, QA268, QA269, QA270, QA273 et QA277 décrivent la mission publiée ; `tests/bible-acceptance.test.mjs` les exécute. Aucun essai humain n'a eu lieu.
