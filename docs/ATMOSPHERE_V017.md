# Atmosphère, lumière et streaming — 0.17

![Avant à gauche, 0.17 à droite : Vesper puis Nacre](previews/atmosphere-v017.jpg)

*Rendus du moteur dans Chromium sans GPU, sur des états simulés préparés. En bas, les deux vues viennent de missions différentes (MI05 et MI08).*

Le jeu est une vue latérale peinte en Canvas 2D. Cette tranche transpose les techniques de rendu actuelles à cette forme ; elle n'introduit ni moteur 3D ni dépendance.

| Demande | Réalisation | Limite |
| --- | --- | --- |
| Ciel et nuages volumétriques | Lancer de rayons dans une couche de 1,1 à 2,9 km : volume de bruit 64³ avec mip-maps, érosion à deux échelles, auto-ombrage vers le soleil, accumulation temporelle. Les reliefs, la grue et les cheminées peints restent devant. | Thyr montre une canopée sans ciel : brume et rais de lumière, pas de nuages. |
| Météo | Un état par mission : couverture, pluie, vent, cendre, poussière, brume, orage. La pluie exige des nuages ; le vent commun incline la pluie et déplace nuages, cendres et brume ; les trouées déplacent le soleil au sol. | Présentation seule, sans effet sur le jeu. |
| « Lumen » | Cascades de radiance 2D : lumière du ciel, ombres douces, sources émissives, rebonds colorés par les pixels réellement dessinés et réinjectés d'une image à l'autre. | Équivalent 2D du principe ; ce n'est pas la technologie d'Unreal Engine. L'horizon peint n'est pas rééclairé. |
| Streaming | Atlas communs au démarrage, atlas de la planète pendant le briefing, libération des autres au déploiement. Décodage avant le premier affichage. | Par planète, pas par portion de niveau. Les quatre panoramas restent communs. |
| LOD | Échantillonnage par mip-maps des atlas réduits, niveaux de bruit selon la distance, résolution et fréquence des effets selon la qualité. | La caméra est fixe en profondeur : il n'y a pas de maillage à simplifier. |

## Qualité graphique

`Classique` conserve le rendu précédent, sans ciel volumétrique ni lumière (le décor de niveau de la 0.18 s'y affiche). `Basse` ajoute la météo 2D. `Moyenne`, `Haute` et `Ultra` ajoutent nuages et lumière. `Automatique` part de Haute et descend si la majorité des images dépasse 24 ms ; il ne remonte pas pendant la mission.

## Mesures

- Démarrage web, mission suivante sur Vesper : **75 Mio de PNG en 47 requêtes**, contre 172 Mio en 108 requêtes avant.
- Parité du streaming en mode Classique : 113 vues sur les 17 missions, identiques au pixel entre lots de la planète et totalité des lots.
- Non mesuré : cadence sur GPU réel, mobile physique, confort perçu.
