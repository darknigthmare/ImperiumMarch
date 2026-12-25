/**
 * SY143 — how the campaign ends. A pure reading of the finished reports and of the last sortie:
 * four axes, one family, seven places. No dialogue choice selects an ending.
 */
const has = (list, id) => Array.isArray(list) && list.includes(id);

/** What the thirty-one earlier reports hand to the last sortie. */
export function dossierOf(completed = {}) {
  const c = id => completed[id] || {}, kept = c('MI16').defected ? c('MI16').proofsArrived || [] : [];
  const technical = [...['pt01', 'pt02', 'pt03', 'pt04'].filter(id => has(kept, id)), ...(c('MI18').pt05Acquired ? ['pt05'] : [])];
  const testimonial = [...(has(kept, 'te01') ? ['te01'] : []), ...(c('MI15').te02Living && c('MI16').defected ? ['te02'] : []), ...(c('MI22').te04Acquired ? ['te04'] : [])];
  const political = [...(c('MI22').po01Acquired ? ['po01'] : []), ...(c('MI26').po02Acquired ? ['po02'] : []), ...(c('MI30').po03Acquired ? ['po03'] : []), ...(has(kept, 'po04') ? ['po04'] : [])];
  return {
    technical, testimonial, political,
    services: {
      nacre: c('MI06').pumpsOnline === true && (c('MI06').residentsLost ?? 1) === 0,
      thyr: c('MI10').waterRestored === true && (c('MI09').homesHabitable ?? 0) > 0,
      kharon: c('MI14').coolerRepaired === true && (c('MI14').workersLost ?? 1) === 0,
      sereis: (c('MI17').sheltered || []).length >= 4,
      ilex: (c('MI22').gardensStanding || []).length >= 2,
      meridien: c('MI26').dry === false && (c('MI28').sectorsFed || []).length >= 2,
    },
    alliances: [...(c('MI14').mechanicsCooperating ? ['kharon'] : []), ...(c('MI23').pact === 'signed' ? ['ilex'] : []), ...(c('MI27').accordKept ? ['meridien'] : []), ...(c('MI29').workersJoined ? ['orthe'] : [])],
    witnessesLost: (c('MI24').witnessesLost ?? 0) + (c('MI30').witnessesLost ?? 0), namesExposed: c('MI24').namesExposed === true, dates: c('MI18').published === true, restitution: c('MI22').restitutionSigned === true, posted: c('MI25').figuresPosted === true,
    dead: { sereis: c('MI18').oveAlive === false || c('MI17').oveAlive === false, ilex: has(c('MI22').bearersLost, 'sull'), meridien: ['MI25', 'MI27', 'MI28'].some(id => c(id).roster?.people?.jo?.destroyed === true) }, plate: c('MI21').declared === true,
    holt: c('MI31').holt ?? 'unmet', wall: c('MI30').wall ?? 'untouched',
  };
}

/** `last` is { deposits, nell, erased, network, evacuated } as MI32 really left them. */
export function endingAxes(dossier, last) {
  const technical = dossier.technical.length, testimonial = dossier.testimonial.length + (last.nell ? 1 : 0), political = last.erased ? 0 : dossier.political.length;
  const services = Object.values(dossier.services).filter(Boolean).length;
  return { technical, testimonial, political, triangulated: technical >= 2 && testimonial >= 1 && political >= 2, deposits: last.deposits, services, network: last.network, alliances: dossier.alliances.length, witnessesLost: dossier.witnessesLost, evacuated: last.evacuated };
}
export function endingId(axes) {
  if (axes.deposits === 0) return 'FI04';
  if (!axes.triangulated) return 'FI03';
  return axes.deposits >= 2 && axes.network && axes.services >= 3 && axes.alliances >= 2 && axes.witnessesLost <= 3 ? 'FI01' : 'FI02';
}

