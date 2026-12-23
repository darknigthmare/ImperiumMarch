/**
 * The road between two reports (SY40, SY141, SY142): days to spend, seats to fill, contracts that close.
 * Pure rules. A dossier without `voyage` predates the calendar and keeps its old freedom.
 * Dates never move: what is spent here is the time left before the next one.
 */
import { CAMPAIGN_MISSIONS } from './content.mjs';
import { CONTRACTS } from './contracts.mjs';
import { missionDay, transitDays, formatDay } from './calendar.mjs';
import { SHIP_SEATS, seatsUsed } from './sorties/ledger.mjs';
import { dossierOf } from './sorties/endings.mjs';
import { sortieRules } from './sorties/engine.mjs';

const MISSIONS = CAMPAIGN_MISSIONS, IDS = MISSIONS.map(m => m.id), at = id => IDS.indexOf(id), own = (o, k) => Object.hasOwn(o, k);
/** Days on site. Every one fits the window that opens the contract. */
export const CONTRACT_DAYS = Object.freeze({ CT01: 2, CT02: 3, CT03: 3, CT04: 2, CT05: 3, CT06: 3, CT07: 4, CT08: 5, CT09: 3, CT10: 3, CT11: 4, CT12: 4, CT13: 3, CT14: 3, CT15: 3, CT16: 4 });
export const STORES = Object.freeze({
  ammo: { name: 'Caisse de munitions', effect: 'Trois magasins de plus au départ.' },
  kit: { name: 'Kit de radiateur', effect: 'Une réparation de plus en sortie.' },
});
export const STORE_LIMIT = 3;
export const SALVAGE_PARTS = 2;
const EMPTY = () => ({ ammo: 0, kit: 0 });
/** Who can take someone in, by world, once the reports say they still can. */
const HOSTS = Object.freeze({ PL04: ['kharon', 'l’atelier des Mains Noires'], PL05: ['sereis', 'l’observatoire de Sereis'], PL06: ['ilex', 'les jardins d’Ilex'], PL07: ['meridien', 'les canaux du Sillon'], PL08: ['orthe', 'les ateliers d’Orthe'] });

/** Opens the logbook of a dossier. What was already offered to an older one keeps no deadline. */
export function openVoyage(campaign) {
  if (campaign.voyage) return campaign;
  return { ...structuredClone(campaign), voyage: { since: Object.keys(campaign.completed).length, stops: [], stores: EMPTY(), loaded: EMPTY(), entrusted: [] } };
}
const plain = value => JSON.parse(JSON.stringify(value));

/** The days between report `index` and the next date: `gap` for the yard, `ground` before the ship must leave. */
function span(index) {
  const from = MISSIONS[index], to = MISSIONS[index + 1]; if (!from || !to) return null;
  const gap = missionDay(to.id) - missionDay(from.id);
  return { index, after: from.id, next: to.id, planetId: from.planetId, planet: from.planet, gap, ground: gap - transitDays(from.planetId, to.planetId) };
}
/** The window the campaign stands in, or null before the first report and after the last. */
export function voyageWindow(campaign) {
  if (!campaign.voyage) return null;
  const window = span(Object.keys(campaign.completed).length - 1); if (!window) return null;
  const used = campaign.voyage.stops.filter(stop => stop.after === window.after).reduce((n, stop) => n + stop.days, 0);
  return { ...window, used, yardLeft: window.gap - used, groundLeft: Math.max(0, window.ground - used), today: missionDay(window.after) + used };
}
export const dateOf = window => formatDay(window.today);
/** locked, done, open, wait (not enough days before the next date) or closed (the ship has left that world). */
export function contractStanding(campaign, id) {
  const contract = CONTRACTS.find(c => c.id === id), after = sortieRules(id).after, days = CONTRACT_DAYS[id] ?? 0;
  if (own(campaign.contracts, id)) return { state: 'done', days };
  if (!own(campaign.completed, after)) return { state: 'locked', days };
  const { voyage } = campaign, window = voyageWindow(campaign);
  if (!voyage || contract.trial || at(after) < voyage.since) return { state: 'open', days: 0 };
  if (window && window.planetId === contract.planetId && window.groundLeft >= days) return { state: 'open', days };
  const last = Object.keys(campaign.completed).length - 1, later = MISSIONS.slice(last + 1, -1).some((m, i) => m.planetId === contract.planetId && span(last + 1 + i).ground >= days);
  return { state: later ? 'wait' : 'closed', days, left: window?.groundLeft ?? 0 };
}
export function hostHere(campaign) {
  const window = voyageWindow(campaign), host = window && HOSTS[window.planetId]; if (!host) return null;
  const dossier = dossierOf(campaign.completed);
  return dossier.alliances.includes(host[0]) || host[0] === 'sereis' && dossier.services.sereis ? { id: host[0], name: host[1], planetId: window.planetId } : null;
}
export const seatsOf = campaign => {
  const given = new Set((campaign.voyage?.entrusted || []).map(item => item.ref)), stores = campaign.voyage?.stores || EMPTY();
  return seatsUsed(campaign.ship.cargo.filter(entry => !given.has(entry.id))) + stores.ammo + stores.kit;
};
export const aboard = campaign => campaign.ship.cargo.filter(entry => !(campaign.voyage?.entrusted || []).some(item => item.ref === entry.id));
/** Imperial depots serve at once. After the break, only friends sell at a fair price, and scrap takes longer to find. */
export const storePrice = campaign => campaign.depots.sealed && !hostHere(campaign) ? 2 : 1;
export const salvageDays = campaign => !campaign.depots.sealed ? 1 : hostHere(campaign) ? 2 : 3;

