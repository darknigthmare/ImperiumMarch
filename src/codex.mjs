/**
 * The ship's library. An entry opens with the report of the mission where the crew can first explain it.
 * It reads the filed reports and stores nothing. What a person became is read from the same reports, never guessed.
 */
export const FACES = [
  new URL('../assets/production/expressions/pn01.webp', import.meta.url).href, new URL('../assets/production/expressions/pn02.webp', import.meta.url).href,
  new URL('../assets/production/expressions/pn03.webp', import.meta.url).href, new URL('../assets/production/expressions/pn04.webp', import.meta.url).href,
  new URL('../assets/production/expressions/pn05.webp', import.meta.url).href, new URL('../assets/production/expressions/pn06.webp', import.meta.url).href,
  new URL('../assets/production/expressions/pn07.webp', import.meta.url).href, new URL('../assets/production/expressions/pn08.webp', import.meta.url).href,
  new URL('../assets/production/expressions/pn09.webp', import.meta.url).href, new URL('../assets/production/expressions/pn10.webp', import.meta.url).href,
  new URL('../assets/production/expressions/pn11.webp', import.meta.url).href, new URL('../assets/production/expressions/pn12.webp', import.meta.url).href,
  new URL('../assets/production/expressions/pn13.webp', import.meta.url).href, new URL('../assets/production/expressions/pn14.webp', import.meta.url).href,
];
const CALM = 0, TENSE = 1, EASED = 2, GRIEF = 3;
export const CODEX_GROUPS = Object.freeze({ people: 'Personnes', acts: 'Actes officiels', history: 'Histoire', places: 'Lieux et usages', voices: 'Voix' });