const LANDS = { nacre: 'Nacre', thyr: 'Thyr', kharon: 'Kharon', sereis: 'Sereis', ilex: 'Ilex', meridien: 'Méridien', orthe: 'Orthe' }, named = ids => ids.map(id => LANDS[id]).join(', ');
/** Which conditions of the best ending held and which did not, in words. No total, no mark. */
export function endingAccount(dossier, axes) {
  const kept = Object.keys(dossier.services).filter(id => dossier.services[id]), gone = Object.keys(dossier.services).filter(id => !dossier.services[id]);
  const rows = [
    [axes.technical >= 2, 'Deux pièces techniques se recoupent.', 'Il manque une pièce technique pour recouper l’autre.'],
    [axes.testimonial >= 1, 'Quelqu’un a témoigné et l’a permis.', 'Personne n’a témoigné.'],
    [axes.political >= 2, 'Deux ordres signés existent encore.', dossier.political.length >= 2 ? 'Les ordres signés ont été rendus et brûlés.' : 'Il manque un ordre signé.'],
    [axes.deposits >= 2, 'Deux dépositaires au moins ont le dossier.', axes.deposits ? 'Un seul dépositaire a le dossier.' : 'Personne d’autre que vous n’a le dossier.'],
    [axes.network, 'L’air et l’eau d’Orthe marchent.', 'L’air et l’eau d’Orthe sont coupés.'],
    [axes.services >= 3, `On vit encore de ses propres pompes à ${named(kept)}.`, `Les services n’ont pas tenu à ${named(gone)}.`],
    [axes.alliances >= 2, `Des gens se sont engagés : ${named(dossier.alliances)}.`, dossier.alliances.length ? `Une seule alliance tient : ${named(dossier.alliances)}.` : 'Personne ne s’est engagé avec vous.'],
    [axes.witnessesLost <= 3, 'Les témoins ont été protégés.', 'Trop de témoins sont morts.'],
  ];
  return { held: rows.filter(r => r[0]).map(r => r[1]), missing: rows.filter(r => !r[0]).map(r => r[2]) };
}

