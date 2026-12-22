# Vingt châssis et huit épreuves — 0.26

**Jouable au stade prototype.** Le hangar passe de sept à vingt machines et les huit épreuves de châssis s'ouvrent dans l'onglet **Contrats**.

## Les machines

Les sept premières sont à bord dès le départ. WK03, WK04, WK07, WK08, WK11 et WK12 arrivent avec un rapport de campagne ; WK13 et WK15 à WK20 avec la première réussite de leur épreuve. Chacune marche sur des appuis simulés, avec sa coque, sa chauffe, sa cadence et son arme. Le Linceul est repéré plus tard tant qu'il est froid ; le Broyeur enfonce avec son élan.

## Les épreuves

La machine est toujours prêtée, en état. Il n'y a pas de point de reprise ; un échec ne coûte rien.

| Épreuve | Machine | Ce que le joueur doit comprendre | Ordre exécuté | Ordre contesté |
|---|---|---|---|---|
| CT17 — L'épreuve du guet | WK13 Chacal | Marcher sous le bruit d'un camion, hors du faisceau, quand le commissaire lit | Remettre onze titres | Brûler le registre de la rue |
| CT18 — Le carrefour des trois conduites | WK14 Sentinelle | La présence de la machine fait monter la tension ; reculer la calme | Retenir la famille Dann | Ouvrir le cordon |
| CT19 — La hauteur du guet | WK15 Cormoran | Une marque met cinq secondes à tomber, et la colonne marche | Marquer la colonne | Marquer la route vide |
| CT20 — La soute de douze | WK16 Bison | La marche chauffe la soute ; il faut s'arrêter et ouvrir | Livrer à la station | Rendre les douze aux mineurs |
| CT21 — La paroi des Tisserands | WK17 Tisserand | Fer, fissure ou tuyau : choisir ses prises, se plaquer sous la rafale, ne pas s'arrêter au surplomb | Remettre l'index | Le copier et refermer |
| CT22 — La batterie derrière la digue | WK18 Baliste | Le vent allonge le tir : commencer court, corriger | Tirer sans prévenir | Prévenir le quartier d'abord |
| CT23 — La porte de la Continuité | WK19 Broyeur | Trois impacts avec élan, puis tenir la porte de l'épaule | Refermer sur les six cents | Tenir jusqu'au dernier |
| CT24 — Les douze de la rampe | WK20 Mulet | Chaque place prise coûte de l'adhérence dans la pente, et l'eau monte | Suivre la liste : neuf vivants, trois morts | Corriger la liste, quai fermé plus tôt |

## L'image

- La paroi de CT21 est vue debout : le décor tourne d'un quart quand la machine quitte la dalle, puis revient au sommet. Haut et bas pilotent aussi la montée au clavier.
- Une petite jauge près de la machine montre la mesure qui décide de l'épreuve. CT22 affiche la carte de tir, avec les impacts réellement tombés.
- Aucune nouvelle génération d'image : les treize châssis viennent des planches de production déjà présentes, le reste des peintures du projet et de formes dessinées par le moteur.

## Vérifications et limites

`tests/chassis.test.mjs` et `tests/trials.test.mjs` contrôlent les machines, les deux choix, le prêt, le reçu, les conséquences d'une conduite pressée et l'inverse exact du pointeur sur la paroi. Personne n'a encore joué ces épreuves : durée, difficulté, lisibilité de la verticale, GPU réel et mobile restent à éprouver.

Écarts avec la [conception](EPREUVES_CHASSIS.md) : pas de capsule séparée ni d'escouade dans CT21, pas de refus d'épreuve payé en pièces.
