# Marches des châssis de production

Ouvrir [le visualiseur](index.html) avec les treize fichiers WebP à côté. Il fonctionne hors ligne. Pour examiner une articulation, mettre la lecture en pause et déplacer le curseur de pose.

Les 13 châssis comptent 312 poses de marche et 39 poses statiques. Chaque WebP transparent mesure 2688 × 1800 pixels. Les cellules mesurent 448 × 360 pixels avec un repère au sol en (224, 334). Les deux premières rangées montrent la marche avant et les deux suivantes le recul. La coque garde son orientation pour rendre le recul visible. Les trois premières cellules de la dernière rangée montrent l’ancrage, les dégâts et le radiateur réparé.

Les seize pièces et états de chaque [planche PNG originale](../catalogue-peint/manifest.json) servent à l’assemblage. Pour WK03 à WK12, les proportions viennent des silhouettes et du nombre d’appuis de la bible. Pour WK13 à WK20, elles viennent du dossier du Corps des marcheurs. Les poses reprennent la chronologie des contacts de MI01 sur un bipède, un quadrupède ou un hexapode de référence. L’export adapte la foulée au châssis et projette les contacts sur un sol horizontal. Ces cycles sont des ressources de production pour les treize châssis conçus. Leur pilotage, leur équilibre en mission et leurs effets de dégâts restent à implémenter.

Le [manifeste](manifest.json) donne les empreintes des originaux et des exports, les rectangles, les appuis et les positions des pieds. Depuis la racine du dépôt, la commande `node tools/export-catalogue-gaits.mjs` reproduit les planches avec `@napi-rs/canvas`. Elle contrôle les seize cellules sources employées, les 24 poses de marche distinctes par châssis, les deux groupes d’appuis, le contact visible de chaque semelle et les marges transparentes.
