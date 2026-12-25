# MI31 — Le dernier ordre de Holt

**Jouable au stade prototype depuis la 0.23.** S'ouvre après le premier rapport de MI30.

## Déroulé

1. Lire l'ordre de verrouillage, dont la ligne des auteurs est vide.
2. Affronter Holt, ou tenir le corridor sous ses yeux.
3. Lever la grille, faire passer trois groupes de cinq personnes.
4. Prendre le centre de diffusion.

## Règles et suites

- Holt retient son feu quand on lui lit l'ordre. Il ne cède que si un premier groupe arrive vivant.
- Vaincu, il peut être sorti de son marcheur ou laissé dedans.
- Les saboteurs arrivent dès qu'un premier groupe est passé, et visent Holt sans regarder devant.
- Scellement 270 s après son arrivée.

## Limites

- Voix, équilibrage humain et GPU réel restent à éprouver. `tests/orthe-sorties.test.mjs` couvre les règles, pas le plaisir de jeu.
