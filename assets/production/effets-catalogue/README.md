# Effets peints des équipements

Ouvrir [le visualiseur](index.html) pour sélectionner une action, la lire en boucle ou examiner une pose avec le curseur. Le dossier complet fonctionne hors ligne. Chaque planche se lit de gauche à droite, en commençant par la rangée du haut.

Les 17 familles AR02 à AR18 disposent de 19 animations de six poses. Le Mortier Couronne (AR09) dispose d’un obus fumigène et d’une charge explosive. Le Grenadier Dalle (AR12) dispose d’une charge de souffle et d’une charge neutralisante. L’autocanon Touraille AR01 possède déjà ses effets dans le prototype.

Le [manifeste](manifest.json) fournit la famille de la bible, l’identifiant de l’action, l’empreinte SHA-256 de la planche, la cadence de prévisualisation, le rectangle de chaque pose et son ancrage. Les ancrages se mesurent en pixels depuis le coin supérieur gauche du rectangle. Les cadences servent au visualiseur. Les durées de l’équilibrage relèvent de la simulation.

Deux versions de travail sont conservées dans [sources](sources/). Les planches de diffusion de l’impact AR09 et de la sonde AR17 réservent une marge dégagée autour de chaque pose. Les [consignes de production disponibles](prompts.json) accompagnent plusieurs séquences. Pour reconstruire le manifeste et le fichier de données du visualiseur, exécuter `python tools/index-catalogue-effects.py` avec Pillow depuis la racine du dépôt.
