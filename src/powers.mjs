/**
 * The twelve powers and the eight worlds as the crew knows them. Every line is read from a filed report;
 * nothing is stored, and a standing never comes from a hidden score.
 */
import { CAMPAIGN_MISSIONS } from './content.mjs';
import { CONTRACTS } from './contracts.mjs';
import { missionDate } from './calendar.mjs';
import { missionSeason, SEASONS } from './voyage.mjs';
import { dossierOf } from './sorties/endings.mjs';

const seal = [
  new URL('../assets/production/emblemes-factions/fa01.svg', import.meta.url).href, new URL('../assets/production/emblemes-factions/fa02.svg', import.meta.url).href,
  new URL('../assets/production/emblemes-factions/fa03.svg', import.meta.url).href, new URL('../assets/production/emblemes-factions/fa04.svg', import.meta.url).href,
  new URL('../assets/production/emblemes-factions/fa05.svg', import.meta.url).href, new URL('../assets/production/emblemes-factions/fa06.svg', import.meta.url).href,
  new URL('../assets/production/emblemes-factions/fa07.svg', import.meta.url).href, new URL('../assets/production/emblemes-factions/fa08.svg', import.meta.url).href,
  new URL('../assets/production/emblemes-factions/fa09.svg', import.meta.url).href, new URL('../assets/production/emblemes-factions/fa10.svg', import.meta.url).href,
  new URL('../assets/production/emblemes-factions/fa11.svg', import.meta.url).href, new URL('../assets/production/emblemes-factions/fa12.svg', import.meta.url).href,
];
const WITH = ['with', 'À vos côtés'], OPEN = ['open', 'Vous parle'], WARY = ['wary', 'Se méfie'], AGAINST = ['against', 'Vous cherche'], ORDERS = ['orders', 'Vous commande'], UNMET = ['unmet', 'Aucun contact'], AVOID = ['wary', 'Vous évite'], SHUT = ['against', 'Vous ferme les jardins'];
const list = (items, none) => items.length ? items.join(', ') : none, some = (n, one, many) => `${n} ${n > 1 ? many : one}`, loss = (n, one, many) => n ? some(n, one, many) : `aucune ${one}`;

