# 0.35 — Carnet de route : jours, places et contrats qui ferment

Entre deux rapports, La Veilleuse a un nombre de jours connu. Les dates des missions ne bougent pas : on choisit ce qu'on fait avant la suivante. Règles dans `src/voyage.mjs`, affichage dans `src/voyage-ui.mjs`, à l'atelier.

## Les jours

| Action | Coût | Condition |
| --- | --- | --- |
| Réparer un marcheur | 1 jour, lots habituels | possible sur la Ligne |
| Rafistoler | 1 jour, aucun lot : moitié de la coque, des appuis et du radiateur | marcheur sous la moitié |
| Chercher des pièces (2 lots) | 1 jour avant la rupture ; ensuite 2 jours avec un ami sur place, 3 sans | sur place |
| Remplir un contrat | 2 à 5 jours | sur son monde |
| Confier une personne ou une caisse | 1 jour | un hôte que les rapports disent encore debout |

- Un contrat se remplit tant que le vaisseau reste sur ce monde. Au départ, il ferme : il reste jouable, il n'est plus classé.
- S'il manque des jours, il attend l'escale suivante sur le même monde.
- Les épreuves de châssis n'ont pas de date.
- Un seul équipage peut remplir les seize contrats ; un test joue ce parcours entier.

## Les places

Seize places. Une caisse de munitions (trois magasins de plus) ou un kit de radiateur en prend une et coûte un lot ; deux lots après la rupture, sans ami sur place. Trois de chaque au plus. Les vivres partent avec la mission suivante, sont dépensés même en cas d'échec, et un recommencement retrouve les mêmes caisses. Une personne ou une preuve confiée libère ses places et reste au dossier.

## Les saisons

| Monde | Jours EC | Effet simulé |
| --- | --- | --- |
| Nacre, grandes eaux | 100–116 | vitesse −5 % |
| Kharon, mois des fours | 145–195 | refroidissement −10 % |
| Sereis, dégel | 205–235 | vitesse −5 %, refroidissement +12 % |
| Méridien, récolte | 265–295 | refroidissement −7 % |

De bonnes semelles réduisent la perte de vitesse. Le briefing n'annonce que ce que la partie applique.

## Anciennes sauvegardes

Le carnet s'ouvre à la lecture du dossier et note combien de rapports existaient. Les contrats déjà proposés à ce moment gardent leur ancienne liberté : ni date, ni fermeture. Le format reste v16 ; `voyage` est un champ facultatif.

## Défaut corrigé

Le registre d'entretien refusait la sauvegarde après vingt réparations. Il garde maintenant les vingt dernières.

## Limites

Pas de second berceau, pas de réserve d'eau comptée, pas de calendrier libre : les missions gardent leur ordre et leur date. L'équilibre des jours et des prix n'a pas été essayé par une personne.

## Autre défaut corrigé

Dans l'édition autonome seulement, les épreuves CT17 et CT19 dessinaient leur faisceau et leurs impacts avec des valeurs absentes. L'assembleur s'arrête maintenant si un module importe un nom que l'autre ne fournit pas.
