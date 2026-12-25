# Sous-bois et confort de jeu — 0.37

## Ce qui change en jeu

- **Vigne respirante (FL08).** Sous une vigne vivante, à 115 unités, la fumée ne blesse personne et ne chauffe pas la machine. Filtrer l’use : une nappe continue l’épuise en 26 secondes. Un tir ou un souffle la brûle ; un pied ne la casse pas.
- **Herbe d’écho (FL09).** Elle penche vers ce qui marche ou roule, jusqu’à 720 unités, même hors de l’écran. Elle dit « pas » ou « roues », jamais combien ni de quel camp. Sous vos propres pas elle ne dit rien. Ce qui vole ne la fait pas bouger.
- **Terrain 28, « L’air des sous-bois ».** Six personnes traversent la fumée de vigne en vigne. Elles ne quittent un abri que si aucune nappe ne peut les rattraper avant le suivant. Un feu étouffé s’arrête ; un feu éclaté rend toute sa fumée d’un coup.
- **MI11** porte ces deux plantes dans son terrain.

## Réglages

| Réglage | Effet |
| --- | --- |
| Maintien ou bascule | Un appui engage l’ancrage, ou l’ancrage et le tir ; un second relâche. Repartir lève l’ancrage. Une pause relâche tout. |
| Rythme du jeu | 100, 85 ou 70 % du temps réel. La simulation garde son horloge : délais, dégâts et rapports ne changent pas. |
| Éclats atténués | Retire les éclairs d’orage et baisse la lumière des tirs et des explosions. |
| Sons écrits | Écrit les bruits utiles et le côté d’où ils viennent, trois lignes au plus. |

La difficulté et l’assistance à la marche restent deux réglages séparés.

## Ce qui n’est pas établi

- Aucune personne n’a essayé ces réglages. `QA308` et `QA309` le demandent.
- La vigne ne filtre pas les nappes chimiques de MI10, qui gardent leur propre règle.
- Les deux plantes utilisent les poses peintes de Thyr, sans nouvelle peinture.

## Contrôles

`tests/biotope.test.mjs`, `tests/controls.test.mjs`, `tests/mission-grounds.test.mjs`, parcours d’interface « comfort settings ». Le dossier reste v16.
