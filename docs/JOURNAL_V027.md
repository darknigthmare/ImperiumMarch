# Journal des faits, dates et carnet de places — 0.27

## Ce que le joueur voit

- **Archives › Journal des faits.** Les faits appris, dans l'ordre des rapports classés, puis des contrats remplis. Chaque ligne porte un lieu, une date EC, un état, une source et une phrase. Le même journal s'ouvre depuis la pause.
- **Sept états :** copie, original, constat, témoignage, rumeur, refus, perte.
- **Ordre de mission.** La date EC et, quand la mission change de monde, le nombre de jours de Ligne.
- **Hangar › Carnet de places.** Après MI16, ce qui est réellement monté sur La Veilleuse, place par place, sur seize.

## Règles

- `src/facts.mjs` lit les rapports et n'écrit rien. Le dossier reste v16 et `campaign.journal` reste vide : le journal se recalcule, il ne peut donc ni diverger, ni être falsifié à part.
- Une entrée ne contient que ce que la mission montre. Une source détruite avant lecture laisse une perte. Un original détruit après copie laisse la copie et le constat de sa destruction.
- Les faits d'une sortie en cours n'entrent qu'avec son rapport. Une relecture ne remplace pas le premier rapport, donc n'ajoute rien.
- `src/calendar.mjs` : dix mois de 36 jours et cinq jours de relève. Une date hors bornes est refusée. L'anneau fait 84 jours ; la route de la campagne, 81.
- Un contrat n'a pas de jour propre : il porte « après » la date du rapport qui l'ouvre.

## Critères de la bible

| Critères | Couverts par des tests automatiques | Reste |
| --- | --- | --- |
| QA232 à QA234 | dates croissantes, bornes d'actes, dates refusées, transits | — |
| QA235 | non | aucun effet de saison ne dépend encore de la date |
| QA236 | la date vient de la mission, pas de la sauvegarde ; une relecture n'ajoute pas de seconde entrée | — |
| QA237 à QA239 | provenance, rumeur, perte, copie, champs présents | — |
| QA240 | non | dialogues de preuve par personnage |
| QA241, QA242 | export et relecture identiques, ordre des contrats conservé | — |
| QA243 à QA246 | cale recalculée depuis MI16, refus d'une cale contraire aux rapports (0.20), compte affiché | annonce d'écart avant MI17 |
| QA247 | non | deux berceaux, cale de pièces et eau ne sont pas simulés |

Les statuts de ces critères ne sont pas promus : la lecture par une personne reste à faire. `SY140` passe au stade Prototype ; `SY141` et `SY142` restent Conçu, faute de saisons liées à la date, de berceaux et de réserve d'eau.
