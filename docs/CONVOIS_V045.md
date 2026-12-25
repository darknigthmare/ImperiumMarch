# Train et ambulance — 0.45

Le train de MI02 a maintenant des mouvements lisibles sans le son (PR35).

- **Freinage.** Les sabots rougissent et les roues crachent des étincelles, de plus en plus fort jusqu’à l’arrêt. Une fois le train tenu, l’air s’échappe des freins.
- **Porte.** La porte du wagon coulisse quand le verrou cède. Les captifs visibles bougent derrière les barreaux ; leur nombre est toujours celui de la simulation.
- **Câbles.** Un harpon libéré laisse tomber son câble ; il reste au sol, attaché au treuil.
- **Déraillement.** Si le train passe la voie rompue, la défaite se voit avant d’être annoncée : la locomotive plonge, les wagons la poussent. La scène se passe d’une touche.

L’ambulance de MI07 a aussi ses mouvements :

- **Route et arrêt.** Phares en marche, feux rouges à l’arrêt, gyrophare lent sans clignotement brusque ; le nez plonge puis se redresse.
- **Rampe.** Une rampe latérale se déplie quand le véhicule tient et que quelqu’un descend. Elle se replie avant de repartir.
- **Transfert.** Les patients et le personnel descendent la rampe au lieu d’apparaître devant la coque.

Tout est présentation : `src/rail-motion.mjs` et `src/care-motion.mjs` lisent l’état et n’écrivent rien. Une reprise retrouve les choses en place, sans rejouer l’animation. La réduction des mouvements montre directement l’état final.

## Limites

Les ouvriers libérés ne sont pas des corps simulés : ils quittent le wagon sans être montrés. Lisibilité à petite taille et sans son à recevoir par une personne.
