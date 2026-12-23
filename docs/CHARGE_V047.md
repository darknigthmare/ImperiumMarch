# Charge et vitesse — 0.47

`npm run check:load` joue les trente-deux missions, garde l’instant le plus chargé de chacune, puis le chronomètre.

| | Budget | Mesuré |
|---|---|---|
| Règles, par pas (99 % des pas) | 2 ms | 0,12 à 1,13 ms selon la mission |
| Image, réglage Sobre, 1600 × 900 (95 % des images) | 33,3 ms | 63 à 112 ms : **hors budget** |
| Image, réglage Élevé, sans carte graphique | — | 527 à 1 621 ms : à ne pas utiliser sans carte |

Machine : le conteneur de développement, quatre cœurs, **sans carte graphique**. Le détail est dans `docs/validation/v047-load/report.json`. Un téléphone ou un ordinateur de joueur reste à mesurer.

## Ce qui a été corrigé

L’assombrissement des jambes du fond utilisait un filtre du navigateur à chaque pièce et à chaque image. Il coûtait plus que toute la scène. Ces pièces sont maintenant assombries une seule fois, à la taille affichée. Au même instant de jeu, une image Sobre passe de 153 à 39 ms dans MI24, de 190 à 53 ms dans MI15 et de 180 à 72 ms dans MI16. L’aspect a été comparé côte à côte.

Les atlas ne changent pas. Sans second canvas, l’ancien filtre reste utilisé.

## Fenêtres

`npm run check:text` lit maintenant sept tailles, dont l’écran très large (2560 × 1080) et la petite fenêtre (900 × 600). Il refuse aussi une image étirée et une commande qu’on ne peut pas amener sous le pointeur en faisant défiler. Il a trouvé deux défauts, corrigés : le texte du briefing visible sous le bouton de départ, et la radio posée sur le titre d’ouverture.

## Parcours joué dans Chromium

MI01 depuis un dossier neuf, puis MI02 depuis un dossier v1 importé, sont jouées en entier au clavier et à la souris : pause, petite fenêtre, page rechargée au milieu de la poursuite, décision, rapport, export et réimport, relecture. Rapports et images : `docs/validation/v047-browser/`. C’est un programme qui joue : plaisir, difficulté et compréhension restent à juger par une personne.
