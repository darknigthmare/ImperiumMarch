/** The logbook between two dates: what the days, the seats and the parts still allow. Reads the dossier, never writes it. */
import { voyageWindow, dateOf, seatsOf, aboard, hostHere, storePrice, salvageDays, salvageLots, advanceHere, debtsOf, landing, ADVANCE, STORES, STORE_LIMIT, SEASONS, missionSeason, contractStanding, contractSeason } from './voyage.mjs';
import { SHIP_SEATS } from './sorties/ledger.mjs';
import { CAMPAIGN_MISSIONS } from './content.mjs';
import { missionDate } from './calendar.mjs';

const escape = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), count = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const KINDS = { evidence: 'caisse', person: 'personne', stretcher: 'brancard' };
const button = (action, label, off) => `<button class="secondary-button" data-road="${action}" ${off ? 'disabled' : ''}>${escape(label)}</button>`;

export function renderRoad(campaign, walker, blocked = false) {
  if (!campaign.voyage) return '';
  const window = voyageWindow(campaign), away = blocked || campaign.stage === 'mission', { stores, entrusted } = campaign.voyage, used = seatsOf(campaign), price = storePrice(campaign), host = hostHere(campaign), cost = salvageDays(campaign), parts = campaign.resources.parts;
  const condition = campaign.fleet[walker.id], broken = condition && (condition.hull < walker.hull / 2 || condition.radiator < 50 || condition.feet.some(health => health < 50));
  const next = window && CAMPAIGN_MISSIONS.find(m => m.id === window.next), transit = window ? window.gap - window.ground : 0;
  const when = window ? `<p class="road-date"><strong>${dateOf(window)}</strong> · ${escape(window.planet)}. « ${escape(next.name)} » vous attend le ${missionDate(next.id)}${transit ? `, à ${count(transit, 'jour')} de Ligne` : ''}.</p><ol class="road-days" aria-label="${count(window.groundLeft, 'jour')} sur place, ${count(window.yardLeft, 'jour')} d’atelier">${Array.from({ length: window.gap }, (_, i) => `<li class="${i < window.used ? 'spent' : i < window.ground ? 'ground' : 'line'}"></li>`).join('')}</ol><p class="muted">${count(window.groundLeft, 'jour')} sur place. ${transit ? 'Le reste se passe sur la Ligne : on peut y réparer, pas descendre.' : 'Réparer prend un jour. Un contrat en prend davantage.'}</p>`
    : `<p class="road-date">${Object.keys(campaign.completed).length ? 'Plus aucune date n’est inscrite.' : 'Le carnet s’ouvrira avec le premier rapport.'}</p>`;
  const crates = Object.entries(STORES).map(([id, item]) => `<li><span><strong>${item.name}</strong> ${item.effect} <em>${stores[id]} / ${STORE_LIMIT}</em></span>${button(`store:${id}`, `Charger · ${count(price, 'lot')}`, away || stores[id] >= STORE_LIMIT || used >= SHIP_SEATS || parts < price)}</li>`).join('');
  const land = entry => { const { days, parts: ration, why } = landing(campaign.completed, entry), back = entry.ref === 'te04' && host.id === 'ilex'; return `${why ? `<em>${why}</em>` : ''}${button(`entrust:${entry.id}`, `${back ? 'Rendre' : 'Confier'} · ${count(days, 'jour')}${ration ? `, ${count(ration, 'lot')}` : ''}`, away || !window || window.groundLeft < days || parts < ration)}`; };
  const offer = advanceHere(campaign), debts = debtsOf(campaign), open = debts.find(d => d.state === 'open'), ends = { paid: 'rendue, garantie levée', contested: 'annulée au guichet', called: 'non rendue. Ils ont payé' };
  const credit = offer ? `<li><span><strong>Avance du dépôt</strong> ${ADVANCE.lent} lots aujourd’hui, ${ADVANCE.due} à rendre avant de quitter ${escape(offer.planet)}. <em class="road-surety">En garantie : ${escape(offer.surety)}.</em></span>${button('advance', `Signer · ${ADVANCE.lent} lots`, away)}</li>`
    : open ? `<li><span><strong>Avance à rendre</strong> avant de quitter ${escape(open.planet)}. <em class="road-surety">En garantie : ${escape(open.surety)}.</em></span><span class="road-pair">${button('settle:paid', `Rendre · ${ADVANCE.due} lots`, away || parts < ADVANCE.due)}${open.provable ? button('settle:contested', 'Contester · 1 jour', away || window.groundLeft < 1) : ''}</span></li>` : '';
  const settled = debts.filter(d => d.state !== 'open').map(d => `<p class="${d.state === 'called' ? 'road-called' : 'muted'}">Avance de ${escape(d.planet)} : ${ends[d.state]}${d.state === 'called' ? ` : ${escape(d.surety)}` : ''}.</p>`).join('');
  const hold = aboard(campaign).map(entry => `<li><span>${escape(entry.name)} <em>${KINDS[entry.kind]} · ${count(entry.slots, 'place')}</em></span>${host ? land(entry) : ''}</li>`).join('');
  return `<p class="eyebrow">CARNET DE ROUTE</p>${when}
    <ul class="road-list"><li><span><strong>Chercher des pièces</strong> ${count(salvageLots(campaign), 'lot')}. ${campaign.depots.sealed ? host ? 'On vous aide.' : 'Sans dépôt ni ami, il faut fouiller.' : 'Le dépôt fait remplir un formulaire.'}</span>${button('salvage', count(cost, 'jour'), away || !window || window.groundLeft < cost)}</li>
    ${broken ? `<li><span><strong>Rafistoler ${escape(walker.name)}</strong> Moitié de tout, sans pièce.</span>${button('patch', '1 jour', away || Boolean(window) && window.yardLeft < 1)}</li>` : ''}${crates}${credit}</ul>${settled}
    <p class="road-seats">Cale : ${count(used, 'place')} prise${used > 1 ? 's' : ''} sur ${SHIP_SEATS}.${host && hold ? ` ${escape(host.name[0].toUpperCase() + host.name.slice(1))} peut prendre quelqu’un ou quelque chose.` : ''}</p>${hold ? `<ul class="road-list">${hold}</ul>` : ''}${entrusted.length ? `<p class="muted">Descendus en route : ${entrusted.map(item => escape(campaign.ship.cargo.find(entry => entry.id === item.ref).name)).join(', ')}. Leur dossier reste ouvert.</p>` : ''}`;
}
/** Appended to a briefing: what the date and the hold change in this sortie. */
export function roadBriefing(campaign, id, mode, replay) {
  if (!campaign.voyage || mode === 'operations') return '';
  const season = mode === 'campaign' ? missionSeason(id) : contractSeason(campaign, id), lines = season ? [SEASONS[season].text] : [];
  if (mode === 'contract') { const { state, days } = contractStanding(campaign, id); if (state === 'open' && days) lines.push(`Ce travail prend ${count(days, 'jour')}.`); if (state === 'closed') lines.push('La Veilleuse a quitté ce monde : vous pouvez jouer la demande, elle ne sera pas classée.'); }
  else if (!replay) { const { stores, loaded } = campaign.voyage, going = campaign.stage === 'mission' ? loaded : stores, list = Object.keys(STORES).filter(key => going[key]).map(key => `${going[key]} × ${STORES[key].name.toLowerCase()}`); if (list.length) lines.push(`Chargé pour cette sortie : ${list.join(', ')}.`); }
  return lines.join(' ');
}
