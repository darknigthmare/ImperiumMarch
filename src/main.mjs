import { decimal, percent } from './locale.mjs';
import { groundsBriefing, groundsReceipt, groundsStats } from './mission-grounds.mjs';
import { readKit, kitRefusal, fitWalker } from './equipment.mjs';
import { EQUIPMENT_TABS, renderEquipment, renderLiveries, withPart, secondaryLabel, kitStatus } from './equipment-ui.mjs';
import { magazineGauge } from './combat-traces.mjs';
import { CONTRACTS } from './contracts.mjs';
import { WALKERS, PLAYABLE_WALKERS, MISSIONS, CAMPAIGN_MISSIONS, DIFFICULTIES, VOICE_TRANSLATION_PAIRS } from './content.mjs';
import { createGame, updateGame, commandGame, listenGround } from './simulation.mjs';
import { Renderer } from './renderer.mjs';
import { livingRouteSummary } from './thyr-renderer.mjs';
import { chemicalSummary, chemicalTankRole } from './chemical-renderer.mjs';
import { voiceSummary } from './voice-renderer.mjs';
import { relaySummary } from './relay-renderer.mjs';
import { RELAY_COMMAND_EXCERPT } from './relay-simulation.mjs';
import { foundrySummary } from './foundry-renderer.mjs';
import { workshopSummary } from './workshop-renderer.mjs';
import { SORTIE_IDS } from './sorties/index.mjs';
import { CROSSED, LOST, namesOf } from './sorties/kit.mjs';
import { factsOf, renderFacts } from './facts.mjs';
import { TitleScene } from './title-scene.mjs';
import { BasinMap, MAP, basinState, worldDates } from './basin-map.mjs';
import { CODEX_GROUPS, FACES, renderCodex } from './codex.mjs';
import { moodOf, speakerOf } from './radio-voice.mjs';
import { renderPowers, renderWorlds } from './powers.mjs';
import { missionDate, missionTransit } from './calendar.mjs';
import { sortieRules, sortieSummary, sortieCapacity, sortieSlots, seatsAsked, REFUSALS } from './sorties/engine.mjs';
import { paintedSpriteStatus } from './painted-sprites.mjs';
import { paintedCombatStatus } from './painted-combat.mjs';
import { paintedHangarStatus } from './painted-hangar.mjs';
import { paintedFieldPropsStatus } from './painted-field-props.mjs';
import { paintedFoundrySteamStatus } from './painted-foundry-steam.mjs';
import { paintedProjectilesStatus } from './painted-projectiles.mjs';
import { loadPaintedChassis, paintedWalkerStatus, drawLiverySample } from './painted-walkers.mjs';
import { LIVERIES, liveryFor, readLiveries, wearLivery } from './liveries.mjs';
import { paintedThyrStatus } from './painted-thyr.mjs';
import { paintedCerbereStatus } from './painted-cerbere.mjs';
import { paintedTransportStatus } from './painted-transport.mjs';
import { paintedRelayStatus } from './painted-relay.mjs';
import { paintedNacreStatus } from './painted-nacre.mjs';
import { paintedChemicalStatus } from './painted-chemical.mjs';
import { paintedVoiceStatus } from './painted-voice.mjs';
import { paintedNacreSiteAssetSnapshot } from './painted-nacre-sites.mjs';
import { paintedVesperStatus } from './painted-vesper.mjs';
import { paintedRouteStatus } from './painted-route.mjs';
import { paintedFoundrySitesStatus } from './painted-foundry-sites.mjs';
import { paintedWorldStatus } from './painted-worlds.mjs';
import { paintedNacrePeopleStatus } from './painted-nacre-people.mjs';
import { paintedNacreCivilianStatus } from './painted-nacre-civilians.mjs';
import { paintedNacreSceneryStatus } from './painted-nacre-scenery.mjs';
import { paintedThyrSceneryStatus } from './painted-thyr-scenery.mjs';
import { paintedKharonSceneryStatus } from './painted-kharon-scenery.mjs';
import { paintedParticlesStatus } from './painted-particles.mjs';
import { paintedParticleImpactsStatus } from './painted-particle-impacts.mjs';
import { paintedVesperIndustryStatus } from './painted-vesper-industry.mjs';
import { paintedWalkerFxStatus } from './painted-walker-fx.mjs';
import { paintedVesperSceneryStatus } from './painted-vesper-scenery.mjs';
import { soundCaption } from './audio.mjs';
import { SoundStage } from './soundscape.mjs';
import { GraphicsGovernor, ResolutionGovernor, GRAPHICS_SETTINGS } from './atmosphere-model.mjs';
import { streamCore, streamPlanet, streamEverything, streamingStatus } from './streaming.mjs';
import { CONTROL_ACTIONS, normalizeBindings, bindingLabel, remapBinding, keyboardActions, GamepadInput, defaultBindings, formatControlText, Latch, LATCH_MODES, PACES } from './controls.mjs';
import { EXERCISES } from './exercises.mjs';
import { createScenePlayer } from './sequence-ui.mjs';
import { SCENE_MISSIONS, lossScene, scoutCamera, sequenceFor } from './sequence.mjs';
import { renderExerciseCards, renderAdversarySheet, exerciseStats, exerciseSummary, trimStatus, machineLine } from './exercise-ui.mjs';
import { openVoyage, contractStanding, buyStore, salvage, takeAdvance, settleDebt, entrust } from './voyage.mjs';
import { renderRoad, roadBriefing } from './voyage-ui.mjs';
import { renderContracts } from './contract-ui.mjs';
import { chassisOpen, beginContract, finishContract, createCampaign, readCampaign, writeCampaign, beginCampaignMission, checkpointCampaign, restoreCampaignGame, finishCampaignMission, serviceCampaignWalker, patchCampaignWalker, repairCampaignPipe, campaignRepairCost, serializeCampaign, parseCampaign, nextCampaignMissionId } from './campaign.mjs';
import { renderArenaView, illustrationLot } from './arena-ui.mjs';
import { renderWalkerCorps } from './walker-corps-ui.mjs';
import { corpsChassis } from './walker-corps.mjs';

const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const defaults = { difficulty: 'normal', assist: true, shake: true, motion: matchMedia('(prefers-reduced-motion: reduce)').matches, contrast: false, softFlash: false, soundText: false, latch: 'hold', pace: 'full', hints: 'auto', sharp: 'auto', volume: 55, music: 80, graphics: 'auto', walkerId: 'WK01', missionId: 'op01' };
function load(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v && typeof v === 'object' && !Array.isArray(v) ? v : fallback; } catch { return fallback; } }
const saved = load('imperium.settings.v1', {});
const settings = { ...defaults, bindings: normalizeBindings(saved.bindings) };
for (const key of ['assist', 'shake', 'motion', 'contrast', 'softFlash', 'soundText']) if (typeof saved[key] === 'boolean') settings[key] = saved[key];
if (Object.hasOwn(DIFFICULTIES, saved.difficulty)) settings.difficulty = saved.difficulty;
if (LATCH_MODES.includes(saved.latch)) settings.latch = saved.latch;
if (Object.hasOwn(PACES, saved.pace)) settings.pace = saved.pace;
if (['auto', 'always'].includes(saved.hints)) settings.hints = saved.hints;
if (['auto', 'full'].includes(saved.sharp)) settings.sharp = saved.sharp;
if (GRAPHICS_SETTINGS.includes(saved.graphics)) settings.graphics = saved.graphics;
for (const key of ['volume', 'music']) if (Number.isFinite(saved[key])) settings[key] = clamp(saved[key], 0, 100);
if (PLAYABLE_WALKERS.some(w => w.id === saved.walkerId)) settings.walkerId = saved.walkerId;
const SIMULATIONS = [...MISSIONS, ...EXERCISES];
if (SIMULATIONS.some(m => m.id === saved.missionId)) settings.missionId = saved.missionId;
settings.kits = Object.fromEntries(PLAYABLE_WALKERS.filter(w => saved.kits?.[w.id]).map(w => [w.id, readKit(saved.kits[w.id])]));
settings.liveries = readLiveries(saved.liveries, PLAYABLE_WALKERS.map(w => w.id));
const records = load('imperium.records.v1', {});
let storageAvailable = true;
function persist(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { storageAvailable = false; $('local-status').textContent = 'PRÉFÉRENCES POUR CETTE SESSION'; } }
function saveSettings() { persist('imperium.settings.v1', settings); }
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const audio = new SoundStage();
const renderer = new Renderer($('game-canvas'));
const hangarRenderer = new Renderer($('hangar-canvas'));
// The observation hook keeps every atlas so its suites can compare all lots at once.
const observed = new URLSearchParams(location.search).get('test') === '1';
streamCore();
let game = null, view = 'campaign', archive = 'doctrine', shelf = 'people', inGame = false, paused = false, lastTime = 0, hudTick = 0, lastEventId = 0, radioUntil = 0, resultRecorded = false, radioQueue = [];
let campaignStorage;
try { campaignStorage = window.localStorage; } catch { campaignStorage = null; }
const loadedCampaign = readCampaign(campaignStorage);
let campaign = openVoyage(loadedCampaign.campaign), campaignBlocked = loadedCampaign.blocked === true, campaignWarning = loadedCampaign.warning || '';
let selectedCampaignId = nextCampaignMissionId(campaign) || CAMPAIGN_MISSIONS.at(-1).id, pendingCampaignId = selectedCampaignId;
if (observed) streamEverything(); else streamPlanet(CAMPAIGN_MISSIONS.find(m => m.id === pendingCampaignId).planetId);
let activeMode = 'operations', pendingMode = 'operations', campaignReplay = false, pendingReplay = false, lastCampaignSaveAt = -1, decisionCheckpointTaken = false, pendingImport = null;
const keys = new Set(), touch = {}, latch = new Latch();
const gamepad = new GamepadInput();
let padState = gamepad.sample([]), bindingCapture = null, aimMode = 'pointer';
const padAim = { x: 1, y: 0 };
const keyLabel = id => bindingLabel(settings.bindings[id]);
const controlsText = text => formatControlText(text, settings.bindings);
const pointer = { x: 1100, y: 570, clientX: 0, clientY: 0, visible: false, fire: false, secondary: false, touched: false };
const selectedWalker = () => PLAYABLE_WALKERS.find(w => w.id === settings.walkerId && chassisOpen(campaign, w.id)) || PLAYABLE_WALKERS[0];
const partOpen = id => Object.hasOwn(campaign.completed, id);
/** The kit kept for the chosen chassis, less anything a restarted campaign no longer has aboard. */
function selectedKit() {
  const kit = readKit(settings.kits[selectedWalker().id]);
  return kitRefusal(selectedWalker(), kit, partOpen) ? readKit(null) : kit;
}
const selectedLivery = id => liveryFor(settings.liveries, id, partOpen);
const selectedMission = () => SIMULATIONS.find(m => m.id === settings.missionId);
/** A defeat of these missions is kept in the dossier. */
const PERSISTENT_SORTIES = ['MI06', 'MI07', 'MI08', 'MI09', 'MI10', 'MI11', 'MI12', 'MI13', 'MI14', ...SORTIE_IDS];
const campaignOrders = {
  ...Object.fromEntries(SORTIE_IDS.map(id => [id, sortieRules(id).ui.order])),
  MI14: {
    status: 'L’atelier de Kharon a cessé ses expéditions. Holt exige la reprise.',
    description: 'Huit ouvriers occupent le passage. Ils refusent d’expédier un lot saboté, le refroidisseur est en panne et l’automate de sécurité reçoit un ordre de dégagement. Tess demande à voir les pièces.',
    task: 'Faire évacuer les appuis, neutraliser l’automate, réparer le froid et examiner le lot avant d’agir sur la commande.',
    caution: 'Attendez l’arrivée des ouvriers à la galerie. Une réponse à Holt ne répare pas le refroidisseur et ne remet pas la chaîne en route.',
  },
  MI12: {
    status: 'Holt ordonne la purge de trois relais de commande avant le départ de Thyr.',
    description: 'Le troisième relais conserve des ordres industriels. Ilan demande à voir les pièces avant de croire les accusations. Le Prétoire garde le poste et ses composants peuvent être visés séparément.',
    task: 'Relever les trois relais, tenter la copie sous délai, puis accomplir les opérations choisies.',
    caution: 'La copie demande 24 secondes dans une fenêtre de 45 secondes. Un refus ouvert aura des conséquences sur le refuge impérial.',
  },
  MI13: {
    status: 'Kharon. Deux caisses de pièces doivent traverser le secteur des hauts fourneaux.',
    description: 'Les circuits chauffent les tabliers sous les pieds du marcheur et les roues du porteur. Tess veut comparer les marquages au bordereau. Des forces privées surveillent cette route industrielle.',
    task: 'Refroidir les ponts, escorter le porteur, relever les sources et transférer les caisses à leur destination.',
    caution: 'Une décision ne déplace aucune caisse. Conservez les copies avant de risquer leurs originaux.',
  },
  MI11: {
    status: 'Un signal Khelt est classé en coordination hostile. Holt demande la capture de son émetteur.',
    description: 'La voix remonte par les racines de la vallée. Trois relevés à l’arrêt peuvent en retrouver l’origine. Une corniche longe un site de ponte ; au-delà, une traduction impériale ne dit pas la même chose que la source de Leth.',
    task: 'Écouter le sol, préserver la ponte, confronter les deux textes puis protéger un échange consenti.',
    caution: 'Leth peut refuser de témoigner. Une copie privée ne donne aucun droit de diffusion publique.',
  },
  MI10: {
    status: 'Une réserve chimique est attribuée aux rebelles. Holt demande sa destruction.',
    description: 'Trois cuves bordent les canaux des cultures. Une conduite fuit déjà. Tess demande de relever leurs marquages et de préserver un prélèvement avant de toucher au stock. Des forces privées surveillent le site.',
    task: 'Identifier les trois cuves, contenir la fuite, défendre le prélèvement puis accomplir le traitement choisi.',
    caution: 'Le collecteur permet d’isoler le rejet. Les canaux alimentent le village : leur contamination ne disparaît pas après une manœuvre.',
  },
  MI09: {
    status: 'Première affectation sur Thyr. Holt veut une route logistique dégagée à travers la vallée.',
    description: 'Les colonnes vivantes portent des habitats absents de la carte. Un troupeau attend devant la barrière du couloir militaire. Le poste des cultures peut vous indiquer une approche adaptée aux racines et à votre châssis.',
    task: 'Reconnaître les appuis, confronter les cartes, accomplir la route choisie puis escorter la logistique.',
    caution: 'Les longues-dorses fécondent les vergers. Les racines portent les habitats ; tirs, pas et projecteurs ont des effets distincts.',
  },
  MI01: {
    status: 'Ordre reçu. Préparez votre marcheur au hangar, puis rejoignez Sami.',
    description: 'Le poste des mineurs attend ses filtres depuis trois jours. Sami connaît la route. Tess connaît les limites de votre machine.',
    task: 'Ouvrir le passage et escorter les filtres.',
    caution: 'Conduite fissurée. Équipe antichar signalée.',
  },
  MI02: {
    status: 'Holt attend la reprise du train. Les événements du couloir quarante-deux restent dans votre dossier.',
    description: 'Un train de minerai a disparu du réseau de Vesper. Des harpons retiennent ses wagons sur un viaduc condamné. Holt veut récupérer sa cargaison.',
    task: 'Libérer les harpons, freiner le train et inspecter les wagons.',
    caution: 'Voie rompue en aval. Des voix proviennent d’un wagon fermé : surveillez vos tirs.',
  },
  MI03: {
    status: 'Trois émissions sont désignées comme hostiles. Tess demande une identification sur place avant toute coupure.',
    description: 'À la tombée du jour, trois émetteurs restent actifs au-dessus des Cales-Basses. Holt exige leur silence. Derrière les antennes, des fenêtres sont encore allumées.',
    task: 'Identifier les émissions, neutraliser le relais militaire et vérifier les deux bâtiments occupés.',
    caution: 'Sécurisez les terminaux avant de les franchir. Les tirs peuvent atteindre les habitants ; Holt surveille votre délai.',
  },
  MI04: {
    status: 'Le rejet est classé comme accidentel. Tess veut lire le journal de maintenance avant de quitter Vesper.',
    description: 'Les turbines sont encore brûlantes. Une équipe privée replie son matériel. Les fiches du poste de maintenance doivent permettre à Tess de reconstituer ce qui s’est passé avant le rejet.',
    task: 'Rétablir le circuit, refroidir les deux turbines et inspecter le poste de maintenance.',
    caution: 'Préservez le journal. Les conduites, les ouvriers du train et le dispensaire changent vos moyens sur place.',
  },
  MI06: {
    status: 'Les marques de niveau traversent les fenêtres des Trois-Vannes. Mara demande du temps pour sortir les habitants.',
    description: 'Deux techniciens attendent devant un panneau déformé. Votre marcheur peut porter la charge pendant leur travail. Le circuit prescrit protège le quai privé et met les maisons sous l’eau.',
    task: 'Relever les seuils, tenir le panneau, couvrir les techniciens et achever le circuit choisi.',
    caution: 'Ancrez tous les appuis pour soutenir la digue. Les personnes évacuées et les logements préservés ont des bilans distincts.',
  },
  MI08: {
    status: 'Holt demande la fermeture des portes d’Aval. Les personnes présentes au quai n’ont pas encore embarqué.',
    description: 'Le courant traverse le bassin. Deux bateaux attendent leurs équipages et un refuge doit confirmer ses places. Retrouvez les survivants des missions précédentes, préparez les accès et recueillez leurs accords avant de manœuvrer les portes.',
    task: 'Régler l’amenée, organiser les accueils, faire accomplir le trajet choisi et transmettre le bilan.',
    caution: 'Places assises, brancards et opérateurs sont distincts. Une fermeture, un départ et une arrivée doivent chacun être accomplis.',
  },
  MI07: {
    status: 'Holt désigne un dépôt mobile de munitions. Une conductrice demande une aire sûre pour arrêter son ambulance.',
    description: 'Sous la caisse sanitaire, Tess aperçoit un boîtier récemment fixé. Faites arrêter le véhicule, échangez avec son équipe et examinez ce que la signature hostile prétend identifier.',
    task: 'Protéger l’arrêt, établir la cargaison, relever la balise et accompagner les patients vers un accueil.',
    caution: 'La rampe dépend de la digue. Le choix de destination exige ensuite un transfert réel ; les tirs menacent aussi les patients et leur équipe.',
  },
  MI05: {
    status: 'Le chenal de Nacre est bloqué. Deux barges portent le même pavillon ; leurs équipages ne font pas le même travail.',
    description: 'Le bateau civil attend une fenêtre de marée devant les câbles du blocus. Depuis la digue, deux équipages vous appellent. Vérifiez ce qu’ils transportent avant de décider qui couvrir.',
    task: 'Libérer les deux treuils, inspecter les barges et protéger la traversée civile.',
    caution: 'Bancs submersibles : surveillez la marée ou déployez les passerelles. Vos tirs atteignent aussi les bateaux.',
  },
};
const timeLabel = time => `${Math.floor(time / 60).toString().padStart(2, '0')}:${Math.floor(time % 60).toString().padStart(2, '0')}`;
let toastTimer;
function toast(message) { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 3200); }
function releasePointer() { pointer.fire = false; pointer.secondary = false; }
function clearInput() { keys.clear(); latch.reset(); gamepad.reset(); padState = { ...padState, input: gamepad.sample([]).input }; releasePointer(); for (const k of Object.keys(touch)) touch[k] = false; }
function hasPageFocus() { return !document.hidden && document.hasFocus?.() !== false; }
function missionAcceptsInput() { return inGame && game?.status === 'playing' && !paused && !game.decision.active && hasPageFocus(); }
function suspendForFocus() {
  clearInput();
  if (inGame && !document.querySelector('dialog[open]')) pauseMission();
  audio.setPaused(true);
}
const scenes = createScenePlayer($, { settings: () => settings });
let scout = null; // The ground shown with the orders.
function closeDialogs() { all('dialog[open]').forEach(d => d.close()); }

