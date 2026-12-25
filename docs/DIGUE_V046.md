# La digue, la défaite et la fin — 0.46

## La digue de MI06

- **Pression.** Un cadran à côté du panneau montre la pression simulée. Les joints fuient dès qu’elle monte, plus nombreux et plus loin quand elle est forte.
- **Avant la rupture.** À partir de 65 % de fatigue, le panneau tremble et se fissure. S’il cède, une nappe s’étale devant lui.
- **Eau.** La surface bouge contre les maisons tant que le niveau monte. Seule la conduite ouverte coule.
- **Gestes.** Un technicien tient son outil quand il travaille au verrou ou à la vanne, jamais à couvert ni en attente. La porte de l’abri s’éclaire quand quelqu’un arrive.

`src/dike-motion.mjs` lit l’état et n’écrit rien. Ce n’est pas une simulation de fluide : la nappe montre une rupture, elle ne pousse ni ne noie personne.

## La fin

L’écran de fin de MI32 ne montre plus de durée, de cibles ni de compte. Il donne le titre, ce que la fin a coûté, ce qui a tenu et ce qui a manqué (QA252).

Une route de la campagne finit avec des services détruits, l’eau et l’air d’Orthe coupés et une seule alliance : la vérité est établie, et les épilogues disent ce qui est perdu (QA254).

## La défaite

Un essai joue les trente-deux missions et perd le marcheur au milieu de chaque objectif : la sortie s’arrête, l’écrit, ne classe rien, et recommence à neuf (QA15). Les trois opérations y passent aussi, depuis des états préparés.

Cet essai a trouvé un défaut : un marcheur détruit à côté d’une caisse de dépôt se réparait dans la même image et repartait. Une machine détruite ne ramasse plus rien.

## Tous les châssis, toutes les missions

`npm run check:all-chassis` joue les 32 missions avec chacun des 20 châssis (QA27) : 640 sorties, en difficulté Récit, avec une seule réponse par décision. Compter environ dix minutes.

Le premier passage a trouvé une impasse : dans MI09, le contournement préparé restait trop bas pour le Mégalithe, le plus haut du parc. Un contournement préparé laisse maintenant passer toute coque.

## Limites

Lisibilité de la pression et de l’effondrement à recevoir par une personne. Les 640 sorties sont jouées par un pilote automatique : elles prouvent qu’un chemin existe, pas qu’il est agréable.
