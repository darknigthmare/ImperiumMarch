# Marches peintes des sept châssis

Chaque planche contient vingt-quatre poses complètes, avec six colonnes et quatre rangées de cellules de 448 × 360 pixels. Les deux premières rangées suivent une marche avant et les deux suivantes une marche arrière, canon orienté vers la droite. À chaque rangée correspond le transfert d’un groupe d’appuis. Le pied de référence et le cadrage restent communs aux sept machines.

Le script `node tools/export-painted-gaits.mjs` décode les pièces de production et dessine le marcheur à partir de la simulation de MI01. Le manifeste donne le rectangle entier, le temps simulé et les contacts au sol de chaque pose. Ces planches servent aux exports et aux outils d’animation. Le jeu continue d’articuler les pièces sur le terrain de chaque mission.