/** id, first report (null: on the pilot's first map), name, kind, text, standing(completed), what it changes, marks. */
const POWERS = [
  ['FA01', null, 'Empire d’Orthe', 'Puissance impériale', 'Il tient les routes, les rations et les registres de huit mondes. Des soldats y protègent vraiment des gens. C’est ce qui rend le reste possible.',
    c => c.MI16?.defected ? AGAINST : ORDERS, c => c.MI16?.defected ? 'Ses dépôts sont fermés. Les pièces se cherchent ou s’achètent plus cher.' : 'Ses dépôts vous servent aussitôt.', [
    ['MI03', r => r.militaryRelayDisabled ? 'Le relais militaire de Vesper est muet.' : 'Le relais militaire de Vesper émet toujours.'],
    ['MI16', r => r.columnCopied ? `La liste de la colonne est copiée : ${r.columnTotal} noms.` : 'La liste de la colonne n’a pas été copiée.'],
    ['MI24', r => r.commissarStopped ? 'Le commissaire de l’émetteur a été arrêté.' : 'Le commissaire de l’émetteur est reparti libre.'],
    ['MI30', r => ({ copied: 'Le Mur des charges est copié.', destroyed: 'Le Mur des charges est détruit, et les droits avec lui.', partial: 'Le Mur des charges est entamé.' })[r.wall] ?? 'Le Mur des charges est intact.']]],
  ['FA02', null, 'Consortium Orison', 'Pouvoir industriel', 'Il vend les filtres, puis la dette des filtres. Ses mécaniciens de terrain ne savent pas toujours où vont leurs pièces.',
    c => c.MI10?.pt02Acquired || c.MI13?.pt03Acquired ? AGAINST : c.MI04 ? WARY : UNMET, null, [
    ['MI04', r => r.logRecovered ? 'Vous avez son journal d’entretien.' : 'Son journal d’entretien a brûlé.'],
    ['MI10', r => r.orisonRecordCopied ? `Registre des cuves copié. ${some(r.tanksSecured, 'cuve isolée', 'cuves isolées')}, ${loss(r.tanksDestroyed, 'détruite', 'détruites')}.` : 'Le registre des cuves n’a pas été copié.'],
    ['MI13', r => r.pt03Acquired ? 'Deux jeux de marquages sur les mêmes pièces : vous les avez.' : 'Les pièces de la fonderie sont restées sans preuve.']]],
  ['FA03', null, 'Ligue des Rives', 'Résistance des communes', 'Des quais, des mécaniciens, des gens qui ne sont d’accord sur rien d’autre que les pompes. Une aile veut rallier les soldats. L’autre veut les voir payer.',
    c => c.MI23?.pact === 'signed' ? WITH : c.MI23 || c.MI17 || c.MI06?.residentsLost === 0 ? OPEN : c.MI06 ? WARY : UNMET, null, [
    ['MI06', r => r.residentsLost ? `${some(r.residentsLost, 'personne morte', 'personnes mortes')} derrière la digue.` : 'Personne n’est mort derrière la digue.'],
    ['MI08', r => `${some(r.peopleArrived, 'personne arrivée', 'personnes arrivées')} au refuge, ${loss(r.peopleLost, 'perdue', 'perdues')}.`],
    ['MI17', r => `${some(r.sheltered.length, 'réfugié', 'réfugiés')} à l’abri sur la banquise.`],
    ['MI23', r => r.leagueAlive ? r.bombExploded ? 'Sa déléguée est vivante. La bombe de sa propre cellule a sauté.' : 'Sa déléguée est vivante.' : 'Sa déléguée est morte à la table.']]],
  ['FA04', null, 'Flotte des Brisants', 'Pirates et passeurs', 'Des équipages chassés des routes. L’un sort des gens du blocus, le suivant les vend. On ne le sait qu’en montant à bord.',
    c => c.MI08?.vannContacted ? OPEN : c.MI05?.smugglerVerified ? OPEN : c.MI05 ? WARY : UNMET, null, [
    ['MI05', r => `${some(r.refugeesPassed, 'passager débarqué', 'passagers débarqués')} sur ${r.refugeesTotal}. ${r.traffickingVerified ? 'Un des siens vendait la liste.' : 'La liste vendue n’a pas été retrouvée.'}`],
    ['MI08', r => r.vannContacted ? `Vann Ostre a guidé le départ. ${some(r.boatsArrived, 'bateau arrivé', 'bateaux arrivés')}.` : 'Vann Ostre n’a pas été rappelé.']]],
  ['FA05', null, 'Accords Khelt', 'Cités souveraines', 'Des cités liées par des traités, pas par un chef. Elles ne pensent pas la même chose des humains, ni de la guerre.',
    c => c.MI23?.pact === 'signed' ? WITH : c.MI23 ? WARY : c.MI11?.alliancePossible || c.MI21?.diplomacyOpen ? OPEN : c.MI11 ? WARY : UNMET, c => dossierOf(c).alliances.includes('ilex') ? 'Vous pouvez leur confier des personnes et des pièces à Ilex.' : null, [
    ['MI11', r => !r.lethAlive ? 'Leth est morte sur le site.' : r.testimonyRecorded ? 'Leth a parlé, avec son accord.' : 'Leth est vivante et n’a rien confié.'],
    ['MI21', r => r.declared ? 'La plaque a été déclarée à l’entrée.' : 'La plaque n’a pas été déclarée. On l’a vue quand même.'],
    ['MI23', r => r.pact === 'signed' ? 'Le pacte est signé.' : 'Il n’y a pas de pacte.']]],
  ['FA06', null, 'Gardiens du Sillon', 'Coopératives de Méridien', 'Ils tiennent les portes des canaux. Ils ont si peur de la famine qu’ils ont signé des ordres qui l’envoyaient ailleurs.',
    c => c.MI27?.accordKept ? WITH : c.MI27 ? WARY : c.MI25?.figuresPosted ? OPEN : c.MI25 ? WARY : UNMET, c => dossierOf(c).alliances.includes('meridien') ? 'Vous pouvez leur confier des personnes et des pièces à Méridien.' : null, [
    ['MI25', r => `Ont mangé : ${list(r.fed, 'personne')}. ${r.hungry.length ? `Attendent : ${r.hungry.join(', ')}.` : 'Aucun secteur n’attend.'}`],
    ['MI26', r => r.dry ? 'Les canaux sont à sec.' : `L’eau est à ${Math.round(r.water)} %.`],
    ['MI27', r => r.accordKept ? `${some(r.garrisonOut, 'soldat sorti', 'soldats sortis')} vivant${r.garrisonOut > 1 ? 's' : ''}. L’accord est tenu.` : 'L’accord avec la garnison n’a pas tenu.'],
    ['MI28', r => `Servis : ${list(r.sectorsFed, 'aucun secteur')}. ${r.sectorsWithout.length ? `Sans rien : ${r.sectorsWithout.join(', ')}.` : ''}`.trim()]]],
  ['FA07', 'MI24', 'Directoire de la Continuité', 'Section réservée du commandement', 'Pas d’insigne, pas d’adresse. Il signe par délégation, et garde les techniciens qui pourraient dire quoi.',
    () => AGAINST, null, [
    ['MI24', r => r.sent > 0 ? `Il a lu votre émission. ${Math.round(r.sent)} % sont passés.` : 'Votre émission n’est pas sortie. Il l’a su.'],
    ['MI30', r => r.po03Acquired ? 'Vous avez une délégation signée de sa main.' : 'Ses délégations n’ont pas été sorties du Mur.'],
    ['MI32', r => r.ordersErased ? 'Ses ordres ont été effacés avant la copie.' : 'Ses ordres existent encore, ailleurs que chez lui.']]],
  ['FA08', null, 'Compagnies de secours libres', 'Secours civils', 'Des ambulances, des grues, des balises que tout le monde promet de respecter. Elles refusent les escortes armées, et les demandent tout bas.',
    c => c.MI07?.vehicleSeized ? AVOID : c.MI07?.patientsLost === 0 ? WITH : c.MI07 ? WARY : UNMET, null, [
    ['MI07', r => `${r.patientsArrived} patients arrivés sur ${r.patientsTotal}. ${r.vehicleSeized ? 'L’ambulance a été saisie.' : r.vehicleDestroyed ? 'L’ambulance est détruite.' : 'L’ambulance roule.'}`]]],
  ['FA09', null, 'Cohorte des Serments', 'Équipages vétérans', 'Les meilleures machines et les premières rations. Chaque pilote sait ce que sa défection coûterait à son équipage.',
    c => c.MI31 ? c.MI31.cohort === 'stood-down' ? OPEN : AGAINST : c.MI16?.defected ? AGAINST : UNMET, null, [
    ['MI16', r => r.cohortTriggered ? r.cohortNeutralized ? 'Elle a barré la rampe. Elle ne la barre plus.' : 'Elle a barré la rampe et la tient.' : 'Elle n’a pas eu à intervenir.'],
    ['MI20', r => ({ passage: 'Edda Renn vous a laissé passer.' })[r.edda] ?? 'Edda Renn ne vous a pas laissé passer.'],
    ['MI31', r => ({ 'stood-down': 'Elle est restée l’arme au pied devant le corridor.', beaten: 'Elle s’est repliée.' })[r.cohort] ?? 'Elle tient toujours la place.']]],
  ['FA10', 'MI16', 'Bureau des Recomptes', 'Réseau de greffiers', 'Des gens de guichet qui corrigent une fiche à la fois. Chaque nom sauvé en pousse un autre sur la liste. Ils tiennent aussi ce compte-là.',
    c => c.MI30?.witnessesLost === 0 && c.MI30.wall !== 'destroyed' ? WITH : c.MI16.helaAgreed ? OPEN : WARY, null, [
    ['MI16', r => r.helaAgreed ? 'Hela a accepté de classer trois clauses.' : 'Hela n’a rien classé pour vous.'],
    ['MI26', r => r.certified ? 'Les contrats de l’eau portent un visa régulier.' : 'Les contrats de l’eau n’ont pas de visa.'],
    ['MI30', r => `${some(r.witnessesOut.length, 'groupe d’agents sorti', 'groupes d’agents sortis')}, ${loss(r.witnessesLost, 'personne morte', 'personnes mortes')}.`]]],
  ['FA11', 'MI17', 'Veilleurs de Sereis', 'Observatoires neutres', 'Ils mesurent depuis avant l’Empire et ne vendent rien. Ils n’évacuent pas sans leurs cahiers.',
    c => c.MI18 ? !c.MI18.oveAlive ? WARY : c.MI18.notebooksKept ? WITH : WARY : OPEN, c => dossierOf(c).services.sereis ? 'Vous pouvez leur confier des personnes et des pièces à Sereis.' : null, [
    ['MI17', r => r.registerRead ? 'Registre de la station voisine lu : la signature précède la tempête.' : 'Le registre de la station voisine n’a pas été lu.'],
    ['MI18', r => `${r.oveAlive ? 'Ove Sarn est vivant.' : 'Ove Sarn est mort.'} ${r.notebooksKept ? 'Ses cahiers papier sont à l’abri.' : 'Ses cahiers papier sont restés au refuge.'}`],
    ['MI18', r => r.published ? 'Les dates sont publiées.' : 'Les dates ne sont pas publiées.']]],
  ['FA12', 'MI21', 'Tisserands d’Ilex', 'Gardiens de mémoire', 'Aucune armée. Un droit d’accès, qu’ils peuvent reprendre. Toute copie est une dette, et ils savent compter.',
    c => c.MI22 ? c.MI22.copiesWithoutConsent > 0 ? SHUT : c.MI22.restitutionSigned ? WITH : WARY : c.MI21.gardensLost ? WARY : OPEN, null, [
    ['MI21', r => r.gardensLost ? `${some(r.gardensLost, 'jardin brisé', 'jardins brisés')} à l’approche.` : 'Aucun jardin brisé à l’approche.'],
    ['MI22', r => `Debout : ${list(r.gardensStanding, 'aucun jardin')}.`],
    ['MI22', r => r.copiesWithoutConsent ? `${some(r.copiesWithoutConsent, 'copie prise', 'copies prises')} sans accord.` : r.restitutionSigned ? 'La restitution est signée.' : 'Rien n’est promis par écrit.']]],
];
/** Whose contract it was, when the person asking speaks for one of them. */
const ASKED = { 'Bureau des Poids et des Conduites': 'FA01', 'Institut de la Mémoire Matérielle': 'FA01', 'Vann Ostre': 'FA04', 'Leth': 'FA05', 'Hadr des Éclats': 'FA05', 'Coopérative du Sillon': 'FA06', 'Jo Aster': 'FA06', 'Directoire de la Continuité': 'FA07', 'Caravanes de secours': 'FA08', 'Compagnies de secours libres': 'FA08', 'Observatoire polaire': 'FA11' };
const filled = (campaign, power) => CONTRACTS.filter(c => campaign.contracts[c.id] && ASKED[c.requester] === power).map(c => ({ report: c.id, text: `Leur contrat est rempli : ${c.name}.` }));
const marksOf = (completed, marks) => marks.filter(([id]) => completed[id]).map(([report, say]) => ({ report, text: say(completed[report]) })).filter(mark => mark.text);
export const POWER_IDS = Object.freeze(POWERS.map(p => p[0]));
export function powersOf(campaign) {
  const { completed } = campaign;
  return POWERS.map(([id, after, name, kind, text, standing, effect, marks], i) => after && !completed[after] ? { id, closed: true } : { id, name, kind, text, emblem: seal[i], standing: standing(completed), effect: effect?.(completed) || '', marks: [...marksOf(completed, marks), ...filled(campaign, id)] });
}

