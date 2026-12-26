/**
 * The workshop catalogue (AR02–AR18, MD01–MD16): one support weapon in place of the rockets, one module per slot.
 * Only what the simulation really does is listed. `grounds` names the only simulations where a part finds its use; a part exercised by the missions has none. `unlock` names the report that brings the part aboard.
 */
export const DEFAULT_ARM = Object.freeze({ id: 'AR00', name: 'Roquettes du châssis', mass: 0, effect: 'Souffle court, tout terrain.', cost: 'Une réserve par sortie.' });
export const ARMS = Object.freeze([
  { id: 'AR02', name: 'Jumelées Aiguille', unlock: 'MI01', mass: 1, stock: 160, unit: 'CARTOUCHES', cooldown: .07, heat: 1.1, effect: 'Dégage ce qui s’approche des jambes.', cost: 'Ne perce rien, et ne porte pas loin.' },
  { id: 'AR03', name: 'Brèche 90', unlock: 'MI09', mass: 4, stock: 8, unit: 'OBUS', cooldown: 3.2, heat: 24, stance: 'planted', effect: 'Traverse un blindage d’un seul obus.', cost: 'Tous les pieds au sol. Le recul fait le reste.' },
  { id: 'AR04', name: 'Rail Vitrail', unlock: 'MI18', mass: 3, stock: 10, unit: 'AIGUILLES', cooldown: 1.6, heat: 16, energy: 45, charge: .8, effect: 'Une aiguille, très loin, très droit.', cost: 'Maintenir pour charger. Prend l’énergie des jambes.' },
  { id: 'AR05', name: 'Fléchettes Veille', unlock: 'MI02', mass: 2, stock: 16, unit: 'GERBES', cooldown: .75, heat: 8, effect: 'Cône contre les drones. Arrête une roquette qui arrive.', cost: 'Courte portée. Glisse sur l’acier.' },
  { id: 'AR06', name: 'Arc Orage', unlock: 'MI15', mass: 2, stock: 8, unit: 'DÉCHARGES', cooldown: 5, heat: 20, energy: 35, effect: 'Fige un drone, un véhicule ou une tourelle cinq secondes.', cost: 'Ne détruit rien. Très longue remise en charge.' },
  { id: 'AR07', name: 'Lance-fumée Écran', unlock: 'MI04', mass: 1, stock: 5, unit: 'POTS', cooldown: 1.5, heat: 3, effect: 'Un nuage de dix secondes. On ne vise plus à travers.', cost: 'Arrête aussi le projecteur Lumen.' },
  { id: 'AR08', name: 'Torpille de rive', unlock: 'MI05', mass: 3, stock: 4, unit: 'TORPILLES', cooldown: 3, heat: 14, effect: 'Court au ras du sol ou de l’eau et frappe bas.', cost: 'Ne monte pas. Son souffle n’épargne pas une digue.' },
  { id: 'AR09', name: 'Mortier Couronne', unlock: 'MI13', mass: 4, stock: 8, unit: 'BOMBES', cooldown: 2.4, heat: 15, effect: 'Passe par-dessus et tombe au point visé.', cost: 'Rien à courte distance. Le temps de vol laisse bouger.' },
  { id: 'AR10', name: 'Cisaille d’appui', unlock: 'MI14', mass: 1, stock: 24, unit: 'COUPES', cooldown: .9, heat: 5, effect: 'Coupe le métal au contact.', cost: 'À bout de bras. La lame s’use à chaque coup.' },
  { id: 'AR11', name: 'Longue-portée Estran', unlock: 'MI16', mass: 7, stock: 2, unit: 'OBUS LOURDS', cooldown: 8, heat: 45, charge: 2.5, stance: 'braced', effect: 'Raye un ouvrage de la carte.', cost: 'Ancrage, deux secondes et demie, puis tout ce qui est autour aussi.' },
  { id: 'AR12', name: 'Grenadier Dalle', unlock: 'MI03', mass: 2, stock: 14, unit: 'GRENADES', cooldown: .85, heat: 7, effect: 'Tir courbe qui rebondit une fois derrière un abri.', cost: 'Le rebond ne choisit pas.' },
  { id: 'AR13', name: 'Émetteur Sourde', unlock: 'MI12', mass: 2, stock: 6, unit: 'ÉMISSIONS', cooldown: 14, heat: 6, energy: 55, effect: 'Six secondes sans drones autour de vous.', cost: 'Tout le monde sait d’où vient le bruit.' },
  { id: 'AR14', name: 'Lance-harpon Ligne', unlock: 'MI07', mass: 3, stock: 6, unit: 'CÂBLES', cooldown: 3.5, heat: 6, effect: 'Accroche un véhicule, le tire et le retient quatre secondes.', cost: 'Le câble lâche si l’on s’éloigne.' },
  { id: 'AR15', name: 'Projecteur Lumen', unlock: 'MI10', mass: 3, stock: 240, unit: 'IMPULSIONS', cooldown: .1, heat: 2.4, energy: 1.5, effect: 'Chauffe une pièce tant que le trait la tient.', cost: 'Vide l’énergie de marche. La fumée l’arrête.' },
  { id: 'AR16', name: 'Bouclier mobile Voûte', unlock: 'MI06', mass: 4, stock: 3, unit: 'PLAQUES', cooldown: 2, heat: 2, stance: 'planted', effect: 'Plante une plaque devant vous. Elle arrête les tirs.', cost: 'Les vôtres aussi. Une seule debout à la fois.' },
  { id: 'AR17', name: 'Sonde Défriche', unlock: 'MI24', mass: 2, stock: 6, unit: 'SONDES', cooldown: 1.4, heat: 3, effect: 'Fait sauter une mine déjà repérée, de loin.', cost: 'Ne trouve rien seule. Le bois ne lui répond pas.' },
  { id: 'AR18', name: 'Lance-câble Secours', unlock: 'MI28', mass: 2, stock: 5, unit: 'CÂBLES', cooldown: 2, heat: 2, stance: 'planted', grounds: '26', effect: 'Descend les gens d’un toit, deux fois plus vite que l’escalier.', cost: 'Clouée sur place tant que le câble est tendu. Jamais sous le feu.' },
]);
export const SLOTS = Object.freeze({ gun: 'Canon', feet: 'Pieds', hull: 'Coque', reactor: 'Réacteur', sensors: 'Capteurs', cockpit: 'Cockpit', payload: 'Charge utile' });
/** Another main gun on the chassis's own mount: every figure is a share of what that chassis fires, so a heavy walker stays a heavy walker. */
const gun = (id, name, unlock, mass, effect, cost, [damage, rate, heat, magazine], shot) => ({ id, slot: 'gun', name, unlock, mass, effect, cost, fit: w => {
  w.damage = Math.round(w.damage * damage * 10) / 10; w.fireRate = Math.round(w.fireRate * rate * 1000) / 1000; w.shotHeat = Math.round(w.shotHeat * heat * 100) / 100; w.ammo = Math.max(2, Math.round(w.ammo * magazine)); w.weapon = name; w.gun = { id, ...shot };
} });
export const MODULES = Object.freeze([
  gun('AR19', 'Rotative Moisson', 'MI03', 2, 'Deux fois et demie plus de coups, serrés comme une pluie.', 'Chaque coup pèse deux fois moins. Une plaque épaisse ne la sent pas.', [.46, .42, .45, 2.4], { kind: 'needle', speed: 1240, spread: .05 }),
  gun('AR20', 'Fusil lourd Sentence', 'MI06', 3, 'Une balle, une ligne : elle traverse tout ce qui s’y tient.', 'Quatre fois plus lent, un tiers du magasin. Un tir manqué se paie.', [3.3, 4, 3, .34], { kind: 'slug', speed: 2300, pierce: true, kick: 9 }),
  gun('AR21', 'Canon à dispersion Herse', 'MI09', 2, 'Sept éclats d’un coup. De près, rien ne reste debout.', 'Au-delà de cinquante mètres, plus rien. Et les éclats ne trient pas.', [.55, 2.8, 2.3, .5], { kind: 'pellet', speed: 1180, pellets: 7, fan: .055, life: .42, kick: 6 }),
  gun('AR22', 'Projecteur Fournaise', 'MI13', 3, 'Un jet de fonte en feu, continu, contre tout ce qui approche.', 'Portée très courte. Chauffe la machine autant que la cible.', [.85, .4, .5, 2.6], { kind: 'flame', speed: 760, life: .46, spread: .12, radius: 9 }),
  gun('AR23', 'Lance-braise Forge', 'MI18', 4, 'Une goutte de métal blanc, lente, qui éclate à l’arrivée.', 'On la voit venir. Son souffle n’épargne ni un mur ni un passant.', [3, 3, 2.6, .45], { kind: 'plasma', speed: 640, type: 'rocket', blast: 72, radius: 6, kick: 4 }),
  gun('AR24', 'Canon de veille Écho', 'MI12', 2, 'Obus à éclatement réglé : deux fois et demie plus dur pour ce qui vole.', 'Contre le sol, un tiers de moins que le canon d’origine.', [.68, 1.15, 1.05, .9], { kind: 'burst', speed: 1500, air: 3.6 }),
  { id: 'MD01', slot: 'feet', name: 'Semelles à peignes', unlock: 'MI01', mass: 1, effect: 'Moitié de la glisse en moins, partout.', cost: 'On les entend. Repéré de 10 % plus loin.', fit: w => { w.grip = .5; w.visible *= 1.1; } },
  { id: 'MD02', slot: 'feet', name: 'Patins d’estran', unlock: 'MI05', mass: 1, effect: 'La vase et l’eau portent la machine.', cost: 'Foulée plus lente de 14 %.', fit: w => { w.wading = true; w.stepTime *= 1.14; } },
  { id: 'MD03', slot: 'feet', name: 'Griffes isothermes', unlock: 'MI17', mass: 1, effect: 'Sur Sereis, la glace ne fait plus glisser.', cost: 'L’énergie revient 25 % moins vite.', fit: w => { w.iceGrip = true; w.recharge = .75; } },
  { id: 'MD04', slot: 'hull', name: 'Blindage en tuiles', unlock: 'MI02', mass: 3, effect: 'Les 150 premiers points de dégâts tombent avec les tuiles.', cost: 'Plus lent de 8 %. Reposées au hangar seulement.', fit: w => { w.tiles = 150; w.speed *= .92; } },
  { id: 'MD05', slot: 'hull', name: 'Revêtement diffusant', unlock: 'MI19', mass: 1, effect: 'Coque froide, repéré de 25 % moins loin.', cost: 'Refroidit 10 % moins. Brûle avec la moitié de la coque.', fit: w => { w.quiet = (w.quiet || 1) * .75; w.coating = true; w.cooling *= .9; } },
  { id: 'MD06', slot: 'reactor', name: 'Échangeur à ailettes', unlock: 'MI04', mass: 1, effect: 'Refroidit 30 % plus vite sur Nacre et Sereis, 15 % ailleurs.', cost: 'S’encrasse : 10 % de moins sur Vesper et Kharon. Repéré de 10 % plus loin.', fit: (w, planetId) => { w.cooling *= ['PL02', 'PL05'].includes(planetId) ? 1.3 : ['PL01', 'PL04'].includes(planetId) ? .9 : 1.15; w.visible *= 1.1; } },
  { id: 'MD07', slot: 'reactor', name: 'Circuit fermé', unlock: 'MI11', mass: 2, effect: 'La chaleur du lieu entre deux fois moins.', cost: 'Le fluide prend la place d’un quart du magasin.', fit: w => { w.sealed = .5; w.ammo = Math.max(1, Math.round(w.ammo * .75)); } },
  { id: 'MD08', slot: 'reactor', name: 'Condensateur d’urgence', unlock: 'MI08', mass: 1, effect: 'Avale une surchauffe, puis se recharge en une minute.', cost: 'Refroidit 6 % moins.', fit: w => { w.pulse = 60; w.cooling *= .94; } },
  { id: 'MD09', slot: 'sensors', name: 'Microphone de sol', unlock: 'MI21', mass: 1, effect: 'À l’arrêt, situe ce qui bouge hors de l’image.', cost: 'Sourd dès que l’on marche ou tire.', fit: w => { w.listening = 2600; } },
  { id: 'MD11', slot: 'sensors', name: 'Mât optique', unlock: 'MI20', mass: 1, effect: 'La vue porte plus loin devant.', cost: 'Il dépasse. Repéré de 12 % plus loin.', fit: w => { w.mast = 170; w.visible *= 1.12; } },
  { id: 'MD10', slot: 'sensors', name: 'Archiveur scellé', unlock: 'MI23', mass: 1, grounds: '27', effect: 'Une copie à bord ne craint plus les chocs.', cost: 'Sous un tiers de coque, il brûle avec tout ce qu’il garde.', fit: w => { w.archive = true; } },
  { id: 'MD12', slot: 'cockpit', name: 'Traducteur de terrain', unlock: 'MI11', mass: 1, effect: 'Lit les pierres kheltes et dit à quel point il en est sûr.', cost: 'Un doute reste un doute. Il ne lit personne.', fit: w => { w.reader = true; } },
  { id: 'MD13', slot: 'payload', name: 'Nacelle sanitaire', unlock: 'MI07', mass: 2, grounds: '26', effect: 'Quatre blessés couchés, à l’abri de la coque.', cost: 'Deux magasins de réserve en moins. Embarque au calme seulement.', fit: w => { w.nacelle = true; w.racks = 6; } },
  { id: 'MD14', slot: 'payload', name: 'Treuil double', unlock: 'MI05', mass: 3, effect: 'Poutres, étais, épaves : deux fois et demie plus vite.', cost: 'Tire autant sur vous. Sans ancrage, il lâche.', fit: w => { w.winch = true; } },
  { id: 'MD15', slot: 'payload', name: 'Recycleur de pièces', unlock: 'MI25', mass: 2, effect: 'Une épave de véhicule rend un kit de radiateur, une tourelle un magasin.', cost: 'Cinq secondes immobile, contre l’épave, sans personne qui tire.', fit: w => { w.salvage = true; } },
  { id: 'MD16', slot: 'payload', name: 'Poste relais', unlock: 'MI24', mass: 1, grounds: '27', effect: 'Envoie chaque copie en quatre secondes.', cost: 'Émet sans arrêt. Repéré de 30 % plus loin, et on vient voir.', fit: w => { w.beacon = true; w.visible *= 1.3; } },
]);

