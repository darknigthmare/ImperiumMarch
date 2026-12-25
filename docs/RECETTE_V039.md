# Recette de la bible — 0.39

La feuille QA de la bible décrit des essais à exécuter. Cette tranche exécute ceux qu’un programme peut réellement mener, et laisse les autres ouverts.

## Ce qui change dans le jeu

- **Écran de fin.** Il dit ce qui a tenu et ce qui a manqué, en phrases et avec les lieux : une pièce technique absente, des ordres rendus, une seule alliance, des services perdus. Aucun total, aucune note (SY143, QA249).
- **Soute pleine.** Devant une caisse ou une personne qui ne tient plus, le jeu affiche « PLUS DE PLACE · il en faut 2, il en reste 1 ». Avant, l’action disparaissait sans un mot. La règle vaut pour toutes les sorties communes et les contrats (QA261).

Aucun nombre, aucune durée, aucun identifiant ne change. Le dossier reste v16.

## Critères reçus

`tests/bible-acceptance.test.mjs` porte le numéro de chaque critère dans le titre du test. Un critère ne passe à « Vérifié » que si son texte est rempli au mot près. Certains étaient déjà couverts par des essais plus anciens ; la fiche nomme alors le fichier.

- MI14 : QA222 à QA229.
- Calendrier : QA232 à QA236.
- Journal des faits : QA237 à QA239, QA241, QA242.
- Cale : QA243, QA245.
- Fins : QA26, QA248 à QA251, QA253, QA255.
- MI16 : QA258, QA259, QA262, QA266, QA267, QA271, QA272, QA274 à QA276.

## Critères laissés ouverts, et pourquoi

- QA240 : aucun essai ne compare ce que chaque personnage a vu à ce qu’il cite.
- QA244, QA260, QA261, QA270 : le refus est affiché, il n’est pas inscrit au dossier et ne distingue pas « réservé » de « déjà chargé ».
- QA246, QA247 : la vue avant choix et la limite de deux berceaux n’ont pas d’essai propre.
- QA252 : l’écran de fin garde un tableau de faits chiffrés au-dessus des conditions.
- QA254, QA256, QA257 : les familles sont atteintes, mais les personnes sauvées ne sont pas nommées dans FI04 et le départ depuis un dossier v14 n’est pas joué vers les quatre fins.
- QA263, QA264, QA265, QA268, QA269, QA273, QA277 : la mission publiée suit une règle voisine, avec d’autres noms ou un autre refus. Le jeu ne sera pas réécrit pour coller au mot ; la fiche reste ouverte. **Depuis la 0.48, ces fiches et QA270 décrivent la mission publiée et sont reçues.**
- Tous les essais humains, navigateur, manette, téléphone et carte graphique.
