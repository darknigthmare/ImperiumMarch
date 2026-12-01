# Le quai de chargement de Kharon

Ouvrir [la planche interactive](index.html) pour parcourir les états dans un navigateur, y compris hors ligne. Les curseurs se pilotent aux flèches du clavier. Le [manifeste](manifest.json) fournit le rectangle à découper, le point d’ancrage et le libellé de chaque pose. Les dimensions de cellule sont de 440 × 320 px.

| Planche | États | Usage prévu |
| --- | ---: | --- |
| Portique du quai | 9 | Levée du volet derrière les montants. Le bord de la dernière lame reste visible pendant le mouvement. |
| Rampe d’embarquement | 9 | Déploiement autour de l’axe du socle. Parcourir les poses en sens inverse pour la fermeture. |
| Poste de compte | 5 | Plateau libre, caisse de preuves, pièces de rechange, passager valide et brancard occupé. |
| Embarquement individuel | 3 | Ouvrier anonyme en attente, siège vide et siège occupé. |
| Brancard et poste de rapport | 4 | Brancard libre ou occupé par Juno Sark, carnet de Milo et console des trois clauses. |
| La Veilleuse | 1 | Silhouette du remorqueur-atelier civil de secours, à quai. |

Les valeurs de la fiche de pesée suivent la capacité définie dans la tranche verticale. Un valide ou une caisse de pièces occupe une place. Le brancard de Juno et une caisse de preuves en occupent deux. Le poste compare le volume réservé à bord. Aucune masse en kilogrammes n’a été attribuée. [Spécification de MI16](../../../docs/MI16_TRANCHE_VERTICALE.md)

La Veilleuse est le remorqueur civil de Hela, converti pour porter des marcheurs. Son profil à quai garde ses deux berceaux et sa citerne. Chaque accessoire source dispose d’un rectangle individuel pour composer librement le décor. Le passage effectif des personnes, le mouvement des caisses et les collisions relèvent de la future simulation de MI16. La mission reste au stade de conception. [Chronique des mondes](../../../docs/CHRONIQUE_DES_MONDES.md)

Les gestes de l’équipage, les huit candidats nommés et les cinq caisses de preuves disposent de fiches illustrées. [Personnes à bord et sur le quai](../equipage-veilleuse/README.md) · [Caisses de preuves](../fret-veilleuse/README.md)

## Fabrication

Les quatre PNG sources conservent les sorties originales. Les rectangles de découpe, les prompts et les empreintes SHA-256 sont dans [sources/decoupe.json](sources/decoupe.json). Depuis la racine du dépôt, exécuter `python tools/build-quai-mi16.py` avec Pillow pour reconstruire les six planches, le manifeste et le catalogue HTML.
