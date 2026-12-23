# Fluidité — 0.50

Quand l’appareil n’atteint pas trente images par seconde, le décor se dessine un peu plus petit puis s’agrandit à l’écran. Les effets sont retirés d’abord ; la netteté ne baisse qu’ensuite. Elle remonte après douze secondes de calme, et attend deux fois plus longtemps après chaque remontée ratée, pour ne pas osciller.

L’interface reste toujours nette. L’image du décor ne descend jamais sous 0,7 pixel réel : à 0,55, les panneaux écrits devenaient difficiles à lire.

Réglage « Netteté de l’image » : automatique, ou toujours entière.

## Mesure

MI03, réglage Classique, 1600 × 900, Chromium sans carte graphique, huit secondes de marche :

| Netteté | Images par seconde | 95 % des images sous |
| --- | --- | --- |
| Toujours entière | 17,8 | 76 ms |
| Automatique | 29,8 | 47 ms |

La cible de 33 ms n’est donc pas tenue pour toutes les images sur cette machine. Une seule mission mesurée ainsi ; aucune carte graphique réelle essayée.
