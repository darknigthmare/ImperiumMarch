# Compléments de la bible — 0.19

Tranche du 22 décembre 2026. Tout vient des images et du code du projet : aucun service de génération n'a été utilisé.

Ouvrir `assets/production/complements-bible.html` pour tout parcourir.

## Visuels ajoutés

| Lot | Contenu | Dossier |
| --- | --- | --- |
| Contrats | 24 scènes clés, CT01 à CT24, 1280 × 720 | `assets/production/contrats/` |
| Personnages | 14 portraits en 4 expressions, avec miniatures | `assets/production/expressions/` |
| Unités | 62 poses nouvelles ; EN01–EN40 ont chacune 4 poses, soit 160 | `assets/production/actions-unites/` |
| Factions | 12 emblèmes vectoriels originaux | `assets/production/emblemes-factions/` |
| Véhicules et armes | VE01, VE02, VE07, VE17 et les 6 autocanons AR01 | `assets/production/complements-vehicules/` |

Ce sont des visuels de conception. Aucun n'est chargé par le jeu. Les expressions et les poses sont des déformations d'images existantes : elles gardent les mêmes traits et la même tenue, mais n'ont pas la finesse d'une nouvelle peinture.

## Effets ajoutés en jeu

- Recul du canon le long de son axe, retour en batterie avant le tir suivant.
- Douilles éjectées, qui retombent et restent six secondes au sol.
- Empreintes sous chaque pas réel, impacts de balles et cratères sur le sol nu. Les 180 dernières traces sont gardées.
- Ricochets sur les véhicules, tourelles et blindages.
- Barre de cartouches dans l'interface, avec alerte sous un quart et temps de rechargement.

La simulation et les sauvegardes ne changent pas : un test compare deux parties identiques, avec et sans traces. Les traces ne sont pas sauvegardées ; elles disparaissent à la reprise d'un point de contrôle.

## Classeur

`docs/ORDRE_DE_CENDRE_Bible.xlsx` contient maintenant les 1 177 fiches ; il s'était arrêté à 1 007. La synthèse indique 7 châssis jouables, Sentinelle comprise.

## Ce qui reste ouvert

La génération d'images ne peut pas fermer ces points :

- MI15 à MI32, les 24 contrats et les quatre fins ne sont pas jouables.
- 13 des 20 châssis ne sont pas pilotables.
- 23 livrables d'assets, 36 lignes de production et 87 critères QA gardent le statut À produire. Beaucoup demandent un essai humain.
- AS22 : impacts propres à chaque matériau, flammes et débris.
- AS09 : trappes et manipulation des grosses munitions.
