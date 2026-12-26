# Matière, livrées et canons — 0.52

## La lumière sur la matière

Réglages **Haute** et **Ultra** seulement. Le navigateur doit offrir WebGL2 ; sinon l’image reste celle d’avant.

| Demande | Ce qui est fait | Où |
|---|---|---|
| Normal maps | Relief déduit de la peinture à chaque image, à deux échelles, plus l’arête des silhouettes | `src/gpu-material.mjs` |
| AO | Creux et contacts assombris, à deux échelles | idem |
| Bruit procédural | Grain fixé au monde sur le sol ; usure des pièces dessinées au trait | idem, `src/surface-dress.mjs` |
| Ombres directionnelles douces | Ombre marchée vers le soleil, plus floue loin du pied | idem |
| Transmission sous la surface | Feuillages et glace éclairés à contre-jour | idem |
| Reflets plans | L’eau de Nacre reflète l’horizon peint et les nuages du moment | idem |
| Caustiques | Sur les murs du quai de Nacre, selon le soleil | idem |
| Brume volumétrique | Déjà présente depuis la 0.17, éclairée par les tirs | `src/gpu-atmosphere.mjs` |
| Fresnel | Liseré sur les bords et reflet rasant de l’eau | `src/gpu-material.mjs` |
| ACES | Courbe filmique ; sans lumière, une couleur peinte ne change pas | idem |
| Bloom émissif | Cinq niveaux, seulement ce qui brille vraiment | idem |

Les PNG restent inchangés : tout est calculé à l’affichage. Poutres, plaques et rampes dessinées au trait reçoivent patine, rouille et rivets. L’herbe de quatre mondes suit le vent et se couche sous les vrais pieds. Les noms du décor s’effacent quand la coque passe devant.

## Seize livrées

Hangar, sous l’atelier. Chaque châssis garde la sienne ; quinze s’ouvrent avec un rapport classé, « Cendre » est là dès le départ. Une livrée ne change aucun nombre. Elle vit dans les réglages de l’appareil, jamais dans la sauvegarde de campagne. La feuille peinte n’est pas modifiée : une copie est repeinte une fois, en gardant lumière, rivets, vitres, cuivre et déchirures.

## Six canons

Nouvel emplacement « Canon ». Les nombres sont des parts de ceux du châssis : une machine lourde reste lourde.

| Canon | Après | Gagne | Paie |
|---|---|---|---|
| Rotative Moisson | MI03 | Cadence × 2,4 | Coups deux fois plus légers |
| Fusil lourd Sentence | MI06 | Traverse une ligne d’unités | Quatre fois plus lent, magasin au tiers |
| Canon à dispersion Herse | MI09 | Sept éclats de près | Rien au-delà de cinquante mètres |
| Canon de veille Écho | MI12 | Fort contre ce qui vole | Un tiers de moins au sol |
| Projecteur Fournaise | MI13 | Le plus fort au contact | Portée très courte |
| Lance-braise Forge | MI18 | Éclate à l’arrivée | Lent, n’épargne personne |

Chaque canon a son tir, sa silhouette, sa lumière et son bruit. Bouche, visée, chaleur et collisions restent celles du châssis. Sans canon monté, rien ne change : anciennes sauvegardes et épreuves comprises.

## Limites

- Les captures viennent de Chromium sans carte graphique. La vitesse sur une vraie carte n’est pas mesurée ; sans carte, le réglage automatique descend de lui-même sous « Haute ».
- Le relief est déduit de la peinture, pas modélisé. Un motif de livrée très contrasté prend un léger relief.
- Aucune image nouvelle n’a été générée.
