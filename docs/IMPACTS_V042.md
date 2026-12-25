# Impacts, débris et flammes — 0.42

Un combat laisse maintenant la matière du lieu.

- **Impacts.** Une balle au sol soulève ce qui s’y trouve : cendre de Vesper, vase de Nacre, terre de Thyr, scories de Kharon, glace de Sereis, et ainsi de suite pour les huit mondes. Un mur jette de la pierre, une tenue un peu de tissu, un blindage fait ricocher. Aucun sang.
- **Débris.** Une explosion lance des morceaux qui retombent et restent sept secondes : du métal si une machine vient d’être détruite, de la terre sinon.
- **Flammes.** Une machine détruite brûle quatre secondes, au ras du sol. Ce feu ne blesse pas et n’éclaire pas.

Tout est borné (72 éclats, 48 débris, 5 feux), hors sauvegarde, et disparaît avec la réduction des mouvements ou l’image classique. `src/combat-traces.mjs` lit les événements simulés et n’en crée aucun.

## Statuts relus

Des fiches décrivaient encore comme à produire ce que des versions antérieures avaient livré au stade prototype. Elles passent à « Prototype », sans prétendre à un rendu final :

- AS11, AS12 : les unités impériales, rebelles et pirates ont leurs boucles et leurs réactions depuis la 0.29.
- AS16, AS32 : décors et émetteurs de Vesper (0.15.7 à 0.15.11, 0.18).
- AS20 : sols, horizons et décors d’Ilex, Méridien et Orthe (0.21 à 0.23).
- AS22 : cette version.
- AS53, AS55, AS58 : techniciens, Mara, patients et soignants (0.15.8, 0.15.9, 0.38, 0.41).
- PR64, PR70 : scènes de Vann et de Mara dans CT03, CT04, MI06 et MI07.

## Limites

Pas de jugement humain sur la lisibilité d’un combat chargé, pas de mesure sur une vraie carte graphique.
