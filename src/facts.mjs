/**
 * SY140, the log of facts: what the crew has really read, copied, heard or lost.
 * It is a reading of the filed reports. It stores nothing, completes nothing and merges nothing.
 */
import { groundsFacts } from './mission-grounds.mjs';
import { CAMPAIGN_MISSIONS } from './content.mjs';
import { CONTRACTS } from './contracts.mjs';
import { sortieRules } from './sorties/engine.mjs';
import { missionDate } from './calendar.mjs';

export const FACT_KINDS = Object.freeze({ copy: 'Copie', original: 'Original', seen: 'Constat', voice: 'Témoignage', confirmed: 'Confirmation', rumour: 'Rumeur', refused: 'Refus', lost: 'Perte' });
const copy = (when, title, source, text) => ['copy', when, title, source, text], original = (when, title, source, text) => ['original', when, title, source, text], seen = (when, title, source, text) => ['seen', when, title, source, text],
  voice = (when, title, source, text) => ['voice', when, title, source, text], rumour = (when, title, source, text) => ['rumour', when, title, source, text], confirmed = (when, title, source, text) => ['confirmed', when, title, source, text], refused = (when, title, source, text) => ['refused', when, title, source, text], lost = (when, title, source, text) => ['lost', when, title, source, text];
const n = (value, one, many) => `${value} ${value > 1 ? many : one}`;

