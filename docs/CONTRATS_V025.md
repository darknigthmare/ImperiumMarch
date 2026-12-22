# Contrats CT09 à CT16 — 0.25

**Jouables au stade prototype.** Les seize contrats de la bible s'ouvrent désormais dans l'onglet **Contrats**. Les règles communes sont dans [CONTRATS_V024.md](CONTRATS_V024.md) : première réussite classée une fois, pas de point de reprise, mission en cours intacte.

| Contrat | S'ouvre après | Demande | Ordre exécuté | Ordre contesté |
|---|---|---|---|---|
| CT09 — Le feu derrière la neige | MI17 | Retrouver trois personnes sous la neige | Balise éteinte : sonder deux congères | Balise allumée : trajet direct, la purge suit |
| CT10 — Le pont qui craque | MI18 | Faire passer trois voitures de secours | Toute la colonne : court, trois charges à la fois | Une à une : long, le pont respire |
| CT11 — Le jardin des voix faibles | MI22 | Retirer trois brouilleurs sans fendre l'archive | Arracher : 2 s, forte résonance | Désaccorder : 7 s, résonance faible |
| CT12 — Les prisonniers du ravin | MI21 | Sortir quatre captifs vivants | Les rendre au poste impérial | Les confier à la garde de Hadr |
| CT13 — Une pompe pour deux rives | MI26 | Partager l'eau de deux quartiers | Compteur scellé, posé en 3 s | Règle écrite par les deux délégués |
| CT14 — Le champ des machines mortes | MI25 | Lever trois moteurs entre des sacs de semences | Prendre aussi le moteur du voisin | Le lui laisser |
| CT15 — L'atelier reste ouvert | MI29 | Sortir douze personnes de l'atelier de Tess | Démonter le tour et fermer | Blinder la salle, 10 s sous le feu |
| CT16 — Les archives de ceux d'en bas | MI30 | Sauver trois registres de logement | Emporter les originaux, 4 s chacun | Les copier et les laisser, 9 s chacun |

## Ce que chaque règle demande au joueur

- **CT10** : la jauge du pont additionne les charges engagées et la glace restante. Ancré sur la pile centrale, le marcheur en prend la moitié. À 100 %, le pont tombe avec ce qu'il porte.
- **CT11** : pas trop proches, tirs et retraits font monter la résonance ; l'immobilité la fait redescendre. À 95, une voix se fend.
- **CT12** : franchir le seuil sans se nommer s'inscrit au dossier. Les familles armées cessent le feu si l'on écoute leurs morts.
- **CT14** : le poids et le nombre d'appuis comptent. Les châssis à deux et quatre jambes passent, un châssis à six jambes écrase au moins un sac.
- **CT16** : la purge brûle en quarante secondes ce qui n'est ni copié ni emporté. Le commis de nuit permet de la couper trois fois plus vite.

## Images

Aucune nouvelle génération. Le pont de CT10 est dessiné par le moteur ; les autres pièces viennent des peintures du projet.

## Vérifications et limites

`tests/contracts.test.mjs` joue les seize contrats avec les sept châssis et les deux choix, plus un test par règle propre. Personne n'a encore joué ces contrats : durée, difficulté, GPU réel et mobile restent à éprouver. Les épreuves CT17–CT24 restent conçues.