function saveCampaign({ replaceInvalid = false } = {}) {
  if (campaignBlocked && !replaceInvalid) return false;
  const previousWarning = campaignWarning;
  const result = writeCampaign(campaignStorage, campaign, { replaceInvalid });
  campaignWarning = result.warning || '';
  if (result.ok) campaignBlocked = false;
  if (!result.ok && campaignWarning !== previousWarning) toast(campaignWarning);
  renderCampaignStatus();
  return result.ok;
}
function captureCampaign(beforeDecision = false) {
  if (activeMode !== 'campaign' || campaignReplay || !game || (game.status !== 'playing' && !(PERSISTENT_SORTIES.includes(game.missionId) && game.status === 'lost'))) return;
  try {
    campaign = checkpointCampaign(campaign, game, { beforeDecision });
    lastCampaignSaveAt = game.elapsed;
    saveCampaign();
  } catch (error) {
    campaignWarning = `La reprise n’a pas pu être enregistrée : ${error.message}`;
    renderCampaignStatus();
  }
}
function renderCampaignStatus() {
  $('campaign-save-status').textContent = campaignBlocked
    ? 'Ce dossier ne peut pas être lu. Le fichier existant est conservé. Importez une copie valide ou créez un nouveau dossier.'
    : campaignWarning || (campaign.checkpoint?.status === 'lost' ? 'La sortie a échoué. Consultez le bilan ou recommencez ; le carburant déjà utilisé reste dépensé.' : campaign.checkpoint ? `Reprise enregistrée au dernier point de liaison. Exportez le dossier pour le transférer sur un autre appareil.` : 'La progression est conservée sur cet appareil. Exportez le dossier pour le transférer.');
  $('campaign-save-status').classList.toggle('save-warning', Boolean(campaignWarning || campaignBlocked));
}
function campaignReceiptFacts(receipt) {
  if (sortieRules(receipt.missionId)) { const refused = (receipt.roster.refusals || []).filter(item => item.why !== 'order'); return [...sortieRules(receipt.missionId).ui.facts(receipt), ...(refused.length ? [['REFUS À BORD', [...new Set(refused.map(item => REFUSALS[item.why]))].join(' · ')]] : [])]; }
  if (receipt.missionId === 'MI14') return [
    ['CONDUITE', receipt.plan === 'hold' ? 'Maintenir l’arrêt' : 'Ordonner la reprise'],
    ['OUVRIERS', `${receipt.workersAlive} vivants · ${receipt.workersSheltered} à la galerie · ${receipt.workersLost} perdus`],
    ['REFROIDISSEUR', receipt.coolerDestroyed ? receipt.coolerRepaired ? 'Perdu après réparation' : 'Détruit' : receipt.coolerRepaired ? 'Réparé sur place' : 'Non réparé'],
    ['COMMANDE', receipt.execution === 'damaged' ? 'Opération impossible · matériel perdu' : receipt.controlOperated ? receipt.productionOnline ? 'Reprise accomplie · chaîne active' : receipt.strikePreserved ? 'Arrêt maintenu' : 'Commande accomplie · chaîne inactive' : 'Non opérée'],
    ['LOT CONTESTÉ', receipt.lotRecordCopied ? 'Copie du constat local conservée' : 'Aucun relevé exploitable'],
    ['RECOUPEMENT', receipt.pt03CrossReferenced ? 'Série rapprochée de PT03' : 'Aucun rapprochement PT03 acquis'],
    ['COOPÉRATION', `${receipt.mechanicsAvailable} / 2 mécaniciens disponibles sur place`],
    ['AUTOMATE', receipt.securityNeutralized ? 'Neutralisé' : 'Non neutralisé'],
  ];
  if (receipt.missionId === 'MI13') return [
    ['DESTINATION', receipt.plan === 'quarantine' ? 'Quarantaine' : 'Dépôt industriel'],
    ['PORTEUR', receipt.carrierArrived ? 'Arrivé' : receipt.carrierDestroyed ? 'Perdu' : 'En route'],
    ['CAISSES', `${receipt.cargoIntact} intactes · ${receipt.cargoDamaged} endommagées · ${receipt.cargoLost} perdues`],
    ['TRANSFERTS', `${receipt.cargoTransferred} / 2 caisses réellement transférées`],
    ['SOURCES', `${receipt.markingsCopied} / 2 marquages · ${receipt.manifestCopied ? 'bordereau copié' : 'bordereau absent'}`],
    ['ANALYSE', receipt.analysisCompleted ? 'Achevée à bord' : 'Inachevée'],
    ['PT03', receipt.pt03Acquired ? 'Provenance industrielle établie' : 'Conditions non réunies'],
    ['RECOUPEMENTS', `${receipt.pt01CrossReferenced ? 'PT01 rapproché' : 'Aucun rapprochement PT01'} · ${receipt.relayCrossReferenced ? 'ordres MI12 rapprochés' : 'aucun rapprochement MI12'}`],
  ];
  if (receipt.missionId === 'MI12') return [
    ['CONDUITE', receipt.choice === 'refuse' ? 'Refus ouvert' : receipt.choice === 'defy' ? receipt.roster.relays[2].destroyed ? 'Conservation demandée · troisième relais perdu' : 'Troisième relais isolé' : 'Purge impériale'],
    ['RELAIS', `${receipt.relaysErased} effacés · ${receipt.relaysIsolated} isolés · ${receipt.relaysLost} perdus`],
    ['COMMANDES', receipt.ordersCopied ? 'Copie complète conservée' : 'Aucune copie complète'],
    ['PRÉTOIRE', receipt.praetorNeutralized ? 'Neutralisé' : 'Non neutralisé'],
    ['COMPOSANTS', `${receipt.sensorDisabled ? 'Capteur neutralisé' : 'Capteur intact'} · ${receipt.lockDisabled ? 'verrou neutralisé' : 'verrou intact'}`],
    ['REFUGE IMPÉRIAL', receipt.refugeClosed ? 'Fermé après refus' : 'Pas de fermeture actée'],
    ['HOLT', receipt.holtAlerted ? 'Alerte consignée' : 'Aucune alerte supplémentaire'],
  ];
  if (receipt.missionId === 'MI11') return [
    ['ÉCOUTES', `${receipt.signalsRecorded} / 3 signaux exploitables · ${receipt.readingsTaken} relevés`],
    ['SOURCES', `${receipt.warningCopied ? 'Avis original copié' : 'Avis absent'} · ${receipt.translationCopied ? 'traduction copiée' : 'traduction absente'}`],
    ['PONTE', `${receipt.nestsIntact} sites intacts · ${receipt.nestsDamaged} endommagés · ${receipt.nestsLost} perdus`],
    ['LETH', receipt.lethAlive ? 'Vivant dans la vallée' : 'Perdu'],
    ['ACCORD', receipt.consentWithdrawn ? 'Coopération retirée' : receipt.consentRefused ? 'Enregistrement refusé' : receipt.consentGranted ? 'Enregistrement privé consenti' : 'Aucun accord reçu'],
    ['TÉMOIGNAGE', receipt.testimonyRecorded ? 'Enregistrement achevé conservé' : 'Aucun enregistrement achevé'],
    ['TE01', receipt.te01Acquired ? 'Avertissements déformés établis' : 'Conditions non réunies'],
    ['ÉMETTEUR', receipt.emitterLost ? 'Détruit' : receipt.emitterSeized ? 'Saisi' : receipt.emitterOnline ? 'Liaison rétablie' : 'Liaison inactive'],
    ['TÉMOIN DISPONIBLE', receipt.witnessAvailable ? 'Oui · aucun recrutement' : 'Non'],
    ['DIFFUSION PUBLIQUE', 'Aucune autorisation reçue'],
  ];
  if (receipt.missionId === 'MI10') return [
    ['CUVES RELEVÉES', `${receipt.tanksInspected} / 3 · ${receipt.copiedMarks} marquages copiés`],
    ['CONDUITE RETENUE', receipt.plan === 'demolish' ? 'Démolition de la réserve' : 'Mise en sécurité des cuves'],
    ['ÉTAT DES CUVES', `${receipt.tanksSecured} isolées · ${receipt.tanksDestroyed} détruites`],
    ['PRÉLÈVEMENT', receipt.sampleCollected ? 'Matière conservée à bord' : 'Perdu · aucune matière reconstituée'],
    ['PROVENANCE MATÉRIELLE', receipt.orisonRecordCopied ? 'Registre des lots copié' : 'Registre perdu'],
    ['PT02', receipt.pt02Acquired ? 'Prélèvement et provenance conservés' : 'Conditions matérielles non réunies'],
    ['ÉCOULEMENT', `${decimal(receipt.spillRetained)} unités retenues · ${decimal(receipt.spillDelivered)} arrivées en aval`],
    ['CANAUX', `${receipt.canalsIntact} intacts · ${receipt.canalsPolluted} contaminés`],
    ['VILLAGE', receipt.villageHabitable ? 'Habitable' : 'Habitabilité compromise'],
  ];
  if (receipt.missionId === 'MI09') return [
    ['LONGUES-DORSES', `${receipt.migratorsArrived} au verger · ${receipt.migratorsDisplaced} détournées · ${receipt.migratorsLost} perdues`],
    ['ROUTE ACCOMPLIE', receipt.route === 'migration' ? 'Passage migratoire' : 'Déviation impériale'],
    ['APPROCHE', receipt.approach === 'guided' ? 'Guidée par les habitants' : receipt.approach === 'surveyed' ? 'Relevée sans aide locale' : 'Aucune reconnaissance accomplie'],
    ['HABITATS HABITABLES', `${receipt.homesHabitable} / 2`],
    ['COLONNES INTACTES', `${receipt.columnsIntact} / 2`],
    ['ÉVENTAILS REVENUS', `${receipt.pollinatorsPresent} / 2 colonies`],
    ['CULTURES', receipt.harvestFragile ? 'Récoltes fragilisées' : 'Quatre arrivées fécondantes'],
    ['LOGISTIQUE', receipt.logisticsArrived ? 'Arrivée constatée' : receipt.logisticsDestroyed ? 'Transport perdu' : 'Trajet non accompli'],
    ['CARTE', receipt.hamletsRecorded ? 'Deux habitats et la route migratoire relevés' : 'Omissions non relevées'],
  ];
  if (receipt.missionId === 'MI08') return [
    ['PERSONNES RECENSÉES', receipt.peopleTotal], ['DÉPARTS ACQUIS', receipt.peopleDeparted],
    ['ARRIVÉES AU REFUGE', receipt.peopleArrived], ['ACCUEIL LOCAL', receipt.peopleLocal], ['PERTES À AVAL', receipt.peopleLost],
    ['PATIENTS', `${receipt.patientsArrived} au refuge · ${receipt.patientsLocal} à Aval · ${receipt.patientsLost} perdus`],
    ['BATEAUX', `${receipt.boatsDeparted} partis · ${receipt.boatsArrived} arrivés · ${receipt.boatsLost} perdus`],
    ['OUVRAGES', receipt.execution === 'damaged' ? 'Avaries constatées' : receipt.closureCompleted ? 'Deux accès fermés' : receipt.accessMaintained ? 'Passage maintenu' : 'État consigné'],
    ['REGISTRE DE RELOGEMENT', receipt.registryCopied ? 'Pages et obligations de travail copiées' : 'Support perdu · absence consignée'],
    ['MARA', receipt.maraDeparted ? 'Rencontrée, accord reçu, départ accompli' : receipt.maraPresent ? 'Présence au quai établie' : 'Absente du quai'],
  ];
  if (receipt.missionId === 'MI07') return [
    ['PATIENTS ARRIVÉS', `${receipt.patientsArrived} / ${receipt.patientsTotal}`],
    ['PATIENTS PERDUS', receipt.patientsLost],
    ['ÉQUIPE SANITAIRE', `${receipt.staffAlive} vivants · ${receipt.staffArrived} arrivés`],
    ['CARGAISON', receipt.medicalCargoVerified ? 'Matériel sanitaire vérifié' : 'Constat sans cargaison vérifiable'],
    ['BALISE', receipt.beaconRecovered ? 'Pièce, attaches et journal conservés' : 'Perdue · constat conservé'],
    ['ORIGINE DE LA POSE', 'À recouper'],
    ['RAMPE / DESTINATION', `${receipt.route === 'main' ? 'Principale' : 'Secondaire'} · ${receipt.destination === 'clinic' ? 'Accueil civil' : 'Poste médical impérial'}`],
    ['VÉHICULE', receipt.vehicleDestroyed ? 'Détruit' : receipt.vehicleSeized ? 'Arrivé puis saisi' : receipt.vehicleRecovered ? 'Conservé pour les soins' : 'Non récupéré'],
    ['ACCORD À TÉMOIGNER', receipt.witnessConsent ? receipt.witnessAvailable ? 'Recueilli · témoin vivant' : 'Recueilli · témoin décédé' : 'Non recueilli'],
    ['CONTACT DE MARA', receipt.maraContacted ? 'Relevé transmis par radio' : 'Aucune transmission'],
  ];
  if (receipt.missionId === 'MI06') return [
    ['HABITANTS À L’ABRI', `${receipt.residentsSafe} / ${receipt.residentsTotal}`],
    ['HABITANTS PERDUS', receipt.residentsLost],
    ['LOGEMENTS INHABITABLES', `${receipt.homesUninhabitable} / ${receipt.homesTotal}`],
    ['TECHNICIENS VIVANTS', `${receipt.techniciansAlive} / ${receipt.techniciansTotal}`],
    ['SOUTIEN DU PANNEAU', receipt.emergencyShoring ? 'Étai manuel de secours' : 'Verrou posé par le technicien'],
    ['CIRCUIT ACCOMPLI', receipt.circuit === 'diversion' ? 'Dérivation des maisons' : 'Réglage impérial du quai'],
    ['CARBURANT DE CETTE SORTIE', `${receipt.fuelSpent} lot${receipt.fuelSpent > 1 ? 's' : ''} consommé${receipt.fuelSpent > 1 ? 's' : ''}`],
    ['POMPES', receipt.pumpsOnline ? 'Remise en service accomplie' : 'À l’arrêt'],
  ];
  if (receipt.missionId === 'MI05') return [
    ['PASSAGERS AU QUAI', `${receipt.refugeesPassed} / ${receipt.refugeesTotal}`],
    ['PASSAGERS PERDUS', receipt.refugeesLost],
    ['ÉQUIPAGE DE RIVE-COURTE', receipt.bargeCiviliansLost ? `${receipt.bargeCiviliansLost} décès consignés` : 'Équipage préservé'],
    ['TRAFIC CONSTATÉ', receipt.traffickingVerified ? 'Facture relevée' : 'Aucune facture récupérée'],
    ['CONTACT PASSEUR', receipt.smugglerVerified ? 'Échange avec Vann Ostre réalisé' : 'Aucun échange réalisé'],
    ['CARBURANT CHARGÉ', `${receipt.fuelLots} lot${receipt.fuelLots > 1 ? 's' : ''}`],
    ['COMPTE RENDU', receipt.reportFiled ? 'Constat des équipages joint' : 'Passage confirmé au bordereau'],
  ];
  if (receipt.missionId === 'MI04') return [
    ['TURBINES REFROIDIES', `${receipt.turbinesCooled} / 2`],
    ['JOURNAL TECHNIQUE', receipt.technicalEvidence ? 'PT01 · copie conservée' : 'Perdu · autre source à rechercher'],
    ['POSTE DE MAINTENANCE', receipt.maintenanceIntact ? 'Bâtiment debout' : 'Bâtiment détruit'],
    ['AIDE DES OUVRIERS', receipt.coolingAssistance ? 'Manœuvres assistées' : 'Manœuvres sans renfort'],
    ['CONTACT DU DISPENSAIRE', receipt.witnessContacted ? 'Échange radio réalisé' : 'Aucun échange réalisé'],
    ['COMPTE RENDU', receipt.reportFiled ? 'Constat technique joint' : 'Dossier remis sous scellés'],
  ];
  if (receipt.missionId === 'MI03') return [
    ['RÉSEAUX CIVILS ACTIFS', `${receipt.civilRelaysOnline} / 2`],
    ['DISPENSAIRE', receipt.dispensaryIntact ? 'Bâtiment debout' : 'Bâtiment détruit'],
    ['ACCÈS AU TÉMOIN', receipt.witnessAvailable ? 'Possible ultérieurement' : 'Contact indisponible'],
    ['HABITANTS PERDUS', receipt.residentsLost],
    ['CONTRÔLE DE HOLT', receipt.holtAlerted ? 'Déclenché' : 'Non déclenché'],
    ['COMPTE RENDU', receipt.reportFiled ? 'Constat des bâtiments joint' : 'Coupure générale exécutée'],
  ];
  if (receipt.missionId === 'MI02') return [
    ['OUVRIERS LIBÉRÉS', `${receipt.hostagesRescued} / ${receipt.hostagesTotal}`],
    ['OUVRIERS PERDUS', receipt.hostagesLost],
    ['REGISTRE DE VENTE', receipt.evidencePreserved ? 'Préservé' : 'Détruit sous les tirs'],
    ['COMPTE RENDU', receipt.recordFiled ? 'Sort des ouvriers signalé' : 'Dossier remis scellé'],
  ];
  return [['FILTRES', receipt.filtersDeliveredCount], ['CONDUITE', receipt.pipeIntact ? 'Préservée' : campaign.world.vesper.pipeRepaired ? 'Réparée au retour' : 'À réparer'], ['CALES-BASSES', receipt.noticeFiled ? 'Signalement joint' : 'Hors du bordereau'], ['PERTES CIVILES', receipt.collateral]];
}
const title = new TitleScene(document.querySelector('.menu-backdrop'), $('title-life')); let lean = null;
window.addEventListener('pointermove', e => { if (!inGame && e.pointerType === 'mouse') lean = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; });
let movedAt = 0, shownWorld = null, centredWorld = null, basinWorlds = [];
const basin = new BasinMap($('basin-map')), WORLD_STATES = { closed: 'Aucun ordre encore', here: 'Ordre en attente', filed: 'Tous les rapports classés', open: 'Rapports partiels' };
/** Choosing a world shows its orders; it only changes the chosen mission when one is available there. */
function renderBasin(nextId) {
  shownWorld ||= CAMPAIGN_MISSIONS.find(m => m.id === selectedCampaignId).planetId; basinWorlds = basinState(campaign, nextId);
  const world = basinWorlds.find(w => w.id === shownWorld), focused = document.activeElement?.dataset?.world, calls = CONTRACTS.filter(c => c.planetId === world.id && contractStanding(campaign, c.id).state === 'open').length;
  $('basin-worlds').innerHTML = basinWorlds.map(w => `<button class="basin-button ${w.state}" data-world="${w.id}" aria-pressed="${w.id === shownWorld}" aria-label="${escapeHTML(w.name)} : ${WORLD_STATES[w.state].toLowerCase()}, ${w.filed} sur ${w.total}" style="left:${w.x / MAP.width * 100}%;top:${w.y / MAP.height * 100}%;width:${w.r * 2.5 / MAP.width * 100}%"><span>${escapeHTML(w.name)}</span></button>`).join('');
  $('basin-world').innerHTML = `<strong>${escapeHTML(world.name)}</strong> ${WORLD_STATES[world.state]} · ${world.filed} / ${world.total} · ${escapeHTML(worldDates(world))}${calls ? ` · ${calls} contrat${calls > 1 ? 's' : ''} ouvert${calls > 1 ? 's' : ''}` : ''}`;
  all('[data-world]').forEach(el => el.addEventListener('click', () => {
    shownWorld = el.dataset.world; const there = CAMPAIGN_MISSIONS.filter(m => m.planetId === shownWorld), open = there.find(m => m.id === nextId) || there.find(m => campaign.completed[m.id]); if (open) selectedCampaignId = open.id; renderCampaignUI();
  }));
  if (focused) document.querySelector(`[data-world="${focused}"]`)?.focus({ preventScroll: true });
}
/** On a narrow screen the map slides to the chosen world, once it can be measured. */
function centreBasin() { const strip = $('basin-scroll'); if (shownWorld === centredWorld || !strip.clientWidth) return; centredWorld = shownWorld; strip.scrollLeft = basinWorlds.find(w => w.id === shownWorld).x / MAP.width * strip.scrollWidth - strip.clientWidth / 2; }
function renderCampaignUI() {
  const nextId = nextCampaignMissionId(campaign);
  if (!campaign.completed[selectedCampaignId] && selectedCampaignId !== nextId) selectedCampaignId = nextId || CAMPAIGN_MISSIONS.at(-1).id;
  const mission = CAMPAIGN_MISSIONS.find(m => m.id === selectedCampaignId);
  const completed = campaign.completed[selectedCampaignId];
  const order = campaignOrders[selectedCampaignId];
  const hasCheckpoint = Boolean(campaign.checkpoint);
  const continuing = campaign.activeMissionId === selectedCampaignId && hasCheckpoint;
  const receipt = completed || campaign.lastDebrief;
  $('campaign-deploy').innerHTML = completed ? 'REJOUER CETTE MISSION <span>↗</span>' : continuing ? 'RECOMMENCER LA MISSION <span>↗</span>' : selectedCampaignId === 'MI01' ? 'COMMENCER LA CAMPAGNE <span>↗</span>' : 'POURSUIVRE LA CAMPAGNE <span>↗</span>';
  $('campaign-deploy').disabled = campaignBlocked;
  $('campaign-resume').hidden = !hasCheckpoint;
  $('campaign-resume').disabled = campaignBlocked;
  $('campaign-resume').textContent = hasCheckpoint ? campaign.checkpoint.status === 'lost' ? `Voir le bilan de ${campaign.activeMissionId}` : `Reprendre ${campaign.activeMissionId}` : 'Reprendre la mission';
  $('campaign-export').disabled = campaignBlocked;
  $('campaign-status').textContent = completed ? 'Rapport classé. Une relecture conserve vos premiers choix et ne donne aucune dotation supplémentaire.' : continuing ? 'Sortie en cours. Votre dernière liaison permet de reprendre la mission et son état exact.' : order.status;
  $('campaign-order-index').textContent = `${mission.planet.toUpperCase()} / MISSION ${mission.number}`;
  $('campaign-order-number').textContent = mission.number;
  $('campaign-order-title').textContent = mission.name;
  $('campaign-order-description').textContent = order.description;
  $('campaign-order-task').textContent = order.task;
  $('campaign-order-caution').textContent = order.caution;
  $('view-campaign').classList.toggle('nacre-chapter', mission.planetId === 'PL02');
  $('view-campaign').classList.toggle('thyr-chapter', mission.planetId === 'PL03');
  $('campaign-progress').textContent = `${Object.keys(campaign.completed).length} / ${CAMPAIGN_MISSIONS.length} RAPPORTS CLASSÉS`;
  $('campaign-transition').hidden = !campaign.completed.MI04;
  if (campaign.completed.MI04) {
    const inherited = campaign.completed.MI04.technicalEvidence
      ? 'Tess conserve le journal de maintenance : une pièce a été remplacée avant le rejet, sur ordre militaire. Sa raison reste à établir.'
      : 'Le journal du poste a été perdu. Le bilan de Vesper conserve cette absence ; une autre source technique reste à trouver.';
    const passage = campaign.completed.MI05;
    $('campaign-transition-text').textContent = `${inherited} ${passage
      ? campaign.completed.MI08 ? `Aux portes d’Aval, ${campaign.completed.MI08.peopleDeparted} personnes sont parties, ${campaign.completed.MI08.peopleArrived} sont arrivées au refuge et ${campaign.completed.MI08.peopleLocal} ont rejoint l’accueil local. Le bilan garde ${campaign.completed.MI08.peopleLost} pertes. L’affectation sur Thyr est ouverte : rejoignez « La route des vivants ». Le dossier d’Aval reste conservé tel qu’il a été signé.` : campaign.completed.MI07 ? `Sur la chaussée des Salines, ${campaign.completed.MI07.patientsArrived} patients sont arrivés et ${campaign.completed.MI07.patientsLost} sont morts. Le dossier sanitaire garde leur destination, l’équipe et la balise séparément. Les portes d’Aval sont maintenant accessibles dans « La marée compte les absents ». Retrouvez les survivants avant toute allocation de place.` : campaign.completed.MI06 ? `Aux Trois-Vannes, ${campaign.completed.MI06.residentsSafe} habitants sont à l’abri et ${campaign.completed.MI06.homesUninhabitable} logements sont inhabitables. La chaussée des Salines est maintenant accessible dans « Une ambulance sans escorte ». Le chantier détermine la rampe utilisable.` : `À Nacre, ${passage.refugeesPassed} passagers ont rejoint le quai. La digue des Trois-Vannes est maintenant accessible dans « Les maisons sous la ligne ». ${campaign.resources.fuel} lots de carburant restent disponibles ; une solution manuelle existe sans réserve.`
      : 'Votre nouvelle affectation est ouverte : rejoignez le chenal de Nacre dans « Le prix du passage ». Le départ reste possible avec ou sans le journal.'}`;
  }
  if (campaign.completed.MI09) {
    const r = campaign.completed.MI09;
    $('campaign-transition-text').textContent = `Le premier relevé de Thyr est classé : ${r.migratorsArrived} longues-dorses au verger, ${r.migratorsDisplaced} détournées et ${r.migratorsLost} perdues. ${r.homesHabitable} habitats restent habitables. ${r.harvestFragile ? 'Les récoltes sont fragilisées par ce passage.' : 'Les quatre migrateurs ont rejoint les cultures.'} La réserve chimique est maintenant accessible dans « Le champ que personne n’a semé ». Tess demande un relevé des cuves avant leur destruction.`;
  }
  if (campaign.completed.MI10) {
    const r = campaign.completed.MI10;
    $('campaign-transition-text').textContent = `Le bilan du champ est classé. ${r.pt02Acquired ? 'Tess conserve PT02 : le prélèvement et les traces matérielles relient ce produit aux terraformes d’Orison. Cette pièce ne reconstitue pas toute la chaîne de commandement.' : 'Les conditions matérielles de PT02 ne sont pas réunies. Les relevés conservés et les pertes restent dans le journal.'} ${r.villageHabitable ? 'Les canaux permettent au village de rester habitable.' : 'L’habitabilité du village est compromise.'} Les neuf rapports précédents sont conservés. « Une voix au ras du sol » est maintenant accessible. Retrouvez l’origine des avertissements de la vallée.`;
  }
  if (campaign.completed.MI11) {
    const r = campaign.completed.MI11;
    $('campaign-transition-text').textContent = `Le relevé de la vallée est classé. ${r.te01Acquired ? 'TE01 conserve les avertissements reçus et leur traduction déformée, avec un témoignage privé consenti.' : 'Les pièces conservées ne réunissent pas les conditions de TE01 ; le rapport garde ces absences.'} ${r.witnessAvailable ? 'Leth demeure dans la vallée et peut poursuivre l’interprétation, sans rejoindre l’équipage.' : 'La disponibilité future de Leth n’est pas acquise.'} Aucune diffusion publique n’a été autorisée. Les dix rapports précédents sont conservés. « Le troisième relais » est maintenant accessible. La purge demandée concerne des sources encore à examiner.`;
  }
  if (campaign.completed.MI12) {
    const r = campaign.completed.MI12;
    $('campaign-transition-text').textContent = `${r.ordersCopied ? 'La copie des ordres industriels reste au dossier.' : 'Aucune copie complète des ordres industriels n’a été obtenue.'} ${r.refugeClosed ? 'Le refus ouvert a fermé le refuge impérial.' : 'La situation du refuge reste consignée dans le bilan.'} L’affectation sur Kharon est ouverte : « Pièces de rechange ». Les rapports de Vesper, Nacre et Thyr restent conservés.`;
  }
  if (campaign.completed.MI13) {
    const r = campaign.completed.MI13;
    $('campaign-transition-text').textContent = `${r.carrierDestroyed ? 'Le porteur a été perdu.' : r.carrierArrived ? `Le porteur a rejoint ${r.plan === 'quarantine' ? 'la quarantaine' : 'le dépôt industriel'}.` : 'Le trajet du porteur reste consigné au rapport.'} ${r.cargoTransferred} caisses transférées, ${r.cargoLost} perdues. ${r.pt03Acquired ? 'PT03 conserve la provenance industrielle des pièces.' : 'Les sources disponibles ne suffisent pas à constituer PT03.'} « Les mains noires » est maintenant accessible. Les ouvriers de cet atelier ont leurs propres noms et leur propre histoire.`;
  }
  if (campaign.completed.MI14) {
    const r = campaign.completed.MI14;
    $('campaign-transition-text').textContent = `Le bilan de l’atelier est classé : ${r.workersAlive} ouvriers vivants, ${r.workersLost} perdus. ${r.productionOnline ? 'La chaîne a repris.' : r.strikePreserved ? 'L’arrêt est maintenu.' : 'La chaîne reste inactive.'} ${r.mechanicsAvailable ? `${r.mechanicsAvailable} mécaniciens restent disponibles sur place après leur accord.` : 'Aucune aide future de mécanicien n’est acquise.'} ${r.lotRecordCopied ? 'Le constat local de sabotage est conservé.' : 'Aucun relevé exploitable du lot n’a été copié.'} La suite, « Sous le même numéro », reste à produire.`;
  }
  const lastSortie = SORTIE_IDS.filter(id => campaign.completed[id]).at(-1);
  if (lastSortie) $('campaign-transition-text').textContent = sortieRules(lastSortie).ui.transition(campaign.completed[lastSortie]);
  renderBasin(nextId);
  $('campaign-mission-list').innerHTML = CAMPAIGN_MISSIONS.map((m, index) => {
    const done = Boolean(campaign.completed[m.id]), active = campaign.activeMissionId === m.id;
    const available = done || m.id === nextId;
    return `<button class="chapter-card ${m.id === selectedCampaignId ? 'active' : ''} ${done ? 'completed' : ''}" data-chapter="${m.id}" ${m.planetId === shownWorld ? '' : 'hidden'} aria-pressed="${m.id === selectedCampaignId}" ${available && !campaignBlocked ? '' : 'disabled'}><span class="chapter-number">${done ? '✓' : m.number}</span><span><small>${escapeHTML(m.planet.toUpperCase())} · ${done ? 'RAPPORT CLASSÉ · RELECTURE' : active ? 'SORTIE EN COURS' : available ? 'ORDRE DISPONIBLE' : `APRÈS LE RAPPORT ${CAMPAIGN_MISSIONS[index - 1]?.number || '01'}`}</small><strong>${escapeHTML(m.name)}</strong></span><span aria-hidden="true">${available ? '↗' : '—'}</span></button>`;
  }).join('');
  all('[data-chapter]').forEach(el => el.addEventListener('click', () => { selectedCampaignId = el.dataset.chapter; shownWorld = null; renderCampaignUI(); }));
  const w = selectedWalker();
  $('campaign-assigned-walker').textContent = `${w.designation} ${w.name.toUpperCase()}`;
  $('campaign-debrief').hidden = !receipt;
  $('campaign-open-workshop').hidden = !receipt; $('campaign-scene').hidden = !SCENE_MISSIONS.includes(receipt?.missionId);
  if (receipt) {
    const facts = campaignReceiptFacts(receipt), closing = sortieRules(receipt.missionId)?.ui.closing?.(receipt);
    const names = closing ? namesOf(campaign.completed, SORTIE_IDS, LOST) : [], crossed = closing ? namesOf(campaign.completed, SORTIE_IDS, CROSSED) : [];
    const ending = closing ? `<div class="campaign-ending"><p class="eyebrow">CE QUI RESTE</p><h3>${escapeHTML(closing.title)}</h3><ol>${closing.places.map(({ place, text }) => `<li><strong>${escapeHTML(place)}</strong><p>${escapeHTML(text)}</p></li>`).join('')}</ol>${endingAccountHTML(closing.account)}<p class="ending-cost">${escapeHTML(closing.cost)}</p><p class="ending-names"><strong>Ceux qui ont traversé</strong> ${escapeHTML(crossed.length ? `${crossed.join(' ; ')}.` : 'personne au dossier.')}</p><p class="ending-names"><strong>Noms perdus depuis la rupture</strong> ${escapeHTML(names.length ? `${names.join(' ; ')}.` : 'aucun au dossier.')}</p></div>` : '';
    $('campaign-debrief').innerHTML = `${ending}<div class="debrief-heading"><p class="eyebrow">${receipt.missionId} / RAPPORT CONSERVÉ</p><h3>${escapeHTML(receipt.missionName)}</h3></div>${closing ? '' : `<div class="debrief-facts">${facts.map(([name, value]) => `<span>${name}<strong>${escapeHTML(value)}</strong></span>`).join('')}</div>`}<div class="crew-lines"><blockquote><span>TESS ARDAN</span>${escapeHTML(receipt.tessLine)}</blockquote><blockquote><span>SAMI PELL</span>${escapeHTML(receipt.samiLine)}</blockquote></div>`;
  }
  renderCampaignStatus();
}
const endingAccountHTML = account => [['Ce qui a tenu', account.held], ['Ce qui a manqué', account.missing]].filter(([, items]) => items.length).map(([title, items]) => `<h4>${title}</h4><ul class="ending-account">${items.map(item => `<li>${escapeHTML(item)}</li>`).join('')}</ul>`).join('');
/** What is really aboard, seat by seat. The save already refuses a hold that the reports do not explain. */
function renderManifest() {
  $('ship-road').innerHTML = renderRoad(campaign, selectedWalker(), campaignBlocked);
}
function renderWorkshop() {
  const w = selectedWalker();
  // A chassis newer than the loaded dossier has no workshop record until its first deployment.
  const condition = campaign.fleet[w.id] || { hull: w.hull, feet: Array(w.legs).fill(100), radiator: 100 };
  const active = campaign.stage === 'mission';
  const cost = campaignRepairCost(campaign, w.id);
  const feet = condition.feet.map(n => Math.round(n));
  $('workshop-parts').textContent = `${campaign.resources.parts} LOTS D’ATELIER`;
  $('workshop-fuel').textContent = `${campaign.resources.fuel} LOT${campaign.resources.fuel > 1 ? 'S' : ''} DE CARBURANT EN RÉSERVE`;
  $('workshop-fuel').hidden = !campaign.completed.MI05;
  $('workshop-fuel-used').hidden = !campaign.world.nacre.fuelSpent;
  $('workshop-fuel-used').textContent = `${campaign.world.nacre.fuelSpent} LOTS DÉJÀ UTILISÉS AUX TROIS-VANNES`;
  $('workshop-condition').textContent = `${w.designation} ${w.name} — coque ${Math.round(condition.hull / w.hull * 100)} % · appuis ${feet.join(' / ')} % · radiateur ${Math.round(condition.radiator)} %`;
  $('workshop-repair-note').textContent = cost ? `Tess demande ${cost} lot${cost > 1 ? 's' : ''} pour remettre la coque, les articulations et le radiateur en état.` : '« Coque, appuis, refroidissement : tout tient. Deux kits de radiateur seront chargés au départ. » — Tess';
  $('campaign-repair').textContent = cost ? `Réparer · ${cost} lot${cost > 1 ? 's' : ''}` : 'Marcheur prêt';
  $('campaign-repair').disabled = active || !cost || cost > campaign.resources.parts || campaignBlocked;
  const world = campaign.world.vesper;
  $('workshop-pipe').textContent = !campaign.completed?.MI01 ? 'La conduite du couloir quarante-deux reste à inspecter sur place.' : world.pipeIntact ? 'La conduite a tenu. L’alimentation du quartier est préservée.' : world.pipeRepaired ? 'L’équipe a remplacé le raccord. L’alimentation du quartier est rétablie.' : 'La conduite a cédé. Le quartier attend une équipe pour retrouver son alimentation.';
  $('workshop-sami').textContent = campaign.lastDebrief?.samiLine || '« Je passe dans tes traces. Si tu t’arrêtes, préviens-moi avant. » — Sami';
  $('workshop-network').hidden = !campaign.completed.MI03;
  if (campaign.completed.MI03) {
    const network = campaign.completed.MI03;
    $('workshop-network').textContent = `Cales-Basses : ${network.civilRelaysOnline} relais civil${network.civilRelaysOnline === 1 ? '' : 's'} encore actif${network.civilRelaysOnline === 1 ? '' : 's'}. ${network.witnessAvailable ? 'Le canal du dispensaire est resté ouvert.' : 'Le contact du dispensaire est indisponible.'} ${network.residentsLost ? `${network.residentsLost} décès restent consignés au rapport.` : 'Les occupants ont survécu à votre passage.'}`;
  }
  $('workshop-industrial').hidden = !campaign.completed.MI04;
  if (campaign.completed.MI04) {
    const report = campaign.completed.MI04;
    $('workshop-industrial').textContent = `${report.technicalEvidence ? 'PT01 : copie du journal conservée. La chronologie du remplacement reste à expliquer.' : 'Le journal est perdu. Il faudra une autre source pour établir la chronologie.'} ${report.witnessContacted ? 'Le contact du dispensaire a été joint par radio pendant la sortie.' : 'Aucun témoignage du dispensaire n’a été recueilli pendant cette sortie.'}`;
  }
  $('workshop-nacre').hidden = !campaign.completed.MI05;
  if (campaign.completed.MI05) {
    const report = campaign.completed.MI05;
    $('workshop-nacre').textContent = `Nacre : ${report.refugeesPassed} passagers au quai, ${report.refugeesLost} perdus. ${report.smugglerVerified ? 'Vann Ostre a répondu depuis Rive-Courte ; ce contact est conservé.' : 'Aucun contact établi avec Rive-Courte.'} ${campaign.world.nacre.fuelSpent ? 'Les deux lots chargés ont été consommés au chantier, y compris si la sortie a dû recommencer.' : report.fuelRecovered ? 'Les deux lots chargés sont encore disponibles.' : 'Le dépôt n’a fourni aucun carburant à cette sortie.'}`;
  }
  $('workshop-dike').hidden = !campaign.completed.MI06;
  if (campaign.completed.MI06) {
    const report = campaign.completed.MI06;
    $('workshop-dike').textContent = `Trois-Vannes : ${report.residentsSafe} habitants à l’abri, ${report.residentsLost} perdus ; ${report.homesUninhabitable} logements inhabitables. ${report.techniciansAlive} techniciens vivants. ${report.circuit === 'diversion' ? 'La dérivation a été accomplie.' : 'Le circuit impérial du quai a été accompli.'} Cette dernière sortie a utilisé ${report.fuelSpent} lots de carburant.`;
  }
  $('workshop-ambulance').hidden = !campaign.completed.MI07;
  if (campaign.completed.MI07) {
    const report = campaign.completed.MI07;
    $('workshop-ambulance').textContent = `Salines : ${report.patientsArrived} patients arrivés, ${report.patientsLost} perdus ; ${report.staffAlive} membres de l’équipe vivants. ${report.destination === 'clinic' ? 'Accueil civil.' : 'Poste médical impérial.'} ${report.beaconRecovered ? 'Balise, attaches et journal conservés ; origine de la pose à recouper.' : 'Balise perdue ; aucune donnée recréée.'} ${report.witnessConsent ? 'Un accord à témoigner a été recueilli.' : 'Aucun accord à témoigner recueilli.'}`;
  }
  $('workshop-departure').hidden = !campaign.completed.MI08;
  if (campaign.completed.MI08) {
    const r = campaign.completed.MI08;
    $('workshop-departure').textContent = `Aval : ${r.peopleDeparted} départs, ${r.peopleArrived} arrivées au refuge, ${r.peopleLocal} personnes accueillies localement, ${r.peopleLost} pertes. ${r.registryCopied ? 'Registre de relogement copié.' : 'Registre perdu : absence conservée.'} Les personnes et les bateaux gardent leur résultat individuel dans le journal de vol.`;
  }
  $('campaign-repair-pipe').hidden = !campaign.completed?.MI01 || world.pipeIntact || world.pipeRepaired;
  $('workshop-thyr').hidden = !campaign.completed.MI09;
  if (campaign.completed.MI09) {
    const r = campaign.completed.MI09;
    $('workshop-thyr').textContent = `Thyr : ${r.migratorsArrived} longues-dorses au verger, ${r.migratorsDisplaced} détournées, ${r.migratorsLost} perdues ; ${r.homesHabitable} habitats habitables. ${r.localsHeard ? 'Les indications locales ont été écoutées.' : 'Aucun échange local accompli.'} Le journal conserve chaque animal, chaque support et l’arrivée du transport.`;
  }
  $('workshop-relay').hidden = !campaign.completed.MI12;
  if (campaign.completed.MI12) {
    const r = campaign.completed.MI12;
    $('workshop-relay').textContent = `Thyr : ${r.relaysErased} relais effacés, ${r.relaysIsolated} isolés et ${r.relaysLost} perdus. ${r.ordersCopied ? 'Les commandes copiées sont à bord.' : 'Aucune copie des commandes n’est disponible.'} L’atelier ne restaure pas les sources perdues.`;
  }
  $('workshop-foundry').hidden = !campaign.completed.MI13;
  if (campaign.completed.MI13) {
    const r = campaign.completed.MI13;
    $('workshop-foundry').textContent = `Kharon : ${r.cargoTransferred} caisses transférées, ${r.cargoLost} perdues. ${r.pt03Acquired ? 'PT03 est conservé.' : 'PT03 n’a pas été constitué.'} Les quatre lots de la première dotation sont déjà compris dans le stock ; une relecture ne les attribue pas à nouveau.`;
  }
  $('workshop-voice').hidden = !campaign.completed.MI11;
  $('workshop-kharon').hidden = !campaign.completed.MI14;
  if (campaign.completed.MI14) {
    const r = campaign.completed.MI14;
    $('workshop-kharon').textContent = `Atelier de Kharon : ${r.workersAlive} ouvriers vivants, ${r.workersLost} perdus. ${r.coolerDestroyed ? 'Le refroidisseur est perdu.' : r.coolerRepaired ? 'Le froid a été réparé.' : 'Le froid reste en panne.'} ${r.mechanicsAvailable} mécaniciens disponibles sur place. ${r.mechanicsCooperating ? 'Leur accord reste inscrit ; il ne les déplace pas à bord.' : 'Aucun accord de coopération n’est acquis.'} La première dotation est déjà comprise dans le stock.`;
  }
  const sorties = SORTIE_IDS.filter(id => campaign.completed[id]);
  $('workshop-sorties').hidden = !sorties.length;
  // The last report only: the log of facts keeps the earlier ones.
  if (sorties.length) $('workshop-sorties').textContent = sortieRules(sorties.at(-1)).ui.hangar(campaign.completed[sorties.at(-1)]);
  renderManifest();
  if (campaign.completed.MI11) {
    const r = campaign.completed.MI11;
    $('workshop-voice').textContent = `Vallée des résonances : ${r.nestsIntact} sites de ponte intacts, ${r.nestsLost} perdus. ${r.te01Acquired ? 'TE01 est conservé au dossier.' : 'TE01 n’a pas été constitué.'} ${r.lethAlive ? 'Leth reste sur Thyr.' : 'Leth est perdu.'} ${r.witnessAvailable ? 'La poursuite de l’interprétation demeure possible.' : 'Aucune coopération future n’est acquise.'} Les pièces d’atelier ne restaurent ni les nids ni les sources perdues.`;
  }
  $('workshop-chemical').hidden = !campaign.completed.MI10;
  if (campaign.completed.MI10) {
    const r = campaign.completed.MI10;
    $('workshop-chemical').textContent = `Champ des basses terres : ${r.tanksSecured} cuves isolées, ${r.tanksDestroyed} détruites ; ${r.canalsPolluted} canaux contaminés. ${r.pt02Acquired ? 'PT02 est conservé à bord.' : 'PT02 n’a pas été constitué.'} ${r.villageHabitable ? 'Le village reste habitable.' : 'L’habitabilité du village est compromise.'} Les pièces d’atelier ne réparent pas les canaux de cette sortie.`;
  }
  $('campaign-repair-pipe').textContent = 'Réparer la conduite · 2 lots';
  $('campaign-repair-pipe').disabled = active || campaign.resources.parts < 2 || campaignBlocked;
  $('workshop-active-note').hidden = !active;
}