const refuse = (campaign, message) => ({ ok: false, campaign, message }), days = n => `${n} jour${n > 1 ? 's' : ''}`;
function change(campaign, message, edit) { const next = plain(campaign); edit(next); next.revision++; return { ok: true, campaign: next, message }; }
const closed = campaign => campaign.stage === 'mission' ? 'La sortie est commencée. L’intendance attendra le retour.' : !campaign.voyage ? 'Ce dossier ne tient pas de carnet de route.' : '';

export function buyStore(campaign, id) {
  const refusal = closed(campaign); if (refusal) return refuse(campaign, refusal);
  if (!own(STORES, id)) return refuse(campaign, 'Référence inconnue du magasin.');
  const price = storePrice(campaign);
  if (campaign.voyage.stores[id] >= STORE_LIMIT) return refuse(campaign, 'Le marcheur n’en portera pas davantage.');
  if (seatsOf(campaign) >= SHIP_SEATS) return refuse(campaign, 'La cale est pleine. Quelqu’un ou quelque chose doit descendre d’abord.');
  if (campaign.resources.parts < price) return refuse(campaign, `Il faut ${price} lot${price > 1 ? 's' : ''}. Il n’en reste pas assez.`);
  return change(campaign, `${STORES[id].name} : une place, ${price} lot${price > 1 ? 's' : ''}. Chargement au prochain départ.`, next => { next.resources.parts -= price; next.voyage.stores[id]++; });
}
export function salvage(campaign) {
  const refusal = closed(campaign); if (refusal) return refuse(campaign, refusal);
  const window = voyageWindow(campaign), cost = salvageDays(campaign);
  if (!window) return refuse(campaign, 'Aucune date ne vous attend.');
  if (window.groundLeft < cost) return refuse(campaign, `Il faut ${days(cost)} sur place, il en reste ${window.groundLeft}.`);
  return change(campaign, `${days(cost)} passé${cost > 1 ? 's' : ''} à chercher. ${SALVAGE_PARTS} lots de plus à l’atelier.`, next => { next.resources.parts += SALVAGE_PARTS; next.voyage.stops.push({ after: window.after, kind: 'salvage', ref: null, days: cost }); });
}
export function entrust(campaign, ref) {
  const refusal = closed(campaign); if (refusal) return refuse(campaign, refusal);
  const window = voyageWindow(campaign), host = hostHere(campaign), entry = aboard(campaign).find(item => item.id === ref);
  if (!entry) return refuse(campaign, 'Rien de tel à bord.');
  if (!host) return refuse(campaign, 'Personne ici ne peut en répondre.');
  if (window.groundLeft < 1) return refuse(campaign, 'Le départ est aujourd’hui.');
  return change(campaign, `${entry.name} : débarqué, confié à ${host.name}. ${entry.slots} place${entry.slots > 1 ? 's' : ''} libre${entry.slots > 1 ? 's' : ''}.`, next => { next.voyage.entrusted.push({ ref, to: host.id, after: window.after }); next.voyage.stops.push({ after: window.after, kind: 'entrust', ref, days: 1 }); });
}
/** Writes one day of yard work into the logbook. Empty when the work can be done. */
export function yardProblem(campaign) { const window = voyageWindow(campaign); return window && window.yardLeft < 1 ? 'Il ne reste aucun jour d’atelier avant la prochaine date.' : ''; }
export function noteStop(campaign, kind, ref, cost) { const window = voyageWindow(campaign); if (window && cost) campaign.voyage.stops.push({ after: window.after, kind, ref, days: cost }); }
/** Stores leave with the first departure. A restart finds the same crates, never new ones. */
export function loadStores(campaign, restart) {
  if (!campaign.voyage) return null;
  if (!restart) { campaign.voyage.loaded = campaign.voyage.stores; campaign.voyage.stores = EMPTY(); }
  return campaign.voyage.loaded;
}
export const unloadStores = campaign => { if (campaign.voyage) campaign.voyage.loaded = EMPTY(); };
export const readStores = stores => { const value = { ammo: stores?.ammo ?? 0, kit: stores?.kit ?? 0 }; return Object.values(value).every(n => Number.isInteger(n) && n >= 0 && n <= STORE_LIMIT) && value.ammo + value.kit ? value : null; };
export const salvagedParts = campaign => (campaign.voyage?.stops || []).filter(stop => stop.kind === 'salvage').length * SALVAGE_PARTS;

