# MI28 — La ligne que nous choisissons

**Jouable au stade prototype depuis la 0.23.** S'ouvre après le premier rapport de MI27.

## Déroulé

1. Dételer trois wagons d'un train arrêté pour prendre de l'eau.
2. Choisir l'ordre avec Jo Aster.
3. Manœuvrer les aiguilles : chacune envoie le prochain wagon.
4. Protéger les aiguilles à l'est et les wagons à l'ouest.
5. Écrire où chaque wagon est allé.

## Règles et suites

- Trois wagons, cinq destinations. Un wagon perdu ne revient pas.
- La batterie du train est détruite, ou repart avec sa motrice. Dans ce cas elle attend en MI29.

## Limites

- Voix, équilibrage humain et GPU réel restent à éprouver. `tests/meridien-sorties.test.mjs` couvre les règles, pas le plaisir de jeu.