const WORLDS = [
  ['PL01', 'Vesper', 'Cendre, mines et viaducs', 'Les filtres se paient à crédit et le registre se tient par rue. Une rue sans fiche n’a ni eau ni convoi.', [
    ['MI01', r => r.pipeIntact ? 'La conduite des Cales-Basses est intacte.' : 'La conduite des Cales-Basses a cédé.'],
    ['MI03', r => `${some(r.civilRelaysOnline, 'relais civil en service', 'relais civils en service')} sur deux. ${r.dispensaryIntact ? 'Le dispensaire est ouvert.' : 'Le dispensaire est détruit.'}`],
    ['MI04', r => r.coolantRestored ? 'Les turbines sont refroidies.' : 'Les turbines ne sont plus refroidies.']]],
  ['PL02', 'Nacre', 'Archipels, digues et marées', 'Les communes vivent derrière les pompes. Un enfant y est rattaché au rendement d’un adulte, pas à ses parents.', [
    ['MI06', r => `${r.pumpsOnline ? 'Les pompes tournent.' : 'Les pompes sont arrêtées.'} ${r.homesUninhabitable ? `${some(r.homesUninhabitable, 'maison noyée', 'maisons noyées')}.` : 'Aucune maison noyée.'}`],
    ['MI08', r => `${some(r.peopleLocal, 'personne restée', 'personnes restées')} à Aval, ${r.peopleArrived} ailleurs.`]]],
  ['PL03', 'Thyr', 'Racines, vergers, maisons suspendues', 'Humains et Khelt entretiennent le même sol. Le Bureau y a classé des chansons en matériel non autorisé.', [
    ['MI09', r => `${r.migratorsArrived} longues-dorses au verger sur ${r.migratorsTotal}. ${some(r.homesHabitable, 'maison habitable', 'maisons habitables')}.`],
    ['MI10', r => r.waterRestored ? r.villageHabitable ? 'L’eau est revenue et se boit.' : 'L’eau est revenue. On ne la boit pas.' : 'L’eau n’est pas revenue.'],
    ['MI11', r => `${some(r.nestsIntact, 'nid intact', 'nids intacts')} sur ${r.nestsTotal}.`]]],
  ['PL04', 'Kharon', 'Caldeiras, fonderies, scories', 'On y coule les pièces qui feront céder les terraformes. Les ouvriers non déclarés arrivent par wagon fermé.', [
    ['MI14', r => `${r.workersAlive} ouvriers vivants sur ${r.workersTotal}. ${r.coolerDestroyed ? 'Le froid est perdu.' : r.coolerRepaired ? 'Le froid tient.' : 'Le froid n’est pas réparé.'}`],
    ['MI15', r => `${some(r.peopleSafe + r.peopleAboard, 'personne sortie', 'personnes sorties')} de la station Neuf, ${loss(r.peopleLost, 'morte', 'mortes')}.`],
    ['MI16', r => `${some(r.leftOnQuay.length, 'nom resté', 'noms restés')} sur le quai.`]]],
  ['PL05', 'Sereis', 'Banquise, sel et antennes', 'On y note la température depuis avant l’Empire. Le dégel a ouvert une fosse que les cartes appellent un aléa.', [
    ['MI18', r => r.pitRead ? `La coupe de dégel est lue : ${some(r.tagsFound, 'plaquette', 'plaquettes')}.` : 'La coupe de dégel n’a pas été lue.'],
    ['MI19', r => `${some(r.evacuated, 'personne partie', 'personnes parties')} par la barge, ${r.leftBehind} restée${r.leftBehind > 1 ? 's' : ''} au portillon.`],
    ['MI20', r => r.stationCollapsed ? 'La station s’est effondrée.' : r.chamber === 'opened' ? 'La chambre de la station est ouverte.' : 'La chambre de la station est close.']]],
  ['PL06', 'Ilex', 'Silice et jardins d’ondes', 'Les murs sont accordés. Un pas lourd les fausse, et ce qu’ils savaient avec.', [
    ['MI21', r => `${some(r.gardensAlive, 'jardin', 'jardins')} debout sur le chemin.`],
    ['MI22', r => r.memoriesLost.length ? `Perdu : ${r.memoriesLost.join(', ')}.` : 'Aucune mémoire perdue.'],
    ['MI24', r => r.relaysAlive ? `${some(r.relaysAlive, 'relais émet', 'relais émettent')} encore.` : 'Plus aucun relais n’émet.']]],
  ['PL07', 'Méridien', 'Plaines, canaux et silos', 'Le grenier des autres. Une ration y suit un rendement, et une sécheresse y devient une créance.', [
    ['MI25', r => `Le silo est à ${Math.round(r.siloPercent)} %.`],
    ['MI26', r => `${some(r.pumpsCivil, 'pompe', 'pompes')} aux mains des communes. ${r.dry ? 'Les canaux sont à sec.' : 'Il y a de l’eau.'}`],
    ['MI28', r => r.wagonsLost ? `${some(r.wagonsLost, 'wagon perdu', 'wagons perdus')} au triage.` : 'Aucun wagon perdu au triage.']]],
  ['PL08', 'Orthe', 'Terrasses, guichets et stations', 'Derrière les façades, des bureaux. Les stations de continuité ont une adresse, des horaires et un rendement affiché.', [
    ['MI29', r => r.workersJoined ? 'Les ateliers du bas ont ouvert le monte-charge.' : 'Les ateliers du bas n’ont pas bougé.'],
    ['MI31', r => `${some(r.peopleThrough, 'personne passée', 'personnes passées')} par le corridor, ${loss(r.peopleDead, 'morte', 'mortes')}. ${r.districtsSealed ? 'Les quartiers sont scellés.' : 'Les quartiers sont ouverts.'}`],
    ['MI32', r => `${some(r.evacuated, 'personne sortie', 'personnes sorties')}, ${r.left} restée${r.left > 1 ? 's' : ''}.`]]],
];
export function worldsOf(campaign) {
  const { completed } = campaign;
  return WORLDS.map(([id, name, biome, text, marks]) => {
    const missions = CAMPAIGN_MISSIONS.filter(m => m.planetId === id), filed = missions.filter(m => completed[m.id]), seasons = [...new Set(missions.map(m => missionSeason(m.id)).filter(Boolean))];
    return { id, name, biome, text, visits: filed.length, total: missions.length, last: filed.length ? missionDate(filed.at(-1).id) : '', season: filed.length && seasons.length ? SEASONS[seasons[0]].text : '', contracts: CONTRACTS.filter(c => c.planetId === id && campaign.contracts[c.id]).length, marks: marksOf(completed, marks) };
  });
}

