/**
 * The thirty-six adversaries that the campaign never needed one by one. Each has a sign to read and an answer.
 * `sheet` is the drawn width of its production loop. Behaviours live in engagement-simulation.mjs.
 */
const foot = (name, hp, speed, range, more = {}) => ({ name, kind: 'infantry', w: 24, h: 38, hp: Math.round(hp * 1.4), speed, range, cooldown: 3, damage: 10, projectileSpeed: 430, windup: 1, score: 90, sheet: 44, ...more });
const rig = (name, w, h, hp, speed, range, more = {}) => ({ name, kind: 'vehicle', w, h, hp: Math.round(hp * 1.3), speed, range, cooldown: 3, damage: 16, projectileSpeed: 400, windup: 1, score: 160, sheet: w * 1.2, ...more });
export const ADVERSARIES = Object.freeze({
  EN03: foot('Sapeur magnétique', 70, 44, 1000, { sheet: 48, tell: 'Il s’accroupit deux secondes. La charge clignote.', answer: 'Tirez la charge avant d’y poser le pied, ou raccourcissez le pas.' }),
  EN04: foot('Observateur d’artillerie', 80, 40, 1100, { tell: 'Un cercle au sol, puis deux secondes et demie.', answer: 'Sortez du cercle. Coupez sa vue et il recommence.' }),
  EN05: foot('Grenadier de tranchée', 75, 26, 560, { cooldown: 3.4, sheet: 46, tell: 'Le bras part en arrière, la grenade roule une seconde.', answer: 'Un pas court en arrière.' }),
  EN06: foot('Médecin de section', 60, 46, 220, { damage: 6, sheet: 62, tell: 'Un brancard entre deux tireurs.', answer: 'Laissez passer le brancard. Il ne tire que si vous êtes sur lui.' }),
  EN07: foot('Tireur de la Cohorte', 110, 40, 1200, { damage: 44, windup: .9, projectileSpeed: 900, sheet: 50, tell: 'Un reflet de lunette, sans tir.', answer: 'Il attend un rechargement ou une purge. Faites-les à couvert.' }),
  EN08: foot('Chasseur d’appuis', 120, 18, 900, { cooldown: 5.5, damage: 9, sheet: 36, tell: 'Deux ordres radio : un pied, puis l’autre.', answer: 'Bougez l’appui visé. Sans chef, l’équipe tire sans rythme.' }),
  EN09: foot('Garde à pavois', 200, 14, 420, { w: 30, h: 44, sheet: 46, tell: 'Une plaque inclinée, un lancier derrière.', answer: 'Tir courbe, ou passez derrière : il tourne lentement.' }),
  EN11: rig('Drone de soudure détourné', 58, 40, 90, 62, 700, { kind: 'air', sheet: 84, tell: 'Un bras rouge qui approche d’un pied.', answer: 'Trois pas le décrochent. Il tombe sonné.' }),
  EN12: foot('Technicien de sécurité', 60, 42, 700, { sheet: 36, tell: 'Un câble jaune jusqu’à la tourelle.', answer: 'Coupez le câble, ou approchez : il se rend.' }),
  EN14: rig('Brouilleur Orison', 52, 84, 150, 0, 900, { kind: 'turret', sheet: 66, tell: 'Antenne haute. Les cercles de visée se dédoublent.', answer: 'Fiez-vous aux silhouettes. Détruisez l’antenne.' }),
  EN15: rig('Chien mécanique de ronde', 62, 34, 80, 120, 900, { sheet: 78, tell: 'La balise se lève sur le dos avant d’émettre.', answer: 'Abattez-le pendant l’émission. Marqué, vous êtes visé plus vite.' }),
  EN16: rig('Mine téléguidée', 40, 18, 24, 70, 620, { sheet: 52, damage: 46, tell: 'Elle rampe vers votre prochain appui.', answer: 'Changez de pas au dernier moment, ou tirez.' }),
  EN17: foot('Harponneur des Brisants', 95, 22, 640, { cooldown: 5, damage: 14, projectileSpeed: 760, sheet: 52, tell: 'Le harpon, puis un câble tendu.', answer: 'Approchez pour détendre, ou ancrez-vous trois secondes.' }),
  EN18: foot('Abordeur à grappin', 85, 58, 330, { damage: 90, sheet: 50, tell: 'Un grappin, puis une silhouette sur la coque.', answer: 'Quatre pas le font tomber avant la charge.' }),
  EN19: foot('Tireur de quai', 100, 0, 900, { cooldown: 3.2, damage: 9, windup: 1.1, projectileSpeed: 700, sheet: 48, tell: 'Le volet s’ouvre avant la rafale.', answer: 'Tirez pendant l’ouverture. Volet fermé, il est protégé.' }),
  EN20: foot('Détonateur pirate', 90, 30, 560, { sheet: 38, tell: 'Un câble de mise à feu et une main levée.', answer: 'Arrêtez-vous quand il compte. Isolez le circuit, puis il se rend.' }),
  EN21: foot('Guetteur des Rives', 60, 52, 1000, { sheet: 44, tell: 'Trois secondes de miroir.', answer: 'Parlez-lui au relais avant de tirer, ou coupez sa vue.' }),
  EN22: foot('Saboteur des Rives', 75, 50, 900, { sheet: 48, tell: 'Une charge marquée à la craie.', answer: 'Il ne vise que le stock militaire. Tirez la charge à temps.' }),
  EN23: foot('Franc-tireur du Talus', 85, 60, 1050, { damage: 30, windup: 1.2, projectileSpeed: 860, sheet: 50, tell: 'Une silhouette brève sur la crête.', answer: 'Il change de place après chaque tir. Visez à la montée.' }),
  EN24: foot('Radical de la Rupture', 110, 58, 900, { sheet: 42, tell: 'Il court vers le grenier et ne répond pas.', answer: 'Aucun accord ne l’engage. Interceptez-le.' }),
  EN25: foot('Veilleur Khelt', 120, 0, 760, { cooldown: 2.2, damage: 16, sheet: 48, tell: 'Une note longue, un motif au sol.', answer: 'Reculez, ou parlez à la borne. Il cesse.' }),
  EN26: foot('Lanceur de résonance', 110, 0, 900, { windup: 1.6, sheet: 46, tell: 'Des cristaux vibrent autour d’un pied immobile.', answer: 'Changez d’appui avant l’onde.' }),
  EN27: foot('Éclaireur de verre', 70, 40, 700, { windup: 1.2, sheet: 44, tell: 'L’air se plie là où il est.', answer: 'Il se voit quand il bouge, ou quand vous ne bougez plus.' }),
  EN28: foot('Porte-voile Khelt', 110, 0, 900, { sheet: 58, tell: 'Des tiges, un voile qui scintille.', answer: 'Des gens se retirent derrière. Attendez.' }),
  EN29: foot('Milicien du Sillon', 80, 24, 420, { cooldown: 1.9, damage: 8, sheet: 36, tell: 'Il reste près de la pompe.', answer: 'Montrez que la pompe tourne, ou passez au large.' }),
  EN30: rig('Équipe faucheuse', 118, 62, 420, 16, 700, { damage: 10, sheet: 140, tell: 'Des lames lentes, une cabine ouverte.', answer: 'Immobilisez sans détruire : le moteur servira aux récoltes.' }),
  EN31: foot('Agent de purge', 90, 62, 1100, { sheet: 42, tell: 'Un incinérateur. Les dossiers brûlent un à un.', answer: 'Passez de l’autre côté : sans sortie, il s’arrête.' }),
  EN32: foot('Escouade sans insigne', 260, 20, 800, { w: 78, cooldown: 3.4, damage: 18, windup: 1.1, projectileSpeed: 700, score: 240, sheet: 88, tell: 'Pas d’insigne. Les armes restent à la bretelle.', answer: 'Gardez vos distances jusqu’à ce que les armes soient au sol.' }),
  EN33: foot('Contrôleur de loyauté', 80, 20, 760, { sheet: 38, tell: 'Des lignes de diagnostic, une jauge qui monte.', answer: 'Passez en mode local, ou coupez sa vue.' }),
  EN34: foot('Canonnier de terrasse', 150, 0, 900, { kind: 'turret', w: 70, h: 60, cooldown: 4.2, damage: 38, windup: 1.4, projectileSpeed: 520, sheet: 96, tell: 'L’obturateur se lève.', answer: 'Tirez l’alimentation au pied de la terrasse.' }),
  EN35: rig('Essaim de reconnaissance', 90, 44, 90, 90, 900, { kind: 'air', sheet: 104, tell: 'Un balayage en grille.', answer: 'Passez sous le portique. Il ne tire pas, il transmet.' }),
  EN36: rig('Porte-charge de la Cohorte', 104, 60, 240, 13, 900, { damage: 400, sheet: 126, tell: 'Une charge portée à pas lents.', answer: 'Arrêtez-la loin de la passerelle : elle explose où elle tombe.' }),
  EN37: rig('Commissaire des Poids', 120, 46, 260, 14, 900, { kind: 'infantry', sheet: 126, tell: 'Il lit un numéro, puis il tamponne.', answer: 'Approchez : il s’interrompt. Prenez le registre. Mort, il fait venir la garnison.' }),
  EN38: rig('Escouade de reclassement', 170, 72, 420, 40, 900, { sheet: 190, tell: 'Un haut-parleur, un moteur au ralenti.', answer: 'Coupez l’appel, ouvrez la barrière, barrez la sortie.' }),
  EN39: rig('Chien de conduite', 62, 36, 90, 52, 900, { sheet: 80, tell: 'Il s’arrête net. Les oreilles tournent.', answer: 'Du bruit lui fait perdre la piste. La borne coupe les bracelets.' }),
  EN40: rig('Automate de tri', 150, 84, 320, 0, 900, { kind: 'turret', sheet: 168, tell: 'Le cône balaie, puis l’aiguillage tourne.', answer: 'Bloquez l’aiguillage et faites sortir la file.' }),
});
export const adversaryName = type => ADVERSARIES[type]?.name;
