/** Hangar panel of the mounted parts, and the HUD lines that follow them. Text only; the caller owns the choice. */
import { decimal } from './locale.mjs';
import { ARMS, MODULES, SLOTS, DEFAULT_ARM, armOf, moduleOf, massOf, carryLimit } from './equipment.mjs';

export const EQUIPMENT_TABS = Object.freeze({ arm: 'Appoint', ...SLOTS });
const listFor = tab => tab === 'arm' ? [DEFAULT_ARM, ...ARMS] : [{ id: '', name: 'Rien', mass: 0, effect: 'L’emplacement reste vide.', cost: '' }, ...MODULES.filter(item => item.slot === tab)];
const mounted = (kit, tab) => tab === 'arm' ? armOf(kit.arm) || DEFAULT_ARM : kit.modules.map(moduleOf).find(item => item.slot === tab) || null;
/** The kit once a part is taken in a tab. */
export function withPart(kit, tab, id) {
  if (tab === 'arm') return { arm: armOf(id)?.id || null, modules: [...kit.modules] };
  return { arm: kit.arm, modules: [...kit.modules.filter(other => moduleOf(other).slot !== tab), ...(moduleOf(id) ? [id] : [])] };
}
export function renderEquipment({ walker, kit, tab, open, missionName }) {
  const mass = massOf(kit), limit = carryLimit(walker), now = mounted(kit, tab)?.id ?? '';
  const tabs = Object.entries(EQUIPMENT_TABS).map(([id, label]) => `<button data-kit-tab="${id}" class="${id === tab ? 'active' : ''}" aria-pressed="${id === tab}"><small>${label}</small><b>${mounted(kit, id)?.name || 'Rien'}</b></button>`).join('');
  const cards = listFor(tab).map(item => {
    const locked = item.unlock && !open(item.unlock), over = !locked && massOf(withPart(kit, tab, item.id)) > limit, on = item.id === now;
    const state = locked ? `APRÈS ${item.unlock} · ${missionName(item.unlock)}` : over ? 'TROP LOURD POUR CE CHÂSSIS' : on ? 'MONTÉ' : '';
    return `<button class="kit-part ${on ? 'active' : ''}" ${locked || over ? 'disabled' : `data-kit-part="${item.id}"`} aria-pressed="${on}"><span class="kit-part-head"><strong>${item.name}</strong><i>${item.mass ? `${item.mass} pt${item.mass > 1 ? 's' : ''}` : ''}</i></span><span>${item.effect}</span>${item.cost ? `<span class="kit-cost">${item.cost}</span>` : ''}${item.stock ? `<small>${item.stock} ${item.unit}</small>` : ''}${item.grounds ? `<small>SERT AUX SIMULATIONS ${item.grounds} · PAS ENCORE EN MISSION</small>` : ''}${state ? `<small class="kit-state">${state}</small>` : ''}</button>`;
  }).join('');
  return `<div class="kit-heading"><div><p class="eyebrow">ATELIER / PIÈCES MONTÉES SUR ${walker.name.toUpperCase()}</p><h3>Ce que la machine accepte de porter.</h3></div><p class="kit-mass"><b>${mass} / ${limit}</b> points de masse<span class="meter"><i style="width:${Math.min(100, mass / limit * 100)}%"></i></span></p></div><div class="kit-tabs" role="group" aria-label="Emplacements">${tabs}</div><div class="kit-parts">${cards}</div>`;
}
export function secondaryLabel(s) {
  const p = s.player, arm = armOf(s.loadout?.arm);
  if (!arm) return `ROQUETTES  ${p.rockets.toString().padStart(2, '0')} / ${p.maxRockets}`;
  const state = s.loadout.charge > 0 ? ` · CHARGE ${Math.round(s.loadout.charge * 100)} %` : p.rocketCooldown > .5 ? ` · ${decimal(p.rocketCooldown)} s` : '';
  return `${arm.unit}  ${p.rockets.toString().padStart(2, '0')} / ${p.maxRockets}${state}`;
}
export function kitStatus(s, heard) {
  const l = s.loadout; if (!l) return '';
  const lines = [];
  if (s.walker.tiles) lines.push(l.tiles > 0 ? `TUILES ${Math.ceil(l.tiles)}` : 'TUILES PERDUES');
  if (s.walker.pulse) lines.push(s.elapsed >= l.pulseAt ? 'CONDENSATEUR PRÊT' : `CONDENSATEUR ${Math.ceil(l.pulseAt - s.elapsed)} s`);
  if (s.walker.listening) lines.push(s.elapsed - l.stillSince < 1.5 ? 'MICRO : IMMOBILISEZ-VOUS' : heard ? `MICRO : ${heard} AU SOL` : 'MICRO : RIEN');
  if (s.walker.nacelle && s.engagement?.field) lines.push(`NACELLE ${s.engagement.field.carried} / 4`);
  if (s.walker.salvage) lines.push(`PIÈCES REPRISES ${l.salvaged.length}`);
  if (s.walker.archive && s.engagement?.field?.papers.length) lines.push(s.engagement.field.sealedLost ? 'ARCHIVEUR BRÛLÉ' : 'ARCHIVEUR SCELLÉ');
  if (armOf(l.arm)?.energy) lines.push(`ÉNERGIE ${Math.round(s.player.energy)}`);
  if (l.jamUntil > s.elapsed) lines.push(`BROUILLAGE ${Math.ceil(l.jamUntil - s.elapsed)} s`);
  if (l.plate) lines.push(`PLAQUE ${Math.round(l.plate.hp / l.plate.maxHp * 100)} %`);
  return lines.join(' · ');
}