/** One line per possible fact, in the order the mission makes it possible. Each condition reads the report, nothing else. */
const TABLE = {
  MI01: [
    seen(r => r.filtersDeliveredCount > 0, 'Filtres livrés au Poste 42', 'Bordereau de Sami Pell', r => `${n(r.filtersDeliveredCount, 'caisse pesée', 'caisses pesées')} sur vingt-quatre.`),
    lost(r => r.filtersDeliveredCount < 24, 'Filtres perdus en route', 'Bordereau de Sami Pell', r => `${n(24 - r.filtersDeliveredCount, 'caisse manque', 'caisses manquent')}. La colonne « reçu » le dit.`),
    seen(r => !r.pipeIntact, 'Conduite des Cales-Basses rompue', 'Relevé du marcheur', () => 'La conduite d’eau a cédé pendant le passage. Le quartier est en aval.'),
    original(r => r.noticeFiled, 'Signalement joint au bordereau', 'Dossier du bord', () => 'Le quartier des Cales-Basses figure dans un rapport signé.'),
  ],
  MI02: [
    copy(r => r.evidencePreserved, 'Registre de vente', 'Fourgon de queue', () => 'Un capitaine des Brisants a cédé leurs dettes, avec les personnes.'),
    lost(r => !r.evidencePreserved, 'Registre de vente', 'Fourgon de queue', () => 'Il n’a pas été conservé. Ce qu’il contenait ne se reconstitue pas.'),
    seen(r => r.hostagesRescued > 0, 'Ouvriers sortis du train', 'Compte à la portière', r => `${n(r.hostagesRescued, 'personne sortie', 'personnes sorties')} sur ${r.hostagesTotal}.`),
    lost(r => r.hostagesLost > 0, 'Ouvriers morts dans le train', 'Compte à la portière', r => `${n(r.hostagesLost, 'personne n’est pas sortie', 'personnes ne sont pas sorties')}.`),
  ],
  MI03: [
    seen(r => r.verifiedBuildings > 0, 'Émissions vérifiées', 'Vérification sur place', r => `${n(r.verifiedBuildings, 'émission civile', 'émissions civiles')} : appels de soins, distribution d’eau, messages de famille.`),
    seen(r => r.militaryRelayDisabled, 'Émetteur militaire coupé', 'Relevé du signal', () => 'Un seul des trois signaux était militaire.'),
    seen(r => r.dispensaryIntact, 'Dispensaire debout', 'Vérification sur place', () => 'Son relais peut encore répondre.'),
    lost(r => r.residentsLost > 0, 'Habitants tués', 'Vérification sur place', r => `${n(r.residentsLost, 'mort', 'morts')} aux fenêtres allumées.`),
  ],
  MI04: [
    copy(r => r.logRecovered, 'PT01 — Journal de maintenance', 'Poste de maintenance', () => 'Une pièce a été remplacée avant l’incident, sur commande militaire. Le journal ne dit pas pourquoi.'),
    seen(r => r.logRecovered && !r.maintenanceIntact, 'Original de PT01 détruit', 'Poste de maintenance', () => 'Le poste est tombé après la copie. Il ne reste que la copie du bord.'),
    lost(r => !r.logRecovered, 'Journal de maintenance', 'Ruines du poste', () => 'Détruit avant lecture. Ce qu’il contenait n’est pas connu.'),
    voice(r => r.witnessContacted, 'Appel au dispensaire', 'Liaison radio', () => 'Un contact a répondu. Personne ne s’est rencontré.'),
  ],
  MI05: [
    copy(r => r.traffickingVerified, 'Facture de Saisie', 'Barge capturée', () => 'Des noms, un prix, un acheteur. Le capitaine de la barge vendait des réfugiés.'),
    lost(r => !r.traffickingVerified, 'Facture de Saisie', 'Barge capturée', () => 'Elle n’a pas été lue. Il reste une épave et un soupçon.'),
    seen(r => r.refugeesPassed > 0, 'Passage du chenal', 'Registre du dock', r => `${n(r.refugeesPassed, 'passager débarqué', 'passagers débarqués')}.`),
    lost(r => r.refugeesLost > 0, 'Passagers du chenal', 'Registre du dock', r => `${n(r.refugeesLost, 'personne perdue', 'personnes perdues')} avant le dock.`),
  ],
  MI06: [
    seen(r => r.residentsSafe > 0, 'Habitants mis à l’abri', 'Compte à la digue', r => `${n(r.residentsSafe, 'personne', 'personnes')} sur ${r.residentsTotal}.`),
    lost(r => r.homesUninhabitable > 0, 'Maisons sous la ligne', 'Constat à la digue', r => `${n(r.homesUninhabitable, 'maison inhabitable', 'maisons inhabitables')}. La carte impériale ne les portait pas.`),
    lost(r => r.residentsLost > 0, 'Habitants noyés', 'Compte à la digue', r => `${n(r.residentsLost, 'personne', 'personnes')}.`),
  ],
  MI07: [
    original(r => r.beaconRecovered, 'Balise de l’ambulance', 'Démontage sur le véhicule', () => 'Matériel de désignation impérial. Qui l’a posée : non établi.'),
    copy(r => r.beaconLogCopied, 'Journal de la balise', 'Mémoire de la balise', () => 'Copié avant démontage. Sa provenance reste à recouper.'),
    lost(r => r.beaconDestroyed, 'Balise de l’ambulance', 'Débris', () => 'Ni attache, ni donnée de journal récupérée.'),
    voice(r => r.witnessConsent, 'Accord de la conductrice', 'Conductrice de l’ambulance', () => 'Elle accepte de témoigner. Rien n’est encore enregistré.'),
    seen(r => r.vehicleSeized, 'Ambulance saisie', 'Ordre exécuté', () => 'Le véhicule est retenu. Les patients sont comptés à part.'),
  ],
  MI08: [
    copy(r => r.registryCopied, 'Pages de relogement', 'Bureau du quai', () => 'Un lieu d’accueil et une obligation de travail, sur la même page. Qui a imposé ces clauses : non établi.'),
    seen(r => r.peopleArrived > 0, 'Arrivées au refuge', 'Appel du refuge', r => `${n(r.peopleArrived, 'personne arrivée', 'personnes arrivées')}, ${r.peopleLocal} restées à Aval.`),
    lost(r => r.peopleLost > 0, 'Absents du recensement d’Aval', 'Appel du refuge', r => `${n(r.peopleLost, 'personne perdue', 'personnes perdues')}.`),
  ],
  MI09: [
    seen(r => r.hamletsRecorded, 'Deux habitats absents de la carte', 'Relevé sur place', () => 'La carte logistique ne les porte pas.'),
    voice(r => r.localsHeard, 'Chemin du troupeau', 'Habitants de la vallée', () => 'Une indication de passage, donnée sur place.'),
    lost(r => r.migratorsLost > 0, 'Longues-dorses tuées', 'Relevé sur place', r => `${n(r.migratorsLost, 'bête', 'bêtes')} sur ${r.migratorsTotal}.`),
  ],
  MI10: [
    original(r => r.sampleCollected, 'Prélèvement de cuve', 'Cuve de traitement', () => 'Matière sous scellé, à bord.'),
    copy(r => r.pt02Acquired, 'PT02 — Matière et provenance', 'Trois marquages et registre d’Orison', () => 'Un produit de terraformation a servi ici. Le registre ne dit pas qui a commandé.'),
    lost(r => r.sampleLost, 'Prélèvement de cuve', 'Cuve de traitement', () => 'La source a été perdue avant la fin du prélèvement.'),
    lost(r => r.orisonRecordLost, 'Registre d’Orison', 'Local du registre', () => 'Détruit avant copie.'),
    seen(r => r.canalsPolluted > 0, 'Canaux contaminés', 'Relevé d’eau', r => `${n(r.canalsPolluted, 'canal', 'canaux')}. L’eau circule, elle ne se boit pas.`),
  ],
  MI11: [
    copy(r => r.warningCopied, 'Avertissement khelt, signal source', 'Poste vibratoire', () => 'Trois relevés, sans traduction.'),
    copy(r => r.translationCopied, 'Avertissement khelt, version impériale', 'Avis affiché', () => 'Le texte imprimé pour les équipes. À lire à côté du signal.'),
    voice(r => r.te01Acquired, 'TE01 — Leth', 'Leth, avec son accord', () => 'L’avertissement parlait des familles et de la ponte. L’accord vaut pour l’enquête, pas pour une diffusion.'),
    refused(r => r.consentRefused || r.consentWithdrawn, 'Leth ne témoigne pas', 'Leth', () => 'Rien n’a été enregistré contre son accord.'),
    lost(r => r.nestsLost > 0, 'Sites de ponte détruits', 'Relevé sur place', r => `${n(r.nestsLost, 'site', 'sites')} sur ${r.nestsTotal}.`),
  ],
  MI12: [
    copy(r => r.ordersCopied, 'Commandes industrielles du troisième relais', 'Mémoire du relais', () => 'Des commandes de traitement pour Thyr. Elles ne nomment pas le programme.'),
    lost(r => r.copyLost, 'Commandes du troisième relais', 'Mémoire du relais', () => 'La copie n’a pas abouti dans la fenêtre. Le contenu n’est pas connu.'),
    refused(r => r.publicRefusal, 'Refus d’exécuter', 'Fréquence ouverte', () => 'Le refus a été dit à voix haute. Le refuge impérial est fermé au marcheur.'),
  ],
  MI13: [
    copy(r => r.pt03Acquired, 'PT03 — Série industrielle', 'Marquages, bordereau, analyse de Tess', r => `La même série que les pièces remplacées.${r.pt01CrossReferenced ? ' Recoupée avec PT01.' : ' PT01 manque : pas de recoupement avec Vesper.'}`),
    copy(r => r.manifestCopied && !r.pt03Acquired, 'Bordereau de Kharon', 'Cabine du porteur', () => 'Seul, il ne donne pas la provenance des pièces.'),
    lost(r => r.cargoLost > 0, 'Caisses de pièces', 'Quai de transfert', r => `${n(r.cargoLost, 'caisse détruite', 'caisses détruites')}. Leur marquage ne se reconstitue pas.`),
  ],
  MI14: [
    copy(r => r.lotRecordCopied, 'Fiche du lot', 'Atelier de Kharon', r => `Un point de rupture a été ajouté aux pièces.${r.pt03CrossReferenced ? ' Même série que PT03.' : ''}`),
    voice(r => r.workersHeard, 'Explication des ouvriers', 'Piquet de l’atelier', () => '« Quelqu’un y a ajouté un point de rupture, puis demandé notre signature. On n’expédie pas ça. »'),
    rumour(r => r.nacreAccountRecorded, 'Des gens de Nacre arrivés plus tôt', 'Trois déplacés de l’atelier', () => 'Ils disent être venus avant la tournée du marcheur. Aucun document ne le montre.'),
    lost(r => r.workersLost > 0, 'Ouvriers morts à l’atelier', 'Compte à la galerie', r => `${n(r.workersLost, 'personne', 'personnes')} sur ${r.workersTotal}.`),
  ],
  MI15: [
    copy(r => r.pt04Kept, 'PT04 — Schémas du correcteur', 'Cassette du laboratoire', () => 'Une page pour la machine, une page pour la laisse. Deux visas différents.'),
    copy(r => r.instructionCopied, 'Instruction 27', 'Archive du laboratoire', () => 'Tolérance thermique, quarante sujets, trois essais. Signé : A. Serrat, quatrième bureau.'),
    voice(r => r.te02Recorded, 'TE02 — Aline Serrat', 'Aline Serrat', r => `« C’est moi pour les essais. Les arrêts, c’est la délégation. »${r.te02Living ? '' : ' Elle n’est pas à bord pour le répéter.'}`),
    lost(r => r.pt04Copied && !r.pt04Kept, 'Schémas du correcteur', 'Remis à la délégation', () => 'Copiés, puis remis. Le bord n’en a plus.'),
    lost(r => r.levelsPurged > 0, 'Niveaux purgés', 'Compte aux portes', r => `${n(r.levelsPurged, 'niveau', 'niveaux')}.`),
  ],
  MI16: [
    copy(r => r.columnCopied, 'Bordereau de colonne', 'Pesée du quai', r => `${r.columnTotal} personnes. « Rendement décroissant. Départ après réception du rapport de relève. »`),
    original(r => r.po04Certified, 'PO04 — Bordereau certifié', 'Rapport du bord', () => 'Le compte de la colonne, joint à un rapport signé à bord.'),
    refused(r => r.defected, 'Rapport de relève non envoyé', 'Dossier du bord', () => 'La colonne attendait ce rapport pour partir.'),
  ],
  MI17: [
    seen(r => r.registerRead, 'Registre de la station voisine', 'Refuge d’Ove Sarn', () => '212 charges « perdues, cause climatique ». La signature précède la tempête d’un jour.'),
    lost(r => !r.registerRead, 'Registre de la station voisine', 'Refuge d’Ove Sarn', () => 'Il n’a pas été lu.'),
  ],
  MI18: [
    copy(r => r.volumesCopied >= 2, 'Volumes de l’observatoire', 'Archives d’Ove Sarn', r => `${n(r.volumesCopied, 'volume copié', 'volumes copiés')}. Les ordres de semis précèdent les demandes de secours de deux jours.`),
    copy(r => r.pt05Acquired, 'PT05 — Dates de Sereis', 'Relevés croisés', () => 'La catastrophe est datée avant d’avoir lieu.'),
    seen(r => r.pitRead, 'Coupe de dégel', 'Fosse sous la neige', r => `${n(r.tagsFound, 'plaquette numérotée', 'plaquettes numérotées')}, espacées de soixante centimètres.`),
    original(r => r.notebooksKept, 'Cahiers de l’hiver EC 19', 'Ove Sarn', () => '« Vent nul. Vent nul. Vent nul. »'),
  ],
  MI19: [
    seen(r => r.evacuated > 0, 'Familles évacuées', 'Compte nominal du convoi', r => `${n(r.evacuated, 'personne', 'personnes')} sur ${r.convoyTotal}.`),
    seen(r => r.leakIdentified, 'Fuite des coordonnées', 'Journal de l’émetteur', () => 'La cellule 4 a transmis en clair, quarante minutes trop tôt.'),
    rumour(r => !r.leakIdentified, 'Quelqu’un aurait parlé', 'Campement', () => 'Les chiens connaissaient la route. Le journal de l’émetteur n’a pas été lu.'),
    lost(r => r.leftBehind > 0, 'Restés au campement', 'Compte nominal du convoi', r => `${n(r.leftBehind, 'personne', 'personnes')}.`),
  ],
  MI20: [
    confirmed(() => true, 'Phrase dictée à la chambre', 'Enregistreur de Sereis', () => '« Je confirme. » Dite trois fois, jusqu’à la bonne. Ce n’est ni un aveu, ni un témoignage : elle n’entre dans aucune preuve.'),
    lost(r => r.chamber !== 'opened', 'Quatre personnes dans la chambre', 'Station de Sereis', r => ({ sealed: 'La porte est scellée. Leurs confirmations servent toujours.', collapsed: 'Le niveau bas s’est effondré.' })[r.chamber] ?? 'La porte est restée fermée.'),
    original(r => r.tapeTaken, 'Bande de la chambre', 'Remise par Raisa Ilves', () => 'Retirée à sa demande. Elle n’est versée à aucun dossier.'),
    seen(r => r.proofsShown > 0, 'Pièces transmises à Edda Renn', 'Fréquence de la station', r => `${n(r.proofsShown, 'pièce', 'pièces')}. Accusé de réception : « Lu. »`),
  ],
  MI21: [
    seen(r => r.declared, 'Origine de la machine déclarée', 'Registre d’Hadr', () => 'La dette de la plaque est inscrite.'),
    refused(r => !r.declared, 'Origine de la machine tue', 'Registre d’Hadr', () => '« Plaque couverte d’un tissu. Nous n’avons pas demandé. »'),
    lost(r => r.gardensLost > 0, 'Jardins écrasés', 'Balises du seuil', r => `${n(r.gardensLost, 'jardin', 'jardins')}.`),
  ],
  MI22: [
    original(r => r.po01Acquired, 'PO01 — Ordre de purge', 'Poste des jardins', () => '« Écoles. Langues. Filiations. À traiter dans l’ordre de la liste. »'),
    voice(r => r.te04Acquired, 'TE04 — Mémoires d’Ilex', 'Tava, restitution écrite avant copie', () => 'Les copies reviennent quand la cité le demande.'),
    seen(r => r.copiesWithoutConsent > 0, 'Copies prises sans accord', 'Jardins d’Ilex', r => `${n(r.copiesWithoutConsent, 'mémoire', 'mémoires')}. Aucune restitution n’était écrite.`),
  ],
  MI23: [
    original(r => r.pact === 'signed', 'Pacte d’Ilex', 'Procès-verbal', () => 'Aucune armée alliée n’entre dans une cité sans demander.'),
    voice(r => r.prisoner === 'heard', 'Déposition du caporal Dorn', 'Entendu à la table', () => 'Les coordonnées des jardins sont arrivées par la fréquence de la Ligue.'),
  ],
  MI24: [
    seen(r => r.sent > 0, 'Émission d’Ilex', 'Journal de Jun', r => `${r.sent} % passés. ${r.sources === 'raw' ? 'Les noms ont été lus à l’antenne.' : 'Les noms ont été remplacés par des rues et des dates.'}`),
    lost(r => r.witnessesLost > 0, 'Témoins de l’émission', 'Serre d’Ilex', r => `${n(r.witnessesLost, 'personne', 'personnes')}.`),
  ],
  MI25: [
    seen(r => r.figuresPosted, 'Rendement du Sillon', 'Tableau de Jo Aster', () => '« Besoin : 3. Reçu : 2. Écart : à ne pas communiquer. » Affiché à la porte.'),
    seen(r => r.militiaKilled > 0, 'Miliciens tués', 'Relevé du marcheur', r => `${n(r.militiaKilled, 'personne tuée', 'personnes tuées')} sur leur propre champ.`),
  ],
  MI26: [
    copy(r => r.po02Acquired, 'PO02 — Contrats de la pluie', 'Centre des dettes', () => '« La présente aide est due dès la survenue de l’événement, laquelle est constatée d’avance. »'),
    lost(r => r.rightsLost > 0, 'Droits à l’eau brûlés', 'Centre des dettes', r => `${n(r.rightsLost, 'quartier', 'quartiers')} : dette et droit à l’eau détruits ensemble.`),
  ],
  MI27: [
    voice(r => r.circularRead, 'Lecture de la circulaire 9-B', 'Capitaine Orsk, rue des Briques', () => '« J’ai signé. » Puis onze noms.'),
    seen(r => r.garrisonOut > 0, 'Garnison sortie', 'Registre de la grange', r => `${r.garrisonOut} sur ${r.garrisonTotal}. ${r.accordKept ? 'L’accord a tenu.' : 'L’accord n’a pas tenu.'}`),
  ],
  MI28: [
    seen(r => r.frontWagons >= 0, 'Répartition des wagons', 'Feuille de voie', r => `${n(r.sectorsFed.length, 'secteur servi', 'secteurs servis')}, ${n(r.frontWagons, 'wagon', 'wagons')} au front.`),
    lost(r => r.wagonsLost > 0, 'Wagons perdus', 'Feuille de voie', r => `${n(r.wagonsLost, 'wagon', 'wagons')}.`),
  ],
  MI29: [
    seen(r => r.chamber === 'shown', 'Chambre du montage quatre', 'Registre du piquet', r => `« Vu. » ${n(r.delegatesShown, 'signature', 'signatures')}.`),
    lost(r => r.chamber === 'destroyed', 'Chambre du montage quatre', 'Montage quatre', () => 'Détruite. Ceux qui ne l’avaient pas vue ne la verront pas.'),
  ],
  MI30: [
    copy(r => r.cardsCopied > 0, 'Fiches du Mur', 'Ministère d’Orthe', r => `${n(r.cardsCopied, 'travée copiée', 'travées copiées')}. Celle de Sera est dedans, comme les autres.`),
    original(r => r.po03Acquired, 'PO03 — Délégations signées', 'Emre Calt, rédacteur', () => '« Toutes les phrases sont de moi. J’ai enlevé “tuer” partout. »'),
    original(r => r.ordersTaken && !r.po03Acquired, 'Délégations signées, sans certificat', 'Bureau d’Emre Calt', () => 'Les pages sont à bord. Personne du ministère ne les a certifiées.'),
    lost(r => r.cardsDestroyed > 0, 'Fiches du Mur', 'Ministère d’Orthe', r => `${n(r.cardsDestroyed, 'travée détruite', 'travées détruites')}. Les droits à la ration tenaient dessus.`),
  ],
  MI31: [
    seen(r => r.holt === 'yielded', 'Ordre de verrouillage annulé', 'Main de Holt', () => '« Annulé. H. »'),
    seen(r => r.peopleThrough > 0, 'Passage du corridor', 'Compte à la grille', r => `${n(r.peopleThrough, 'personne', 'personnes')}.`),
    lost(r => r.peopleDead > 0, 'Morts du corridor', 'Compte à la grille', r => `${n(r.peopleDead, 'personne', 'personnes')}.`),
  ],
  MI32: [
    voice(r => r.te03Acquired, 'TE03 — Nell Ash', 'Nell Ash, avec un garant', () => '« C’est cousu dans la doublure. Je les dis dans l’ordre du fil. »'),
    seen(r => r.evacuated > 0, 'Sorties de la station', 'Compte de la rampe', r => `${n(r.evacuated, 'personne sortie', 'personnes sorties')}. Restées : ${r.left}.`),
    lost(r => r.ordersErased, 'Ordres de la station', 'Salle des ordres', () => 'Effacés. Ce qui n’avait pas été copié avant n’existe plus.'),
  ],
  CT06: [
    original(r => r.lettersSaved, 'Lettres de la famille Morn', 'Maison sous la racine', () => 'Elles commencent toutes par « Ne t’inquiète pas ».'),
    original(r => r.passageMap, 'Carnet du passage', 'Sous la racine', () => 'Des croix, des distances en pas.'),
    seen(r => r.certifiedEmpty, 'Maison certifiée vide', 'Procès-verbal signé', () => '« Aucun occupant. Constaté par officier. »'),
  ],
  CT09: [copy(r => r.journalCopied, 'Journal des températures', 'Traîneau des naufragés', () => 'Quarante ans de relevés, dont trois qui ne vont pas.')],
  CT11: [
    seen(r => r.voicesKept > 0, 'Voix du jardin', 'Jardin des voix faibles', r => `${n(r.voicesKept, 'voix gardée', 'voix gardées')}.`),
    lost(r => r.voicesKept < 3, 'Voix du jardin', 'Jardin des voix faibles', r => `${n(3 - r.voicesKept, 'plaque fendue', 'plaques fendues')}. Personne n’en avait de copie.`),
  ],
  CT12: [voice(r => r.namesHeard, 'Les noms des morts', 'Une femme, devant l’enclos', () => '« Dov Arrel. Lina Arrel. Tam Arrel, cinq ans. »')],
  CT16: [
    copy(r => r.registersKept > 0 && r.originalsLeft, 'Registres de logement', 'Administration d’Orthe', r => `${n(r.registersKept, 'registre', 'registres')}. L’original reste chez eux, la copie part avec les habitants.`),
    original(r => r.registersKept > 0 && !r.originalsLeft, 'Registres de logement', 'Administration d’Orthe', r => `${n(r.registersKept, 'registre', 'registres')} à l’abri.`),
    lost(r => r.registersKept < 3, 'Registres de logement', 'Administration d’Orthe', r => `${n(3 - r.registersKept, 'registre brûlé', 'registres brûlés')}.`),
  ],
  CT17: [seen(r => r.registerBurned, 'Registre de la rue neuve', 'Poste de guet', () => 'Brûlé par le bord. « La distribution reprendra dès reconstitution des listes. »')],
  CT18: [copy(r => r.fileCopied, 'Fiche d’Orel Dann', 'Table du commissaire', () => '« Titre : néant. Emploi : néant. Observation : a réparé la conduite. »')],
  CT19: [copy(r => r.logCopied, 'Journal du poste d’observation', 'Viaduc de Thyr', () => 'L’heure, la distance. À la colonne « nature de l’objectif », un trait. Toutes les pages ont un trait.')],
  CT20: [copy(r => r.manifestCopied, 'Bordereau de transport', 'Route de la fonderie', () => '« Douze unités. » En face de l’unité neuf : « onze ans ».')],
  CT21: [
    copy(r => r.indexCopied, 'Index des jardins détruits', 'Cellule de la paroi', () => 'Trois cent huit lignes, avec des dates.'),
    lost(r => r.indexGiven, 'Index des jardins détruits', 'Institut de la Mémoire Matérielle', () => 'Remis à l’Institut. Le bord n’en a pas gardé.'),
    lost(r => !r.indexCopied && !r.indexGiven, 'Index des jardins détruits', 'Cellule de la paroi', () => 'Détruit avec la cellule, sans avoir été lu.'),
  ],
  CT23: [copy(r => r.filesCopied, 'Fichier de la station 4', 'Station de continuité 4', () => 'Un pâté de maisons entier, reclassé le même jour. Motif : « voisinage ».')],
};

