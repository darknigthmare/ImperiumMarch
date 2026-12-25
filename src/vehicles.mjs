/**
 * The fifteen vehicles. A hostile one is a hull with parts that break one by one, each ending one thing it could do.
 * A friendly one keeps its hull, its load and its people as three separate facts.
 * Parts are placed from the centre of the hull, forward being positive. `mode` is the only time a part is within reach.
 */
const part = (id, label, dx, dy, w, h, hp, more = {}) => ({ id, label, dx, dy, w, h, hp, ...more });
const hull = (name, w, h, hp, more = {}) => ({ name, kind: 'vehicle', w, h, hp, speed: 30, range: 900, cooldown: 4, damage: 20, projectileSpeed: 560, windup: 1.2, score: 260, plating: .6, sheet: w * 1.17, parts: [], ...more });
export const VEHICLES = Object.freeze({
  VE03: hull('Char d’escorte Ordinal', 196, 104, 620, { damage: 38, windup: 1.5, plating: .8, parts: [part('chenilles', 'CHENILLES', 0, 32, 180, 38, 150), part('moteur', 'MOTEUR', -84, 2, 34, 44, 90, { rear: true })],
    tell: 'La tourelle s’aligne une seconde et demie.', answer: 'Cassez les chenilles : il ne tourne plus. Passez derrière, le moteur est à nu.' }),
  VE04: hull('Lanceur mobile Sceau', 190, 112, 420, { range: 1300, parts: [part('verins', 'VÉRINS', -20, 42, 150, 26, 80, { mode: 'set' })],
    tell: 'Quatre vérins descendent, puis trois cercles au sol.', answer: 'Les vérins ne se touchent que déployés. Cassés, le lanceur se couche.' }),
  VE05: hull('Transport Litière', 184, 100, 460, { speed: 58, parts: [part('moteur', 'MOTEUR', 66, 2, 44, 40, 120)],
    tell: 'Il freine, puis la rampe descend deux secondes.', answer: 'Moteur coupé avant l’ouverture, l’escouade sort les mains vides. Après le combat, il ramasse ses blessés.' }),
  VE06: hull('Canonnier de ciel Foudre', 190, 86, 380, { kind: 'air', range: 1500, speed: 430, damage: 17, plating: .5, parts: [part('optique', 'OPTIQUE', 74, 18, 34, 28, 70)],
    tell: 'Un couloir s’allume au sol avant chaque passage.', answer: 'Sortez du couloir. Sans optique, il rentre.' }),
  VE07: hull('Patin Corne', 150, 58, 260, { speed: 290, range: 1000, damage: 12, plating: .4, still: 've07', parts: [part('jupe', 'JUPE', 0, 18, 140, 24, 80)],
    tell: 'Il prend son élan de loin et ne sait pas s’arrêter court.', answer: 'Crevez la jupe : il reste posé là.' }),
  VE08: hull('Barge Croc', 280, 126, 700, { range: 820, plating: .85, sheet: 340, parts: [part('treuil-avant', 'TREUIL AVANT', 92, -14, 62, 46, 100), part('treuil-arriere', 'TREUIL ARRIÈRE', -40, -8, 54, 46, 100)],
    tell: 'Un câble, puis un second. La jambe part vers l’eau.', answer: 'Un treuil, un câble. Ancrez-vous pour tenir pendant que vous tirez.' }),
  VE09: hull('Moto de dune Éclat', 84, 54, 62, { speed: 250, range: 900, plating: 0,
    tell: 'Elle tourne autour des pieds, puis un cercle tombe.', answer: 'Elle contourne les rochers, elle ne passe pas au travers. Collez-vous-y.' }),
  VE10: hull('Porte-drones Minerve', 178, 112, 420, { speed: 34, parts: [part('trappe', 'TRAPPE', 8, -4, 54, 50, 60, { mode: 'launch' }), part('generateur', 'GÉNÉRATEUR', -62, -14, 46, 40, 130)],
    tell: 'La trappe s’ouvre une seconde et demie avant chaque drone. Il en a trois.', answer: 'La trappe arrête les lancements. Le générateur pose tous les drones.' }),
  VE11: hull('Foreuse Taret', 176, 104, 480, { speed: 105, range: 1100, damage: 24, parts: [part('tete', 'TÊTE CHAUDE', 66, 4, 56, 56, 110, { mode: 'out' })],
    tell: 'Le sol tremble en cercle avant qu’elle sorte.', answer: 'Quittez le cercle. Dehors, la tête est brûlante quatre secondes. Le bloc électrique l’arrête net.' }),
  VE13: hull('Char agricole Sillon', 190, 104, 520, { speed: 26, damage: 9, parts: [part('cabine', 'CABINE', 36, -22, 54, 46, 100), part('pompe', 'POMPE DE COUPE', 76, 28, 40, 34, 80), part('transmission', 'TRANSMISSION', 26, 36, 56, 30, 90)],
    tell: 'La barre de coupe tourne, il avance d’un mètre.', answer: 'La pompe arrête les lames, la cabine arrête l’équipe. La transmission, elle, servira aux semis.' }),
  VE16: hull('Croiseur terrestre Décret', 400, 230, 2400, { speed: 26, range: 1100, damage: 24, windup: 1.3, plating: 1, sheet: 470, score: 1500, parts: [part('canon-avant', 'CANON AVANT', 150, -36, 84, 44, 400, { stage: 0 }), part('canon-arriere', 'CANON ARRIÈRE', -146, -36, 84, 44, 400, { stage: 0 }),
    part('appui-avant', 'APPUI', 96, 62, 62, 90, 420, { stage: 1 }), part('appui-arriere', 'APPUI', -96, 62, 62, 90, 420, { stage: 1 }), part('relais', 'RELAIS', 10, -88, 74, 50, 620, { stage: 2 })],
    tell: 'D’abord les canons, puis le pas, puis la voix.', answer: 'Une chose à la fois : les deux canons, les deux appuis, le relais. Ancrez-vous quand il lève la jambe. À la fin, laissez sortir l’équipage.' }),
});
const friend = (name, w, h, hp, more) => ({ name, friend: true, w, h, hp, speed: 40, sheet: w * 1.17, ...more });
export const FRIENDS = Object.freeze({
  VE01: friend('Fourgon Cendre', 190, 92, 320, { still: 've01', crew: 2, load: 12, unit: 'filtres', tell: 'Il klaxonne quand la voie est barrée.', answer: 'Dégagez les gravats, tenez les drones loin du réservoir. En panne, il repart si on le couvre six secondes.' }),
  VE14: friend('Skiff de mémoire', 170, 66, 240, { speed: 58, crew: 2, load: 6, unit: 'supports d’archives', tell: 'Il chante sur les pistes et nulle part ailleurs.', answer: 'Enjambez les pistes. Une piste cassée, et les supports finissent à pied.' }),
  VE15: friend('Porte-arche Khelt', 210, 88, 420, { speed: 58, crew: 2, load: 0, unit: '', tell: 'Il lève un écran quand on vise le skiff.', answer: 'Ne marchez pas dans son rythme : cinq pas trop près et ses appuis se désaccordent.' }),
  VE18: friend('Nacelle Flambeau', 190, 88, 300, { crew: 2, load: 0, unit: '', tell: 'Elle attend au-dessus tant que l’aire n’est pas libre.', answer: 'Chassez les tireurs et reculez : son souffle demande de la place. Elle a du carburant pour trois tours.' }),
});
