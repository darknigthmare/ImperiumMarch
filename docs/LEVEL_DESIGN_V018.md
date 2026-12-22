# Level design et mise en décor — 0.18

![Avant à gauche, 0.18 à droite : Vesper, Nacre, Thyr](previews/level-design-v018.jpg)

*Rendus du moteur dans Chromium sans GPU, qualité Classique, marcheur placé pour la vue. Ce ne sont pas des parties jouées.*

## Constat

Les 17 niveaux tenaient sur une ligne de sol : horizon peint, objets de mission, et entre les deux seulement de petits décors de 32 unités à intervalle fixe. Vesper répétait silo, cheminée et atelier tous les 620 unités. Aucun objectif ne s'annonçait de loin.

## Plans de niveau

`src/level-design.mjs` contient un plan écrit pour chaque mission.

| Élément | Rôle |
| --- | --- |
| Temps (`approach`, `arena`, `rest`, `reveal`, `exit`) | Rythme la densité : dégagé pour combattre ou lire, dense pour souffler. |
| Repères lointains | Parallaxe 0,5. Un repère s'aligne sur son lieu quand celui-ci arrive au centre de l'écran. Toujours au moins un à l'écran. |
| Grandes pièces | Derrière la route, à l'échelle du marcheur. |
| Grappes | Une masse moyenne, puis des pièces de plus en plus petites d'un seul côté. |
| Premier plan | Silhouettes sous la ligne de sol, jamais au-dessus de y 745 : aucun pied ni danger masqué. |

Le placement lit une copie neuve de la mission et s'écarte des objets, supports, points d'interaction et sorties. MI02 (viaduc) ne reçoit que des repères lointains ; le plan d'eau de MI08 reste libre. MI03 et MI07 demandent d'identifier des bâtiments : aucun faux bâtiment n'y borde la route. MI06, MI09 et MI10 suivent ou comptent leurs habitats : le décor n'en ajoute pas. Les grappes laissent libre le point de départ de chaque ennemi.

## Structures

`src/level-kit.mjs` découpe 40 structures dans les matières peintes existantes, puis les éclaire et les met en cache. Aucun PNG, aucune requête ni dépendance en plus. Ce sont des constructions procédurales texturées, pas des illustrations originales.

Le décor n'a ni collision, ni population, ni champ de sauvegarde. Il s'affiche dans toutes les qualités, Classique comprise ; les outils de réception, qui n'envoient pas ce réglage, gardent le cadrage historique.

## Rythme des opérations

OP01 à OP03 gardent les mêmes ennemis, regroupés en vagues avec un répit autour de la première caisse. Pilote automatique, 48 parties avant et 48 après (deux châssis, huit graines) : toutes gagnées.

| Opération | Ennemis à portée au plus fort | Coque minimale |
| --- | --- | --- |
| OP01 | 2 → 2 | 85–86 % → 75–80 % |
| OP02 | 1 → 2 | 94–95 % → 91–93 % |
| OP03 | 1 → 2 | 83–87 % → 81–84 % |

Les positions de MI01–MI14 n'ont pas changé : elles font partie de la définition que les sauvegardes valident.

## Contrôle par la méthode de level design

La méthode du dépôt (`.ai-tools/gamedev-skills`, révision `c6ca6c4`) demande de mesurer, vérifier la route, puis le rythme, avant d'habiller. Appliquée après coup, elle a donné :

| Contrôle | Résultat |
| --- | --- |
| Marche réelle, 7 châssis × 17 missions, ennemis retirés | Toutes les sorties atteintes, sauf la branche basse de MI09 pour WK01, WK06 et WK14 : arrêt voulu, contournement annoncé. |
| Repos sans ennemi | 8 zones de repos contenaient un ennemi, donc un décor trop dense. Corrigé. |
| Pause avant chaque vague d'opération | Au moins 500 unités sans ennemi. |
| Apprendre avant de combiner | Dans OP01, chaque type d'ennemi arrive d'abord seul à portée. OP02 ouvre moins serré. |

Ces règles sont des tests (`tests/level-design.test.mjs`). La marche seule ne prouve pas l'ordre des objectifs : ce sont les tests de chaque mission qui le couvrent.

## Coût

Chromium sans GPU, par image : MI13 79 ms sans décor et 79 avec, OP02 68 et 75, OP03 73 et 77. Première image de mission : 146 à 263 ms, fabrication des pièces visibles comprise.

## Non vérifié

Partie complète par une personne, difficulté ressentie, cadence sur GPU réel ou mobile. Le relief, les couverts physiques et les chemins alternatifs ne changent pas : les pas simulés et les sauvegardes en dépendent.
