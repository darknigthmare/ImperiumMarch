/** The contract board: requests filed under the report that opens them. Reads the dossier, never writes it. */
import { CONTRACTS } from './contracts.mjs';
import { PLAYABLE_WALKERS } from './content.mjs';
import { contractOpen } from './campaign.mjs';
import { sortieRules } from './sorties/engine.mjs';

const SCENES = {
  CT01: new URL('../assets/production/contrats/ct01.webp', import.meta.url).href,
  CT02: new URL('../assets/production/contrats/ct02.webp', import.meta.url).href,
  CT03: new URL('../assets/production/contrats/ct03.webp', import.meta.url).href,
  CT04: new URL('../assets/production/contrats/ct04.webp', import.meta.url).href,
  CT05: new URL('../assets/production/contrats/ct05.webp', import.meta.url).href,
  CT06: new URL('../assets/production/contrats/ct06.webp', import.meta.url).href,
  CT07: new URL('../assets/production/contrats/ct07.webp', import.meta.url).href,
  CT08: new URL('../assets/production/contrats/ct08.webp', import.meta.url).href,
  CT09: new URL('../assets/production/contrats/ct09.webp', import.meta.url).href,
  CT10: new URL('../assets/production/contrats/ct10.webp', import.meta.url).href,
  CT11: new URL('../assets/production/contrats/ct11.webp', import.meta.url).href,
  CT12: new URL('../assets/production/contrats/ct12.webp', import.meta.url).href,
  CT13: new URL('../assets/production/contrats/ct13.webp', import.meta.url).href,
  CT14: new URL('../assets/production/contrats/ct14.webp', import.meta.url).href,
  CT15: new URL('../assets/production/contrats/ct15.webp', import.meta.url).href,
  CT16: new URL('../assets/production/contrats/ct16.webp', import.meta.url).href,
  CT17: new URL('../assets/production/contrats/ct17.webp', import.meta.url).href,
  CT18: new URL('../assets/production/contrats/ct18.webp', import.meta.url).href,
  CT19: new URL('../assets/production/contrats/ct19.webp', import.meta.url).href,
  CT20: new URL('../assets/production/contrats/ct20.webp', import.meta.url).href,
  CT21: new URL('../assets/production/contrats/ct21.webp', import.meta.url).href,
  CT22: new URL('../assets/production/contrats/ct22.webp', import.meta.url).href,
  CT23: new URL('../assets/production/contrats/ct23.webp', import.meta.url).href,
  CT24: new URL('../assets/production/contrats/ct24.webp', import.meta.url).href,
};
const escape = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function renderContracts(campaign, blocked = false) {
  const done = CONTRACTS.filter(c => campaign.contracts[c.id]).length, open = CONTRACTS.filter(c => contractOpen(campaign, c.id) && !campaign.contracts[c.id]).length;
  const grid = list => `<div class="contract-grid">${list.map(c => card(campaign, c, blocked)).join('')}</div>`, trials = CONTRACTS.filter(c => c.trial);
  return `<p class="contract-count">${done} REMPLI${done > 1 ? 'S' : ''} · ${open} OUVERT${open > 1 ? 'S' : ''} · ${CONTRACTS.length - done - open} EN ATTENTE</p>${grid(CONTRACTS.filter(c => !c.trial))}<h3 class="contract-heading">Épreuves de châssis</h3><p class="contract-note">La machine est prêtée, en état. La première réussite la laisse à bord.</p>${grid(trials)}`;
}
function card(campaign, c, blocked) {
  const rules = sortieRules(c.id), receipt = campaign.contracts[c.id], open = contractOpen(campaign, c.id);
  const state = receipt ? `REMPLI · ${rules.ui.archive(receipt).state}` : open ? 'OUVERT' : `APRÈS LE RAPPORT ${rules.after}`;
  return `<article class="contract-card ${receipt ? 'done' : open ? 'open' : 'locked'}">
    <img src="${SCENES[c.id]}" alt="" width="1280" height="720" loading="lazy" decoding="async">
    <div class="contract-body"><p class="contract-state">${c.id} / ${escape(c.planet.toUpperCase())} · ${escape(state)}</p><h3>${escape(c.name)}</h3><p class="contract-requester">${escape(c.requester)}${c.trial ? ` · ${escape(PLAYABLE_WALKERS.find(w => w.id === c.walkerId).name)}` : ''}</p>
    <p>${escape(receipt ? rules.outcomeText(receipt) : open ? c.description : 'La demande arrivera avec le rapport.')}</p>${receipt ? rules.ui.archive(receipt).paragraphs.map(line => `<p class="contract-line">${escape(line)}</p>`).join('') : ''}</div>
    <button class="secondary-button" data-contract="${c.id}" ${open && !blocked ? '' : 'disabled'} aria-label="${receipt ? 'Rejouer' : 'Lire'} ${c.trial ? 'l’épreuve' : 'le contrat'} ${escape(c.name)}">${receipt ? 'REJOUER' : open ? 'LIRE LA DEMANDE' : 'EN ATTENTE'}</button></article>`;
}
