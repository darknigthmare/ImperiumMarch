# MI15 — Sous le même numéro

**Jouable au stade prototype depuis la 0.20.** S'ouvre après le premier rapport de MI14.

## Déroulé

1. Passer l'entrée du laboratoire lance la purge : trois niveaux seront vidés 85, 160 et 235 secondes plus tard. Les gardes privés arrivent six secondes après l'alerte, jamais avant.
2. À chaque niveau, fermer l'arrivée de gaz (4 s) et ouvrir la salle (6 s). Sept personnes numérotées y sont enfermées, dont deux sur civière.
3. Faire monter les gens (2 s, civière 4 s) ou envoyer les valides à la trappe (3 s, puis marche réelle). Un pas ou un tir peut les tuer en chemin.
4. Copier l'instruction 27 (4 s), sortir la cassette des schémas (8 s), relever le numéro des deux morts (3 s chacun).
5. Ouvrir le poste de calcul (6 s), écouter Aline Serrat (14 s), lui donner une place ou non.
6. Répondre à la délégation, puis agir à son poste (5 s) : remise d'Aline et de la cassette, ou cellule inscrite vide. Le refus fait arriver deux unités.
7. Transmettre le nombre de places à Ilan, puis rejoindre la rampe.

## Places

| Châssis | Places |
| --- | ---: |
| Deux appuis | 4 |
| Quatre appuis | 6 |
| Six appuis | 8 |

Une personne valide prend une place, une civière deux, Aline une, la cassette une. La demande totale est de onze places : personne ne peut tout prendre, mais la trappe évite d'abandonner les valides.

## Faits conservés

- `PT04` n'existe que si la cassette a été sortie du lecteur et se trouve encore à bord. Un lecteur détruit avant la copie ne laisse rien.
- `TE02` exige un témoignage achevé. `te02Living` exige en plus qu'Aline soit à bord.
- Chaque personne est inscrite séparément : à bord, sortie par la trappe, morte, ou laissée vivante.
- Le rapport ne fait aucune défection et ne diffuse rien. Il donne quatre lots de pièces une seule fois.
- L'accord d'Ilan dépend des places et des personnes laissées, jamais d'un discours.

## Code et preuves

- Règles : `src/sorties/mi15.mjs`. Moteur commun : `src/sorties/engine.mjs`. Validation : `src/sorties/validation.mjs`. Affichage : `src/sortie-renderer.mjs`.
- `tests/mi15-sortie.test.mjs` : sept châssis, deux réponses, purge, pertes, places, forces absentes avant l'alerte. `tests/campaign-v15.test.mjs` : migration, reprise, sauvegardes falsifiées.
- `npm run check:sorties` rend la mission en Canvas sans modifier la partie. `npm run check:ui-runtime` la parcourt dans un DOM modélisé.

**Pas encore vérifié :** une personne n'a pas joué la mission, et la durée des purges reste une hypothèse d'équilibrage (`QA278`).
