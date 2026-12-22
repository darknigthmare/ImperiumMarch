/**
 * What a march leaves to others and what it brings back: buried mines, roofs, stretchers, papers, wrecks.
 * Every ground can be finished by a bare chassis; a mounted part changes the time, the risk or the certainty, and costs.
 */
const near = (a, b, r) => Math.abs(a - b) < r;
/** Behind the parapet nothing reaches them; between the roof and the street, everything does. */
const high = (person, roof) => person.roof === roof.id && person.alive && ['roof', 'descending'].includes(person.state);
export const FIELD = Object.freeze({ listen: 1, hear: 420, step: 24, wired: 70, fuse: .9, lift: { metal: 4.5, wired: 4.5, wood: 6 }, line: 520, slide: 1.1, stairs: 2.6, seats: 4, board: 1.1, blow: 14, jolt: 16, send: 4, salvage: 5, winch: .4 });
const SHADY = 520;
export const MINE_NAMES = Object.freeze({ metal: 'MINE', wood: 'MINE DE BOIS', wired: 'MINE FILÉE' });

export function createField(s, rule, api) {
  const people = s.engagement.people, field = {
    mines: (rule.mines || []).map(([kind, x], i) => ({ id: `mine-${i + 1}`, kind, x, known: false, end: null, at: null })), lane: rule.lane || null, box: rule.box || null,
    stones: (rule.stones || []).map(stone => ({ ...stone, read: null })),
    roofs: (rule.roofs || []).map(roof => ({ ...roof, clock: 0, down: 0 })), line: null, boarding: 0, carried: 0,
    papers: (rule.papers || []).map(id => ({ id, state: 'paper' })), sealedLost: false, sending: 0, hull: s.player.hull, still: 0, said: {},
  };
  for (const roof of field.roofs) people.filter(person => person.roof === roof.id).forEach((person, i, all) => { person.state = 'roof'; person.up = roof.h; person.x = roof.x + (i - (all.length - 1) / 2) * 26; person.y = api.ground(s, person.x) - roof.h - 17; person.goalX = roof.to + i * 24; });
  return field;
}
const once = (f, key) => f.said[key] ? false : f.said[key] = true;
/** Clear of the leading foot and of the step it may already be taking. */
export const fieldReach = s => Math.max(...s.player.feet.map(foot => Math.abs(foot.homeOffset))) + s.walker.stride + 50;
const live = f => f.mines.filter(mine => !mine.end);
const boxDead = (s, f) => { const box = s.engagement.sites.find(site => site.id === f.box); return !box || box.destroyed; };
/** Nobody loads a stretcher or a cable under fire. */
const quiet = (s, api) => !s.enemies.some(e => !e.dead && api.present(s, e) && !['surrendered', 'calm', 'immobilised', 'confiscated', 'left'].includes(e.mode) && near(e.x, s.player.x, SHADY));