const trusted = (campaign, id) => { const c = campaign.crew?.[id]; return !c ? null : !c.alive ? ['Mort à bord.', GRIEF] : c.trust >= 70 ? ['À bord. Vous suit.', EASED] : c.trust >= 40 ? ['À bord. Fait son travail.', CALM] : ['À bord. Ne vous parle plus que du travail.', TENSE]; };
const said = (r, map, field) => map[r?.[field]] ?? null;
/** Mara counts what she can count: people out, ambulances that still roll, care that goes on. Never a favour done to her. */
function maraState({ MI06: dike, MI07: road, MI08: quay }, contracts = {}) {
  const lost = (dike?.residentsLost ?? 0) + (road?.patientsLost ?? 0) + (quay?.peopleLost ?? 0) + (contracts.CT03?.crossingLost ?? 0);
  const where = !quay ? 'Jointe par radio, jamais rencontrée.' : quay.maraDeparted ? 'Partie avec les patients.' : quay.maraPresent ? 'Restée au quai.' : 'Jointe par radio, jamais rencontrée.';
  const view = lost > 3 ? [`Elle a ${lost} noms barrés, et elle sait qui était dessus.`, GRIEF] : lost ? [`${lost} nom${lost > 1 ? 's' : ''} barré${lost > 1 ? 's' : ''}. Elle vous répond, sans plus.`, TENSE] : road?.vehicleSeized ? ['Personne n’est mort, mais son ambulance est à la fourrière.', TENSE] : road ? ['Aucun nom barré. Elle décroche à la première sonnerie.', EASED] : ['Aucun nom barré à la digue.', CALM];
  return [`${where} ${view[0]}`, view[1]];
}
/** id, first report, name, role, text, and what the reports say became of them: [line, expression]. */
const PEOPLE = [
  ['PN01', 'MI01', 'Sera Vey', 'Lieutenante, pilote', 'Vingt-sept ordres de relève exécutés, tous signés. Elle croit que tenir une ligne empêche les massacres. Son carnet est à jour.', c => c.completed.MI16?.defected ? ['Portée déserteuse depuis Kharon.', TENSE] : null],
  ['PN02', 'MI01', 'Tess Ardan', 'Cheffe mécanicienne', 'Elle répare sans demander où va la machine. Elle a commencé à demander le jour où elle a reconnu une de ses pièces.', c => trusted(c, 'tess')],
  ['PN14', 'MI01', 'Sami Pell', 'Conducteur de convoi', 'Il transporte des filtres et lit les listes de destinataires. Une rue manquait. Il l’a écrite au dos.', c => trusted(c, 'sami')],
  ['PN16', 'MI01', 'Ilse Varne', 'Médecin des commissions de tri', 'Sa signature est au bas des listes de filtres. Elle trie les gens d’avance, par quartier, et préfère ce calcul à l’absence de calcul. Personne à bord ne l’a rencontrée.'],
  ['PN03', 'MI03', 'Major Daren Holt', 'Commandant de section', 'Ancien sauveteur. Il a vu ce que devient une ville quand personne ne donne d’ordre, et il n’en est pas revenu.', ({ completed: { MI31: r } }) => said(r, { yielded: ['A annulé son dernier ordre, à la main.', EASED], captured: ['Prisonnier à Orthe.', GRIEF], down: ['Son marcheur est au sol. Lui aussi.', GRIEF], standing: ['Tient toujours la grille.', TENSE] }, 'holt')],
  ['PN28', 'MI04', 'Sorel Dain', 'Directeur des terraformes, Orison', 'Les carnets d’entretien portent ses initiales. Il ne croit pas à un complot. Il croit à la continuité, comme on croit à une assurance.'],
  ['PN08', 'MI05', 'Capitaine Vann Ostre', 'Navigateur des Brisants', 'Il vend ce qu’il sait des courants et dit ne rien devoir à personne. Il revient quand même vérifier les amarres.', ({ completed: { MI08: r } }) => r ? [r.vannContacted ? 'A piloté le départ de Nacre.' : 'N’a pas été rappelé au départ de Nacre.', CALM] : null],
  ['PN07', 'MI06', 'Mara Eren', 'Médecin de Nacre', 'Elle soigne aussi ceux qui ont détruit son dispensaire. Elle note leurs noms de la même écriture.', ({ completed: c, contracts }) => maraState(c, contracts)],
  ['PN30', 'MI06', 'Petra Noll', 'Ingénieure des communes de Nacre', 'Elle négocie chaque pompe pièce par pièce. Les gens de la digue la citent. Vous n’avez eu affaire qu’à ses consignes, collées sur les vannes.'],
  ['PN15', 'MI08', 'Orlan Voss', 'Commissaire des Poids et des Conduites', 'Il a fermé le registre des passagers de Nacre. Il croit qu’un chiffre exact est une forme de pitié. Il n’élève pas la voix, dit-on ; on ne l’a jamais entendu à bord.'],
  ['PN06', 'MI11', 'Leth de la Septième Rive', 'Interprète khelt', 'Leth parle pour soi, pas pour sa cité, et le répète à chaque fois qu’on l’oublie.', ({ completed: { MI11: r } }) => !r ? null : !r.lethAlive ? ['Tué sur le site.', GRIEF] : r.testimonyRecorded ? ['Témoignage enregistré, accord limité.', EASED] : r.consentRefused || r.consentWithdrawn ? ['A refusé. C’est noté comme un refus.', TENSE] : ['Rien d’enregistré.', CALM]],
  ['PN05', 'MI12', 'Ilan Rusk', 'Second pilote', 'Il voulait rentrer à Orthe avec un nom honorable. Il compte ce que vous faites, pas ce que vous dites.', c => trusted(c, 'ilan')],
  ['PN33', 'MI12', 'Ada Rusk', 'Vétérane, sœur d’Ilan', 'Elle a perdu une jambe en sortant un convoi du feu. L’armée l’a portée sur trois kilomètres. Elle écrit à Ilan tous les mois, et chaque lettre finit par le grade de son frère.'],
  ['PN09', 'MI15', 'Docteure Aline Serrat', 'Ingénieure des terraformes', 'Elle a conçu un correcteur de climat. Orison en a fait un robinet. Elle connaît le schéma, et la date à laquelle elle a cessé de poser des questions.', ({ completed: { MI15: r } }) => !r ? null : r.te02Living ? ['Vivante. Témoignage recueilli.', EASED] : r.te02Recorded ? ['Enregistrée. Elle n’a pas survécu.', GRIEF] : ['Aucun témoignage recueilli.', TENSE]],
  ['PN19', 'MI16', 'Sarre Kadak', 'Colonel d’une station de continuité', 'La colonne de Kharon lui était adressée. Il gère une pénurie, écrit-il, et demande qu’on lui envoie moins de monde ou plus de farine.'],
  ['PN23', 'MI16', 'Hela Brunt', 'Maîtresse de La Veilleuse', 'Le bateau portait des secours avant de porter des marcheurs. Elle accepte de transporter. Elle refuse qu’il tire.', c => trusted(c, 'hela')],
  ['PN24', 'MI16', 'Kader Oyun', 'Chef de pont', 'Il compte les caisses à voix haute. Un arrimage faux tue plus vite qu’une balle. Sa sœur est dans une station ; il l’a dit une fois.', c => trusted(c, 'kader')],
  ['PN25', 'MI16', 'Milo Traen', 'Infirmier de bord', 'Mara l’a formé par radio. Il tient le carnet des places : monté, resté, mort où.', c => trusted(c, 'milo')],
  ['PN26', 'MI16', 'Jun Otxoa', 'Veilleur radio', 'Sourd d’une oreille. Il reconstruit les messages par morceaux et dit toujours quels morceaux manquent.', c => trusted(c, 'jun')],
  ['PN29', 'MI17', 'Ove Sarn', 'Veilleur de l’observatoire de Sereis', 'Trois hivers sans fonte, notés jour par jour. Il veut sauver ses cahiers, puis les personnes, et il assume l’ordre.', ({ completed: { MI17: a, MI18: b } }) => (b ?? a)?.oveAlive === false ? ['Mort à l’observatoire.', GRIEF] : b?.notebooksKept ? ['Vivant. Les cahiers aussi.', EASED] : ['Vivant.', CALM]],
  ['PN04', 'MI18', 'Nima Sol', 'Analyste, Ligue des Rives', 'Un faux renseignement relayé par elle a tué son équipe. Depuis, elle vérifie tout deux fois et refuse de publier un nom de trop.', ({ completed: { MI24: r } }) => r ? r.namesExposed ? ['A lu les noms diffusés. N’a rien répondu.', GRIEF] : ['A validé la version diffusée.', EASED] : null],
  ['PN13', 'MI20', 'Sergente Edda Renn', 'Pilote de la Cohorte', 'Holt a sauvé son équipage. Elle ne croit pas aux transfuges qui demandent qu’on leur fasse confiance.', ({ completed: { MI20: r } }) => !r ? null : r.edda === 'passage' ? ['Vous a laissés passer.', EASED] : r.edda === 'dead' ? ['Morte dans la station.', GRIEF] : r.eddaWalkerDown ? ['Son marcheur est tombé.', TENSE] : ['N’a pas cédé.', TENSE]],
  ['PN12', 'MI21', 'Hadr des Éclats', 'Délégué khelt militaire', 'Il a vu des armées alliées entrer sans demander. Il négocie debout.', ({ completed: { MI23: r } }) => !r ? null : !r.hadrAlive ? ['Mort à la table.', GRIEF] : r.pact === 'signed' ? ['A signé le pacte.', EASED] : ['Est reparti sans signer.', TENSE]],
  ['PN31', 'MI21', 'Ish des Tisserands', 'Gardien de fil d’Ilex', 'Il ouvre ou ferme les jardins. Il trouve Leth trop proche des humains et le lui a dit en face.', ({ completed: { MI21: r } }) => r ? [{ gate: 'A ouvert la porte.', outside: 'Vous laisse dehors.' }[r.access] ?? 'Ne vous attend plus.', r.access === 'gate' ? EASED : TENSE] : null],
  ['PN21', 'MI22', 'Tava', 'Porteuse de mémoire', 'Dernière à savoir l’école de la rive. Elle veut bien être copiée. Elle ne veut pas être un échantillon.', ({ completed: { MI22: r } }) => r ? r.tavaAlive ? [r.te04Acquired ? 'Vivante. Restitution promise par écrit.' : 'Vivante. Rien de signé.', CALM] : ['Morte. Ce qu’elle n’avait pas dit est perdu.', GRIEF] : null],
  ['PN11', 'MI25', 'Jo Aster', 'Répartiteur agricole', 'Trois quartiers, du grain pour deux. Il montre les chiffres à qui veut et dort mal.', ({ completed: { MI28: r } }) => r ? r.sectorsWithout?.length ? [`Doit encore expliquer à ${r.sectorsWithout[0]}.`, TENSE] : ['A servi tout le monde. Une fois.', EASED] : null],
  ['PN18', 'MI25', 'Néra Sand', 'Voix de la Continuité', 'Ancienne infirmière. Elle lit les rendements comme on lit une température. Elle pense que la panique tue plus que les colonnes.'],
  ['PN17', 'MI20', 'Berth Malen', 'Juge des Chambres de Vérité', 'Il ne frappe personne. Il attend, il corrige la phrase, il tamponne. Son nom est sur la bande de Sereis.'],
  ['PN27', 'MI26', 'Ysolde Karr', 'Préfète-adjointe du Directoire', 'Elle a certifié des contrats qu’elle garde en double. On ne sait pas pour qui. Elle est compétente ; Jun a cessé d’en rire.'],
  ['PN32', 'MI30', 'Gan Vey', 'Adjoint au guichet du Bureau des Poids', 'Le frère cadet de Sera. Il croit à l’arithmétique plus qu’à sa sœur.', ({ completed: { MI30: r } }) => said(r, { dead: ['Mort au ministère.', GRIEF], out: ['Sorti avec les témoins.', EASED], counter: ['Resté au guichet.', TENSE] }, 'ganState')],
  ['PN34', 'MI30', 'Emre Calt', 'Greffier des Chambres de Vérité', 'Il a gardé tous les brouillons. On y lit la phrase vraie, puis la phrase recevable. Il est fier de l’écriture.', ({ completed: { MI30: r } }) => r ? [r.witnessesOut?.includes('calt') ? 'Sorti avec ses brouillons.' : 'N’est pas sorti.', CALM] : null],
  ['PN22', 'MI30', 'Deni Vorel', 'Archiviste des effacements', 'Il a établi l’index des destructions. Il demande une garantie pour sa famille avant d’en dire plus. Il n’a pas demandé pardon.'],
  ['PN10', 'MI32', 'Préfète Calis Norn', 'Responsable de PALINODE', 'Quatre mille contre onze millions. Elle a refait l’addition, puis l’a fait refaire par quelqu’un qui la déteste.', ({ completed: { MI32: r } }) => r ? [r.choiceMade === 'defy' ? 'Son offre a été refusée.' : 'Son offre a été acceptée.', r.choiceMade === 'defy' ? TENSE : CALM] : null],
  ['PN20', 'MI32', 'Nell Ash', 'Enfant de la station 4', 'Des noms cousus dans la doublure de son manteau. Elle cherche quelqu’un qui ait le droit de les lire à voix haute.', ({ completed: { MI32: r } }) => r ? [r.te03Acquired ? 'Les noms ont été lus.' : 'Le manteau est resté fermé.', r.te03Acquired ? EASED : GRIEF] : null],
];