/** Mass a chassis can carry before it stops being that chassis. */
export const carryLimit = walker => walker.weight < 30 ? 5 : walker.weight < 60 ? 7 : walker.weight < 100 ? 9 : 12;
export const armOf = id => ARMS.find(item => item.id === id) || null;
export const moduleOf = id => MODULES.find(item => item.id === id) || null;
export const massOf = kit => (armOf(kit.arm)?.mass || 0) + kit.modules.reduce((n, id) => n + (moduleOf(id)?.mass || 0), 0);
export const emptyKit = () => ({ arm: null, modules: [] });
export const kitIsEmpty = kit => !kit || !kit.arm && !kit.modules?.length;
/** Canonical form: known parts, one per slot, in catalogue order. Null when the request is not a kit at all. */
export function readKit(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.modules)) return emptyKit();
  const slots = new Set(), modules = MODULES.filter(item => value.modules.includes(item.id) && !slots.has(item.slot) && slots.add(item.slot)).map(item => item.id);
  return { arm: armOf(value.arm)?.id || null, modules };
}
/** Why a kit cannot leave the workshop, or an empty string. `open(id)` says whether the report of a part is filed. */
export function kitRefusal(walker, kit, open = () => true) {
  const parts = [armOf(kit.arm), ...kit.modules.map(moduleOf)].filter(Boolean), closed = parts.find(item => !open(item.unlock));
  if (closed) return `${closed.name} : pas encore à bord. Attend le rapport ${closed.unlock}.`;
  const mass = massOf(kit), limit = carryLimit(walker);
  return mass > limit ? `${mass} points de masse pour ${limit}. ${walker.name} ne les porte pas.` : '';
}
/** The same chassis with its parts mounted: every rule keeps reading one walker. */
export function fitWalker(walker, kit, planetId) {
  if (kitIsEmpty(kit)) return walker;
  const fitted = { ...walker, visible: 1, weight: walker.weight + massOf(kit) }, arm = armOf(kit.arm);
  for (const id of kit.modules) moduleOf(id).fit(fitted, planetId);
  if (arm) { fitted.secondary = arm.name; fitted.rockets = arm.stock; }
  for (const key of ['cooling', 'speed', 'stepTime', 'quiet', 'visible']) if (key in fitted && fitted[key] !== undefined) fitted[key] = Math.round(fitted[key] * 1e4) / 1e4;
  return fitted;
}
export const newLoadout = (kit, walker) => ({ arm: kit.arm, modules: [...kit.modules], charge: 0, held: false, refusedAt: null, tiles: walker.tiles || 0, pulseAt: 0, jamUntil: 0, stillSince: 0, clouds: [], plate: null, holds: [], flash: null, ...(walker.salvage && { salvaged: [] }) });