$('campaign-scene').addEventListener('click', () => scenes.play(sequenceFor(campaign.completed[selectedCampaignId], campaign), () => $('campaign-scene').focus()));
$('campaign-open-workshop').addEventListener('click', () => showView('hangar'));
$('campaign-deploy').addEventListener('click', () => {
  if (campaignBlocked) return;
  pendingMode = 'campaign'; pendingCampaignId = selectedCampaignId; pendingReplay = Boolean(campaign.completed[pendingCampaignId]); showBriefing();
});
$('campaign-resume').addEventListener('click', () => {
  const restored = restoreCampaignGame(campaign);
  if (!restored) { toast('Aucun point de reprise disponible pour cette mission.'); return; }
  activeMode = 'campaign'; campaignReplay = false; enterMission(restored);
});
$('campaign-repair').addEventListener('click', () => {
  const result = serviceCampaignWalker(campaign, selectedWalker().id);
  if (result.ok) { campaign = result.campaign; saveCampaign(); }
  toast(result.message); renderHangarUI(); renderCampaignUI();
});
$('ship-road').addEventListener('click', event => {
  const target = event.target.closest('[data-road]'); if (!target || target.disabled || campaignBlocked) return;
  const [action, ...rest] = target.dataset.road.split(':'), ref = rest.join(':');
  const result = action === 'salvage' ? salvage(campaign) : action === 'store' ? buyStore(campaign, ref) : action === 'entrust' ? entrust(campaign, ref) : action === 'advance' ? takeAdvance(campaign) : action === 'settle' ? settleDebt(campaign, ref) : patchCampaignWalker(campaign, selectedWalker().id);
  if (result.ok) { campaign = result.campaign; saveCampaign(); }
  toast(result.message); renderHangarUI(); renderCampaignUI();
});
$('campaign-repair-pipe').addEventListener('click', () => {
  const result = repairCampaignPipe(campaign);
  if (result.ok) { campaign = result.campaign; saveCampaign(); }
  toast(result.message); renderHangarUI(); renderCampaignUI();
});
$('campaign-export').addEventListener('click', () => {
  if (campaignBlocked) return;
  captureCampaign();
  try {
    const blob = new Blob([serializeCampaign(campaign)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'Ordre_de_Cendre_Dossier.json'; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Dossier exporté avec la progression et le point de reprise.');
  } catch (error) { toast(`Export impossible : ${error.message}`); }
});
$('campaign-import').addEventListener('click', () => { $('campaign-file').value = ''; $('campaign-file').click(); });
$('campaign-file').addEventListener('change', async () => {
  const file = $('campaign-file').files?.[0]; if (!file) return;
  try {
    if (file.size > 2_000_000) throw new Error('Le fichier est trop volumineux.');
    pendingImport = parseCampaign(await file.text());
    if (inGame) returnToMenu();
    const reports = Object.keys(pendingImport.completed);
    $('campaign-import-summary').textContent = `${reports.length ? `Rapports conservés : ${reports.join(', ')}. ` : ''}${pendingImport.checkpoint ? `La mission ${pendingImport.activeMissionId} est en cours, avec son point de reprise.` : reports.length ? 'Les conséquences et l’état de l’atelier seront repris.' : 'Ce dossier est au hangar, avant le départ de MI01.'}`;
    closeDialogs(); $('campaign-import-dialog').showModal();
  } catch (error) { pendingImport = null; toast(`Dossier refusé : ${error.message}`); }
});
function replaceCampaign(next) {
  clearInput(); paused = true; inGame = false;
  $('menu').hidden = false; $('game-screen').hidden = true;
  campaign = openVoyage(next); campaignBlocked = false;
  selectedCampaignId = nextCampaignMissionId(campaign) || CAMPAIGN_MISSIONS.at(-1).id;
  if (activeMode === 'campaign') { game = null; $('resume').hidden = true; }
  saveCampaign({ replaceInvalid: true }); closeDialogs(); renderCampaignUI(); renderHangarUI(); showView('campaign');
}
$('campaign-confirm-import').addEventListener('click', () => { if (pendingImport) { replaceCampaign(pendingImport); pendingImport = null; toast('Dossier chargé.'); } });
$('campaign-new').addEventListener('click', () => { closeDialogs(); $('campaign-reset-dialog').showModal(); });
$('campaign-confirm-new').addEventListener('click', () => { replaceCampaign(createCampaign()); toast('Nouveau dossier ouvert. Tess vous attend au hangar.'); });
window.addEventListener('pagehide', () => captureCampaign());

let arenaView = 'tournament', arenaFighter = 'CER', arenaIllustrationLot = 'all';
function renderArena() {
  all('[data-arena]').forEach(el => { const active = arenaView === el.dataset.arena; el.classList.toggle('active', active); el.setAttribute('aria-selected', String(active)); });
  $('arena-content').innerHTML = renderArenaView(arenaView, { fighter: arenaFighter, lot: arenaIllustrationLot });
}
all('[data-arena]').forEach(el => el.addEventListener('click', () => { arenaView = el.dataset.arena; renderArena(); }));
$('arena-content').addEventListener('click', event => {
  const fighter = event.target.closest('[data-fighter]');
  if (fighter) { arenaFighter = fighter.dataset.fighter; renderArena(); return; }
  const lot = event.target.closest('[data-illustration-lot]');
  if (lot) { arenaIllustrationLot = lot.dataset.illustrationLot; renderArena(); return; }
  const illustration = event.target.closest('[data-arena-illustration]');
  if (illustration) { arenaIllustrationLot = illustrationLot(illustration.dataset.arenaIllustration); arenaView = 'gallery'; renderArena(); return; }
  if (event.target.closest('[data-arena-action="start"]')) toast('Le bracket et les récits sont livrés. Le duel 1 contre 1 reste au stade de la conception : aucune simulation de ring n’est encore branchée.');
});

function renderContractBoard() { $('contract-board').innerHTML = renderContracts(campaign, campaignBlocked); }
$('contract-board').addEventListener('click', event => {
  const button = event.target.closest('[data-contract]');
  if (!button || button.disabled) return;
  pendingMode = 'contract'; pendingCampaignId = button.dataset.contract; pendingReplay = Boolean(campaign.contracts[pendingCampaignId]); showBriefing();
});

function showView(next) {
  if (!['campaign', 'contracts', 'operations', 'arena', 'hangar', 'archives', 'settings'].includes(next)) return;
  view = next;
  if (next !== 'settings' && bindingCapture) { bindingCapture = null; renderBindings(); $('binding-status').textContent = 'Modification annulée.'; }
  all('.view').forEach(el => el.hidden = el.id !== `view-${next}`);
  all('.nav-item').forEach(el => { const active = el.dataset.view === next; el.classList.toggle('active', active); if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current'); });
  $('menu').classList.toggle('interior', !['campaign', 'operations'].includes(next));
  if (next === 'campaign') renderCampaignUI();
  if (next === 'contracts') renderContractBoard();
  if (next === 'arena') renderArena();
  if (next === 'hangar') renderHangarUI();
  if (next === 'archives') renderArchive();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
all('[data-view]').forEach(el => el.addEventListener('click', () => showView(el.dataset.view)));
document.querySelector('.brand').addEventListener('click', event => { event.preventDefault(); showView('campaign'); });

function renderMissionCards() {
  $('mission-cards').innerHTML = MISSIONS.map(m => `<button class="mission-card ${m.id === settings.missionId ? 'active' : ''}" data-mission="${m.id}" aria-pressed="${m.id === settings.missionId}"><span class="mission-number">${m.number}</span><span class="mission-meta"><span>${m.planet.toUpperCase()} / ${m.biome}</span>${records[m.id]?.completed ? '<span class="mission-check">✓</span>' : ''}</span><h3>${m.name}</h3><span class="mission-footer"><span>${m.difficulty}</span><span>${m.duration} ${m.id === settings.missionId ? '↗' : ''}</span></span></button>`).join('');
  $('exercise-cards').innerHTML = renderExerciseCards(EXERCISES, settings.missionId, id => records[id]?.completed);
  const exercise = EXERCISES.find(m => m.id === settings.missionId); $('exercise-sheet').hidden = !exercise; if (exercise) $('exercise-sheet').innerHTML = renderAdversarySheet(exercise, selectedWalker());
  all('[data-mission]').forEach(el => el.addEventListener('click', () => { settings.missionId = el.dataset.mission; saveSettings(); renderMissionCards(); audio.event('radio'); }));
  const w = selectedWalker(); $('assigned-walker').textContent = `${w.designation} ${w.name.toUpperCase()}`;
}
let kitTab = 'arm';
function renderKit() {
  $('kit-panel').innerHTML = renderEquipment({ walker: selectedWalker(), kit: selectedKit(), tab: kitTab, open: partOpen, missionName: id => CAMPAIGN_MISSIONS.find(m => m.id === id).name });
}
$('kit-panel').addEventListener('click', event => {
  const tab = event.target.closest('[data-kit-tab]'), part = event.target.closest('[data-kit-part]');
  if (tab && Object.hasOwn(EQUIPMENT_TABS, tab.dataset.kitTab)) kitTab = tab.dataset.kitTab;
  else if (part && !part.disabled) { settings.kits[selectedWalker().id] = withPart(selectedKit(), kitTab, part.dataset.kitPart); saveSettings(); audio.event('reload'); }
  else return;
  const focus = tab ? `[data-kit-tab="${kitTab}"]` : `[data-kit-part="${part.dataset.kitPart}"]`;
  renderHangarUI();
  document.querySelector(focus)?.focus({ preventScroll: true });
});
/** Samples need the decoded sheet; the sheet of a catalogue chassis arrives after the panel is drawn. */
function renderLiveryPanel() {
  const w = selectedWalker(), id = w.id;
  wearLivery(id, selectedLivery(id));
  $('livery-panel').innerHTML = renderLiveries({ walker: w, worn: selectedLivery(id), open: partOpen, missionName: item => CAMPAIGN_MISSIONS.find(m => m.id === item).name });
  const paint = () => all('[data-livery-sample]').forEach(canvas => drawLiverySample(canvas, id, canvas.dataset.liverySample));
  setTimeout(paint, 0); Promise.all([loadPaintedChassis(id), streamCore()]).then(() => { if (selectedWalker().id === id) paint(); });
}
$('livery-panel').addEventListener('click', event => {
  const choice = event.target.closest('[data-livery]'); if (!choice || choice.disabled) return;
  const id = choice.dataset.livery; if (id && !LIVERIES.some(item => item.id === id)) return;
  settings.liveries[selectedWalker().id] = id || undefined; saveSettings(); audio.event('reload'); renderLiveryPanel();
  document.querySelector(`[data-livery="${id}"]`)?.focus({ preventScroll: true });
});
function renderHangarUI() {
  const w = fitWalker(selectedWalker(), selectedKit(), null);
  renderKit();
  renderLiveryPanel();
  $('rig-class').textContent = `${w.legs} APPUIS / ${w.weight} TONNES`;
  $('rig-role').textContent = `${w.designation} / ${w.role}`;
  $('rig-name').textContent = w.name.toUpperCase();
  $('rig-description').textContent = w.description;
  $('rig-weapon').textContent = w.weapon; $('rig-secondary').textContent = w.secondary;
  $('rig-strength').textContent = `${w.strength}. Point de vigilance : ${w.weakness.toLowerCase()}. Départ avec ${w.ammo} tirs chargés, ${w.ammo * 8} en réserve et ${w.rockets} ${selectedKit().arm ? 'coups d’appoint' : 'roquettes'}. Les dépôts ne servent qu’une fois. ${machineLine(w)}`;
  $('rig-stats').innerHTML = [['BLINDAGE', Math.round(w.armor * 250)], ['MOBILITÉ', Math.round(w.speed)], ['DISSIPATION', Math.round(w.cooling * 4)]].map(([label, value]) => `<div class="rig-stat"><span>${label}</span><div class="meter"><i style="width:${clamp(value, 0, 100)}%"></i></div><b>${value}</b></div>`).join('');
  const waiting = rig => { const from = CONTRACTS.find(c => c.id === rig.unlock) || CAMPAIGN_MISSIONS.find(m => m.id === rig.unlock); return `${from.contract ? 'ÉPREUVE' : 'APRÈS'} ${rig.unlock} · ${from.name}`; };
  $('walker-cards').innerHTML = PLAYABLE_WALKERS.map(rig => { const aboard = chassisOpen(campaign, rig.id); return `<button class="walker-card ${w.id === rig.id ? 'active' : ''}" ${aboard ? `data-walker="${rig.id}"` : 'disabled'} aria-pressed="${w.id === rig.id}"><span class="legs-icon">${rig.legs === 2 ? 'II' : rig.legs === 4 ? 'IV' : 'VI'}</span><span><strong>${rig.designation} ${rig.name}</strong><small>${escapeHTML(aboard ? rig.profile.toUpperCase() : waiting(rig))}</small></span></button>`; }).join('');
  all('[data-walker]').forEach(el => el.addEventListener('click', () => { settings.walkerId = el.dataset.walker; saveSettings(); renderHangarUI(); renderMissionCards(); renderCampaignUI(); audio.event('reload'); }));
  renderCorps();
  renderWorkshop();
}
$('confirm-rig').addEventListener('click', () => { showView('campaign'); toast(`${selectedWalker().name} assigné à votre prochain déploiement.`); });

let corpsFilter = 'all', corpsSelected = 'WK14';
function renderCorps() {
  const allowed = corpsChassis(corpsFilter);
  if (!allowed.some(chassis => chassis.id === corpsSelected)) corpsSelected = allowed[0].id;
  $('walker-corps').innerHTML = renderWalkerCorps({ filter: corpsFilter, selected: corpsSelected });
}
$('walker-corps').addEventListener('click', event => {
  const filter = event.target.closest('[data-corps-filter]');
  if (filter) { corpsFilter = filter.dataset.corpsFilter; renderCorps(); return; }
  const chassis = event.target.closest('[data-corps-chassis]');
  if (chassis) { corpsSelected = chassis.dataset.corpsChassis; renderCorps(); }
});

$('archive-content').addEventListener('click', event => {
  const next = event.target.closest?.('[data-codex]')?.dataset.codex;
  if (CODEX_GROUPS[next]) { shelf = next; renderArchive(); document.querySelector(`[data-codex="${next}"]`)?.focus({ preventScroll: true }); }
});
all('[data-archive]').forEach(el => el.addEventListener('click', () => { archive = el.dataset.archive; renderArchive(); }));
function relayArchive() {
  const r = campaign.completed.MI12;
  if (!r) return '';
  const rows = campaignReceiptFacts(r).map(([label, value]) => `<tr><th scope="row">${escapeHTML(label)}</th><td>${escapeHTML(value)}</td></tr>`).join('');
  const wording = r.ordersCopied ? `<blockquote class="source-wording">${escapeHTML(RELAY_COMMAND_EXCERPT)}</blockquote>` : '<p>La source n’a pas été copiée intégralement. Aucun texte des commandes n’est reconstitué.</p>';
  return `<section class="nacre-dossiers relay-dossiers" aria-label="Dossier du troisième relais"><p class="eyebrow">THYR / ORDRES INDUSTRIELS</p><details class="dossier-detail"><summary>Le troisième relais <span>${r.ordersCopied ? 'Copie conservée' : 'Copie absente'}</span></summary>${wording}<div class="dossier-table-wrap"><table><caption>Interventions réellement accomplies</caption><tbody>${rows}</tbody></table></div><p>Ces commandes concernent le traitement local de Thyr. Leur possession ne constitue ni une preuve politique globale, ni une autorisation de diffusion publique, ni une défection.</p></details></section>`;
}
function sortieArchive() {
  const table = (caption, head, rows) => `<div class="dossier-table-wrap"><table><caption>${escapeHTML(caption)}</caption><thead><tr>${head.map(item => `<th scope="col">${escapeHTML(item)}</th>`).join('')}</tr></thead><tbody>${rows.map(([name, ...cells]) => `<tr><th scope="row">${escapeHTML(name)}</th>${cells.map(cell => `<td>${escapeHTML(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return SORTIE_IDS.filter(id => campaign.completed[id]).reverse().map(id => {
    const r = campaign.completed[id], a = sortieRules(id).ui.archive(r), mission = CAMPAIGN_MISSIONS.find(item => item.id === id);
    return `<section class="nacre-dossiers workshop-dossiers" aria-label="${escapeHTML(mission.name)}"><p class="eyebrow">${escapeHTML(`${mission.planet} / ${mission.name}`.toLocaleUpperCase('fr-FR'))}</p><details class="dossier-detail"><summary>${escapeHTML(a.title)} <span>${escapeHTML(a.state)}</span></summary>${a.paragraphs.map(text => `<p>${escapeHTML(text)}</p>`).join('')}${a.tables.map(item => table(...item)).join('')}</details></section>`;
  }).join('');
}
function workshopArchive() {
  const r = campaign.completed.MI14;
  if (!r) return '';
  const rows = r.roster.workers.map(w => `<tr><th scope="row">${escapeHTML(w.name)}</th><td>${w.mechanic ? 'Mécanicien' : 'Ouvrier'}${w.displaced ? ' · arrivé de Nacre avant le recensement connu' : ' · atelier local'}</td><td>${w.alive ? w.sheltered ? 'Vivant à la galerie' : 'Vivant sur le site' : 'Perdu'}</td><td>${w.mechanic && w.alive && w.sheltered && r.mechanicsAvailable > 0 ? 'Disponible sur place' : 'Aucune disponibilité acquise'}</td></tr>`).join('');
  return `<section class="nacre-dossiers workshop-dossiers" aria-label="Dossier de l’atelier de Kharon"><p class="eyebrow">KHARON / LES MAINS NOIRES</p><details class="dossier-detail"><summary>Le lot et les ouvriers <span>${r.workersAlive} vivants · ${r.workersLost} perdus</span></summary><p>${r.workersHeard ? 'L’explication des ouvriers a été recueillie.' : 'Aucune explication ouvrière n’a été recueillie.'} ${r.nacreAccountRecorded ? 'Les déplacés racontent une arrivée antérieure dans cet atelier ; leurs noms ne sont pas ajoutés aux anciens recensements de Nacre.' : 'Aucun récit des déplacés n’a été recueilli.'}</p><div class="dossier-table-wrap"><table><caption>Personnes présentes dans l’atelier</caption><thead><tr><th scope="col">Nom</th><th scope="col">Situation</th><th scope="col">État au rapport</th><th scope="col">Coopération</th></tr></thead><tbody>${rows}</tbody></table></div><p>${r.lotRecordCopied ? 'Le constat local de sabotage a été copié à bord.' : 'Le relevé du lot est absent du dossier.'} ${r.pt03CrossReferenced ? 'La série est rapprochée de PT03 acquise lors du convoi.' : 'Aucun rapprochement avec PT03 n’est établi.'} ${r.coolerDestroyed ? r.coolerRepaired ? 'Le refroidisseur a été détruit après sa réparation.' : 'Le refroidisseur a été détruit.' : r.coolerRepaired ? 'Le refroidisseur a été réparé sur place.' : 'Le refroidisseur reste en panne.'}</p><p>${r.productionOnline ? 'La reprise de production a été accomplie.' : r.strikePreserved ? 'L’arrêt de la chaîne a été maintenu.' : 'La chaîne reste inactive.'} ${r.mechanicsAvailable} mécaniciens sont disponibles sur place. Leur accord ne constitue pas un recrutement et aucune diffusion publique n’est autorisée.</p></details></section>`;
}
function foundryArchive() {
  const r = campaign.completed.MI13;
  if (!r) return '';
  const cargo = r.roster.cargo.map((c, i) => `<tr><th scope="row">Caisse ${i + 1}</th><td>${c.destroyed ? 'Détruite' : c.hp < c.maxHp ? 'Endommagée' : 'Intacte'}</td><td>${c.markingCopied ? 'Marquage copié' : 'Aucun marquage acquis'}</td><td>${c.transferred ? c.bay === 'quarantine' ? 'Transférée en quarantaine' : 'Transférée au dépôt' : c.destroyed ? 'Perte consignée' : 'Non transférée'}</td></tr>`).join('');
  return `<section class="nacre-dossiers foundry-dossiers" aria-label="Dossier de provenance de Kharon"><p class="eyebrow">KHARON / PROVENANCE DES PIÈCES</p><details class="dossier-detail"><summary>Pièces de rechange <span>${r.pt03Acquired ? 'PT03 conservé' : 'PT03 absent'} · ${r.cargoTransferred} transferts</span></summary><p>${r.manifestCopied ? 'Le bordereau a été copié à bord.' : 'Aucun bordereau exploitable n’est conservé.'} ${r.analysisCompleted ? 'Tess a achevé l’analyse des pièces disponibles.' : 'L’analyse de Tess n’a pas été achevée.'}</p><div class="dossier-table-wrap"><table><caption>Sources et destination physique</caption><thead><tr><th scope="col">Source</th><th scope="col">État matériel</th><th scope="col">Copie</th><th scope="col">Destination</th></tr></thead><tbody>${cargo}</tbody></table></div><p>${r.pt03Acquired ? 'PT03 rapproche les deux marquages, le bordereau et l’analyse.' : 'Les conditions de PT03 ne sont pas réunies.'} ${r.pt01CrossReferenced ? 'Le journal PT01 déjà acquis peut être recoupé.' : 'Aucun recoupement avec PT01 n’est établi.'} ${r.relayCrossReferenced ? 'Les commandes copiées dans MI12 sont rapprochées de cette provenance.' : 'Aucun recoupement avec les commandes MI12 n’est établi.'} La chaîne politique complète et la diffusion publique restent hors de ce dossier.</p></details></section>`;
}
function voiceArchive() {
  const r = campaign.completed.MI11;
  if (!r) return '';
  const nests = r.roster.nests.map((n, i) => `<tr><th scope="row">Site de ponte ${i + 1}</th><td>${n.destroyed ? 'Perdu' : n.hp < n.maxHp ? 'Endommagé' : 'Intact'}</td><td>${n.disturbance} perturbations relevées</td></tr>`).join('');
  const comparisons = VOICE_TRANSLATION_PAIRS.map(pair => `<tr><td>${r.translationCopied ? escapeHTML(pair.imperial) : 'Traduction impériale non copiée'}</td><td>${r.testimonyRecorded ? escapeHTML(pair.leth) : 'Aucune restitution enregistrée de Leth'}</td></tr>`).join('');
  const wording = `<div class="dossier-table-wrap"><table><caption>Restitutions françaises des messages · origine et permissions conservées</caption><thead><tr><th scope="col">Traduction impériale copiée</th><th scope="col">Sens expliqué par Leth pendant l’échange enregistré</th></tr></thead><tbody>${comparisons}</tbody></table></div>${r.warningCopied ? '<p>L’enregistrement de la source est conservé pour le recoupement. Les phrases françaises ci-dessus ne sont pas la langue Khelt brute.</p>' : '<p>La source originale n’a pas été copiée. Une restitution de Leth, si elle a été enregistrée, ne remplace pas cette pièce manquante.</p>'}`;
  const consent = r.consentWithdrawn ? (r.testimonyRecorded ? 'Leth a retiré sa coopération. L’enregistrement achevé demeure conservé, sans promettre un nouvel entretien.' : 'Leth a retiré sa coopération. Aucun enregistrement achevé n’est conservé.') : r.consentRefused ? 'Leth a refusé l’enregistrement ; aucun témoignage n’est ajouté à sa place.' : r.consentGranted ? 'Leth a autorisé un enregistrement privé pour le dossier. Cette permission ne couvre aucune diffusion publique.' : 'Aucun accord à enregistrer n’a été reçu.';
  return `<section class="nacre-dossiers voice-dossiers" aria-label="Dossier de la voix de Thyr"><p class="eyebrow">THYR / ÉCOUTE ET INTERPRÉTATION</p><details class="dossier-detail"><summary>Une voix au ras du sol <span>${r.te01Acquired ? 'TE01 conservé' : 'TE01 absent'} · ${r.nestsIntact} sites intacts · ${r.lethAlive ? 'Leth vivant' : 'Leth perdu'}</span></summary><p>${r.signalsRecorded} signaux exploitables conservés parmi ${r.readingsTaken} relevés. ${r.warningCopied ? 'L’avis original a été copié.' : 'Aucune copie de l’avis original n’a été obtenue.'} ${r.translationCopied ? 'La traduction impériale a été copiée séparément.' : 'La traduction impériale n’a pas été conservée.'} ${r.testimonyRecorded ? 'L’échange privé a été achevé et enregistré.' : 'Aucun témoignage achevé n’est conservé.'}</p><p>${consent}</p>${wording}<div class="dossier-table-wrap"><table><caption>État des sites à l’extraction</caption><thead><tr><th scope="col">Site</th><th scope="col">État matériel</th><th scope="col">Approche</th></tr></thead><tbody>${nests}</tbody></table></div><p>${r.emitterLost ? 'L’émetteur a été détruit.' : r.emitterSeized ? 'L’émetteur a été physiquement saisi.' : r.emitterOnline ? 'La liaison locale a été rétablie.' : 'La liaison demeure inactive.'} ${r.witnessAvailable ? 'Leth demeure un interlocuteur disponible dans la vallée.' : 'La disponibilité du témoin n’est pas acquise.'} Aucun recrutement, aucune alliance militaire et aucune autorisation publique ne découlent de ce rapport.</p><p>${r.te01Acquired ? 'TE01 établit que des avertissements d’évacuation ont été reçus et déformés. Les commandes industrielles et la chaîne politique restent à recouper.' : 'Les pièces nécessaires à TE01 ne sont pas toutes réunies. Les absences restent inscrites.'}</p></details></section>`;
}

function chemicalArchive() {
  const r = campaign.completed.MI10;
  if (!r) return '';
  const tanks = r.roster.tanks.map((t, i) => `<tr><th scope="row">Cuve ${i + 1}</th><td>${t.identified ? escapeHTML(chemicalTankRole(t.role)) : 'Composition non relevée'}</td><td>${t.destroyed ? 'Détruite' : t.secured ? 'Isolée' : 'Non isolée'} · ${t.identified ? 'marquage copié' : 'aucun marquage conservé'}</td></tr>`).join('');
  const canals = r.roster.canals.map((c, i) => `<tr><th scope="row">Canal ${i + 1}</th><td>${c.destroyed ? 'Ouvrage rompu' : c.covered ? 'Pontage préservé' : 'Canal sans couverture'}</td><td>${decimal(c.contamination)} unités reçues · ${c.contamination >= 20 ? 'contaminé' : 'sous le seuil de contamination'}</td></tr>`).join('');
  return `<section class="nacre-dossiers chemical-dossiers" aria-label="Dossier du champ de Thyr"><p class="eyebrow">THYR / PRÉLÈVEMENT ET EAU DU VILLAGE</p><details class="dossier-detail"><summary>Le champ que personne n’a semé <span>${r.pt02Acquired ? 'PT02 conservé' : 'PT02 absent'} · ${r.canalsIntact} canaux intacts · ${r.homesHabitable} habitats préservés</span></summary><p>${r.sampleCollected ? 'Le prélèvement a été accompli et sa matière conservée à bord.' : 'Le prélèvement n’a pas pu être conservé ; le rapport ne le reconstitue pas.'} ${r.orisonRecordCopied ? 'Une copie du registre matériel relie les lots aux terraformes d’Orison.' : 'Aucune copie du registre matériel n’a été obtenue.'} ${r.pt02Acquired ? 'PT02 associe ce prélèvement aux trois marquages et au registre. La chaîne complète de fabrication, de financement et de commandement reste à établir.' : 'Les pièces réunies ne suffisent pas à constituer PT02.'}</p><div class="dossier-table-wrap"><table><caption>Relevés et états matériels à l’extraction</caption><thead><tr><th scope="col">Élément</th><th scope="col">Relevé</th><th scope="col">État conservé</th></tr></thead><tbody>${tanks}${canals}</tbody></table></div><p>${decimal(r.spillReleased)} unités ont quitté les cuves : ${decimal(r.spillRetained)} retenues au collecteur, ${decimal(r.spillDelivered)} arrivées en aval. ${r.waterRestored ? 'La circulation de l’eau a été rétablie.' : 'L’alimentation n’a pas pu être rétablie.'} ${r.villageHabitable ? 'Les canaux préservés permettent au village de rester habitable.' : 'Les dommages ou la contamination compromettent l’habitabilité du village.'} Aucun effectif d’habitants n’est inventé par ce relevé.</p></details></section>`;
}

function thyrArchive() {
  const r = campaign.completed.MI09;
  if (!r) return '';
  const phase = { arrived: 'Verger atteint', displaced: 'Zone d’exclusion atteinte', lost: 'Perdu' };
  const animals = r.roster.migrators.map((a, i) => `<tr><th scope="row">Longue-dorse ${i + 1} · ${a.age === 'young' ? 'jeune' : 'adulte'}</th><td>${escapeHTML(phase[a.phase] || 'Trajet en cours')}</td><td>${a.destroyed ? 'Décès constaté' : `${Math.round(a.hp / a.maxHp * 100)} % d’intégrité`}</td></tr>`).join('');
  const homes = r.roster.homes.map((h, i) => `<tr><th scope="row">Habitat suspendu ${i + 1}</th><td>${h.habitable ? 'Habitable' : h.destroyed ? 'Détruit' : 'Support perdu'}</td><td>${h.supported ? 'Colonne et racine porteuses' : 'Continuité porteuse perdue'}</td></tr>`).join('');
  return `<section class="nacre-dossiers thyr-dossiers" aria-label="Relevé de Thyr"><p class="eyebrow">THYR / PREMIER RELEVÉ DE LA VALLÉE</p><details class="dossier-detail"><summary>La route des vivants <span>${r.migratorsArrived} au verger · ${r.migratorsLost} pertes · ${r.homesHabitable} habitats habitables</span></summary><p>${r.hamletsRecorded ? 'Deux habitats suspendus et la migration ont été relevés sur place, malgré leur omission sur la carte militaire.' : 'Le relevé reste incomplet.'} Les quatre animaux sont ceux rencontrés dans cette vallée. Aucun habitant de Nacre n’est attribué à ces maisons.</p><div class="dossier-table-wrap"><table><caption>Destinations et supports matériellement constatés</caption><thead><tr><th scope="col">Élément</th><th scope="col">État au départ</th><th scope="col">Constat</th></tr></thead><tbody>${animals}${homes}</tbody></table></div><p>${r.harvestFragile ? 'Le passage a fragilisé les récoltes.' : 'Les quatre migrateurs ont atteint les vergers.'} ${r.logisticsArrived ? 'Le transport logistique a atteint son point d’arrivée.' : 'Son arrivée n’est pas constatée.'} ${r.localsHeard ? 'Les habitants ont été écoutés par la liaison locale.' : 'Aucune aide locale n’a été obtenue.'}</p></details></section>`;
}

function nacreArchive() {
  const medical = campaign.completed.MI07, departure = campaign.completed.MI08;
  if (!medical && !departure) return '';
  const row = (label,value) => `<tr><th scope="row">${escapeHTML(label)}</th><td>${escapeHTML(value)}</td></tr>`;
  let html = '<section class="nacre-dossiers" aria-label="Pièces et destinations de Nacre"><p class="eyebrow">NACRE / PIÈCES CONSERVÉES</p>';
  if (medical) {
    const checks = [
      ['Accord à l’examen',medical.consentObtained ? 'Recueilli auprès de l’équipe' : 'Non recueilli'],
      ['Caisse du véhicule',medical.medicalCargoVerified ? 'Cargaison sanitaire examinée et vérifiée' : 'Aucune cargaison vérifiable'],
      ['Balise et attaches',medical.fixingsPreserved ? 'Récupérées et conservées' : 'Non récupérées'],
      ['Journal de la balise',medical.beaconLogCopied ? 'Copie conservée' : 'Aucune copie'],
      ['Origine de la pose','À recouper : le matériel seul n’identifie pas le donneur d’ordre'],
      ['Accord à témoigner',medical.witnessConsent ? medical.witnessAvailable ? 'Recueilli ; témoin vivant au bilan des Salines' : 'Recueilli ; témoin décédé avant le bilan' : 'Aucun accord recueilli'],
      ['Transmission à Mara',medical.maraContacted ? 'Relevé effectivement transmis par radio' : 'Aucune transmission'],
    ];
    html += `<details class="dossier-detail"><summary>Dossier sanitaire des Salines <span>${medical.beaconRecovered ? 'Pièces récupérées' : 'Pièces manquantes'}</span></summary><p>Le constat sanitaire, les pièces matérielles et l’accord à témoigner sont conservés séparément.</p><div class="dossier-table-wrap"><table><caption>Pièces du premier rapport des Salines</caption><tbody>${checks.map(([a,b])=>row(a,b)).join('')}</tbody></table></div></details>`;
  }
  if (departure) {
    const roles = {refugee:'Passager du chenal',resident:'Habitant des Trois-Vannes',patient:'Patient des Salines',staff:'Soignant des Salines',crew:'Équipier de Rive-Courte',technician:'Technicien de la digue',mara:'Mara Eren',harbourmaster:'Responsable du quai'};
    const phase = {arrived:'Arrivé au refuge',local:'Accueil local atteint',lost:'Décédé à Aval',offsite:'N’a pas rejoint le quai'};
    const counters = {};
    const people = departure.roster.people.map(person => {
      counters[person.role]=(counters[person.role]||0)+1;
      const label=roles[person.role]+(['mara','harbourmaster'].includes(person.role)?'':` ${counters[person.role]}`);
      const boat=departure.roster.boats.find(b=>b.id===person.boatId);
      return `<tr><th scope="row">${escapeHTML(label)}</th><td>${escapeHTML(phase[person.phase]||'Bilan en cours')}</td><td>${person.departed ? `Départ acquis · ${escapeHTML(boat?.name||'bateau')}` : 'Aucun départ acquis'}</td><td>${person.consent ? 'Accord recueilli' : 'Aucun accord de départ'}</td></tr>`;
    }).join('');
    html += `<details class="dossier-detail"><summary>Registre des personnes d’Aval <span>${departure.peopleArrived} au refuge · ${departure.peopleLocal} à Aval · ${departure.peopleLost} pertes</span></summary><p>Les numéros distinguent les personnes recensées à Aval. Les rapports antérieurs restent conservés tels qu’ils ont été signés.</p><div class="dossier-table-wrap"><table><caption>Destinations et départs individuellement constatés</caption><thead><tr><th scope="col">Personne</th><th scope="col">Dernier état</th><th scope="col">Trajet</th><th scope="col">Accord</th></tr></thead><tbody>${people}</tbody></table></div><p class="muted">${departure.registryCopied ? 'Les pages de relogement ont été copiées : lieu d’origine, accueil annoncé et obligation de travail peuvent être confrontés.' : 'Le support de relogement est perdu. Un nom absent ne permet pas de conclure à un décès.'}</p></details>`;
  }
  return html + '</section>';
}

function renderArchive() {
  all('[data-archive]').forEach(el => { const active = archive === el.dataset.archive; el.classList.toggle('active', active); el.setAttribute('aria-selected', String(active)); });
  if (archive === 'doctrine') {
    $('archive-content').innerHTML = `<div class="doctrine-layout"><div><blockquote>« Une frontière n’est pacifiée que lorsque nos convois peuvent la traverser. »</blockquote><p>Vous êtes la lieutenante <strong>Sera Vey</strong>, pilote de marcheur au service de l’Empire d’Orthe. On vous a appris à voir une carte, un objectif et un ordre. Depuis le cockpit, les fenêtres des maisons paraissent minuscules.</p><p>Sur Vesper, votre première affectation consiste à escorter des filtres jusqu’au poste des mineurs. <strong>Tess Ardan</strong> veille sur vos appuis. <strong>Sami Pell</strong> conduit le camion. Le Major Holt attend un couloir dégagé et une livraison signée. Depuis le siège du pilote, il vous faudra aussi regarder ce qui se trouve entre les bornes de l’ordre.</p></div><div><p class="eyebrow">EXTRAIT DU MANUEL DE PILOTAGE</p><p>Préservez vos appuis. Ancrez le châssis avant un tir prolongé. Un canon surchauffé ne vaut plus rien ; une articulation détruite vous condamne à rester là.</p><p>Identifiez ce qui se trouve sous vos pieds. Les repères civils sont cyan. Une silhouette petite n’est pas une cible.</p><div class="dossier-stamp">DOSSIER PERSONNEL : SERA VEY<br>AFFECTATION : VIIe CORPS EXPÉDITIONNAIRE<br>ACCÈS : FRONTIÈRE EXTÉRIEURE</div></div></div>`;
  } else if (archive === 'worlds') {
    $('archive-content').innerHTML = renderWorlds(campaign);
  } else if (archive === 'codex') {
    $('archive-content').innerHTML = renderCodex(campaign, shelf);
  } else if (archive === 'facts') {
    $('archive-content').innerHTML = `<p class="muted">Ce que le bord a lu, copié, entendu ou perdu, dans l’ordre des rapports classés. Une source détruite reste une perte.</p>${renderFacts(campaign)}`;
  } else if (archive === 'factions') {
    $('archive-content').innerHTML = renderPowers(campaign);
  } else {
    const finished = SIMULATIONS.filter(m => records[m.id]?.completed);
    const official = [...Object.values(campaign.completed), ...Object.values(campaign.contracts)].map(r => {
      const facts = campaignReceiptFacts(r).map(([label, value]) => `${escapeHTML(label)} : ${escapeHTML(value)}`).join('<br>');
      return `<article class="record-card"><div><p class="eyebrow">${campaign.contracts[r.missionId] ? 'CONTRAT' : 'CAMPAGNE'} / ${r.missionId} / PREMIÈRE RÉUSSITE</p><h3>${escapeHTML(r.missionName)}</h3><p>${escapeHTML(r.walkerName)} · ${timeLabel(r.elapsed)}</p></div><div><p>${facts}<br>${escapeHTML(r.decisionLabel)}</p></div></article>`;
    }).join('');
    const simulations = finished.length ? finished.map(m => { const r = records[m.id]; return `<article class="record-card"><div><p class="eyebrow">SIMULATION / ${m.planet.toUpperCase()} / ${m.exercise ? 'RECONSTITUTION' : 'OPÉRATION'} ${m.number}</p><h3>${m.name}</h3><p>${escapeHTML(r.walker || 'Marcheur')} · ${timeLabel(Number(r.time) || 0)}</p></div><div><p>${m.exercise ? '' : `Preuves récupérées : ${Number(r.evidence) || 0}<br>`}Pertes civiles : ${Number(r.collateral) || 0}<br>${m.exercise ? `Adversaires neutralisés : ${Number(r.kills) || 0}` : `Décision : ${r.choice === 'defy' ? 'Ordre contesté' : 'Ordre exécuté'}`}</p></div></article>`; }).join('') : '<p class="muted">Aucun rapport de simulation. Les exercices sont indépendants du dossier de campagne.</p>';
    $('archive-content').innerHTML = sortieArchive() + workshopArchive() + foundryArchive() + relayArchive() + voiceArchive() + chemicalArchive() + thyrArchive() + nacreArchive() + official + (!official && !finished.length ? '<p class="eyebrow">AUCUN RAPPORT CLASSÉ</p><h3>Votre première marche vous attend.</h3>' : '') + simulations;
  }
}

function renderBindings() {
  $('binding-list').innerHTML = CONTROL_ACTIONS.map(a => `<div class="binding-row"><span>${escapeHTML(a.label)}</span><button type="button" class="binding-button" data-binding="${a.id}" aria-pressed="${bindingCapture === a.id}" aria-label="Modifier la touche : ${escapeHTML(a.label)}. ${escapeHTML(keyLabel(a.id))}">${bindingCapture === a.id ? 'APPUYEZ SUR UNE TOUCHE…' : escapeHTML(keyLabel(a.id))}</button></div>`).join('');
  all('[data-binding]').forEach(el => el.addEventListener('click', () => {
    bindingCapture = el.dataset.binding; clearInput();
    $('binding-status').textContent = `${CONTROL_ACTIONS.find(a => a.id === bindingCapture).label} : appuyez sur une touche. Échap annule.`;
    renderBindings(); document.querySelector(`[data-binding="${bindingCapture}"]`)?.focus();
  }));
  $('manual-help').textContent = `En marche manuelle, maintenez une direction puis alternez ${keyLabel('stepA')} et ${keyLabel('stepB')}. Les quadrupèdes déplacent leurs diagonales ; les hexapodes leurs tripodes.`;
  $('assist-description').textContent = `Maintenir une direction alterne les appuis. Désactivée : utilisez ${keyLabel('stepA')} et ${keyLabel('stepB')} pour chaque groupe.`;
  $('keyboard-hints').innerHTML = [['left','MARCHE ←'],['right','MARCHE →'],['brace','ANCRAGE'],['vent','PURGE'],['repair','RADIATEUR'],['high','HAUT'],['low','BAS'],['power','ÉNERGIE'],['interact','INTERACTION']].map(([id,label]) => `<span><kbd>${escapeHTML(keyLabel(id))}</kbd> ${label}</span>`).join('') + '<span id="assist-hint"></span>';
  $('briefing-controls').innerHTML = `<kbd>${escapeHTML(keyLabel('left'))} / ${escapeHTML(keyLabel('right'))}</kbd> Marcher <kbd>Souris</kbd> Viser / tirer <kbd>${escapeHTML(keyLabel('interact'))}</kbd> Interagir`;
  $('pause-controls').textContent = `${keyLabel('brace')} : ancrage · ${keyLabel('vent')} : purge · ${keyLabel('reload')} : recharger · ${keyLabel('interact')} : interagir`;
  $('game-canvas').setAttribute('aria-label', `Champ de bataille. ${keyLabel('left')} et ${keyLabel('right')} pour marcher, souris pour viser, clic pour tirer. ${keyLabel('repair')} pour réparer le radiateur à l’arrêt. ${keyLabel('pause')} pour la pause.`);
}
function refreshGamepad() {
  if (!hasPageFocus()) { suspendForFocus(); return; }
  let devices = [];
  try { devices = navigator.getGamepads?.() || []; } catch { /* Browser permissions may hide devices. */ }
  padState = gamepad.sample(devices);
  const status = { disconnected: 'Aucune manette standard détectée.', unsupported: 'Manette détectée sans disposition standard : utilisez le clavier ou la souris.', release: 'Relâchez les commandes de la manette pour reprendre.', ready: 'Manette standard prête en mission.' }[padState.status];
  if ($('gamepad-status').textContent !== status) $('gamepad-status').textContent = status;
  if (padState.input.pausePressed && inGame && game?.status === 'playing' && !game.decision.active) {
    if ($('pause-dialog').open) resumeMission(); else if (!paused) pauseMission();
  }
}
$('bindings-reset').addEventListener('click', () => { bindingCapture = null; settings.bindings = defaultBindings(); saveSettings(); renderBindings(); $('binding-status').textContent = 'Touches par défaut rétablies.'; });

function applySettings() {
  $('difficulty').value = settings.difficulty;
  for (const key of ['assist', 'shake', 'motion', 'contrast', 'softFlash', 'soundText']) $(key).checked = settings[key];
  for (const key of ['volume', 'music']) $(key).value = settings[key];
  for (const key of ['graphics', 'latch', 'pace', 'hints', 'sharp']) $(key).value = settings[key];
  latch.reset();
  document.body.classList.toggle('reduced-motion', settings.motion);
  document.body.classList.toggle('high-contrast', settings.contrast);
  document.body.classList.toggle('manual-gait', !settings.assist);
  audio.setVolume(settings.volume / 100); audio.setMusic(settings.music / 100);
  renderBindings();
  if (game?.status === 'playing') commandGame(game, 'assist', settings.assist);
}
const LISTS = ['difficulty', 'graphics', 'latch', 'pace', 'hints', 'sharp'];
for (const key of [...LISTS, 'assist', 'shake', 'motion', 'contrast', 'softFlash', 'soundText', 'volume', 'music']) $(key).addEventListener('input', () => { settings[key] = LISTS.includes(key) ? $(key).value : ['volume', 'music'].includes(key) ? Number($(key).value) : $(key).checked; applySettings(); saveSettings(); });

function showBriefing() {
  const m = pendingMode === 'campaign' ? CAMPAIGN_MISSIONS.find(m => m.id === pendingCampaignId) : pendingMode === 'contract' ? CONTRACTS.find(m => m.id === pendingCampaignId) : selectedMission(), w = PLAYABLE_WALKERS.find(item => item.id === m.walkerId) || selectedWalker();
  const transit = pendingMode === 'campaign' ? missionTransit(m.id, CAMPAIGN_MISSIONS) : 0;
  streamPlanet(m.planetId, { contract: Boolean(m.contract), exercise: m.exercise && m.id, grounds: m.id }); // Reading the briefing covers most of the loading time.
  $('briefing-planet').textContent = `${pendingMode === 'contract' ? 'CONTRAT' : pendingMode === 'campaign' ? 'MISSION' : 'SIMULATION'} ${m.number} / ${m.planet.toUpperCase()} / ${m.biome}${pendingMode === 'campaign' ? ` / ${missionDate(m.id)}${transit ? ` · ${transit} jours de Ligne` : ''}` : ''}`;
  $('briefing-title').textContent = m.name; $('briefing-quote').textContent = m.briefing;
  $('briefing-description').textContent = m.description; $('briefing-tip').textContent = pendingMode === 'contract' && pendingReplay ? `${controlsText(m.hint)} Contrat déjà rempli : votre premier résultat reste au dossier.` : pendingMode === 'campaign' && pendingReplay ? `${controlsText(m.hint)} Relecture : votre dossier, vos ressources et vos choix conservés restent ceux de la première réussite.` : pendingMode === 'campaign' && campaign.checkpoint ? `${controlsText(m.hint)} Ce départ recommence la mission. Fermez ce briefing et choisissez « Reprendre » pour utiliser la dernière liaison.` : controlsText(m.hint);
  if (pendingMode === 'campaign' && m.id === 'MI02') {
    const vesper = campaign.world.vesper;
    $('briefing-description').textContent += ` ${vesper.servicesInterrupted ? 'Tess a laissé une équipe auprès des maisons privées d’alimentation. La conduite attend toujours ses raccords.' : vesper.pipeRepaired ? 'L’équipe de Tess a remis la conduite en service avant votre départ.' : 'La conduite du couloir quarante-deux est restée intacte.'} ${vesper.noticeFiled ? 'Sami a fait parvenir une copie de votre signalement aux Cales-Basses ; les filtres supplémentaires restent attendus.' : 'Les Cales-Basses attendent toujours une réponse. Sami veut vérifier lui-même le chargement de ce train.'}`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI03') {
    const rail = campaign.completed.MI02;
    if (rail) $('briefing-description').textContent += ` ${rail.hostagesRescued ? `Sami a accompagné ${rail.hostagesRescued} survivant${rail.hostagesRescued > 1 ? 's' : ''} du train au poste de soins.` : 'Sami a transmis le bilan du train : aucun ouvrier n’a pu être ramené vivant.'} ${rail.recordFiled ? 'Votre signalement est au dossier de Holt ; Tess vous demande de consigner les faits avec la même précision.' : 'Le compte rendu ferroviaire est resté scellé. Tess veut comprendre à qui servent ces émetteurs.'}`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI04') {
    const vesper = campaign.world.vesper, rail = vesper.rail, network = vesper.communications;
    $('briefing-description').textContent += ` ${vesper.servicesInterrupted ? 'La conduite est hors service : relancez la pompe mobile sur place.' : vesper.pipeRepaired ? 'La conduite réparée alimente de nouveau le circuit de refroidissement.' : 'La conduite préservée alimente déjà le circuit de refroidissement.'} ${rail.hostagesRescued > 0 ? 'Les ouvriers libérés du train guideront vos manœuvres : quatre secondes par vanne.' : 'Sans renfort du train, comptez sept secondes par vanne.'} ${network.witnessAvailable ? 'Le canal du dispensaire est ouvert. Utilisez le terminal de liaison si vous souhaitez parler au contact.' : 'Le canal du dispensaire ne permet aucun contact. Le journal du poste reste à inspecter.'}`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI05') {
    const vesper = campaign.world.vesper;
    $('briefing-description').textContent += ` ${vesper.industrial.technicalEvidence ? 'Tess a rangé la copie du journal de Vesper. Le travail sur le chenal ne permet pas encore d’en expliquer les références militaires.' : 'Le journal de Vesper manque au dossier. Holt maintient pourtant votre nouvelle affectation : rouvrir le chenal.'} ${vesper.rail.hostagesRescued ? 'Sami se souvient du wagon et de ses survivants. Il veut regarder ce que transportent ces barges.' : 'Sami n’a pas oublié les ouvriers morts dans le train. Il demande de vérifier les personnes à bord avant le premier tir.'}`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI06') {
    const passage = campaign.world.nacre.passage;
    const fuel = pendingReplay && campaign.completed.MI06 ? campaign.resources.fuel + campaign.completed.MI06.fuelSpent : campaign.resources.fuel;
    $('briefing-description').textContent += ` ${passage.channelOpen && passage.refugeesPassed === 12 ? 'Le passage accompli permet aux techniciens d’arriver par le quai.' : 'Le passage du chenal n’a pas été sûr : les techniciens prennent la passerelle haute.'} ${fuel === 2 ? 'Deux lots peuvent alimenter une pompe auxiliaire après branchement. Ils seront réellement dépensés à l’achèvement, même si la sortie échoue ensuite.' : 'Aucun lot n’est disponible. La dérivation manuelle reste praticable.'} Les dix habitants de ce chantier ne sont pas les douze passagers du chenal.`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI07') {
    const dike = campaign.world.nacre.dike;
    const mainRamp = dike.panelsLocked === 1 && !dike.emergencyShoring && dike.dikeFatigue < 65;
    $('briefing-description').textContent += ` ${mainRamp ? 'Le panneau verrouillé, sous le seuil de fatigue de 65 %, permet la rampe principale.' : 'L’état du panneau impose la rampe secondaire : le trajet sera plus long à protéger.'} ${dike.techniciansAlive ? `${dike.techniciansAlive} technicien${dike.techniciansAlive > 1 ? 's ont survécu' : ' a survécu'} à la digue ; demandez leur aide sur place.` : 'Aucun technicien de la digue ne peut aider ; la préparation manuelle reste possible.'} L’ambulance transporte quatre patients et deux membres d’équipe, distincts des personnes des missions précédentes. Aucun carburant supplémentaire n’est attribué.`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI08') {
    const n = campaign.world.nacre;
    $('briefing-description').textContent += ` Les rapports précédents conservent ${n.passage.refugeesPassed} passagers du chenal, ${n.dike.residentsSafe} habitants mis à l’abri et ${n.ambulance.patientsArrived} patients arrivés à l’accueil sanitaire. Il faut les retrouver et leur proposer les places disponibles. ${n.passage.smugglerVerified ? 'Vann a déjà été contacté : une nouvelle demande de service reste nécessaire.' : 'Aucun accord antérieur ne permet de compter sur Rive-Courte.'} ${n.ambulance.vehicleSeized ? 'L’ambulance reste saisie au poste impérial.' : 'Le véhicule sanitaire ne fait pas partie de la flotte du quai.'}`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI09') {
    const r = campaign.completed.MI08;
    $('briefing-description').textContent += ` ${r ? `Le rapport d’Aval conserve ${r.peopleArrived} arrivées au refuge et ${r.peopleLost} pertes ; Sami peut en parler par radio.` : 'Le bilan d’Aval est conservé dans votre dossier.'} Cette vallée a ses propres habitants et sa propre faune. Écoutez le poste local pour baliser une approche guidée, ou effectuez vous-même un relevé plus long. Les châssis hauts doivent reconnaître le passage avant de franchir la canopée.`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI10') {
    const r = campaign.completed.MI09;
    $('briefing-description').textContent += ` ${r?.approach === 'guided' ? 'Les indications recueillies sur la route des vivants permettent de reconnaître plus vite le collecteur amont.' : 'Le collecteur amont peut être identifié et fermé sans aide locale préalable.'} Le prélèvement exige vingt secondes de protection à proximité. Relever les marquages et copier le registre restent des opérations distinctes. Les habitats de ce site ont leur propre alimentation en eau ; le bilan de la vallée précédente reste conservé.`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI11') {
    const r = campaign.completed.MI10;
    $('briefing-description').textContent += ` ${r?.pt02Acquired ? 'PT02 est conservé dans le dossier précédent ; les paroles de cette vallée demandent encore leur propre relevé.' : 'L’absence de PT02 reste inscrite ; les sources de cette vallée peuvent être examinées séparément.'} L’écoute exige des appuis ancrés, sans déplacement ni tir. Reconnaissez la corniche avant la ponte. Rencontrer Leth, demander son accord et enregistrer l’échange sont trois actes distincts. Aucun dossier de Nacre ou du champ chimique ne remplace les personnes et les sources présentes ici.`;
  }
  if (pendingMode === 'campaign' && m.id === 'MI12') $('briefing-description').textContent += ' Relevez les appareils, puis ouvrez la fenêtre de copie au troisième relais. Les pertes des sources restent définitives ; une copie achevée reste à bord. La réponse à Holt doit être suivie de trois interventions sur le terrain.';
  if (pendingMode === 'campaign' && m.id === 'MI13') $('briefing-description').textContent += ` ${campaign.completed.MI12?.ordersCopied ? 'Les commandes de Thyr sont disponibles pour un recoupement.' : 'Le dossier ne contient pas les commandes de Thyr.'} Les vannes demandent quatre secondes sous ancrage. Surveillez les appuis sur les tabliers chauds. Après l’embuscade, relevez les deux caisses et le bordereau, puis achevez l’analyse avant de choisir la destination.`;
  if (pendingMode === 'campaign' && m.id === 'MI14') $('briefing-description').textContent += ` ${campaign.completed.MI13?.pt03Acquired ? 'PT03 est conservée et pourra être rapprochée du lot local.' : 'Aucune provenance PT03 n’est disponible ; le relevé de l’atelier reste à examiner séparément.'} Demandez le passage puis attendez les ouvriers. Le diagnostic, l’isolation et la réparation du froid sont trois interventions sous ancrage. Les mécaniciens restent sur place, même après leur accord.`;
  if (pendingMode === 'campaign' && sortieRules(m.id)) $('briefing-description').textContent += ` ${sortieRules(m.id).ui.briefing(campaign, w)}`;
  const terrain = pendingMode !== 'operations' && groundsBriefing(m.id); if (terrain) $('briefing-description').textContent += ` ${terrain}`;
  const road = roadBriefing(campaign, m.id, pendingMode, pendingReplay); if (road) $('briefing-description').textContent += ` ${road}`;
  $('briefing-walker').textContent = `${w.designation} ${w.name}`;
  $('briefing-assist').textContent = settings.assist ? 'Marche assistée' : 'Appuis manuels';
  $('briefing-difficulty').textContent = DIFFICULTIES[settings.difficulty].label;
  scout = scoutGround(m, w); $('briefing-view').hidden = !scout;
  closeDialogs(); $('briefing-dialog').showModal(); audio.unlock();
}
/** The mission as it will begin, never saved: starting it for real is a separate act. */
function scoutGround(m, w) {
  const options = { missionId: m.id, walkerId: w.id, difficulty: settings.difficulty, restart: true, replay: pendingReplay };
  const begun = pendingMode === 'campaign' ? beginCampaignMission(campaign, options) : pendingMode === 'contract' ? beginContract(campaign, options) : { ok: true, game: createGame(options) };
  return begun.ok ? { state: begun.game, time: 0 } : null;
}
$('deploy').addEventListener('click', () => { pendingMode = 'operations'; pendingReplay = false; showBriefing(); });
all('[data-close]').forEach(el => el.addEventListener('click', () => $(el.dataset.close).close()));

function startMission() {
  captureCampaign();
  if (pendingMode === 'campaign') {
    if (campaignBlocked) return;
    const started = beginCampaignMission(campaign, { missionId: pendingCampaignId, walkerId: selectedWalker().id, kit: selectedKit(), difficulty: settings.difficulty, assist: settings.assist, restart: true, replay: pendingReplay, grounds: true });
    if (!started.ok) { toast(started.message); return; }
    campaign = started.campaign; campaignReplay = started.replay; activeMode = 'campaign';
    if (!campaignReplay) saveCampaign();
    enterMission(started.game);
  } else if (pendingMode === 'contract') {
    if (campaignBlocked) return;
    const started = beginContract(campaign, { missionId: pendingCampaignId, walkerId: selectedWalker().id, kit: selectedKit(), difficulty: settings.difficulty, assist: settings.assist, grounds: true });
    if (!started.ok) { toast(started.message); return; }
    activeMode = 'contract'; campaignReplay = started.replay;
    enterMission(started.game);
  } else {
    activeMode = 'operations'; campaignReplay = false;
    enterMission(createGame({ walkerId: selectedWalker().id, kit: selectedKit(), missionId: settings.missionId, difficulty: settings.difficulty, assist: settings.assist }));
  }
}
function enterMission(nextGame) {
  closeDialogs(); clearInput();
  game = nextGame;
  streamPlanet(game.planetId, { exclusive: !observed, contract: Boolean(game.mission.contract), exercise: game.mission.exercise && game.missionId, grounds: game.engagement?.overlay && game.missionId }); governor.reset(); lastDrawnAt = 0;
  loadPaintedChassis(game.walkerId); wearLivery(game.walkerId, selectedLivery(game.walkerId));
  if (!game.mission.walkerId) settings.walkerId = game.walkerId; // A lent chassis does not replace the assigned one.
  settings.assist = game.assist; settings.difficulty = game.difficultyId;
  applySettings(); saveSettings();
  inGame = true; paused = false; lastEventId = game.elapsed > 0 ? game.eventId : 0; resultRecorded = false; hudTick = 0;
  lastObjectives = ''; radioUntil = 0; radioQueue = game.elapsed > 0 ? [{ type: 'radio', text: `Liaison rétablie. ${game.checkpointText}` }] : []; decisionCheckpointTaken = false; lastCampaignSaveAt = game.elapsed;
  $('menu').hidden = true; $('game-screen').hidden = false; $('resume').hidden = false;
  pointer.visible = false; pointer.x = game.player.x + 650; pointer.y = game.player.y + 70;
  $('hud-planet').textContent = `${game.mission.planet.toUpperCase()} / ${activeMode === 'operations' ? 'SIMULATION' : activeMode === 'contract' ? 'CONTRAT' : campaignReplay ? 'RELECTURE' : 'MISSION'} ${game.mission.number}`;
  $('hud-title').textContent = game.mission.name; $('hud-walker').textContent = `${game.walker.designation} ${game.walker.name.toUpperCase()} / ${game.walker.legs} APPUIS`;
  $('hud-weapon').textContent = game.walker.weapon.toUpperCase();
  $('intro-location').textContent = [game.mission.intro, activeMode === 'campaign' ? missionDate(game.missionId).toUpperCase() : ''].filter(Boolean).join(' · '); $('intro-title').textContent = game.mission.name;
  $('restart').textContent = activeMode === 'campaign' ? 'Recommencer la mission' : activeMode === 'contract' ? 'Recommencer le contrat' : 'Recommencer l’opération';
  aimMode = 'pointer'; padAim.x = 1; padAim.y = 0;
  audio.setScene({ planetId: game.mission.planetId, missionId: game.missionId, mood: activeMode === 'contract' || PERSISTENT_SORTIES.includes(game.missionId) ? 'crew' : game.missionId === 'op03' ? 'fracture' : 'imperial' });
  audio.setPaused(false); audio.update(game);
  $('game-canvas').focus({ preventScroll: true }); audio.unlock(); updateHUD();
}
$('launch').addEventListener('click', startMission);
function pauseMission() {
  if (!inGame || !game || game.status !== 'playing' || game.decision.active || paused) return;
  paused = true; audio.setPaused(true); clearInput(); captureCampaign();
  const facts = factsOf(campaign); $('pause-facts').open = false; $('pause-facts-count').textContent = `${facts.length} ${facts.length > 1 ? 'entrées' : 'entrée'}`; $('pause-facts-list').innerHTML = renderFacts(campaign);
  $('pause-dialog').showModal();
}
function resumeMission() {
  if (!game || game.status !== 'playing' || !hasPageFocus()) return;
  closeDialogs(); inGame = true; paused = false; audio.setPaused(false); clearInput();
  $('menu').hidden = true; $('game-screen').hidden = false; $('game-canvas').focus({ preventScroll: true }); audio.unlock();
  if (game.decision.active) showDecision();
}
function returnToMenu() {
  captureCampaign();
  closeDialogs(); clearInput(); paused = true; inGame = false; audio.setPaused(true);
  $('menu').hidden = false; $('game-screen').hidden = true;
  $('resume').hidden = activeMode === 'campaign' || !game || game.status !== 'playing'; renderMissionCards(); renderCampaignUI(); showView({ campaign: 'campaign', contract: 'contracts' }[activeMode] || 'operations');
}
$('pause-button').addEventListener('click', pauseMission); $('unpause').addEventListener('click', resumeMission);
$('resume').addEventListener('click', resumeMission); $('restart').addEventListener('click', () => { if (!game.mission.walkerId) settings.walkerId = game.walkerId; if (activeMode === 'operations') settings.missionId = game.missionId; else pendingCampaignId = game.missionId; pendingMode = activeMode; pendingReplay = campaignReplay; startMission(); });
$('to-menu').addEventListener('click', returnToMenu); $('result-menu').addEventListener('click', returnToMenu);
$('replay').addEventListener('click', () => { if (!game.mission.walkerId) settings.walkerId = game.walkerId; if (activeMode === 'operations') settings.missionId = game.missionId; else pendingCampaignId = game.missionId; pendingMode = activeMode; pendingReplay = activeMode === 'campaign' ? Boolean(campaign.completed[game.missionId]) : activeMode === 'contract' && Boolean(campaign.contracts[game.missionId]); startMission(); });
$('next-operation').addEventListener('click', () => { if (activeMode !== 'operations') { returnToMenu(); showView('hangar'); return; } const list = game.mission.exercise ? EXERCISES : MISSIONS, index = list.findIndex(m => m.id === game.missionId); settings.missionId = list[(index + 1) % list.length].id; saveSettings(); pendingMode = 'operations'; returnToMenu(); showBriefing(); });
$('pause-dialog').addEventListener('cancel', event => { event.preventDefault(); resumeMission(); });
$('decision-dialog').addEventListener('cancel', event => event.preventDefault());
$('result-dialog').addEventListener('cancel', event => { event.preventDefault(); returnToMenu(); });

/** Announced against real, before the answer: a hold is never discovered full afterwards. */
function holdAccount(state) {
  const total = state.sortie ? sortieCapacity(state) : 0; if (!total) return '';
  const used = sortieSlots(state), asked = seatsAsked(state), missing = asked - Math.max(total, used);
  return ` Places : ${used} prises sur ${total}, ${asked} demandées${missing > 0 ? ` ; il en manque ${missing}` : ''}.`;
}
function showDecision() {
  if ($('decision-dialog').open || !game?.decision.active) return;
  if (!decisionCheckpointTaken) { captureCampaign(true); decisionCheckpointTaken = true; }
  clearInput(); audio.setPaused(true);
  $('decision-title').textContent = game.decision.title; $('decision-body').textContent = game.decision.body + holdAccount(game);
  $('decision-options').innerHTML = game.decision.options.map((o, i) => `<button class="decision-choice" data-choice="${o.id}"><span>0${i + 1}</span><strong>${escapeHTML(o.label)}</strong></button>`).join('');
  // The sheet can open under a hand that is anchoring or firing: the title takes the focus, and a press of the first instant is not an answer.
  const openedAt = lastTime;
  all('[data-choice]').forEach(el => el.addEventListener('click', event => { if (event?.timeStamp - openedAt < 450) return; commandGame(game, 'choice', el.dataset.choice); captureCampaign(); $('decision-dialog').close(); audio.setPaused(false); clearInput(); $('game-canvas').focus(); updateHUD(); }));
  $('decision-dialog').showModal();
}
function showResult() {
  if (resultRecorded) return;
  resultRecorded = true; clearInput(); const won = game.status === 'won';
  audio.setScene({ mood: 'none' }); audio.setPaused(false); audio.event(won ? 'victory' : 'defeat', game);
  $('result-eyebrow').textContent = `${game.mission.planet.toUpperCase()} / RAPPORT DE MISSION`;
  $('result-title').textContent = won ? 'La marche laisse une trace.' : 'Liaison perdue.';
  $('result-outcome').textContent = game.outcome;
  const contractRun = activeMode === 'contract', campaignMission = activeMode === 'campaign' || contractRun;
  const railMission = game.missionId === 'MI02';
  const networkMission = game.missionId === 'MI03';
  const industrialMission = game.missionId === 'MI04';
  const channelMission = game.missionId === 'MI05';
  const dikeMission = game.missionId === 'MI06';
  const ambulanceMission = game.missionId === 'MI07';
  const departureMission = game.missionId === 'MI08';
  const livingRouteMission = game.missionId === 'MI09';
  const chemicalMission = game.missionId === 'MI10';
  const voiceMission = game.missionId === 'MI11';
  const relayMission = game.missionId === 'MI12', foundryMission = game.missionId === 'MI13', workshopMission = game.missionId === 'MI14';
  const missionStat = game.sortie ? sortieRules(game.missionId).ui.stat(game.campaign) : workshopMission ? ['OUVRIERS VIVANTS', `${game.campaign.workersAlive} / 8`] : foundryMission ? ['PIÈCE TECHNIQUE PT03', game.campaign.pt03Acquired ? 'CONSERVÉE' : 'ABSENTE'] : relayMission ? ['COMMANDES INDUSTRIELLES', game.campaign.ordersCopied ? 'COPIE CONSERVÉE' : 'ABSENTES'] : voiceMission ? ['TÉMOIGNAGE TE01', game.campaign.te01Acquired ? 'CONSERVÉ' : 'ABSENT'] : chemicalMission ? ['PIÈCE TECHNIQUE PT02', game.campaign.pt02Acquired ? 'CONSERVÉE' : 'ABSENTE'] : livingRouteMission ? ['LONGUES-DORSES AU VERGER', `${game.campaign.migratorsArrived} / 4`] : departureMission ? ['ARRIVÉES AU REFUGE', `${game.campaign.peopleArrived} / ${game.campaign.peopleTotal}`] : ambulanceMission ? ['PATIENTS ARRIVÉS', `${game.campaign.patientsArrived} / ${game.campaign.patientsTotal}`] : dikeMission ? ['HABITANTS À L’ABRI', `${game.campaign.residentsSafe} / ${game.campaign.residentsTotal}`] : channelMission ? ['PASSAGERS AU QUAI', `${game.campaign.refugeesPassed} / ${game.campaign.refugeesTotal}`]
    : industrialMission ? ['JOURNAL PT01', game.campaign.technicalEvidence ? 'COPIE CONSERVÉE' : 'NON RÉCUPÉRÉ']
    : networkMission ? ['RÉSEAUX CIVILS ACTIFS', `${game.campaign.civilRelaysOnline} / 2`]
    : railMission ? ['OUVRIERS LIBÉRÉS', `${game.campaign.hostagesRescued} / ${game.campaign.hostagesTotal}`]
    : campaignMission ? ['FILTRES LIVRÉS', game.campaign.filtersDeliveredCount]
    : ['PREUVES RÉCUPÉRÉES', game.stats.evidence];
  const stats = [['DURÉE', timeLabel(game.elapsed)], ['CIBLES NEUTRALISÉES', game.stats.kills], missionStat, ['PERTES CIVILES', game.stats.collateral]];
  let decisionText;
  if (game.mission.exercise) { stats.splice(2, 1); stats.push(...exerciseStats(game)); decisionText = exerciseSummary(game); }
  else if (game.sortie) {
    stats.push(...sortieRules(game.missionId).ui.stats(game.campaign));
    decisionText = `${sortieRules(game.missionId).ui.decision(game)} ${game.campaign.reportTransmitted ? 'Compte rendu transmis.' : 'Compte rendu non transmis.'}`;
  } else if (workshopMission) {
    const f = game.campaign;
    stats.push(['À LA GALERIE', f.workersSheltered], ['REFROIDISSEUR', f.coolerDestroyed ? 'PERDU' : f.coolerRepaired ? 'RÉPARÉ' : 'EN PANNE'], ['MÉCANICIENS DISPONIBLES', `${f.mechanicsAvailable} / 2`]);
    decisionText = `${f.plan === 'hold' ? 'Maintien de l’arrêt choisi.' : f.plan === 'restart' ? 'Reprise choisie.' : 'Aucune conduite choisie.'} ${f.productionOnline ? 'La chaîne a effectivement repris.' : f.strikePreserved ? 'L’arrêt est maintenu sur place.' : 'La chaîne reste inactive.'} ${f.lotRecordCopied ? 'Constat local de sabotage conservé.' : 'Aucun relevé exploitable du lot.'} ${f.reportTransmitted ? 'Rapport transmis.' : 'Rapport non transmis.'}`;
  } else if (foundryMission) {
    const f = game.campaign;
    stats.push(['CAISSES TRANSFÉRÉES', `${f.cargoTransferred} / 2`], ['CAISSES PERDUES', f.cargoLost], ['CIRCUITS ISOLÉS', `${f.circuitsOpened} / 2`]);
    decisionText = `${f.plan === 'quarantine' ? 'Quarantaine choisie.' : f.plan === 'deliver' ? 'Livraison industrielle choisie.' : 'Aucune destination choisie.'} ${f.carrierDestroyed ? 'Le porteur est perdu.' : f.carrierArrived ? 'Le porteur est arrivé.' : 'Le porteur reste en route.'} ${f.cargoTransferred} transferts accomplis. ${f.pt03Acquired ? 'PT03 conservé à bord.' : 'PT03 absent.'} ${f.reportTransmitted ? 'Rapport transmis.' : 'Rapport non transmis.'}`;
  } else if (relayMission) {
    const f = game.campaign;
    stats.push(['RELAIS EFFACÉS', f.relaysErased], ['RELAIS ISOLÉS', f.relaysIsolated], ['RELAIS PERDUS', f.relaysLost]);
    decisionText = `${f.publicRefusal ? 'Refus ouvert consigné.' : f.plan === 'preserve' ? game.relay.relays[2].destroyed ? 'Conservation demandée ; troisième relais perdu.' : game.relay.relays[2].isolated ? 'Troisième relais isolé sur place.' : 'Isolement du troisième relais encore à accomplir.' : f.plan === 'erase' ? 'Purge impériale choisie.' : 'Aucune conduite choisie.'} ${f.ordersCopied ? 'Copie des commandes conservée.' : 'Aucune copie complète des commandes.'} ${f.praetorNeutralized ? 'Prétoire neutralisé.' : 'Prétoire non neutralisé.'} ${f.refugeClosed ? 'Refuge impérial fermé.' : 'Aucune fermeture de refuge actée.'} ${f.reportTransmitted ? 'Rapport transmis.' : 'Rapport non transmis.'}`;
  } else if (voiceMission) {
    const f = game.campaign;
    stats.push(['PONTE', `${f.nestsIntact} sites intacts · ${f.nestsLost} perdus`], ['LETH', f.lethAlive ? 'VIVANT' : 'PERDU'], ['ENREGISTREMENT', f.testimonyRecorded ? 'CONSERVÉ' : 'ABSENT'], ['ÉMETTEUR', f.emitterLost ? 'DÉTRUIT' : f.emitterSeized ? 'SAISI' : f.emitterOnline ? 'LIAISON RÉTABLIE' : 'EN PLACE · LIAISON NON RÉTABLIE']);
    decisionText = `${f.plan === 'seize' ? 'Capture choisie.' : f.plan === 'restore' ? 'Restauration choisie.' : 'Aucune conduite choisie.'} ${f.operationsResolved ? 'Opération accomplie ou perte matérielle constatée.' : 'Opération sur l’émetteur inachevée.'} ${f.testimonyRecorded ? 'Enregistrement privé consenti conservé.' : f.consentRefused || f.consentWithdrawn ? 'Refus ou retrait de Leth consigné.' : 'Aucun témoignage achevé.'} ${f.te01Acquired ? 'TE01 établit la déformation des avertissements.' : 'TE01 n’est pas constitué.'} ${f.witnessAvailable ? 'Leth demeure disponible dans la vallée.' : 'Aucune disponibilité future du témoin n’est acquise.'} Aucune diffusion publique autorisée. ${f.reportTransmitted ? 'Rapport transmis.' : 'Rapport non transmis.'}`;
  } else if (chemicalMission) {
    const f = game.campaign;
    stats.push(['CUVES', `${f.tanksSecured} isolées · ${f.tanksDestroyed} détruites`], ['MARQUAGES COPIÉS', `${f.copiedMarks} / 3`], ['CANAUX', `${f.canalsIntact} intacts · ${f.canalsPolluted} contaminés`], ['VILLAGE', f.villageHabitable ? 'HABITABLE' : 'HABITABILITÉ COMPROMISE']);
    decisionText = `${f.plan === 'demolish' ? 'Démolition choisie.' : f.plan === 'secure' ? 'Mise en sécurité choisie.' : 'Aucune conduite choisie.'} ${f.operationsResolved ? 'Opérations des cuves accomplies ou pertes constatées.' : 'Opérations des cuves inachevées.'} ${f.sampleCollected ? 'Prélèvement conservé à bord.' : f.sampleLost ? 'Prélèvement perdu.' : 'Prélèvement non terminé.'} ${f.orisonRecordCopied ? 'Registre matériel copié.' : 'Registre non copié.'} ${f.pt02Acquired ? 'PT02 est conservé ; la chaîne complète de commandement reste à établir.' : 'PT02 n’est pas constitué.'} ${f.reportTransmitted ? 'Bilan transmis.' : 'Rapport non transmis.'}`;
  } else if (livingRouteMission) {
    const f = game.campaign;
    stats.push(['DÉTOURNÉES', f.migratorsDisplaced], ['LONGUES-DORSES PERDUES', f.migratorsLost], ['HABITATS HABITABLES', `${f.homesHabitable} / 2`], ['ÉVENTAILS REVENUS', `${f.pollinatorsPresent} / 2`]);
    decisionText = `${f.route === 'migration' ? 'Passage migratoire choisi.' : f.route === 'imperial' ? 'Déviation impériale choisie.' : 'Aucune route choisie.'} ${f.gateOperated ? 'Manœuvre de barrière accomplie.' : 'Barrière non manœuvrée.'} ${f.migrationResolved ? `${f.migratorsArrived} au verger, ${f.migratorsDisplaced} détournées et ${f.migratorsLost} perdues.` : 'Trajet du troupeau non résolu.'} ${f.harvestFragile ? 'Récoltes fragilisées.' : f.migrationResolved ? 'Les quatre migrateurs ont rejoint les cultures.' : ''} ${f.logisticsArrived ? 'Logistique arrivée.' : f.logisticsDestroyed ? 'Transport logistique perdu.' : 'Transport encore à accompagner.'} ${f.reportTransmitted ? 'Bilan transmis.' : 'Rapport non transmis.'}`;
  } else if (departureMission) {
    const f = game.campaign;
    stats.push(['DÉPARTS ACQUIS',f.peopleDeparted],['ACCUEIL LOCAL',f.peopleLocal],['PERTES À AVAL',f.peopleLost],['PATIENTS ARRIVÉS',`${f.patientsArrived} refuge · ${f.patientsLocal} local`]);
    decisionText = `${f.plan === 'open' ? 'Maintien du passage choisi.' : f.plan === 'window' ? 'Fenêtre avant fermeture choisie.' : f.plan === 'close' ? 'Fermeture immédiate choisie.' : 'Aucune conduite choisie.'} ${f.execution === 'damaged' ? 'Des avaries sont constatées sur les ouvrages.' : f.closureCompleted ? 'Les deux accès ont été fermés.' : f.accessMaintained ? 'Le passage est maintenu.' : 'Les opérations ne sont pas achevées.'} ${f.boatsDeparted} bateaux partis, ${f.boatsArrived} arrivés, ${f.boatsLost} perdus. ${f.registryCopied ? 'Pages de relogement copiées.' : 'Registre non copié.'} ${f.reportTransmitted ? 'Bilan effectivement transmis.' : 'Rapport encore à transmettre.'}`;
  } else if (ambulanceMission) {
    const f = game.campaign;
    decisionText = `${f.destination === 'clinic' ? 'Accueil civil choisi.' : f.destination === 'imperial' ? 'Poste médical impérial choisi.' : 'Destination encore indéterminée.'} ${f.patientsArrived} patients arrivés, ${f.patientsLost} perdus ; ${f.staffAlive} membres de l’équipe vivants. ${f.beaconRecovered ? 'Balise, attaches et journal conservés ; origine de la pose à recouper.' : 'Aucune balise récupérée.'} ${f.vehicleDestroyed ? 'Véhicule détruit.' : f.vehicleSeized ? 'Véhicule arrivé puis saisi.' : f.vehicleRecovered ? 'Véhicule conservé pour les soins.' : 'Transfert non achevé.'}`;
  } else if (dikeMission) {
    const facts = game.campaign;
    decisionText = `${facts.circuit === 'diversion' ? 'Dérivation des maisons choisie.' : facts.circuit === 'imperial' ? 'Réglage impérial du quai choisi.' : 'Circuit encore indéterminé.'} ${facts.pumpsOnline ? 'La manœuvre de vanne est achevée.' : 'La remise en service n’est pas achevée.'} ${facts.residentsSafe} habitants à l’abri, ${facts.residentsLost} perdus ; ${facts.homesUninhabitable} logements inhabitables. ${facts.fuelSpent} lots utilisés pendant cette sortie.`;
  } else if (channelMission) {
    const facts = game.campaign;
    decisionText = `${facts.reportFiled ? 'Les constatations sur les deux équipages sont jointes au rapport.' : game.decision.resolved ? 'Le bordereau confirme le passage ; vos constatations restent au dossier.' : 'Le rapport du chenal reste ouvert.'} ${facts.refugeesPassed} passagers au quai ; ${facts.refugeesLost} perdus. ${facts.fuelLots} lots de carburant réellement chargés.`;
  } else if (industrialMission) {
    const filed = game.decision.choice === 'defy', sealed = game.decision.choice === 'obey';
    const evidenceText = game.campaign.technicalEvidence
      ? 'La copie du journal PT01 reste conservée. Elle établit un remplacement antérieur au rejet, sans en établir encore la cause.'
      : game.campaign.alternativeSourceNeeded || game.industrial.post.destroyed
        ? 'Le journal technique est perdu. Une autre source reste à rechercher.'
        : 'Le journal technique n’a pas encore été consulté.';
    decisionText = `${filed ? 'Votre constat de maintenance est joint au rapport.' : sealed ? 'Le dossier est remis sous scellés.' : 'Le rapport industriel reste ouvert.'} ${evidenceText}`;
  } else if (networkMission) {
    decisionText = game.decision.choice === 'defy' ? `Le constat des bâtiments est joint au rapport. ${game.campaign.civilRelaysOnline} relais civil${game.campaign.civilRelaysOnline === 1 ? '' : 's'} reste${game.campaign.civilRelaysOnline === 1 ? '' : 'nt'} actif${game.campaign.civilRelaysOnline === 1 ? '' : 's'} au départ.` : game.decision.choice === 'obey' ? 'La coupure générale est exécutée. Les bâtiments et leurs occupants gardent les dommages subis pendant la mission.' : 'Le sort des émissions reste à consigner.';
  } else if (railMission) {
    decisionText = game.decision.choice === 'defy' ? 'Le sort des ouvriers et du registre est joint au rapport signé.' : game.decision.choice === 'obey' ? 'Le dossier est remis scellé au commandement. Le sort des ouvriers reste consigné.' : 'Le rapport du train reste ouvert.';
  } else if (campaignMission) {
    decisionText = game.decision.choice === 'defy' ? 'Le signalement des Cales-Basses est joint au bordereau. Le quartier attend toujours des filtres.' : game.decision.choice === 'obey' ? 'La livraison prévue est consignée. Les Cales-Basses restent absentes du bordereau.' : 'Le bordereau reste ouvert.';
  } else decisionText = game.decision.choice === 'defy' ? 'Ordre contesté — une preuve est passée de l’autre côté.' : game.decision.choice === 'obey' ? 'Ordre exécuté — le rapport officiel fait foi.' : 'Aucune décision transmise.';
  if (game.missionId === 'op02') { // The manifest speaks of families, never of a number of people.
    const c = game.convoy; stats[3][0] = 'PERTES CIVILES SUR LA ROUTE'; stats.push(['FAMILLES AU BAC', c.arrived ? '47 / 47' : '0 / 47']);
    decisionText += c.arrived ? ' Les quarante-sept familles ont atteint le bac.' : c.hp <= 0 ? ' Le transport a été détruit avec les quarante-sept familles à bord.' : ' Le transport n’a pas atteint le bac ; les familles sont restées à bord.';
  }
  if (game.engagement?.overlay) stats.push(...groundsStats(groundsReceipt(game)));
  $('result-stats').innerHTML = stats.map(([label, value]) => `<div class="result-stat"><small>${label}</small><strong>${value}</strong></div>`).join('') + `<div class="result-stat wide"><small>${game.mission.exercise ? 'CE QU’ILS SONT DEVENUS' : 'DÉCISION CONSIGNÉE'}</small><strong>${decisionText}</strong></div>`;
  // The end of the campaign is not scored: only what held and what was missing.
  const closing = won && game.sortie ? sortieRules(game.missionId).ui.closing?.({ ...game.campaign, sortieContext: game.campaign.context }) : null;
  if (closing) { $('result-title').textContent = closing.title; $('result-outcome').textContent = closing.cost; $('result-stats').innerHTML = endingAccountHTML(closing.account); }
  $('next-operation').hidden = !won;
  $('next-operation').innerHTML = campaignMission ? 'RETOUR À L’ATELIER <span>→</span>' : 'OPÉRATION SUIVANTE <span>→</span>';
  $('replay').textContent = campaignMission ? won ? 'Rejouer sans modifier le dossier' : contractRun ? 'Recommencer le contrat' : 'Recommencer la mission' : 'Rejouer l’opération';
  let filed = null; // The signed report this very run produced.
  if (won && campaignMission) {
    const result = contractRun ? finishContract(campaign, game) : finishCampaignMission(campaign, game, { replay: campaignReplay });
    if (result.ok) { campaign = result.campaign; if (result.applied) { if (!contractRun) selectedCampaignId = nextCampaignMissionId(campaign) || game.missionId; saveCampaign(); } }
    if (campaignReplay && contractRun && !campaign.contracts[game.missionId]) $('result-outcome').textContent += ` ${result.message}`;
    else if (campaignReplay) $('result-outcome').textContent += ' Relecture terminée. Votre dossier de campagne conserve la première réussite.';
    else if (!result.ok) $('result-outcome').textContent += ` Le rapport n’a pas été classé : ${result.message}`;
    const receipt = filed = result.receipt;
    if (receipt && !campaignReplay) $('result-stats').innerHTML += `<div class="result-stat wide"><small>TESS / RETOUR À L’ATELIER</small><strong>${escapeHTML(receipt.tessLine)}</strong></div><div class="result-stat wide"><small>SAMI / CONVOI</small><strong>${escapeHTML(receipt.samiLine)}</strong></div>${receipt.ilanLine ? `<div class="result-stat wide"><small>ILAN / JOURNAL DE BORD</small><strong>${escapeHTML(receipt.ilanLine)}</strong></div>` : ''}`;
  } else if (won) {
    records[game.missionId] = { completed: true, walker: game.walker.name, time: game.elapsed, evidence: game.stats.evidence, collateral: game.stats.collateral, choice: game.decision.choice, kills: game.stats.kills };
    persist('imperium.records.v1', records);
  }
  const open = () => $('result-dialog').showModal();
  if (filed && !campaignReplay) scenes.play(sequenceFor(filed, campaign), open); else if (game.train && !won) scenes.play(lossScene(game), open); else open();
}

let lastObjectives = '';
function updateHUD() {
  if (!game) return;
  const p = game.player;
  $('atelier-instrument').hidden = !game.workshop;
  if (game.workshop) {
    const v = workshopSummary(game);
    for (const id of ['stage', 'people', 'cooler', 'lot', 'security', 'operation']) $(`atelier-${id}`).textContent = v[id];
    $('atelier-instrument').classList.toggle('mission-warning', game.campaign.workersLost > 0 || game.campaign.coolerDestroyed || game.workshop.alert.ready && !game.campaign.securityNeutralized);
  }
  $('sortie-instrument').hidden = !game.sortie;
  if (game.sortie) {
    const v = sortieSummary(game);
    $('sortie-stage').textContent = v.stage;
    for (let i = 0; i < 5; i++) $(`sortie-line-${i}`).textContent = v.lines[i] || '';
    $('sortie-instrument').classList.toggle('mission-warning', v.urgent || game.campaign.peopleLost > 0);
  }
  $('relay-instrument').hidden = !game.relay;
  if (game.relay) {
    const v = relaySummary(game);
    for (const id of ['stage', 'relays', 'copy', 'praetor', 'orders']) $(`relay-${id}`).textContent = v[id];
    $('relay-instrument').classList.toggle('mission-warning', game.campaign.copyLost || game.campaign.windowExpired && !game.campaign.ordersCopied || game.campaign.relaysLost > 0);
  }
  $('foundry-instrument').hidden = !game.foundry;
  if (game.foundry) {
    const v = foundrySummary(game);
    for (const id of ['stage', 'carrier', 'cargo', 'provenance', 'thermal', 'threats']) $(`foundry-${id}`).textContent = v[id];
    $('foundry-instrument').classList.toggle('mission-warning', game.campaign.cargoLost > 0 || game.player.overheated);
  }
  $('voice-instrument').hidden = !game.voice;
  if (game.voice) {
    const f = game.campaign, v = voiceSummary(game);
    $('voice-stage').textContent = v.stage;
    $('voice-readings').textContent = `${v.readings} / 3 RELEVÉS · ${v.signals} SIGNAUX · ${v.sourceLocated ? 'SOURCE LOCALISÉE' : 'ORIGINE À RECHERCHER'}`;
    $('voice-nests').textContent = `${v.nestsIntact} / 3 SITES INTACTS · ${f.ridgeSurveyed && f.ridgeIntact ? 'CORNICHE RECONNUE' : !f.ridgeIntact ? 'CORNICHE ROMPUE' : 'PASSAGE À RELEVER'}`;
    $('voice-consent').textContent = v.consent;
    $('voice-testimony').textContent = `${v.testimony} · ${f.te01Acquired ? 'TE01 CONSERVÉ' : `${v.copies} / 2 SOURCES COPIÉES`}`;
    $('voice-emitter').textContent = `${v.emitter} · AUCUNE DIFFUSION PUBLIQUE AUTORISÉE`;
    $('voice-instrument').classList.toggle('voice-warning', !f.lethAlive || f.consentWithdrawn || f.consentRefused || f.nestsIntact < 3);
  }
  $('chemical-instrument').hidden = !game.chemical;
  if (game.chemical) {
    const d = game.chemical, f = game.campaign, v = chemicalSummary(game);
    $('chemical-stage').textContent = v.stage;
    $('chemical-tanks').textContent = `${v.inspected} / 3 CUVES RELEVÉES · ${v.identified} MARQUAGES · ${v.secured} ISOLÉES`;
    $('chemical-leak').textContent = `${f.leakStopped ? 'FUITE ARRÊTÉE' : 'FUITE ACTIVE'} · ${d.collector.destroyed ? 'COLLECTEUR ROMPU' : d.collector.closed ? 'COLLECTEUR FERMÉ' : 'COLLECTEUR OUVERT'} · ${decimal(f.spillInTransit)} EN TRANSIT`;
    $('chemical-sample').textContent = `${v.sample} · ${f.pt02Acquired ? 'PT02 CONSERVÉ' : f.orisonRecordCopied ? 'REGISTRE COPIÉ' : f.orisonRecordLost ? 'REGISTRE PERDU' : 'REGISTRE À RELEVER'}`;
    $('chemical-water').textContent = `${v.clean} / 2 CANAUX PRÉSERVÉS · ${v.covered} COUVERTS · ${d.water.resolved ? f.villageHabitable ? 'VILLAGE HABITABLE' : 'HABITABILITÉ COMPROMISE' : 'EAU À RÉTABLIR'}`;
    $('chemical-instrument').classList.toggle('chemical-warning', !f.leakStopped || f.canalsPolluted > 0 || f.canalsIntact < 2 || f.sampleLost);
  }
  $('thyr-instrument').hidden = !game.livingRoute;
  if (game.livingRoute) {
    const r = game.livingRoute, f = game.campaign, v = livingRouteSummary(game);
    $('thyr-route').textContent = f.route === 'migration' ? 'PASSAGE VERS LES VERGERS' : f.route === 'imperial' ? 'DÉVIATION VERS L’EXCLUSION' : 'ROUTE À RELEVER ET À CHOISIR';
    $('thyr-herd').textContent = `LONGUES-DORSES : ${v.arrived} VERGER · ${v.displaced} DÉTOURNÉES · ${v.lost} PERDUES`;
    $('thyr-homes').textContent = `${v.homes} / 2 HABITATS HABITABLES · ${v.columns} / 2 COLONNES INTACTES`;
    $('thyr-approach').textContent = `${r.approach.prepared ? r.approach.kind === 'guided' ? 'APPROCHE GUIDÉE' : 'APPROCHE RELEVÉE' : 'APPROCHE À BALISER'} · ${v.settled} / 2 ÉVENTAILS REVENUS`;
    $('thyr-logistics').textContent = r.report.transmitted ? 'BILAN TRANSMIS · REJOINDRE LA RAMPE' : r.logistics.destroyed ? 'TRANSPORT LOGISTIQUE PERDU' : r.logistics.arrived ? 'LOGISTIQUE ARRIVÉE · TRANSMETTRE LE BILAN' : r.logistics.moving ? 'LOGISTIQUE EN ROUTE · COUVRIR LE TRAJET' : 'LOGISTIQUE EN ATTENTE';
    $('thyr-instrument').classList.toggle('thyr-warning', v.lost > 0 || v.homes < 2 || r.logistics.destroyed);
  }
  $('departure-instrument').hidden = !game.departure;
  if (game.departure) {
    const d=game.departure, f=game.campaign;
    const gateLabel=g=>g.destroyed?'BRÈCHE':g.mechanism.destroyed?`BLOQUÉE ${Math.round(g.opening*100)} %`:g.opening<=.05?'FERMÉE':`${Math.round(g.opening*100)} % OUVERTE`;
    $('departure-gates').textContent = `AMENÉE ${gateLabel(d.locks[0])} · PASSAGE ${gateLabel(d.locks[1])}`;
    $('departure-water').textContent = `BASSIN ${Math.round(d.basin*100)} % · COURANT ${Math.round(d.current*100)} % · ${d.tide.slack ? `ÉTALE ${Math.ceil(d.tide.remaining)} s` : `ÉTALE DANS ${Math.ceil(d.tide.nextSlack)} s`}`;
    $('departure-queue').textContent = `${f.peopleAtQuay} À QUAI · ${f.peopleAboard} À BORD · ${f.peopleEnRoute} EN ROUTE`;
    $('departure-arrivals').textContent = `${f.peopleDeparted} PARTIS · ${f.peopleArrived} AU REFUGE · ${f.peopleLocal} À AVAL · ${f.peopleLost} PERDUS`;
    $('departure-patients').textContent = `PATIENTS : ${f.patientsArrived} REFUGE · ${f.patientsLocal} LOCAL · ${f.patientsLost} PERDUS / ${f.patientsTotal}`;
    $('departure-refuge').textContent = f.refugeAvailable ? 'REFUGE CONFIRMÉ · 34 PLACES DONT 4 BRANCARDS' : 'REFUGE NON CONFIRMÉ · PRÉPAREZ L’ACCUEIL LOCAL';
    $('departure-instrument').classList.toggle('departure-warning',f.peopleLost>0||f.execution==='damaged');
  }
  $('ambulance-instrument').hidden = !game.ambulance;
  if (game.ambulance) {
    const f = game.campaign;
    $('ambulance-stage').textContent = f.transferResolved ? 'BILAN DU TRANSFERT ÉTABLI' : f.vehicleDestroyed ? 'VÉHICULE PERDU · CONSTATS POSSIBLES' : f.transferOrdered ? 'TRANSFERT SANITAIRE EN COURS' : f.vehicleStopped ? 'AMBULANCE À L’ARRÊT' : f.stopCalled ? 'ARRÊT DEMANDÉ · DÉGAGEZ L’AIRE' : 'AMBULANCE · APPEL À ÉTABLIR';
    $('ambulance-route').textContent = `RAMPE ${f.route === 'main' ? 'PRINCIPALE' : 'SECONDAIRE'} · ${f.rampPrepared ? 'PRÊTE' : 'À PRÉPARER'} · ${f.destination === 'clinic' ? 'ACCUEIL CIVIL' : f.destination === 'imperial' ? 'POSTE IMPÉRIAL' : 'DESTINATION À CHOISIR'}`;
    $('ambulance-people').textContent = `${f.patientsArrived} / 4 PATIENTS ARRIVÉS · ${f.patientsLost} PERDUS · ÉQUIPE ${f.staffAlive} / 2`;
    $('ambulance-cargo').textContent = f.medicalCargoVerified ? 'CARGAISON SANITAIRE VÉRIFIÉE' : f.cargoInspected ? 'CONSTAT SANS CARGAISON VÉRIFIABLE' : f.consentObtained ? 'ACCORD REÇU · CAISSE À INSPECTER' : 'ACCORD À L’EXAMEN À OBTENIR';
    $('ambulance-beacon').textContent = f.beaconRecovered ? 'BALISE RÉCUPÉRÉE · ORIGINE À RECOUPER' : f.beaconDestroyed ? 'BALISE PERDUE · CONSTAT À CONSERVER' : 'BOÎTIER AJOUTÉ · DÉMONTAGE À ACCOMPLIR';
  }
  $('dike-instrument').hidden = !game.dike;
  if (game.dike) {
    const site = game.dike, facts = game.campaign;
    $('dike-support').textContent = site.panel.emergencyShoring ? 'ÉTAI MANUEL EN PLACE' : site.panel.locked ? 'PANNEAU VERROUILLÉ' : site.panel.supported ? `SOUTIEN ANCRÉ · VERROU ${Math.round(site.panel.latchProgress * 100)} %` : site.panel.destroyed ? 'PANNEAU PERDU · ÉTAI À POSER' : 'PANNEAU À SOUTENIR · ANCREZ LES APPUIS';
    $('dike-pressure').textContent = `PRESSION ${Math.round(site.pressure)} % · FATIGUE ${Math.round(site.panel.fatigue)} %`;
    $('dike-residents').textContent = `${facts.residentsSafe} / 10 À L’ABRI · ${facts.residentsLost} PERDUS · ${facts.techniciansAlive} TECHNICIENS`;
    $('dike-fuel').textContent = site.auxiliary.active ? 'POMPE AUXILIAIRE ACTIVE · 2 LOTS UTILISÉS' : site.auxiliary.connected ? 'AUXILIAIRE PERDUE · CARBURANT DÉJÀ UTILISÉ' : site.auxiliary.destroyed ? `AUXILIAIRE PERDUE · ${facts.context.fuelAvailable === 2 ? '2 LOTS CONSERVÉS' : 'INTERVENTION MANUELLE'}` : facts.context.fuelAvailable === 2 ? 'AUXILIAIRE DISPONIBLE · 2 LOTS À BRANCHER' : 'SANS CARBURANT · INTERVENTION MANUELLE';
  }
  $('hud-timer').textContent = timeLabel(game.elapsed);
  $('hud-interaction').hidden = !game.interaction;
  $('hud-interaction').textContent = controlsText(game.interaction);
  const hull = Math.ceil(p.hull / p.maxHull * 100);
  $('hull-value').textContent = percent(hull);
  $('hull-bar').style.width = `${hull}%`; $('hull-bar').style.background = hull < 25 ? '#e07c65' : '#c0c6aa';
  $('heat-value').textContent = p.overheated ? 'SURCHAUFFE' : percent(p.heat);
  $('heat-value').style.color = p.overheated ? '#ff9a79' : '';
  $('heat-bar').style.width = `${p.heat}%`; $('stability-value').textContent = percent(p.stability);
  $('stability-bar').style.width = `${p.stability}%`;
  const radiator = p.radiator;
  const repairReady = !p.move && Math.abs(p.speed) <= 3 && p.feet.every(foot => foot.contact);
  $('radiator-value').textContent = `${Math.round(radiator.health)} %`;
  $('radiator-bar').style.width = `${radiator.health}%`;
  $('radiator-condition').textContent = `DISSIPATION ${Math.round(35 + 0.65 * radiator.health)} % · ${radiator.repairKits} KIT${radiator.repairKits === 1 ? '' : 'S'}`;
  $('radiator-condition').classList.toggle('component-warning', radiator.health < 50);
  $('radiator-repair').textContent = radiator.repairing ? `RÉPARATION ${Math.round(radiator.repairProgress * 100)} %` : radiator.health >= radiator.maxHealth ? 'RADIATEUR PRÊT' : !radiator.repairKits ? 'KITS ÉPUISÉS' : !repairReady ? 'IMMOBILISEZ LES APPUIS' : `${keyLabel('repair')} · RÉPARER À L’ARRÊT`;
  $('radiator-repair').disabled = radiator.repairing || radiator.health >= radiator.maxHealth || radiator.repairKits === 0 || !repairReady;
  $('ammo-value').textContent = p.reloadTime > 0 ? '··' : p.ammo.toString().padStart(2, '0');
  $('ammo-total').textContent = `/ ${p.maxAmmo}`;
  const magazine = magazineGauge(p, game.walker.legs);
  $('ammo-bar').style.width = `${Math.round(magazine.share * 1000) / 10}%`;
  $('ammo-meter').classList.toggle('reloading', magazine.reloading);
  $('ammo-meter').classList.toggle('low', !magazine.reloading && magazine.share <= .25);
  $('ammo-reserve').textContent = p.reserveAmmo === 0 ? 'RÉSERVE ÉPUISÉE · REJOIGNEZ UN DÉPÔT' : `RÉSERVE ${p.reserveAmmo} / ${p.maxReserveAmmo}`;
  $('ammo-reserve').classList.toggle('ammo-warning', p.reserveAmmo <= p.maxAmmo);
  $('rocket-value').textContent = p.reloadTime > 0 ? `RECHARGEMENT ${decimal(p.reloadTime)} s` : secondaryLabel(game);
  $('kit-status').hidden = !game.loadout; if (game.loadout) $('kit-status').textContent = kitStatus(game, listenGround(game).length);
  $('trim-status').hidden = !game.trim; if (game.trim) $('trim-status').textContent = trimStatus(game);
  $('assist-hint').textContent = game.assist ? 'ASSISTANCE AUX APPUIS ACTIVE' : `${keyLabel('stepA')} / ${keyLabel('stepB')} — APPUIS MANUELS`;
  $('leg-status').innerHTML = p.feet.map(f => `<span class="leg ${f.phase === 'swing' ? 'swing' : ''} ${f.health < 40 ? 'damaged' : ''}" data-label="${f.group ? 'B' : 'A'}${f.index + 1}" title="Appui ${f.index + 1} : ${Math.round(f.health)} %"></span>`).join('');
  const remainingObjectives = game.objectives.filter(o => !o.complete);
  const hudObjectives = game.chemical || game.voice || game.relay || game.foundry || game.workshop || game.sortie ? remainingObjectives.length ? remainingObjectives.slice(0, 3) : game.objectives.slice(-3) : game.objectives;
  const objectiveHTML = hudObjectives.map(o => `<li class="${o.complete ? 'complete' : ''}"><span class="objective-symbol">${o.complete ? '✓' : '◇'}</span><span>${escapeHTML(o.label)}</span>${o.target > 1 ? `<span class="objective-progress">${o.id === "escort" ? Math.min(100, Math.round(o.current / o.target * 100)) + " %" : o.current + "/" + o.target}</span>` : ''}</li>`).join('');
  if (lastObjectives !== objectiveHTML) { $('hud-objectives').innerHTML = objectiveHTML; lastObjectives = objectiveHTML; }
  $('convoy-status').hidden = !game.convoy;
  if (game.convoy) $('convoy-status').textContent = `CONVOI ${Math.ceil(game.convoy.hp / game.convoy.maxHp * 100)} % · ${game.convoy.arrived ? activeMode === 'campaign' ? 'AU POSTE DES MINEURS' : 'AU BAC' : game.convoy.moving ? 'EN MOUVEMENT' : 'VOUS ATTEND'}`;
  if (game.train) {
    $('convoy-status').hidden = false;
    const train = game.train;
    $('convoy-status').textContent = `TRAIN ${Math.ceil(train.hp / train.maxHp * 100)} % · ${train.stopped ? 'FREIN VERROUILLÉ' : train.moving ? `RUPTURE DANS ${Math.max(0, Math.ceil((train.breakX - train.x) / train.speed))} s` : 'RETENU PAR LES HARPONS'} · ${game.campaign.hostagesRescued} / ${game.campaign.hostagesTotal} LIBÉRÉS`;
    $('convoy-status').classList.toggle('rail-warning', train.moving && !train.stopped);
  } else $('convoy-status').classList.remove('rail-warning');
  if (game.network) {
    $('convoy-status').hidden = false;
    $('convoy-status').textContent = `${game.campaign.signalsIdentified} / 3 ÉMISSIONS IDENTIFIÉES · ${game.campaign.civilRelaysOnline} / 2 RÉSEAUX CIVILS ACTIFS · ${game.campaign.holtAlerted ? 'CONTRÔLE DE HOLT DÉCLENCHÉ' : 'LIAISON SOUS SURVEILLANCE'}`;
    $('convoy-status').classList.toggle('network-warning', game.campaign.holtAlerted);
  } else $('convoy-status').classList.remove('network-warning');
  if (game.industrial) {
    $('convoy-status').hidden = false;
    const facts = game.campaign;
    $('convoy-status').textContent = `${facts.coolantRestored ? 'CIRCUIT ALIMENTÉ' : 'POMPE À RELANCER'} · ${facts.turbinesCooled} / 2 TURBINES REFROIDIES · ${facts.witnessContacted ? 'CONTACT RECUEILLI' : game.industrial.contact.available ? 'CONTACT JOIGNABLE' : 'CONTACT INDISPONIBLE'}`;
  }
  $('tide-instrument').hidden = !game.channel;
  if (game.channel) {
    const { tide, boat } = game.channel, facts = game.campaign;
    const phases = { low: 'BASSE MER', rising: 'MARÉE MONTANTE', high: 'PLEINE MER', falling: 'MARÉE DESCENDANTE' };
    $('tide-phase').textContent = phases[tide.phase];
    $('tide-window').textContent = `CHANGEMENT DANS ${Math.ceil(tide.secondsToChange)} s`;
    $('tide-level').style.width = `${Math.round(tide.level * 100)}%`;
    $('tide-route').textContent = tide.walkable ? 'BANCS DÉGAGÉS · VASE RALENTISSANTE' : 'BANCS SUBMERGÉS · PRENEZ LES PASSERELLES';
    $('tide-instrument').classList.toggle('tide-warning', !tide.walkable);
    $('convoy-status').hidden = false;
    $('convoy-status').textContent = `${facts.winchesReleased} / 2 CÂBLES LIBÉRÉS · ${boat.destroyed ? 'BATEAU PERDU' : boat.arrived ? 'BATEAU AU QUAI' : boat.moving ? 'BATEAU EN TRAVERSÉE' : facts.channelOpen ? 'BATEAU ATTEND LA MARÉE' : 'BATEAU ATTEND LE CHENAL'} · ${Math.ceil(boat.hp / boat.maxHp * 100)} %`;
  }
}

async function fullscreen() {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); else toast('Le plein écran n’est pas disponible dans ce navigateur.'); }
  catch { toast('Le navigateur n’a pas autorisé le plein écran.'); }
}
$('fullscreen-menu').addEventListener('click', fullscreen);
window.addEventListener('keydown', e => {
  if (bindingCapture) {
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') { bindingCapture = null; renderBindings(); $('binding-status').textContent = 'Modification annulée.'; return; }
    if (e.ctrlKey || e.metaKey || e.altKey) { $('binding-status').textContent = 'Choisissez une touche seule, sans Ctrl, Alt ni touche système.'; return; }
    const result = remapBinding(settings.bindings, bindingCapture, e.code);
    $('binding-status').textContent = result.message;
    if (result.ok) { const id = bindingCapture; settings.bindings = result.bindings; bindingCapture = null; saveSettings(); renderBindings(); document.querySelector(`[data-binding="${id}"]`)?.focus(); }
    return;
  }
  // Navigation can move focus before a keyup reaches the page. Release first,
  // while leaving Tab and browser shortcuts to their normal handlers.
  if (e.code === 'Tab' || e.ctrlKey || e.metaKey || e.altKey) { if (inGame) clearInput(); return; }
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  if (['Enter','Space'].includes(e.code) && ['BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName)) return;
  if (settings.bindings.fullscreen.includes(e.code) && !e.repeat) { e.preventDefault(); fullscreen(); return; }
  if (scenes.active) { if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); scenes.end(); } return; }
  if (!inGame || !game) return;
  if (!hasPageFocus()) { suspendForFocus(); return; }
  if (settings.bindings.pause.includes(e.code)) {
    if (e.repeat) return;
    if (e.code !== 'Escape' && $('pause-dialog').open) { e.preventDefault(); resumeMission(); }
    else if (!$('pause-dialog').open && !$('decision-dialog').open && !$('result-dialog').open) { e.preventDefault(); pauseMission(); }
    return;
  }
  if (!missionAcceptsInput() || document.activeElement !== $('game-canvas')) return;
  if (!Object.values(settings.bindings).some(codes => codes.includes(e.code))) return;
  e.preventDefault();
  // Clearing input is a release boundary. Auto-repeat from a still-held key
  // cannot arm it again after a pause or a focus change; a fresh press can.
  if (e.repeat && !keys.has(e.code)) return;
  keys.add(e.code);
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', suspendForFocus);
document.addEventListener('visibilitychange', () => { if (document.hidden) suspendForFocus(); });
window.addEventListener('beforeunload', () => captureCampaign());
window.addEventListener('pagehide', event => { suspendForFocus(); if (!event.persisted) audio.dispose(); });
const canvas = $('game-canvas');
const missionFocusTargets = new Set([canvas, $('pause-button'), ...all('[data-hold]'), ...all('[data-action]')]);
for (const target of missionFocusTargets) target.addEventListener('blur', event => {
  if (!inGame) return;
  clearInput();
  // HUD controls keep their native focus and activation. Moving outside the
  // mission surface suspends the game, including a canvas-only focus loss.
  if (!missionFocusTargets.has(event.relatedTarget) && !paused && game?.status === 'playing' && !game.decision.active && !document.querySelector('dialog[open]')) suspendForFocus();
});
canvas.addEventListener('pointermove', e => { aimMode = 'pointer'; pointer.clientX = e.clientX; pointer.clientY = e.clientY; pointer.visible = true; pointer.touched = e.pointerType === 'touch'; const p = renderer.worldPoint(e.clientX, e.clientY); pointer.x = p.x; pointer.y = p.y; });
canvas.addEventListener('pointerdown', e => { if (!missionAcceptsInput()) return; aimMode = 'pointer'; canvas.focus({ preventScroll: true }); audio.unlock(); canvas.setPointerCapture(e.pointerId); const p = renderer.worldPoint(e.clientX, e.clientY); Object.assign(pointer, p, { clientX: e.clientX, clientY: e.clientY, visible: true, touched: e.pointerType === 'touch' }); if (e.button === 2) pointer.secondary = true; else pointer.fire = true; });
window.addEventListener('pointerup', e => { if (e.button === 2) pointer.secondary = false; else pointer.fire = false; });
canvas.addEventListener('pointercancel', clearInput); canvas.addEventListener('lostpointercapture', releasePointer); canvas.addEventListener('contextmenu', e => e.preventDefault());
all('[data-hold]').forEach(el => {
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (!missionAcceptsInput()) return; el.setPointerCapture(e.pointerId); touch[el.dataset.hold] = true; pointer.touched = true; document.body.classList.add('touch-active'); audio.unlock(); });
  const release = e => { e.preventDefault(); touch[el.dataset.hold] = false; };
  el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release); el.addEventListener('lostpointercapture', release);
});
all('[data-action]').forEach(el => el.addEventListener('click', () => { if (missionAcceptsInput()) commandGame(game, el.dataset.action); }));

function input() {
  const keyboard = keyboardActions(keys, settings.bindings), pad = padState.input;
  if (pad.aimActive) { aimMode = 'gamepad'; padAim.x = pad.aimX; padAim.y = pad.aimY; }
  if (aimMode === 'gamepad') Object.assign(pointer, { x: game.player.x + padAim.x * 700, y: game.player.y + padAim.y * 700, visible: true, touched: false });
  else if (pointer.visible && !pointer.touched) Object.assign(pointer, renderer.worldPoint(pointer.clientX, pointer.clientY));
  let aimX = pointer.x, aimY = pointer.y;
  if (touch.fire || touch.secondary) {
    const praetor = game.relay?.praetor;
    const praetorTargets = game.relay?.alert.ready && praetor && !praetor.destroyed
      ? [praetor.sensor, praetor.hydraulicLock, praetor].filter(part => !part.destroyed) : [];
    const targets = [...game.enemies.filter(e => !e.dead && e.active && (e.id !== 'holt-observer' || game.network?.scrutinyTriggered) && (e.id !== 'private-hauler' || !game.industrial?.retreatEscaped) && !(e.type === "boss" && (!game.bossReleased || game.decision.choice === "obey"))), ...game.relays.filter(r => !r.destroyed), ...praetorTargets];
    targets.sort((a, b) => Math.abs(a.x - game.player.x) - Math.abs(b.x - game.player.x));
    const target = targets.find(e => Math.abs(e.x - game.player.x) < 1000);
    aimX = target?.x ?? game.player.x + 600; aimY = target?.y ?? game.player.y + 60;
  }
  if (renderer.tilt) { keyboard.right ||= keyboard.high; keyboard.left ||= keyboard.low; keyboard.high = keyboard.low = false; const free = code => !Object.values(settings.bindings).some(codes => codes.includes(code)); keyboard.right ||= ['ArrowUp', 'KeyW'].some(code => keys.has(code) && free(code)); keyboard.left ||= ['ArrowDown', 'KeyS'].some(code => keys.has(code) && free(code)); } // On a wall, up is ahead.
  const move = clamp((keyboard.right || touch.right ? 1 : 0) - (keyboard.left || touch.left ? 1 : 0) + pad.move, -1, 1), held = latch.sample(settings.latch, { move, fire: pointer.fire || touch.fire || pad.fire, brace: keyboard.brace || touch.brace || pad.brace });
  return { move, fire: held.fire, secondary: pointer.secondary || touch.secondary || pad.secondary,
    aimX, aimY, brace: held.brace, vent: keyboard.vent || touch.vent || pad.vent, reload: keyboard.reload || pad.reload, repair: keyboard.repair || pad.repair, stepA: keyboard.stepA || pad.stepA, stepB: keyboard.stepB || pad.stepB, interact: keyboard.interact || pad.interact, high: keyboard.high || pad.high && !renderer.tilt, low: keyboard.low || pad.low && !renderer.tilt, power: keyboard.power || pad.power };
}
/** Written sounds: three lines at most, a repeated sound renews its own line. */
let captionLines = [];
function caption(item) { if (!item) return; captionLines = [{ ...item, until: game.elapsed + 2.6 }, ...captionLines.filter(line => line.text !== item.text)].slice(0, 3); }
function drawCaptions() {
  captionLines = settings.soundText ? captionLines.filter(line => line.until > game.elapsed && line.until < game.elapsed + 3) : [];
  const html = captionLines.map(line => `<li${line.danger ? ' class="danger"' : ''}>${line.text}</li>`).join(''); if ($('captions').innerHTML !== html) $('captions').innerHTML = html;
}
/** Name and face of the voice on the air. The face follows what has just happened, not the words. */
function speak(text) {
  const { name, aside, words, portrait } = speakerOf(controlsText(text)), known = portrait !== null;
  $('radio-name').textContent = name ? `${name}${aside ? ` · ${aside}` : ''}`.toLocaleUpperCase('fr-FR') : 'CANAL DE BORD';
  $('radio-text').textContent = words; $('radio-face').hidden = !known; $('radio').classList.toggle('has-face', known);
  if (known) { $('radio-portrait').src = FACES[portrait]; $('radio-face').dataset.mood = String(moodOf(game, portrait)); }
}
function events() {
  moodOf(game);
  const fresh = game.events.filter(e => e.id > lastEventId); let sounds = 0;
  for (const e of fresh) {
    lastEventId = e.id;
    if (sounds < 5 && !['victory','defeat'].includes(e.type) && audio.event(e, game)) sounds++;
    if (settings.soundText) caption(soundCaption(e, game));
    if (e.text && ['radio','objective','overheat','pressure','gate','boarding','departure','arrival'].includes(e.type) && !radioQueue.some(item => item.text === e.text)) {
      const priority = ['overheat','pressure','departure'].includes(e.type), routine = ['boarding','arrival'].includes(e.type);
      const item = { type:e.type, text:e.text, priority };
      if (routine) radioQueue = radioQueue.filter(previous => previous.type !== e.type);
      if (priority) { radioQueue.unshift(item); radioUntil = Math.min(radioUntil, game.elapsed); }
      else radioQueue.push(item);
      while (radioQueue.length > 8) {
        const discard = radioQueue.findIndex(previous => !previous.priority && ['boarding','arrival'].includes(previous.type));
        const ordinary = radioQueue.findIndex(previous => !previous.priority);
        radioQueue.splice(discard >= 0 ? discard : ordinary >= 0 ? ordinary : radioQueue.length - 1, 1);
      }
    }
  }
  if (game.elapsed >= radioUntil && radioQueue.length) {
    const next = radioQueue.shift();
    speak(next.text);
    radioUntil = game.elapsed + clamp(next.text.length / 23, 4, 10);
  }
  $('radio').classList.toggle('visible', game.elapsed < radioUntil);
  drawCaptions();
}
function syncThermalHUD() {
  if (!game) return;
  const p = game.player;
  $('heat-value').textContent = p.overheated ? 'SURCHAUFFE' : percent(p.heat);
  $('heat-value').style.color = p.overheated ? '#ff9a79' : '';
  $('heat-bar').style.width = `${p.heat}%`;
  $('weapon-lock').textContent = p.overheated ? 'ARMEMENT VERROUILLÉ · REPRISE SOUS 48 %' : p.venting ? 'VENTILATION · TIR SUSPENDU' : 'ARMEMENT DISPONIBLE';
  $('weapon-lock').classList.toggle('thermal-locked', p.overheated || p.venting);
}
const governor = new GraphicsGovernor(), sharpness = new ResolutionGovernor();
let lastDrawnAt = 0;
/** Only consecutive mission frames measure rendering; menus and pauses reset the sample. */
function graphicsTier(now) {
  const interval = lastDrawnAt && !paused ? now - lastDrawnAt : 0, chosen = settings.graphics !== 'auto';
  lastDrawnAt = now; const tier = chosen ? settings.graphics : governor.sample(interval);
  // Effects go first; the picture only shrinks when they are already gone, or when the player chose them.
  if (settings.sharp === 'full') sharpness.reset(); else if (chosen || governor.lowest) sharpness.sample(interval);
  renderer.resolution = sharpness.scale; return tier;
}
function frame(now) {
  const dt = Math.min((now - (lastTime || now)) / 1000, .05); lastTime = now;
  try {
    refreshGamepad();
    if (scenes.active) scenes.frame(dt, renderer, { reducedMotion: settings.motion, softFlash: settings.softFlash, graphics: graphicsTier(now) });
    else if (inGame && game) {
      if (!paused && game.status === 'playing' && !game.decision.active) updateGame(game, dt * PACES[settings.pace], input());
      if (!paused && activeMode === 'campaign' && !campaignReplay) {
        const fuelChanged = game.missionId === 'MI06' && game.campaign.fuelSpent !== campaign.checkpoint?.campaign.fuelSpent;
        const failedSortie = PERSISTENT_SORTIES.includes(game.missionId) && game.status === 'lost' && campaign.checkpoint?.status !== 'lost';
        if (fuelChanged || failedSortie || (game.status === 'playing' && game.elapsed - lastCampaignSaveAt >= 8)) captureCampaign();
      }
      renderer.render(game, { shake: settings.shake && !settings.motion, reducedMotion: settings.motion, highContrast: settings.contrast, softFlash: settings.softFlash, tideInstrument: false, departureInstrument: false, foundryInstrument: false, workshopInstrument: false, sortieInstrument: false, interactionPrompt: false, routeTop: true, pointer, graphics: graphicsTier(now) });
      if (!paused) { audio.update(game); events(); }
      syncThermalHUD();
      hudTick += dt; if (hudTick > .1) { updateHUD(); hudTick = 0; }
      $('mission-intro').classList.toggle('visible', game.elapsed > .4 && game.elapsed < 4.6);
      // The reminder of the keys leaves once the walker is under way, and comes back when it stands still.
      if (Math.abs(game.player.vx) > 4 || game.elapsed < movedAt) movedAt = game.elapsed;
      $('keyboard-hints').classList.toggle('quiet', settings.hints === 'auto' && game.elapsed > 40 && game.elapsed - movedAt < 10);
      if (game.decision.active) showDecision();
      if (game.status !== 'playing') showResult();
    } else if (scout && $('briefing-dialog').open) {
      scout.time += dt; renderer.render(scout.state, { reducedMotion: settings.motion, graphics: graphicsTier(now), shot: { x: scoutCamera(scout.state, scout.time, settings.motion) } });
      const view = $('briefing-view'); view.getContext('2d').drawImage(renderer.canvas, 0, 0, view.width, view.height);
    } else if (view === 'campaign') { title.frame(dt, { pointer: lean, still: settings.motion }); centreBasin(); basin.frame(dt, basinWorlds, { shown: shownWorld, still: settings.motion }); }
    else if (view === 'operations') title.frame(dt, { pointer: lean, still: settings.motion });
    else if (view === 'hangar') hangarRenderer.renderHangar(fitWalker(selectedWalker(), selectedKit(), null), settings.motion ? 0 : now / 1000, selectedKit());
  } catch (error) {
    console.error('Rendering stopped safely:', error); paused = true; audio.setPaused(true);
    if (inGame && !document.querySelector('dialog[open]')) { $('pause-dialog').showModal(); toast('La liaison a rencontré une erreur. Vous pouvez revenir au pont.'); }
  }
  requestAnimationFrame(frame);
}

applySettings(); renderMissionCards(); renderHangarUI(); renderCampaignUI(); showView('campaign');
$('boot').hidden = true; $('menu').hidden = false;
requestAnimationFrame(frame);
// Read-only observation hook for the automated browser suite, never a player menu.
if (observed) {
  window.__IMPERIUM_TEST__ = Object.freeze({ snapshot: () => ({ game: game ? structuredClone(game) : null, campaign: structuredClone(campaign), activeMode, campaignReplay, campaignBlocked, campaignWarning, cameraX: renderer.cameraX, paused, inGame, view, settings: { ...settings }, storageAvailable, atmosphere: renderer.atmosphere?.status() || null, streaming: streamingStatus(), paintedHangar: paintedHangarStatus(), paintedFieldProps: paintedFieldPropsStatus(), paintedFoundrySteam: paintedFoundrySteamStatus(), paintedProjectiles: paintedProjectilesStatus(), paintedSprites: paintedSpriteStatus(), paintedCombatSprites: paintedCombatStatus(), paintedWalkerSprites: paintedWalkerStatus(), paintedThyrSprites: paintedThyrStatus(), paintedCerbereSprite: paintedCerbereStatus(), paintedTransportSprites: paintedTransportStatus(), paintedRelaySprites: paintedRelayStatus(), paintedNacreSprites: paintedNacreStatus(), paintedChemicalSprites: paintedChemicalStatus(), paintedVoiceSprites: paintedVoiceStatus(), paintedNacreSiteSprites: paintedNacreSiteAssetSnapshot(), paintedVesperSprites: paintedVesperStatus(), paintedRouteSprites: paintedRouteStatus(), paintedFoundrySiteSprites: paintedFoundrySitesStatus(), paintedWorlds: paintedWorldStatus(), paintedNacrePeople: paintedNacrePeopleStatus(), paintedNacreCivilians: paintedNacreCivilianStatus(), paintedNacreScenery: paintedNacreSceneryStatus(), paintedThyrScenery: paintedThyrSceneryStatus(), paintedKharonScenery: paintedKharonSceneryStatus(), paintedParticles: paintedParticlesStatus(), paintedParticleImpacts: paintedParticleImpactsStatus(), paintedVesperIndustry: paintedVesperIndustryStatus(), paintedWalkerFx: paintedWalkerFxStatus(), paintedVesperScenery: paintedVesperSceneryStatus() }) });
}