/** id, group, first report, title, where it comes from, text. */
const ENTRIES = [
  ['NA99', 'acts', 'MI01', 'DC-7, décret de Continuité', 'Classeur du bord', 'Un monde dont les services passent sous le seuil est mis sous tutelle. La tutelle s’éteint avec la dette. Le décret ne prévoit pas de date.'],
  ['NA160', 'acts', 'MI01', 'Ordre de relève', 'Carnet de Sera', 'Une page. Monde, secteur, unités, heure d’ouverture, heure de clôture, pertes en route tolérées. La case « objet » est toujours remplie de la même main : « relève ».'],
  ['NA104', 'acts', 'MI01', 'Circulaire 9-B', 'Affichage, Cales-Basses', '« En l’absence d’auteur désigné, le voisinage est réputé informé. Le logement est rendu disponible. » Un sabotage, un pâté de maisons.'],
  ['NA113', 'acts', 'MI01', 'Affiche au filtre', 'Mur du Poste 42', 'Un adulte tend un filtre à un enfant, derrière une vitre. « Nous ne vous abandonnons pas. » Le filtre est à crédit.'],
  ['NA100', 'acts', 'MI08', 'OC-12, ordonnance des charges', 'Guichet du quai', 'A, rendement utile. B, charge récupérable. C, non récupérable. La lettre passe aux enfants.'],
  ['NA101', 'acts', 'MI08', 'DT-3, titres de présence', 'Guichet du quai', 'Un titre retiré ne déplace personne. Il rend le déplacement légal. Sans titre, ni quai, ni route, ni hôpital.'],
  ['NA107', 'acts', 'MI08', 'Formulaire 12', 'Poubelle du guichet', 'Trois cases, un motif, un tampon. Dans la case « recours », quelqu’un a imprimé un trait.'],
  ['NA112', 'acts', 'MI08', '« Ton nom est une dette »', 'Quai de Nacre', 'Slogan du Bureau des Poids. À l’école, on l’apprend avant de savoir écrire le sien.'],
  ['NA128', 'acts', 'MI08', 'Confirmation de continuité', 'Dossier de départ', 'Avant de partir, la garnison fait signer les notables. Les absents ne signent pas. Ils sont comptés d’accord.'],
  ['NA105', 'acts', 'MI15', 'Instruction 27', 'Laboratoire de Kharon', '« La signature d’un ingénieur vaut autorisation. » Il s’agit de bancs d’essai. Les sujets sont pris dans la colonne C.'],
  ['NA108', 'acts', 'MI16', 'Bordereau de colonne', 'Quai de Kharon', 'Charges, tonnage, destination, pertes en route comptées en unités. Il n’y a pas de ligne pour les passagers.'],
  ['NA109', 'acts', 'MI16', 'Registre des noms confisqués', 'Annexe du bordereau', 'À l’entrée, un numéro. Le nom va au hangar, étiqueté. On peut le racheter ; le tarif est affiché.'],
  ['NA125', 'acts', 'MI16', '« Le témoin est une charge »', 'Écoute de Jun', 'Note sans en-tête. Un témoin vivant coûte plus cher qu’un dossier. La note donne les deux prix.'],
  ['NA168', 'acts', 'MI16', '« Ne pas laisser de traces »', 'Écoute de Jun', '« Les corps sont un problème local. Les papiers et les témoins sont un problème de continuité. Réduire, classer, transférer, dans cet ordre. »'],
  ['NA124', 'acts', 'MI19', '« Ne pas employer le mot »', 'Papiers du convoi', 'Liste de remplacements. Colonne pour convoi. Station pour camp. Charge pour personne. Le mot à éviter est au milieu de la page, barré, encore lisible.'],
  ['NA106', 'acts', 'MI20', 'Règlement 61', 'Chambre de Sereis', 'L’accusé confirme la cause officielle. Un doute vaut catégorie C. Le greffier reprend la phrase jusqu’à ce qu’elle convienne.'],
  ['NA110', 'acts', 'MI20', 'Registre de rendement', 'Entrée de la station', 'Rendement par tête, au tableau, tous les matins. Quand il baisse, on réduit la soupe. Quand la soupe baisse, il baisse.'],
  ['NA103', 'acts', 'MI21', 'R-44, supports de mémoire', 'Registre d’Hadr', 'Une archive non déclarée est un support non autorisé. Un Khelt qui se souvient aussi. Le règlement ajoute : « vivant ».'],
  ['NA159', 'acts', 'MI22', 'Annexe C du DC-7', 'Ordre pris au poste', '« Après constat de continuité rétablie, les supports non autorisés seront réduits en cendre. La cendre ne témoigne pas. Le bureau local conservera l’heure et le poids. »'],
  ['NA102', 'acts', 'MI25', 'CB-3, code des bouches', 'Silo du Sillon', 'La ration suit le rendement. Un enfant, un vieux, un blessé ont besoin d’un garant. Sans garant, la bouche est dite libre.'],
  ['NA126', 'acts', 'MI26', 'Ordre de semis', 'Bureau des contrats', 'La mauvaise récolte est datée. La date est avant les semailles.'],
  ['NA111', 'acts', 'MI29', '« Elle compte »', 'Portail des ateliers', '« La Continuité ne pardonne pas ; elle compte. » Tess a demandé quoi. Le garde a cru qu’elle plaisantait.'],
  ['NA127', 'acts', 'MI30', 'Délégation signée', 'Ministère', 'Une signature, trois bureaux : poids, dettes, continuité. Chacun a signé un principe. Aucun n’a signé ça.'],
  ['NA134', 'history', 'MI02', 'L’Acte de Relève', 'Manuel de l’équipage', 'Orthe avait encore de l’air et des chantiers. Elle a offert les deux à huit mondes, contre signature. Il manquait du monde à la signature.'],
  ['NA139', 'history', 'MI03', 'Repères', 'Première page du carnet', 'EC 0, Acte de Relève. EC 3, tutelle de Vesper. EC 8, la Cohorte. EC 23, Ilex. EC 58, les Cales-Basses sont scellées. EC 61, nous.'],
  ['NA137', 'history', 'MI01', 'L’année des recomptes', 'Note de service', 'Tous les dix ans, huit mondes envoient leurs registres à Orthe. Cette année-là, les quotas se resserrent et les colonnes se remplissent. C’est cette année.'],
  ['NA131', 'history', 'MI10', 'Les Semeurs', 'Plaque de cuve', 'Quelqu’un a posé l’air, l’eau et les sols de dix-neuf mondes. On sait graisser leurs machines. On ne sait pas les refaire. L’Empire dit « les Absents » et signe à leur place.'],
  ['NA132', 'history', 'MI12', 'La Ligne', 'Relais de Thyr', 'Des relais, de monde en monde. La voix passe, le papier non. Pour une preuve, il faut un bateau et des semaines.'],
  ['NA133', 'history', 'MI18', 'La Dislocation', 'Trois récits', 'Onze mondes ont cessé de respirer en onze mois. L’école dit : la faute des autonomies. Les vieux de Sereis disent : une panne. Une chanson dit : une facture. On a noté les trois.'],
  ['NA135', 'history', 'MI20', 'Les guerres de recompte', 'Edda Renn', 'Trois mondes ont refusé de se faire compter. La Cohorte a été créée pour ça. On y apprend à combattre des pilotes, pas des armées.'],
  ['NA138', 'history', 'MI22', 'L’ordre de cendre', 'Soldats du poste', 'Il n’est jamais dans le briefing. Il est à la dernière page du dossier, déjà signé. Les soldats lui ont donné ce nom. Ils baissent la voix.'],
  ['NA170', 'history', 'MI22', 'Le premier', 'Archives d’Ilex, EC 23', 'Rapport de relève, deux pages : « supports réduits, aucune perte déclarée ». Dans la marge, une autre main : « Ils comptaient par douze. Nous avons brûlé le douze. »'],
  ['NA136', 'history', 'MI26', 'PALINODE', 'Contrat de Nacre, EC 24', 'Une pompe tombe en panne trois semaines après la date où sa panne est notée. Le secours était prêt. Personne n’a voté le programme. On l’a trouvé utile, et on lui a donné un nom.'],
  ['NA169', 'history', 'MI26', 'Registre des désynchronisations', 'Dossier joint', 'Onze relais, onze révisions reportées pour défaut de paiement. Onze mois après, onze mondes. Jun a vérifié les dates deux fois et a demandé à dormir.'],
  ['NA151', 'places', 'MI01', 'Les Cales-Basses', 'Sami Pell', 'Des galeries fermées sous Vesper, habitées. On entre par les bouches d’aération. Les rues y ont des noms, écrits nulle part ailleurs.'],
  ['NA148', 'places', 'MI01', 'Le marcheur', 'Tess Ardan', 'Une roue s’enlise, un pied choisit. Ça enjambe une conduite ou ça l’écrase. Chaque châssis a un numéro, une fiche et un propriétaire. Ce n’est jamais le pilote.'],
  ['NA140', 'places', 'MI02', 'Le calendrier', 'Mur du mess', 'Dix mois de trente-six jours : Semaille, Pluie, Compte, Poids, Veille, Cendre, Relève, Sel, Fonte, Sceau. Il en reste cinq, pour les comptes et pour les morts.'],
  ['NA145', 'places', 'MI02', 'Ration, créance, lot', 'Sami Pell', 'Ce qu’on mange, ce qu’on doit, ce qu’un atelier peut user. Il n’y a pas d’argent. Un monde peut avoir de l’eau partout et ne pas pouvoir payer son air.'],
  ['NA146', 'places', 'MI03', 'Le prix d’un pas', 'Tess Ardan', 'Les semelles viennent d’Orison, et de nulle part ailleurs. L’armée tient un compte par machine. Refuser un ordre, c’est aussi arrêter de recevoir des semelles.'],
  ['NA143', 'places', 'MI03', 'Le parler de relève', 'Nima Sol, en marge', '« La fiche a été révisée. » « La continuité est rétablie. » Rien de faux. Il manque seulement qui.'],
  ['NA147', 'places', 'MI04', 'Les terraformes', 'Schéma de station', 'L’air, l’eau, le sol. Trois familles de machines, reliées. On coupe l’eau, le sol lâche. On force l’air, les filtres meurent. Personne n’a le plan entier.'],
  ['NA152', 'places', 'MI06', 'Aval', 'Mara Eren', 'Deux portes, un bassin, un quai. À marée haute on écrit les noms à la craie. À marée basse on vérifie.'],
  ['NA153', 'places', 'MI11', 'La Septième Rive', 'Leth', 'Une cité-jardin sur trois colonnes vivantes. Elle parle par délégués et n’envoie jamais deux fois la même voix.'],
  ['NA144', 'places', 'MI11', 'Le khelt', 'Leth, à propos d’une traduction', 'Une phrase est un accord. Un nombre est un intervalle. Le traducteur impérial a écrit « évacuation ». Il était question d’une saison.'],
  ['NA149', 'places', 'MI15', 'La calibration', 'Certificat encadré', 'Un châssis neuf prouve qu’il tient au chaud, au gaz, au choc. Le certificat donne trois courbes. Le registre d’à côté donne trois colonnes de numéros.'],
  ['NA129', 'places', 'MI16', 'Station de continuité', 'Bordereau', 'Tri, atelier, infirmerie, hangar aux noms. Ce n’est pas secret. Il y a une adresse, et du courrier.'],
  ['NA161', 'places', 'MI16', 'Inventaire de La Veilleuse', 'Couloir du bord', 'Huit noms, deux berceaux, une cale d’eau, un carnet de places. Refait à chaque départ. Ce qui monte est nommé, ce qui reste est compté.'],
  ['NA154', 'places', 'MI17', 'La banquise de Sereis', 'Ove Sarn', 'Trois observatoires, une piste, des caves froides pleines de registres. La glace garde mieux les dates que le papier. Il commence à faire doux.'],
  ['NA141', 'places', 'MI19', 'La Veillée', 'Famille Ansgar', 'Une nuit, sans parler. Un outil du mort posé à côté : un filtre, une clé, un jeton. Au matin on dit son nom, une fois.'],
  ['NA155', 'places', 'MI21', 'Les jardins d’Ilex', 'Ish des Tisserands', 'Des murs bas, accordés comme un instrument. Un pas lourd les fausse. L’Institut les a classés en friches.'],
  ['NA142', 'places', 'MI22', 'Le fil', 'Tava', 'Un nom khelt se tend entre deux personnes. Le copier sans demander est un vol. Des enfants des stations ont vu un fil, un jour, et ont pris une aiguille.'],
  ['NA156', 'places', 'MI25', 'Le Grenier', 'Jo Aster', 'Pas un bâtiment. Des silos, des canaux, des portes. Qui tient les portes tient quatre villes. Ceux qui les tiennent ont faim aussi.'],
  ['NA150', 'places', 'MI29', 'Orthe', 'Plan de la gare', 'Le Parvis en haut, les ateliers dessous, les Escaliers entre les deux. On monte par des ascenseurs qui tombent en panne. Ceux qui les réparent habitent en bas.'],
  ['NA130', 'places', 'MI30', 'Le Mur des charges', 'Ministère', 'Une fiche par nom, par rue. Brûler le mur libère du classement et supprime la ration. Copier le mur garde les deux.'],
  ['NA123', 'voices', 'MI03', '« La relève »', 'Chant de garnison', 'Fatigue, graisse, boutons propres. Les soldats ne s’écoutent plus la chanter. Les gens du quartier s’en servent comme d’une horloge.'],
  ['NA166', 'voices', 'MI01', '« Le pas de cendre »', 'Chant de pilotes', '« Un pas, un poids ; deux pas, un compte ; trois pas, une rue ; quatre pas, personne. » Bon pour la cadence.'],
  ['NA114', 'voices', 'MI05', 'Bulletin des rendements', 'Radio, 6 h', 'Néra Sand lit les mondes reliés, les interruptions, les charges révisées. On dirait la météo. Elle donne les totaux. Jamais un nom.'],
  ['NA165', 'voices', 'MI06', '« L’eau ne se réquisitionne pas »', 'Petra Noll', '« Une pompe n’appartient pas à celui qui la répare. Elle appartient à ceux qui boivent. »'],
  ['NA121', 'voices', 'MI14', '« La pièce revenait toujours »', 'Ouvrier de Kharon', '« On la remettait. On ne demandait pas où elle allait. »'],
  ['NA162', 'voices', 'MI16', '« Nous étions un bateau de secours »', 'Hela Brunt', '« On nous a donnés aux secours en 4. On nous a repris en 30, pour porter des marcheurs. J’ai changé de clients. »'],
  ['NA164', 'voices', 'MI18', '« La neige garde mieux que nous »', 'Ove Sarn', '« Quand ils sont venus, ils ont demandé mes cahiers. Pas mes morts. »'],
  ['NA157', 'voices', 'MI18', 'La Onzième', 'Techniciens de relais', 'Certaines nuits, le relais du dernier monde perdu répondrait. Un écho, disent les techniciens. Une machine à qui personne n’a dit d’arrêter, disent les Veilleurs.'],
  ['NA167', 'voices', 'MI19', '« La onzième répond »', 'Enfants du convoi', '« Onze ont fermé, huit ont payé, la onzième répond, la onzième attend. » À la place du numéro, ils mettent un prénom.'],
  ['NA158', 'voices', 'MI22', 'Ce que dit la cendre', 'Couloir du poste', 'On dit qu’un nom brûlé revient dans la bouche de celui qui l’a lu. L’affiche en face dit que la cendre ne témoigne pas.'],
  ['NA119', 'voices', 'MI22', '« Ils ont brûlé le jardin, pas la saison »', 'Tava', '« Ce que je porte ne s’éteint pas avec moi. Il s’éteint si personne n’écoute. »', r => r.MI22?.te04Acquired],
  ['NA115', 'voices', 'MI25', '« La pitié est un gaspillage »', 'Radio, le dimanche', 'Néra Sand cite des chiffres exacts et une famille qu’elle a sauvée. Elle ne dit pas ce que la famille est devenue.'],
  ['NA116', 'voices', 'MI29', 'Leçon de calcul', 'Cahier d’écolier, Orthe', '« Douze charges consomment trois rations. Combien en reste-t-il pour la garnison ? » Note : 9/10. Soigner les unités.'],
  ['NA117', 'voices', 'MI30', 'Leçon d’histoire', 'Cahier d’écolier, Orthe', '« Pourquoi onze mondes sont-ils tombés ? — Parce qu’ils voulaient être seuls. » Même écriture, même note.'],
  ['NA163', 'voices', 'MI30', '« Le guichet ne ment pas »', 'Gan Vey', '« Si je corrige une fiche, quelqu’un d’autre mange moins. Dis-moi laquelle. »'],
  ['NA120', 'voices', 'MI30', '« Je n’ai jamais signé une mort »', 'Deni Vorel', '« J’ai signé des transferts. Le tampon ne dit pas où l’on arrive. »'],
  ['NA122', 'voices', 'MI32', '« Le compte des absents »', 'Enfants des stations', 'Une comptine à numéros. Quand quelqu’un ne revient pas, on l’ajoute. Elle est devenue longue.'],
  ['NA118', 'voices', 'MI32', '« J’ai cousu les noms »', 'Nell Ash', '« Ils nous ont appelés 4-17. J’ai cousu les noms dans la doublure. Le fil a tenu mieux qu’eux. »', r => r.MI32?.te03Acquired],
];
export const CODEX_IDS = Object.freeze([...PEOPLE.map(p => p[0]), ...ENTRIES.map(e => e[0])]);

