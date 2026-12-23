# Réception dans un vrai navigateur — 0.45

Deux outils jouent le jeu dans Chromium avec de vraies touches, une vraie souris, les boutons et les fichiers de la page. Seule la page fait avancer la simulation.

- `npm run check:missions-browser -- MI14` : importe un dossier, ouvre le briefing, joue la mission entière, l’interrompt (pause, petite fenêtre, page rechargée, reprise), répond à la décision, extrait, exporte et réimporte. Compter plusieurs minutes par mission sans carte graphique.
- `npm run check:reception-browser -- QA09` : copie propre du dépôt, bords de carte et tailles de fenêtre, pause sous le feu, perte de focus, son.

Les pilotes sont ceux des tests : ils lisent l’état et demandent un geste ; l’outil traduit ce geste en touche.

## Ce que cela a trouvé

La feuille de décision s’ouvrait avec le premier choix sélectionné. Appuyer sur Espace pour s’ancrer à cet instant signait un choix irréversible, sans l’avoir lu. Le focus va maintenant sur le titre, et un clic de la première demi-seconde est ignoré. Le bilan suit la même règle : on ne le ferme plus sans le voir.

## Critères

| Critère | Reçu |
| --- | --- |
| QA01 | Clone Git neuf, `npm start` sans installation, menu et MI01. |
| QA02, QA03, QA04 | Test : pieds posés sans glisser, trois machines, dix-sept terrains. |
| QA07 | Test : obus sorti du canon, deux côtés, trois distances, deux postures. |
| QA09 | Huit changements de taille en marchant, aux deux bords. |
| QA10 | Pause avec escorte et projectile en vol, reprise sans rafale. |
| QA19 | Tab, puis vraie perte de focus, déplacement et tir tenus. |
| QA22 | Aucun son avant un geste, silence réel à zéro, pas de saturation. |
| QA190 | MI11 jouée, échange de Leth interrompu puis repris. |
| QA219 | MI12, puis MI13 avec le dossier exporté de MI12. |
| QA230 | MI14 jouée, petite fenêtre comprise. |

QA19 avait d’abord échoué : le navigateur de test ne perdait jamais le focus. L’essai retenu emploie un Chromium complet.

Les rapports et les images sont dans `docs/validation/v045-browser/`.

## Limites

Aucune personne n’a joué : compréhension, plaisir et difficulté restent à recevoir. Navigateur sans écran ni carte graphique, qualité « Classique ». Le son est mesuré, pas écouté. QA13 et QA14 gardent leurs écarts connus ; QA15, QA20, QA23, QA27 et QA29 restent ouverts.
