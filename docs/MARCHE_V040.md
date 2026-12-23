# La marche — 0.40

Les vingt châssis bougent comme des machines lourdes. Rien de tout cela n’entre dans la simulation ni dans la sauvegarde.

## Ce qui se voit

- **Le pied.** Le talon décolle d’abord, la pointe se relève avant la pose, la semelle suit la pente. Sur une marche ou un trou, elle reste à plat. En marche arrière, le mouvement s’inverse.
- **La coque.** Elle penche vers les pieds posés pendant qu’un groupe est en l’air, oscille brièvement à la pose, encaisse un coup, et penche du côté d’une patte abîmée. L’ancrage la calme. L’inclinaison ne dépasse jamais 0,03 radian.
- **Le rechargement.** Le chargeur vide descend sous la culasse, un plein remonte, puis la culasse fait un aller-retour avant le premier coup.

## Ce qui ne bouge pas

L’axe du canon, la bouche, les contacts, les collisions et le radiateur restent ceux de la simulation : la coque tourne autour de l’axe du canon. Le module `src/walker-motion.mjs` lit l’état et n’écrit rien. L’image classique et la réduction des mouvements gardent l’ancien dessin, au nombre près.

## Vérifié

`tests/walker-motion.test.mjs` fait marcher les vingt châssis par commandes publiques : un pied posé garde exactement son abscisse, un seul groupe est en l’air, aucune pose ne saute d’une image à l’autre. Les poses de trois châssis peints ont été regardées dans Chromium.

## Limites

- Pas de manipulation dessinée des roquettes ni des grosses munitions.
- Le radiateur suit ses bornes physiques : il peut s’écarter de deux unités de la coque quand elle penche.
- Aucune personne n’a encore jugé le poids ressenti en jouant.
