# Terrains de campagne — 0.34

Mines, planchers, boue, glace, animaux, plantes et véhicules n'existaient que dans les simulations EX01–EX27. Ils sont maintenant dans la campagne : 29 missions sur 32 et 13 contrats sur 16.

## Ce que le joueur rencontre

| Élément | Où |
| --- | --- |
| Mines à relever | MI03, MI07, MI10, MI12, MI15, MI19, MI24, MI28, MI31, CT12 |
| Pierres kheltes à lire | MI24, CT12 |
| Plancher à sonder et à étayer | MI04, MI12, MI20, MI26, MI29, MI32 |
| Boue, glace | MI04, CT05 ; MI17, MI18, MI20, CT09 |
| Véhicules amis | Fourgon (CT01), accordeur et remorque (MI21), transport d'évacuation (MI31) |
| Véhicules adverses | MI18, MI25, MI26, MI27, CT14 |
| Animaux et plantes | Selon le monde, presque partout |

Le briefing dit ce qu'il y a, jamais où. Le bilan et le journal des faits gardent ce qui a été relevé, retiré, cassé ou perdu.

## Règles

- Rien de tout cela n'est un objectif. Aucun terrain ne ferme une sortie.
- Le travail de la mission passe avant. Un simple rappel (« Refroidir les deux turbines… ») laisse la touche E au terrain.
- Les morts d'animaux et de passants comptent dans le bilan du terrain, pas dans les pertes de la mission.
- Aucun adversaire n'est ajouté à MI01–MI14. Leur liste d'ennemis reste celle des anciennes sauvegardes.
- MI02 (viaduc), MI09 et MI11 (Thyr garde sa propre faune), CT06, CT08, CT10 et les épreuves CT17–CT24 n'ont pas de terrain ajouté.

## Sauvegarde

Le dossier reste v16. Une sortie commencée avant la 0.34 se termine sans terrain ; un ancien rapport reste valable tel quel. Une nouvelle sortie enregistre le sien dans `engagement`, son rapport dans `grounds`. Une mine revenue, une bête ranimée ou un plancher réparé entre deux points de reprise est refusé.

## Équipements

La Sonde Défriche, le Traducteur de terrain et le Treuil double servent maintenant en mission. Le Lance-câble, la Nacelle sanitaire, l'Archiveur et le Poste relais restent réservés aux simulations 26 et 27 : l'atelier l'indique.

## Ce qui a été vérifié, et ce qui ne l'est pas

Un pilote automatique joue les 32 missions de suite avec leurs terrains, sauvegarde toutes les dix secondes et relit le dossier après chacune. Les 13 contrats passent aussi. Un véhicule blindé prévu dans MI29 a été retiré : il épuisait les munitions avant le final.

Aucune personne n'a joué ces terrains. La gêne réelle d'une mine ou d'un plancher, et l'envie de s'arrêter pour regarder une bête, restent à éprouver.

## Défaut corrigé au passage

Le contrat CT01 s'arrêtait dès que sa galerie entrait à l'écran : le mur de fond manquait au kit de Vesper depuis la 0.24. Il est ajouté, et un test vérifie ce mur pour toute sortie couverte.
