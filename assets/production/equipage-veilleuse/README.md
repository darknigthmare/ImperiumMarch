# La Veilleuse — équipage et embarquement

Sur le quai de Kharon, six membres d’équipage préparent l’évacuation. Sera et Hela restent dans le cockpit blindé. Les huit candidats occupent neuf places si tous embarquent, dont deux pour le brancard de Juno Sark.

![Les six membres de l’équipage et les huit candidats nommés du quai de Kharon](apercu.webp)

## Consulter les sprites

Pour utiliser la galerie hors ligne, télécharger les dossiers voisins `equipage-veilleuse/` et `quai-mi16/`, en conservant leurs noms, puis ouvrir [index.html](index.html). Chaque membre d’équipage propose trois gestes. Le manifeste donne les dimensions, les ancres, les empreintes SHA-256 et les sources des dessins. [Manifeste](manifest.json) · [Scénario de MI16](../../../docs/MI16_TRANCHE_VERTICALE.md)

### Équipage

| Personne | Poste | Gestes |
| --- | --- | --- |
| Sera Vey | Cockpit blindé | [Ordre depuis le cockpit blindé](sprites/pn01-ordre.png) · [Transmission du rapport au micro](sprites/pn01-rapport.png) · [Décision sur la console de navigation](sprites/pn01-navigation.png) |
| Hela Brunt | Cockpit blindé | [Veille depuis le cockpit](sprites/pn23-veille.png) · [Lecture du bordereau](sprites/pn23-bordereau.png) · [Accord d’embarquement](sprites/pn23-accord.png) |
| Ilan Rusk | Pont et rampe | [Décompte des places](sprites/pn05-places.png) · [Opposition à l’embarquement](sprites/pn05-opposition.png) · [Transmission du rapport](sprites/pn05-transmission.png) |
| Kader Oyun | Pont de chargement | [Comptage des caisses](sprites/pn24-comptage.png) · [Vérification de l’arrimage](sprites/pn24-arrimage.png) · [Autorisation de chargement](sprites/pn24-chargement.png) |
| Milo Traen | Rampe et carnet de bord | [Veille sur le pont](sprites/pn25-veille.png) · [Vérification de la sangle du lit pliant](sprites/pn25-verification-lit.png) · [Inscription des places dans le carnet de bord](sprites/pn25-inscription-places.png) |
| Jun Otxoa | Poste radio | [Écoute au casque](sprites/pn26-ecoute.png) · [Réglage du récepteur](sprites/pn26-reglage.png) · [Transcription du message](sprites/pn26-transcription.png) |

### Candidats

| Candidat | Situation | Places | Sprite |
| --- | --- | ---: | --- |
| Mira Solde | Contremaîtresse, connaît les registres. | 1 | [Tient le registre du quai ouvert.](sprites/hangar-1-mira-solde.png) |
| Tob | Enfant, sans garant. | 1 | [Attend avec son baluchon.](sprites/hangar-2-tob.png) |
| Juno Sark | Soudeur blessé | 2 | [Planche de secours du quai](../quai-mi16/secours.png) |
| Nad Ruel | Archiviste de station. | 1 | [Consulte un feuillet de son dossier.](sprites/hangar-4-nad-ruel.png) |
| Père Ovin | Refuse de partir sans sa sœur. | 1 | [Se retourne et tend la main vers Kella.](sprites/hangar-5-pere-ovin.png) |
| Sœur Kella | Infirmière de station. | 1 | [Tient sa trousse de soin.](sprites/hangar-6-soeur-kella.png) |
| Dara Morn | Mécanicienne. | 1 | [Attend, clé plate à la main.](sprites/hangar-7-dara-morn.png) |
| Ivo Trent | Gardien, informateur. | 1 | [Vérifie un feuillet du bordereau.](sprites/hangar-8-ivo-trent.png) |

Les 25 nouveaux PNG transparents mesurent 768 × 768 px. L’ancre commune est `[384, 750]`. Juno reprend deux cellules du quai, `MI16-SECOURS-01` (installation) et `MI16-PESEE-04` (pesée). Les deux cellules mesurent 440 × 320 px et partagent l’ancre `[220, 304]`. Ces éléments illustrent la mission en production.