export function fieldRules({ boom }) {
  const blast = (s, mine, end, api) => { mine.end = end; boom(s, mine.x, api.ground(s, mine.x) - 8, 95, 38, api); };
  return {
    footfall(s, foot, api) { for (const mine of live(s.engagement.field)) if (near(mine.x, foot.x, FIELD.step)) { blast(s, mine, 'stepped', api); api.emit(s, 'radio', mine.known ? 'Celle-là, on la connaissait.' : 'Mine ! Regarde la terre avant de poser.'); } },
    /** A sacrificial shell only answers what has been found, and only metal. */
    probe(s, x, api) {
      const f = s.engagement?.field, hit = f ? live(f).filter(mine => near(mine.x, x, 130)) : [], answers = hit.filter(mine => mine.known && mine.kind !== 'wood');
      for (const mine of answers) blast(s, mine, 'probed', api);
      if (!answers.length) api.emit(s, 'radio', hit.some(mine => mine.known) ? 'La sonde a roulé sur du bois. Rien.' : 'La sonde n’a rien réveillé.');
    },
    update(s, dt, api) {
      const f = s.engagement.field, p = s.player, people = s.engagement.people, w = s.walker, at = Math.abs(p.speed) < 3 && p.feet.every(foot => foot.contact);
      f.still = at ? f.still + dt : 0; const jolt = f.hull - p.hull; f.hull = p.hull;
      // Mines: iron answers to a machine at rest, wood only shows as turned earth, a wire waits for a hand.
      for (const mine of live(f)) {
        if (!mine.known && (mine.kind === 'wood' ? near(mine.x, p.x, fieldReach(s) + 20) : f.still > FIELD.listen && near(mine.x, p.x, FIELD.hear))) { mine.known = true; if (once(f, mine.kind)) api.emit(s, 'radio', { metal: 'Du métal, là, devant. E pour relever, à l’arrêt.', wood: 'De la terre retournée. Du bois : le détecteur n’entend rien.', wired: 'Un fil part de celle-ci. Quelqu’un tient l’autre bout.' }[mine.kind]); }
        if (mine.kind !== 'wired') continue;
        if (boxDead(s, f)) { mine.at = null; continue; }
        if (mine.at === null && near(mine.x, p.x, FIELD.wired)) mine.at = s.elapsed + FIELD.fuse;
        if (mine.at !== null && s.elapsed >= mine.at) blast(s, mine, 'fired', api);
      }
      if (f.lane && !live(f).length) for (const person of people) if (person.role === 'lane' && person.alive && person.state === 'waiting') { person.state = 'walking'; if (once(f, 'lane')) api.emit(s, 'radio', 'Le couloir est ouvert. Ils passent.'); }
      // Roofs: one person at a time, by the stairs once they are up, or down a cable that ties the machine to the spot.
      if (f.line) { const roof = f.roofs.find(item => item.id === f.line); if (!at || !near(roof.x, p.x, FIELD.line) || !people.some(person => high(person, roof))) { if (people.some(person => high(person, roof))) api.emit(s, 'radio', 'Le câble est relâché. Ceux du toit reculent.'); f.line = null; } }
      for (const roof of f.roofs) {
        const next = people.find(person => high(person, roof)), cable = f.line === roof.id, stairs = s.engagement.sites.find(site => site.id === roof.stairs)?.done; if (!next || !cable && !stairs) { roof.clock = 0; if (next?.state === 'descending') { next.state = 'roof'; next.up = roof.h; } continue; }
        if (cable && jolt > FIELD.blow) { roof.clock = 0; api.emit(s, 'radio', 'Le câble a fouetté. On recommence.'); }
        roof.clock += dt; next.state = 'descending'; const time = cable ? FIELD.slide : FIELD.stairs, k = Math.min(1, roof.clock / time), edge = roof.x + (cable && p.x < roof.x ? -1 : 1) * (roof.w / 2 + 14); next.x += (edge - next.x) * Math.min(1, dt * 14 / time); next.up = roof.h * (1 - Math.max(0, (k - .3) / .7)); next.y = api.ground(s, next.x) - next.up - 17;
        if (k >= 1) { roof.clock = 0; roof.down++; next.up = 0; next.state = 'walking'; }
      }
      // The wounded walk badly beside the hull, or lie in the nacelle.
      const hurt = people.filter(person => person.role === 'wounded' && person.alive && !person.safe && person.state !== 'lifted'), calm = hurt.length && quiet(s, api);
      if (w.nacelle && calm && at && f.carried < FIELD.seats && hurt.some(person => near(person.x, p.x, 170))) { f.boarding += dt; if (f.boarding >= FIELD.board) { const person = hurt.find(item => near(item.x, p.x, 170)); f.boarding = 0; f.carried++; person.state = 'lifted'; person.safe = true; api.emit(s, 'radio', `Nacelle : ${f.carried} sur ${FIELD.seats}.`); } } else f.boarding = 0;
      if (calm) for (const person of hurt) if (near(person.x, p.x, 330) && f.boarding === 0) { person.state = 'limping'; const gap = person.goalX - person.x; if (Math.abs(gap) < 3) person.safe = true; else person.x += Math.sign(gap) * Math.min(Math.abs(gap), 14 * dt); person.y = api.ground(s, person.x) - 17; }
      // Papers: aboard they share the fate of the hull; sent, they are out of reach.
      const aboard = f.papers.filter(paper => paper.state === 'aboard'), lose = (paper, text) => { paper.state = 'lost'; s.engagement.sites.find(site => site.id === paper.id).done = null; api.emit(s, 'radio', text); };
      if (w.archive && !f.sealedLost && p.hull < p.maxHull * .35) { f.sealedLost = true; if (aboard.length) for (const paper of aboard) lose(paper, 'L’archiveur a brûlé avec ce qu’il gardait.'); }
      else if (aboard.length && jolt > FIELD.jolt && !(w.archive && !f.sealedLost)) lose(aboard.at(-1), 'Le choc a voilé une copie. L’original est toujours en place.');
      if (w.beacon && aboard.length && !s.engagement.effects.jam) { f.sending += dt; if (once(f, 'send')) api.emit(s, 'radio', 'Relais ouvert. Tout le monde entend qu’on parle.'); if (f.sending >= FIELD.send) { f.sending = 0; aboard[0].state = 'sent'; if (s.engagement.alerts.relay === undefined) s.engagement.alerts.relay = s.elapsed; api.emit(s, 'objective', 'Copie transmise. Elle ne dépend plus de vous.'); } } else f.sending = 0;
      const job = s.engagement.job; if (w.winch && ['prop', 'winch', 'wreck'].includes(s.engagement.sites.find(site => site.id === job?.id)?.kind) && !p.braced) { s.engagement.job = null; api.emit(s, 'radio', 'Le treuil double vous tire. Ancrez la machine.'); }
    },
    work(s) {
      const f = s.engagement.field, p = s.player, mine = live(f).filter(item => item.known && item.at === null && near(item.x, p.x, fieldReach(s) + 14)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      return mine ? { kind: 'mine', id: mine.id, time: FIELD.lift[mine.kind], reach: fieldReach(s) + 20, prompt: 'Relever la mine' } : null;
    },
    target: (s, id) => { const mine = s.engagement.field.mines.find(item => item.id === id); return mine && !mine.end ? mine : null; },
    lifted(s, mine, api) { mine.end = 'lifted'; api.emit(s, 'objective', 'Mine relevée.'); },
    worked(s, site, api) {
      const f = s.engagement.field, paper = f.papers.find(item => item.id === site.id), stone = f.stones.find(item => item.id === site.id);
      if (paper) paper.state = 'aboard';
      if (stone) { stone.read = s.walker.reader ? 'read' : 'seen'; api.emit(s, 'radio', s.walker.reader ? `Pierre khelte, sûr à ${stone.sure} % : ${stone.text}` : 'Trois entailles, une corde nouée. Personne à bord pour les lire.'); }
    },
  };
}
/** The cable goes to a roof with someone on it, and only if nobody shoots at the landing. */
export function throwLine(s, side, api) {
  const f = s.engagement?.field, p = s.player; if (!f?.roofs.length) return 'Personne sur un toit ici.';
  const roof = f.roofs.find(item => near(item.x, p.x, FIELD.line) && (item.x - p.x) * side > -120 && s.engagement.people.some(person => high(person, item)));
  if (!roof) return 'Aucun toit occupé à portée de câble.'; if (Math.abs(p.speed) > 3) return 'À l’arrêt : le câble ne suit pas une machine qui marche.'; if (!quiet(s, api)) return 'On ne descend personne sous le feu.'; if (f.line === roof.id) return 'Le câble est déjà tendu.';
  f.line = roof.id; roof.clock = 0;
}
export function fieldGoal(s, goal) {
  const f = s.engagement.field;
  if (goal.lane) { const left = live(f).length, stepped = f.mines.filter(mine => ['stepped', 'fired'].includes(mine.end)).length; return { id: goal.id, label: `${goal.label}${stepped ? ` : ${stepped} sautée${stepped > 1 ? 's' : ''}` : ''}`, current: f.mines.length - left, target: f.mines.length, complete: !left, lost: false }; }
  const got = f.papers.filter(paper => paper.state !== 'paper').length; return { id: goal.id, label: goal.label, current: got, target: f.papers.length, complete: got === f.papers.length, lost: f.papers.some(paper => paper.state === 'lost') };
}
export function fieldReport(s) {
  const f = s.engagement.field; if (!f) return null; const mines = end => f.mines.filter(mine => mine.end === end).length, papers = state => f.papers.filter(paper => paper.state === state).length;
  return { mines: f.mines.length, lifted: mines('lifted') + mines('probed'), blown: mines('stepped') + mines('fired'), papers: f.papers.length, kept: papers('aboard') + papers('sent'), sent: papers('sent'), carried: f.carried };
}
/** A dead machine at arm’s length, nobody shooting, five seconds: one precise part, never raw material. */
export function salvage(s, api) {
  const l = s.loadout, p = s.player; if (s.elapsed - l.stillSince < FIELD.salvage) return;
  const wreck = s.enemies.find(e => e.dead && ['vehicle', 'turret'].includes(e.kind) && near(e.x, p.x, 190) && !l.salvaged.includes(e.id)); if (!wreck || !quiet(s, api)) return;
  const r = p.radiator, kit = wreck.kind === 'vehicle'; if (kit ? r.repairKits >= r.maxRepairKits : p.reserveAmmo >= p.maxReserveAmmo) return;
  l.salvaged.push(wreck.id); l.stillSince = s.elapsed;
  if (kit) r.repairKits++; else p.reserveAmmo = Math.min(p.maxReserveAmmo, p.reserveAmmo + p.maxAmmo);
  api.emit(s, 'objective', kit ? 'Un échangeur entier sous la tôle. Un kit de radiateur.' : 'Le chargeur de la tourelle va sur le nôtre. Un magasin.');
}
