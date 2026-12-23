# Lisibilité — 0.43

`npm run check:text` ouvre chaque écran dans un vrai Chromium et relève tout texte trop petit (moins de 11 px), coupé, débordant ou imprimé sur un autre. Cinq cadres : bureau 1440 × 900, zoom 150 % et 200 %, téléphone debout 390 × 844 et couché 844 × 390, ces deux derniers en mode tactile. Premier passage : 1 403 défauts. Il n’en reste aucun sur MI05, MI08, MI14, MI16 et MI21.

- **Tailles.** Plus aucun texte d’interface sous 11 pixels ; un test l’interdit.
- **Téléphone debout.** L’image est en haut. Jauges, radio, consigne en cours et encadré de mission sont dessous, les commandes aux pouces en bas. Avant, tout s’imprimait dans l’image.
- **Téléphone couché.** Jauges entre les deux pouces, une seule consigne à la fois.
- **Nombres.** Virgule décimale et espace avant « % » partout (`src/locale.mjs`).

## Limites

Le tactile est émulé : aucun vrai téléphone, aucune main. QA20 et QA296 restent ouverts pour cela. Les légendes dessinées dans l’image (noms de machines, de lieux) rétrécissent avec elle et sont illisibles sur un petit téléphone debout ; l’encadré et la consigne disent la même chose. AS29 reste à produire : les textes sont en français dans les fichiers de mission, sans architecture de langues.
