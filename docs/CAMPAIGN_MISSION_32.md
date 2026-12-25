# MI32 — Après le fracas

**Jouable au stade prototype depuis la 0.23.** S'ouvre après le premier rapport de MI31.

## Déroulé

1. Écouter l'offre de Calis Norn : les ordres signés contre l'air, l'eau et la lumière.
2. Arrêter la purge : l'isoler (9 s), tout couper (3 s), ou rendre les ordres.
3. Confier un exemplaire du dossier à Kharon, à Ilex, à Méridien.
4. Abaisser la rampe et tenir pendant que la station se vide.
5. Trouver un garant à Nell Ash, puis l'écouter si elle le veut.
6. Fermer le dossier.

## Règles et suites

- La purge s'exécute 300 s après l'arrivée au sectionneur et détruit les dépôts non remis.
- La station se vide de 26 personnes par seconde, 10 si des ennemis sont près de la rampe. Partir plus tôt laisse des gens dedans, et le rapport dit combien.
- TE03 n'existe que si Nell a un garant avant de parler.

## Limites

- Voix, équilibrage humain et GPU réel restent à éprouver. `tests/orthe-sorties.test.mjs` couvre les règles, pas le plaisir de jeu.
