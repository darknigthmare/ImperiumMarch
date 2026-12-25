# Contrats CT01 à CT08 — 0.24

**Jouables au stade prototype.** Ce sont des sorties de deux à quatre minutes en pilotage automatique, demandées par des habitants. Elles s'ouvrent dans l'onglet **Contrats** après un rapport de campagne et ne modifient jamais la mission en cours.

| Contrat | S'ouvre après | Demande | Ordre exécuté | Ordre contesté |
|---|---|---|---|---|
| CT01 — Un compresseur pour douze étages | MI01 | Tirer un compresseur d'une galerie effondrée | Tirer tout de suite : le plafond cède en 24 s | Poser deux étais, la patrouille arrive avant |
| CT02 — Le wagon sans numéro | MI02 | Trouver douze filtres dans trois wagons | Neuf au dispensaire, le reste aux dortoirs | Douze aux dortoirs |
| CT03 — Quand la cloche ne sonne plus | MI06 | Faire passer douze personnes dans la brume | Feu seul : un groupe à la fois | Cloche : tous ensemble, et une seconde attaque |
| CT04 — La part du capitaine | MI05 | Sauver le moteur de Vann | Haler le moteur, sortir les passagers un à un | Larguer le moteur, la coque remonte |
| CT05 — Le passage des longues-dorses | MI09 | Mener quatre bêtes sans bruit | Par les terrasses, récolte piétinée | Par la route militaire, trois détecteurs à couper |
| CT06 — Les lettres sous la racine | MI10 | Fouiller une maison déclarée vide | Signer « vide » : 110 s de délai | Refuser : 62 s et une escorte |
| CT07 — Vingt minutes de froid | MI14 | Tenir le froid pendant une réparation | La chaîne tourne, réparation lente | La chaîne s'arrête, à votre nom |
| CT08 — La machine du père | MI15 | Arrêter un marcheur volé sans casser son moteur | Le rendre à la fonderie | Le convertir au secours |

## Règles communes

- La première réussite est classée dans le dossier **v16** et payée une fois en lots d'atelier. Un échec ne coûte rien. Rejouer ne change rien.
- Il n'y a pas de point de reprise : on peut le mettre en pause et le reprendre tant que la page reste ouverte ; la recharger le perd, la campagne reste intacte.
- Le choix n'agit pas à la place du joueur : chaque conséquence demande une opération.
- Dans CT04, les cinq passagers ne sont annoncés que si l'on écoute la coque. Sans écoute, leur perte apparaît au rapport.
- Dans CT05, la corne couche les guetteurs-racine sans les tuer.

## Images

Aucune nouvelle génération. Les pièces viennent des atlas déjà présents, le marcheur de CT08 de la boucle de marche WK12, les cartes des scènes de `assets/production/contrats/`. Ces scènes restent des illustrations, pas des captures.

## Vérifications et limites

`tests/contracts.test.mjs` joue chaque contrat avec les sept châssis et les deux choix, contrôle le reçu et refuse les dossiers falsifiés. Personne n'a encore joué ces contrats : durée réelle, difficulté, GPU réel et mobile restent à éprouver. CT09–CT16 : voir [CONTRATS_V025.md](CONTRATS_V025.md). Les épreuves CT17–CT24 restent conçues.
