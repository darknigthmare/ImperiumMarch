# Des visages à la radio — 0.41

Quand quelqu’un parle, on voit qui. Le nom est sorti de la phrase et placé au-dessus ; les quatorze personnages qui ont un portrait montrent leur visage.

- **Quatre visages** : calme, tendu, soulagé, en deuil. Le visage suit la scène simulée, pas les mots. Un adversaire proche, une coque sous 40 % ou une alerte en cours donnent la tension ; la fin du danger donne douze secondes de soulagement ; une mort donne vingt-cinq secondes de deuil. Holt et Norn ne pleurent jamais sur un canal ouvert.
- **Voix sans portrait** : leur nom reste, l’indicateur radio aussi. Aucun visage n’est prêté à quelqu’un d’autre.
- **Ligne à deux voix** : elle reste entière, sans visage.
- **Petit écran** : texte de la radio à 11 px au lieu de 8, et le titre d’ouverture ne passe plus dessus.

`src/radio-voice.mjs` lit la phrase et l’état ; il n’écrit rien. Les portraits sont ceux de la 0.19, tirés des peintures du projet. Aucune image nouvelle.

## Corrigé dans la même tranche

Le contrat CT24 s’arrêtait sur une erreur après la réécriture des places de la 0.39. Cette version n’avait pas été publiée.

## Vérifié et limites

`tests/radio-voice.test.mjs` relit toutes les répliques écrites en clair dans le code et refuse qu’un mot se perde. Écran vu dans Chromium à 1440 × 900 et 844 × 390. Aucun jugement humain sur les visages, aucun doublage.