export function validateVoyage(campaign, need) {
  const { voyage } = campaign, done = Object.keys(campaign.completed).length, keys = (o, list) => o && typeof o === 'object' && Object.keys(o).sort().join() === [...list].sort().join();
  need(keys(voyage, ['since', 'stops', 'stores', 'loaded', 'entrusted']) && Array.isArray(voyage.stops) && Array.isArray(voyage.entrusted), 'carnet de route');
  need(Number.isInteger(voyage.since) && voyage.since >= 0 && voyage.since <= done && voyage.stops.length <= 200, 'ouverture du carnet de route');
  for (const key of ['stores', 'loaded']) need(keys(voyage[key], ['ammo', 'kit']) && Object.values(voyage[key]).every(n => Number.isInteger(n) && n >= 0 && n <= STORE_LIMIT), 'vivres de bord');
  let last = Math.max(0, voyage.since - 1); const spent = {}, land = {};
  for (const stop of voyage.stops) {
    need(keys(stop, ['after', 'kind', 'ref', 'days']) && own(campaign.completed, stop.after) && at(stop.after) >= last && Number.isInteger(stop.days) && stop.days >= 1, 'étape hors du calendrier');
    last = at(stop.after); const window = span(last); need(window, 'étape après la dernière date');
    spent[last] = (spent[last] || 0) + stop.days;
    // Yard work may be done under way; everything else needs the ground, before the ship leaves.
    if (stop.kind !== 'repair') { land[last] = spent[last]; need(land[last] <= window.ground, 'étape après le départ'); }
    need(spent[last] <= window.gap, 'jours dépensés deux fois');
    if (stop.kind === 'contract') need(own(campaign.contracts, stop.ref) && stop.days === CONTRACT_DAYS[stop.ref] && CONTRACTS.find(c => c.id === stop.ref).planetId === window.planetId && at(sortieRules(stop.ref).after) <= last, 'contrat hors de sa date');
    else if (stop.kind === 'entrust') need(stop.days === 1 && voyage.entrusted.some(item => item.ref === stop.ref && item.after === stop.after), 'débarquement sans trace');
    else need(['repair', 'salvage'].includes(stop.kind) && stop.days <= 3, 'étape inconnue');
  }
  for (const id of Object.keys(campaign.contracts)) {
    const dated = !CONTRACTS.find(c => c.id === id)?.trial && at(sortieRules(id)?.after) >= voyage.since, count = voyage.stops.filter(stop => stop.kind === 'contract' && stop.ref === id).length;
    need(count === (dated ? 1 : 0), `date du contrat ${id}`);
  }
  const dossier = dossierOf(campaign.completed);
  need(new Set(voyage.entrusted.map(item => item.ref)).size === voyage.entrusted.length, 'débarquement répété');
  for (const item of voyage.entrusted) need(keys(item, ['ref', 'to', 'after']) && campaign.ship.cargo.some(entry => entry.id === item.ref) && HOSTS[MISSIONS[at(item.after)]?.planetId]?.[0] === item.to && (dossier.alliances.includes(item.to) || item.to === 'sereis' && dossier.services.sereis) && voyage.stops.some(stop => stop.kind === 'entrust' && stop.ref === item.ref && stop.after === item.after), 'débarquement sans hôte');
  need(seatsOf(campaign) <= SHIP_SEATS, 'cale surchargée par les vivres');
  const loaded = voyage.loaded.ammo + voyage.loaded.kit;
  need(campaign.checkpoint ? JSON.stringify(readStores(campaign.checkpoint.stores)) === JSON.stringify(readStores(voyage.loaded)) : loaded === 0, 'vivres sans sortie');
}

/** Seasons (SY141). A date gives at most one, and the simulation applies what the briefing says. */
export const SEASONS = Object.freeze({
  spring: { planetId: 'PL02', from: 100, to: 116, name: 'Grandes eaux', text: 'Grandes eaux : le quai glisse, un peu moins de vitesse.', cool: 1, grip: .95 },
  furnace: { planetId: 'PL04', from: 145, to: 195, name: 'Mois des fours', text: 'Mois des fours : l’air est chaud, le marcheur refroidit moins vite.', cool: .9, grip: 1 },
  thaw: { planetId: 'PL05', from: 205, to: 235, name: 'Dégel', text: 'Dégel : la glace porte moins bien, le froid aide le radiateur.', cool: 1.12, grip: .95 },
  harvest: { planetId: 'PL07', from: 265, to: 295, name: 'Récolte', text: 'Récolte : la poussière de paille bouche les ouïes, le marcheur refroidit moins vite.', cool: .93, grip: 1 },
});
export const seasonAt = (planetId, day) => Object.keys(SEASONS).find(id => SEASONS[id].planetId === planetId && day >= SEASONS[id].from && day <= SEASONS[id].to) || null;
export const missionSeason = id => seasonAt(MISSIONS[at(id)].planetId, missionDay(id));
export const contractSeason = (campaign, id) => { const window = voyageWindow(campaign), contract = CONTRACTS.find(c => c.id === id); return window && !contract.trial && window.planetId === contract.planetId ? seasonAt(contract.planetId, window.today) : null; };