export const ENDINGS = Object.freeze({
  FI01: { title: 'Les communes debout', cost: 'Les mondes les plus pauvres perdent une saison d’air. L’équipage ne reçoit aucun pardon officiel. Personne n’en demande.' },
  FI02: { title: 'La vérité sous les décombres', cost: 'Tout est prouvé. Une fois par an, on lit les noms dans une salle où il fait froid, parce que la chaufferie n’a pas été reconstruite.' },
  FI03: { title: 'Un autre uniforme', cost: 'Le vocabulaire a changé en six semaines. Sera Vey est sur une affiche. Elle a demandé qu’on la retire ; on lui a répondu par un formulaire.' },
  FI04: { title: 'Ceux qui ont traversé', cost: 'Le programme continue ailleurs. Le dossier est dans la soute, sous une bâche, entre deux caisses de filtres.' },
});
const PLACES = [
  ['nacre', 'Quai d’Aval', 'Les pompes tournent. Un enfant est payé en poisson pour écouter si elles changent de bruit.', 'Le quai est sur pilotis. On amarre les maisons, le soir, comme des barques.', { FI01: 'Le titre de propriété a été rendu au tiroir. Personne ne l’a rouvert.', FI02: 'Le registre des titres n’existe plus. On demande aux vieux, qui ne sont pas d’accord.', FI03: 'Un nouveau contrat de secours est affiché. L’article 4 a changé de numéro.', FI04: 'Une place reste libre à quai. C’est celle de Milo.' }],
  ['thyr', 'Verger de Thyr', 'Première récolte : onze paniers. Les longues-dorses en ont mangé trois.', 'Le verger repousse par les bords. Au milieu, on ne creuse pas.', { FI01: 'La dette est écrite sur la porte de la grange, avec ce que l’Empire doit.', FI02: 'On sait ce qu’il y avait dans les cuves, et qui l’avait commandé. On arrose quand même avec de l’eau de pluie.', FI03: 'Un inspecteur est venu admirer. Il a laissé une facture d’inspection.', FI04: 'Les bêtes sont repassées. Aucun tracteur ne les attendait.' }],
  ['kharon', 'Atelier des Mains Noires', 'La chaîne a redémarré sans la poche de froid. Elle fait des charrues, assez mal.', 'La chaîne est à l’arrêt. Le froid est resté dans les murs ; on y garde la viande.', { FI01: 'Le lot contesté est exposé à l’entrée, avec ses deux marquages.', FI02: 'Les écoles visitent. On leur demande de ne pas toucher aux machines, qui ne marchent plus.', FI03: 'Il y a un comité. Il a le droit de signer les commandes qu’on lui apporte.', FI04: 'Ils tiennent un an. Ils ont compté.' }],
  ['sereis', 'Observatoire de Sereis', 'Ove Sarn a des locataires. Ils parlent pendant les relevés, il a renoncé à les faire taire.', 'L’observatoire est seul. Ove note la température dehors, puis dedans, puis l’écart.', { FI01: 'Les dates sont publiées chaque mois. Quelqu’un les relit à voix haute à la capitale.', FI02: 'La banquise recule. Les caves apparaissent une par une, avec leurs piquets.', FI03: 'La station va être modernisée. On a demandé à Ove de vider ses étagères.', FI04: 'Un cahier contre un fût de carburant. C’est le tarif, il ne discute plus.' }],
  ['ilex', 'Jardins d’Ilex', 'Sull enseigne l’école de la rive. Il se trompe au même endroit que son maître.', 'Il reste du verre et des porteurs qui se corrigent de mémoire, sans jardin pour trancher.', { FI01: 'Les bobines sont rentrées. Hadr a signé le reçu.', FI02: 'L’ordre de purge est lu dans la cité, en khelt. Il est beaucoup plus court, en khelt.', FI03: 'La moitié des copies est revenue. L’autre moitié est « en cours d’inventaire ».', FI04: 'La cité attend. Elle compte par douze, l’attente paraît plus courte.' }],
  ['meridien', 'Plaine du Sillon', 'Jo a rangé trois de ses quatre crayons.', 'La colonne de droite du tableau s’est allongée. Jo l’a remplie jusqu’au bas, puis au dos.', { FI01: 'Un conseil des rations siège le mercredi. On y crie. Jo préside et arrive en retard exprès.', FI02: 'Les contrats de la pluie sont affichés sur les silos, par ordre de date.', FI03: 'Le quota est maintenu. Il s’appelle « contribution ».', FI04: 'La ration n’a pas changé. Les wagons, si : ils partent la nuit.' }],
];
/** The same places when the person who kept them died during the campaign. */
const WITHOUT = {
  sereis: ['L’observatoire est habité. On a gardé le cahier d’Ove Sarn ouvert à sa dernière page, et on écrit sur un autre.', 'L’observatoire est seul. La dernière température est de la main d’Ove Sarn.', { FI01: 'Les dates sont publiées chaque mois. Quelqu’un les relit à voix haute à la capitale.', FI02: 'La banquise recule. Les caves apparaissent une par une, avec leurs piquets.', FI03: 'La station va être modernisée. Les étagères ont été vidées avant qu’on demande à qui elles étaient.', FI04: 'Les cahiers sont à bord. Personne ne relève plus la température.' }],
  ilex: ['Les jardins enseignent encore l’école de la rive. Il manque la voix de Sull, on laisse un temps à cet endroit.', 'Il reste du verre, et un silence à la place de Sull quand on récite.', { FI01: 'Les bobines sont rentrées. Hadr a signé le reçu.', FI02: 'L’ordre de purge est lu dans la cité, en khelt. Il est beaucoup plus court, en khelt.', FI03: 'La moitié des copies est revenue. L’autre moitié est « en cours d’inventaire ».', FI04: 'La cité attend. Elle compte par douze, l’attente paraît plus courte.' }],
  meridien: ['On mange. Le tableau est rempli par trois personnes, aucune n’a l’écriture de Jo Aster.', 'La colonne de droite s’est allongée. Personne n’ose effacer l’écriture de Jo Aster pour faire de la place.', { FI01: 'Un conseil des rations siège le mercredi. On y crie. Une chaise reste vide exprès.', FI02: 'Les contrats de la pluie sont affichés sur les silos, par ordre de date.', FI03: 'Le quota est maintenu. Il s’appelle « contribution ».', FI04: 'La ration n’a pas changé. Les wagons, si : ils partent la nuit.' }],
};
/** Seven short epilogues. Each opens on what the reports established, then on what the ending changes. */
export function epilogues(id, dossier, last) {
  const orthe = { copied: 'Le mur des fiches a un double. Des gens viennent y chercher leur nom et repartent avec une photocopie.', destroyed: 'Le mur n’existe plus. Des gens viennent quand même, avec leur carte, demander ce à quoi ils avaient droit.', untouched: 'Le mur est toujours là. Le guichet ouvre à huit heures.' }[dossier.wall];
  return [...PLACES.map(([key, place, ...living]) => { const [well, ill, turn] = dossier.dead[key] ? WITHOUT[key] : living; return { place, text: `${dossier.services[key] ? well : ill} ${turn[id]}${key === 'ilex' && id === 'FI01' && dossier.plate ? ' La plaque de série est revenue avec.' : ''}` }; }),
    { place: 'Orthe', text: `${orthe} ${{ FI01: 'La préfète Norn a été entendue pendant neuf jours. Elle a corrigé la sténographe deux fois.', FI02: last.network ? 'Les fiches sont sous verre. Le verre a coûté cher, il y a eu un débat.' : 'La ville n’a plus de réseau. On lit les fiches à la bougie, en faisant attention.', FI03: 'On a changé les portraits. Les clous étaient déjà là.', FI04: 'Les lampes du ministère sont restées allumées toute la nuit, et la suivante.' }[id]}` }];
}