const escape = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const lines = (marks, none) => marks.length ? `<ul class="power-marks">${marks.map(m => `<li><small>${m.report}</small> ${escape(m.text)}</li>`).join('')}</ul>` : `<p class="muted">${none}</p>`;
export function renderPowers(campaign) {
  return `<p class="muted">Ce que chacun pense de vous, d’après vos rapports.</p><div class="power-grid">${powersOf(campaign).filter((p, i, all) => !p.closed || all.findIndex(q => q.closed) === i).map(p => p.closed
    ? '<article class="power-card power-closed"><h3>Dossier non communiqué</h3><p>La carte remise au pilote a une section vide ici. Personne n’a su dire ce qu’elle couvrait.</p></article>'
    : `<article class="power-card"><header><img src="${p.emblem}" alt="" width="64" height="64" loading="lazy"><div><p class="eyebrow">${escape(p.kind)}</p><h3>${escape(p.name)}</h3><p class="standing standing-${p.standing[0]}">${escape(p.standing[1])}</p></div></header><p>${escape(p.text)}</p>${lines(p.marks, 'Aucun rapport ne les concerne encore.')}${p.effect ? `<p class="power-effect">${escape(p.effect)}</p>` : ''}</article>`).join('')}</div>`;
}
export function renderWorlds(campaign) {
  return `<p class="muted">Les huit mondes de la Ligne. Aucun vaisseau ne quitte le bassin.</p><div class="power-grid">${worldsOf(campaign).map(w => `<article class="power-card"><p class="eyebrow">${escape(w.biome)}</p><h3>${escape(w.name)}</h3><p>${escape(w.text)}</p>${lines(w.marks, w.visits ? 'Rien de changé à constater.' : 'Vous n’y êtes pas encore allé.')}${w.season ? `<p class="power-effect">${escape(w.season)}</p>` : ''}${w.visits ? `<small>${w.visits} mission${w.visits > 1 ? 's' : ''} sur ${w.total}${w.contracts ? `, ${w.contracts} contrat${w.contracts > 1 ? 's' : ''}` : ''}. Dernier passage : ${escape(w.last)}.</small>` : ''}</article>`).join('')}</div>`;
}