/** A report without a document or a loss of its own still leaves what was done. */
const plain = (id, r) => CONTRACTS.some(item => item.id === id) ? sortieRules(id).outcomeText(r).trim() : `${r.decisionLabel}.`;
const place = Object.fromEntries([...CAMPAIGN_MISSIONS, ...CONTRACTS].map(item => [item.id, item.planet]));

function read(id, receipt, date) {
  const facts = (TABLE[id] || []).map(([kind, when, title, source, text], index) => when(receipt) && { id: `${id}-${index + 1}`, report: id, place: place[id], date, kind, title, source, text: text(receipt) }).filter(Boolean);
  if ('peopleLost' in receipt && receipt.peopleLost > 0 && !facts.some(fact => fact.kind === 'lost' && /personne/.test(fact.text))) facts.push({ id: `${id}-morts`, report: id, place: place[id], date, kind: 'lost', title: 'Morts du rapport', source: 'Rapport de sortie', text: `${n(receipt.peopleLost, 'personne perdue', 'personnes perdues')}.` });
  if ('grounds' in receipt) for (const [key, kind, title, source, text] of groundsFacts(id, receipt.grounds)) facts.push({ id: `${id}-terrain-${key}`, report: id, place: place[id], date, kind, title, source, text });
  if (!facts.length) facts.push({ id: `${id}-0`, report: id, place: place[id], date, kind: 'seen', title: receipt.missionName, source: 'Rapport de sortie', text: plain(id, receipt) });
  return facts;
}
/** Reports in campaign order, then contracts in the order they were filled. A report that is not filed teaches nothing. */
export function factsOf(campaign) {
  return [
    ...CAMPAIGN_MISSIONS.filter(item => campaign.completed[item.id]).flatMap(item => read(item.id, campaign.completed[item.id], missionDate(item.id))),
    ...Object.keys(campaign.contracts).flatMap(id => read(id, campaign.contracts[id], `Après le ${missionDate(sortieRules(id).after)}`)),
  ];
}
/** Who was with Sera, and since which report. Reading the log later makes nobody a witness. */
const CREW = [
  { id: 'tess', name: 'Tess', since: 'MI01', there: 'J’y étais.', absent: '' }, { id: 'sami', name: 'Sami', since: 'MI01', there: 'J’étais dessus.', absent: '' }, { id: 'ilan', name: 'Ilan', since: 'MI01', there: 'Je l’ai vu avec toi.', absent: '' },
  { id: 'hela', name: 'Hela', since: 'MI16', there: 'Mon bateau y était.', absent: 'Mon bateau n’y était pas. Demande à ceux qui y étaient.' }, { id: 'kader', name: 'Kader', since: 'MI16', there: 'J’ai compté.', absent: 'Pas à bord. Je ne signe pas ce que je n’ai pas compté.' },
  { id: 'milo', name: 'Milo', since: 'MI16', there: 'C’est dans mon carnet.', absent: 'Ma première page, c’est le quai 4. Avant, je n’ai rien.' }, { id: 'jun', name: 'Jun', since: 'MI16', there: 'J’avais l’écouteur.', absent: 'Je n’écoutais pas encore avec vous. Je l’ai lu, c’est tout.' },
];
/** A contract has no date of its own: only those already aboard when it opened are held to have seen it. The dead are not asked. */
export function askCrew(campaign, fact) {
  const when = fact.report.startsWith('CT') ? sortieRules(fact.report).after : fact.report;
  return CREW.filter(member => campaign.crew?.[member.id]?.alive !== false && (member.since === 'MI01' || campaign.completed[member.since])).map(member => {
    const witness = when >= member.since; return { id: member.id, name: member.name, witness, text: witness ? `${fact.kind === 'rumour' ? 'On nous l’a dit. Aucun de nous ne l’a vu.' : member.there} ${fact.source} : ${fact.text}` : member.absent };
  });
}
const escape = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export function renderFacts(campaign) {
  const facts = factsOf(campaign); if (!facts.length) return '<p class="fact-empty">Aucun rapport classé. Le journal ne contient que ce que vous avez vu.</p>';
  const groups = []; for (const fact of facts) { if (groups.at(-1)?.report !== fact.report) groups.push({ report: fact.report, date: fact.date, place: fact.place, facts: [] }); groups.at(-1).facts.push(fact); }
  return `<div class="fact-log">${groups.map(group => `<section><h3>${escape(group.date)} <span>${escape(group.place)} · ${group.report}</span></h3><ul>${group.facts.map(fact => `<li class="fact-${fact.kind}"><b>${FACT_KINDS[fact.kind]}</b><div><strong>${escape(fact.title)}</strong><p>${escape(fact.text)}</p><small>${escape(fact.source)}</small><details class="fact-crew"><summary>Demander à l’équipage</summary>${askCrew(campaign, fact).map(item => `<p${item.witness ? '' : ' class="absent"'}><b>${item.name}</b> ${escape(item.text)}</p>`).join('')}</details></div></li>`).join('')}</ul></section>`).join('')}</div>`;
}