/** Every open entry of one group, then how many are still closed. A closed entry gives neither its name nor its subject. */
export function codexOf(campaign, group) {
  const { completed } = campaign, all = group === 'people'
    ? PEOPLE.map(([id, after, name, role, text, state]) => ({ id, after, title: name, source: role, text, state: completed[after] ? state?.(campaign) ?? null : null, face: FACES[Number(id.slice(2)) - 1] ?? null }))
    : ENTRIES.filter(e => e[1] === group).map(([id, , after, title, source, text, when]) => ({ id, after, title, source, text, lost: when ? !when(completed) : false }));
  const open = all.filter(e => completed[e.after] && !e.lost);
  return { open, closed: all.length - open.length };
}

const safe = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/« /g, '«\u00a0').replace(/ ([»;:?!])/g, '\u00a0$1');
const card = e => `<article class="codex-card${e.face ? ' has-face' : ''}">${e.face ? `<span class="codex-face" aria-hidden="true"><img src="${e.face}" alt="" loading="lazy" style="--mood:${e.state?.[1] ?? CALM}"></span>` : ''}<div><p class="eyebrow">${safe(e.source)}</p><h3>${safe(e.title)}</h3><p>${safe(e.text)}</p>${e.state ? `<p class="codex-state">${safe(e.state[0])}</p>` : ''}</div></article>`;
export function renderCodex(campaign, group = 'people') {
  const { open, closed } = codexOf(campaign, group);
  return `<div class="codex-groups" role="group" aria-label="Rayons">${Object.entries(CODEX_GROUPS).map(([id, name]) => `<button type="button" data-codex="${id}" aria-pressed="${id === group}">${name} <small>${codexOf(campaign, id).open.length}</small></button>`).join('')}</div>`
    + (open.length ? `<div class="codex-grid codex-${group}">${open.map(card).join('')}</div>` : '<p class="muted">Rien sur ce rayon. Il se remplit avec les rapports.</p>')
    + (open.length && closed ? `<p class="muted">${closed} ${closed > 1 ? 'fiches manquent' : 'fiche manque'} encore.</p>` : '');
}
