# Lumière et particules — 0.53

| Demande | Avant | Maintenant | Où |
|---|---|---|---|
| Albédo | Absent | La lumière déjà peinte dans une forme est retirée avant d’appliquer le soleil de la scène | `src/gpu-material.mjs` |
| GPU instancing | Absent | Pluie, éclaboussures, neige, cendre et embruns : un appel par matière, jusqu’à environ 2 500 grains | `src/gpu-particles.mjs` |
| Shadow mapping | Ombre cherchée au sol seulement | Carte d’ombre dans le repère du soleil, adoucie avec la distance ; elle atteint le sol et les machines | `src/gpu-sun.mjs` |
| Diffusion atmosphérique | Brume seulement | Rayleigh et Mie selon l’angle au soleil : le lointain prend l’air de sa planète | idem |
| Transmission sous la surface | Feuillages et glace à contre-jour | S’y ajoute la couleur du bord des ombres dans ces deux matières | `src/gpu-material.mjs` |
| Particules d’embrun | Traits de pluie | Chaque vrai pas soulève eau, neige ou poussière ; chaque explosion davantage | `src/gpu-particles.mjs` |
| Rayons de soleil | Bruit déplacé avec les nuages | Marche vers le soleil à travers silhouettes, reliefs et nuages ; arrêtés par les toits | `src/gpu-sun.mjs` |
| Courbe filmique | ACES depuis la 0.52 | Inchangée | `src/gpu-material.mjs` |

Albédo, ombres, diffusion et rayons : réglages **Haute** et **Ultra**. Particules instanciées : dès **Moyenne**. Sans WebGL2, les anciens tracés restent.

## Deux défauts corrigés

- La poussière des pas comptait comme une lampe : chaque pied posé brillait en jaune. Elle est maintenant éclairée, sans éclairer.
- Les lampes des salles étaient dessinées sans rien éclairer. Elles éclairent les murs et les gens, en rouge pendant une purge.

## Règles

- Rien n’est enregistré. Les particules sont une formule de l’horloge simulée : une pause les fige.
- Un embrun naît d’un événement `step` ou `explosion`, jamais d’une vitesse d’affichage.
- La réduction des mouvements retire pluie, neige, cendre et embruns, et fige les rayons.
- Une ombre dessinée ne cache personne à la simulation.

## Limites

- Vitesse non mesurée sur une vraie carte graphique. Sans carte, une image Haute coûte autant qu’en 0.52.
- Captures de Chromium sans carte graphique : `docs/validation/v053-lumiere/`.
- Aucune image nouvelle n’a été générée.
