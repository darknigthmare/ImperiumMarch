/**
 * The sound stage: where a sound comes from, how far, in what place, and how tense the moment is.
 * It reads the same simulated events and positions as the picture and writes nothing. Everything is computed: no sample, no request.
 */
import { AudioEngine, MUSIC_MOTIFS, PLAYED_CUES } from './audio.mjs';
import { atmosphereAt } from './atmosphere-model.mjs';
import { enemyPresent } from './simulation.mjs';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), RATE = 24000;
/** Echo of each world: seconds, how much comes back, and how bright it stays. */
export const SPACES = Object.freeze({
  PL01: { seconds: 2.6, back: .24, bright: 2600 }, PL02: { seconds: 1.5, back: .13, bright: 3600 }, PL03: { seconds: 1.1, back: .1, bright: 1700 }, PL04: { seconds: 3.4, back: .3, bright: 2100 },
  PL05: { seconds: 1.8, back: .12, bright: 5200 }, PL06: { seconds: 4.2, back: .34, bright: 6200 }, PL07: { seconds: .9, back: .08, bright: 3000 }, PL08: { seconds: 3, back: .28, bright: 3200 },
});
const HOME = Object.freeze({ seconds: 1.4, back: .18, bright: 2400 });
/** Key of the score on each world, in semitones from the written motif, so that a theme is recognised and still belongs somewhere. */
const KEYS = Object.freeze({ PL01: 0, PL02: -2, PL03: 3, PL04: -4, PL05: 5, PL06: 7, PL07: 2, PL08: -5 });

/** Side, loudness and dullness of something that happens at x, heard from the walker. */
export function placeOf(event, game) {
  const gap = Number.isFinite(event?.x) && game?.player ? event.x - game.player.x : 0, far = Math.abs(gap);
  return { pan: clamp(gap / 950, -.85, .85), gain: 1 / (1 + (far / 760) ** 1.6), cutoff: Math.round(Math.max(520, 19000 * Math.exp(-far / 620))) };
}
/** 0 calm, 1 fight. Only what the player already sees or has been told counts: nothing hidden is announced by the music. */
export function tensionOf(game) {
  if (!game || game.status !== 'playing' || game.decision?.active) return 0;
  const p = game.player, near = (game.enemies || []).filter(e => !e.dead && enemyPresent(game, e) && Math.abs(e.x - p.x) < 1050), shots = (game.projectiles || []).filter(shot => shot.team === 'enemy').length;
  const called = Object.values(game.sortie?.alerts || {}).some(a => a.triggeredAt !== null && a.clearedAt === null), limbs = p.hull / (p.maxHull || 1);
  return clamp((near.length ? .34 + Math.min(.36, near.length * .09) : 0) + (shots ? .16 : 0) + (called ? .24 : 0) + (near.length && limbs < .35 ? .2 : 0), 0, 1);
}
/** What each voice of the score does at a given tension. */
export const mixOf = tension => ({ pad: .34 - tension * .12, theme: .3 * clamp(1 - Math.abs(tension - .2) * 1.1, .2, 1), pulse: .52 * clamp((tension - .2) * 2.6, 0, 1), drums: .85 * clamp((tension - .42) * 2.8, 0, 1) });

// --- instruments ------------------------------------------------------------------------------------------------------
const rng = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
/** Everything is written round the loop: a tail that passes the end comes back at the start, so the seam is not heard. */
class Tape {
  constructor(seconds, rate = RATE) { this.rate = rate; this.data = new Float32Array(Math.round(seconds * rate)); this.notes = []; }
  add(...note) { this.notes.push(note); }
  /** One note at a time, so that a page can draw between two notes. */
  step() { const note = this.notes.shift(); if (!note) return false; const [at, seconds, voice] = note, { data, rate } = this, from = Math.round(at * rate), n = Math.round(seconds * rate); for (let i = 0; i < n; i++) data[(from + i) % data.length] += voice(i / rate, i / n); return true; }
  finish(level = 1) { while (this.step()); const { data } = this; let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v)); const k = peak ? .8 / peak * level : 0; for (let i = 0; i < data.length; i++) data[i] *= k; return data; }
}
const drum = (tape, at, from, to, seconds, level, dirt, random) => { let phase = 0, low = 0; tape.add(at, seconds, (t, p) => { phase += TAU * (to + (from - to) * Math.exp(-t * 26)) / tape.rate; low += (random() * 2 - 1 - low) * .16; return (Math.sin(phase) + low * dirt * Math.exp(-t * 34)) * Math.exp(-p * 5.2) * Math.min(1, t * 700) * level; }); };
const metal = (tape, at, pitch, level) => tape.add(at, 1.6, t => (Math.sin(TAU * pitch * t) + .6 * Math.sin(TAU * pitch * 2.76 * t) * Math.exp(-t * 5) + .4 * Math.sin(TAU * pitch * 5.4 * t) * Math.exp(-t * 11)) * Math.exp(-t * 3.1) * Math.min(1, t * 900) * level);
/** One of the four voices of a mood on a world. Two written bars of the motif, then two answering bars. */
export const renderStem = (...stem) => stemTape(...stem).finish();
export function stemTape(mood, stem, planetId = null, { rate = RATE, side = 0 } = {}) {
  const motif = MUSIC_MOTIFS[mood]; if (!motif) throw new RangeError(`Unknown musical motif: ${mood}`); const beat = 60 / motif.bpm, bars = motif.beats * 2, tape = new Tape(bars * beat, rate), root = motif.base * 2 ** ((KEYS[planetId] ?? 0) / 12), note = semis => root * 2 ** (semis / 12), random = rng(811 + stem.length * 97 + side * 31);
  const bass = [...motif.bass, ...motif.bass.map(([at, pitch, beats]) => [at + motif.beats, pitch, beats])];
  if (stem === 'pad') for (const [i, [at, pitch]] of bass.entries()) {
    const until = bass[i + 1]?.[0] ?? bars + bass[0][0], seconds = (until - at) * beat + 1.6;
    for (const [semis, level] of [[0, 1], [7, .6], [12, .5], [15, .26], [i % 2 ? 14 : 19, .2]]) { const f = note(pitch + semis) * (1 + (side ? .0021 : -.0021) + (random() - .5) * .001); let low = 0, a = random(), b = random();
      tape.add(at * beat, seconds, (t, p) => { a = (a + f / rate) % 1; b = (b + f * 1.0047 / rate) % 1; const open = .035 + .05 * Math.sin(p * Math.PI); low += (a + b - 1 - low) * open; return low * Math.min(1, t / 1.4) * Math.min(1, (seconds - t) / 1.6) * level; }); }
  }
  if (stem === 'theme') for (const [turn, answer] of [[0, 0], [1, -5]]) for (const [at, pitch, beats] of motif.notes) {
    const f = note(pitch + 12 + (turn && at >= 8 ? answer : 0)), start = (at + turn * motif.beats) * beat, seconds = Math.max(1.8, beats * beat + 1.2);
    for (const [delay, level] of [[0, 1], [beat * .75, .3], [beat * 1.5, .13]]) tape.add(start + delay, seconds, t => (Math.sin(TAU * f * t + 1.9 * Math.exp(-t * 4) * Math.sin(TAU * f * 2 * t)) + .35 * Math.sin(TAU * f * .5 * t)) * Math.exp(-t * 1.7) * Math.min(1, t * 160) * level);
  }
  if (stem === 'pulse') for (let i = 0; i < bars * 2; i++) {
    const at = i / 2, line = bass.filter(b => b[0] <= at).at(-1)[1], f = note(line + 12 + [0, 0, 7, 0, 0, 3, 0, 7][i % 8]), level = i % 2 ? .55 : 1; let low = 0, phase = 0;
    tape.add(at * beat, beat * .46, (t, p) => { phase = (phase + f / rate) % 1; low += (phase * 2 - 1 - low) * (.05 + .22 * Math.exp(-t * 18)); return low * Math.exp(-p * 3.4) * Math.min(1, t * 500) * level; });
  }
  if (stem === 'drums') for (let bar = 0; bar < bars / 4; bar++) {
    const at = bar * 4; for (const [b, level] of [[0, 1], [1.5, .5], [2, .82], [3.25, .42], [3.5, .6]]) drum(tape, (at + b) * beat, 122, 44, .9, level, .8, random);
    for (const b of [.5, 1, 2.5, 3]) drum(tape, (at + b) * beat, 210, 96, .3, .26, 1.6, random); if (bar % 2) metal(tape, (at + 3) * beat, 187, .16); if (bar === bars / 4 - 1) for (let k = 0; k < 6; k++) drum(tape, (at + 3 + k / 6) * beat, 170, 70, .5, .3 + k * .09, 1, random);
  }
  return tape;
}
export const STEMS = Object.freeze(['pad', 'theme', 'pulse', 'drums']);
/** The room: noise that dies away, duller as it goes. */
export function renderRoom({ seconds, bright }, rate = RATE, side = 0) {
  const data = new Float32Array(Math.round(seconds * rate)), random = rng(4021 + side * 977); let low = 0;
  for (let i = 0; i < data.length; i++) { const p = i / data.length, k = 1 - Math.exp(-TAU * bright * (1 - p * .8) / rate); low += (random() * 2 - 1 - low) * k; data[i] = low * (1 - p) ** 3.2 * Math.min(1, i / (rate * .012)); }
  return data;
}
/** Bed noise of rain or wind, two seconds that loop. */
export function renderBed(kind, rate = RATE) {
  const n = rate * 4, data = new Float32Array(n), random = rng(kind === 'rain' ? 77 : 1543), cut = kind === 'rain' ? .62 : .035; let low = 0, slow = 0;
  for (let i = 0; i < n * 2; i++) { const w = random() * 2 - 1; low += (w - low) * cut; slow += (low - slow) * (kind === 'rain' ? .09 : .0025); const at = i % n; if (i >= n) data[at] = (low - slow) * (kind === 'rain' ? .5 : 5) * (kind === 'rain' ? 1 : .6 + .4 * Math.sin(at / n * TAU)); }
  const fade = Math.round(rate * .05); for (let i = 0; i < fade; i++) { const k = i / fade; data[i] = data[i] * k + data[n - fade + i] * (1 - k); } return data.subarray(0, n - fade);
}
/** The walker's own hum: hydraulics and turbine, one second, pitched by speed and heat. */
export function renderHum(rate = RATE) {
  const data = new Float32Array(rate), random = rng(909); let low = 0;
  for (let i = 0; i < rate; i++) { const t = i / rate; low += (random() * 2 - 1 - low) * .05; data[i] = (Math.sin(TAU * 46 * t) * .5 + Math.sin(TAU * 92 * t + Math.sin(TAU * 3 * t)) * .24 + Math.sin(TAU * 277 * t) * .05) * .7 + low * .5 * Math.sin(t * Math.PI) ** 2; }
  return data;
}

/** What a mission is missing in weight: a second body under the sounds that carry mass. */
const BODY = Object.freeze({ 'gun-slug': [38, .5, .85], 'gun-pellet': [50, .28, .6], 'gun-plasma': [46, .4, .4], 'gun-needle': [84, .07, .22], 'gun-burst': [66, .14, .4], shot: [58, .2, .5], rocket: [44, .5, .4], explosion: [34, 1.3, .85], step: [38, .34, .5], 'step-wet': [36, .34, .45], 'step-fibre': [40, .3, .4], 'radiator-hit': [70, .2, .3], hit: [96, .12, .25] });
const DRY = new Set(['radio', 'objective', 'decision', 'victory', 'defeat']);

export class SoundStage extends AudioEngine {
  constructor() { super(); this.music = 1; this.tension = 0; this.stems = null; this.beds = new Map(); this.maxVoices = 30; }
  async unlock() {
    const first = !this.context; await super.unlock(); const c = this.context; if (!first || !c?.createConvolver || !c.createStereoPanner || !c.createDynamicsCompressor) return;
    // Everything passes one limiter: a barrage stays loud without breaking. A machine that refuses a node keeps the plain sound.
    try { this.limiter = c.createDynamicsCompressor(); Object.entries({ threshold: -14, knee: 10, ratio: 6, attack: .004, release: .22 }).forEach(([key, value]) => { this.limiter[key].value = value; });
    this.master.disconnect(); this.master.connect(this.limiter); this.limiter.connect(c.destination);
    this.room = c.createConvolver(); this.send = c.createGain(); this.send.connect(this.room); this.room.connect(this.master); this.score = c.createGain(); this.score.gain.value = this.music; this.score.connect(this.master); this.spatial = true; this.startScene(); } catch { this.spatial = false; this.stopAll(); this.master.disconnect(); this.master.connect(c.destination); this.startScene(); }
  }
  setMusic(value) { this.music = Number.isFinite(Number(value)) ? clamp(Number(value), 0, 1) : this.music; if (this.score) this.score.gain.setTargetAtTime(this.music, this.context.currentTime, .1); }
  fill(key, channels, make, rate = RATE) { if (!this.buffers.has(key)) { const sides = Array.from({ length: channels }, (_, side) => make(side)), buffer = this.context.createBuffer(channels, sides[0].length, rate); sides.forEach((data, side) => buffer.getChannelData(side).set(data)); this.buffers.set(key, buffer); } return this.buffers.get(key); }
  bed(key, buffer, out, level = 0) { const c = this.context, source = c.createBufferSource(), gain = c.createGain(); source.buffer = buffer; source.loop = true; gain.gain.value = level; source.connect(gain).connect(out); source.start(); this.beds.set(key, { source, gain }); return this.beds.get(key); }
  stopBeds() { this.stems = null; for (const { source, gain } of this.beds.values()) try { gain.gain.setTargetAtTime(0, this.context.currentTime, .05); source.stop(this.context.currentTime + .3); } catch { /* Already stopped. */ } this.beds.clear(); }
  stopAll() { super.stopAll(); if (this.beds?.size) this.stopBeds(); this.cast = (this.cast || 0) + 1; }
  startScene() {
    if (!this.spatial) return super.startScene(); if (!this.ready) return; const { planetId, mood } = this.scene, space = SPACES[planetId] || HOME;
    const held = this.scene; this.scene = { ...held, mood: 'none' }; super.startScene(); this.scene = held; // The old single-voice motif stays for engines without the stage.
    this.room.buffer = this.fill(`room:${planetId}`, 2, side => renderRoom(space, this.context.sampleRate, side), this.context.sampleRate); // An echo must be written at the machine's own rate.
    this.send.gain.value = space.back * 2.4;
    if (!planetId) return; if (!this.beds.has('hum')) { this.bed('hum', this.fill('hum', 1, () => renderHum()), this.master); this.bed('wind', this.fill('wind', 1, () => renderBed('wind')), this.master); this.bed('rain', this.fill('rain', 1, () => renderBed('rain')), this.master); }
    if (MUSIC_MOTIFS[mood] && !this.stems) this.raise(mood, planetId);
  }
  /** Voices are written one at a time between frames, then all start on the same instant. */
  async raise(mood, planetId) {
    const cast = this.cast || 0; this.stems = {};
    for (const stem of STEMS) for (const side of stem === 'pad' ? [0, 1] : [0]) { const key = `half:${mood}:${planetId}:${stem}:${side}`; if (!this.buffers.has(`stem:${mood}:${planetId}:${stem}`)) { const tape = this.buffers.has(key) ? null : stemTape(mood, stem, planetId, { side }); do { await new Promise(done => setTimeout(done, 12)); if ((this.cast || 0) !== cast || !this.context) return; } while (tape?.step()); if (tape) this.buffers.set(key, tape.finish()); } }
    for (const stem of STEMS) { this.fill(`stem:${mood}:${planetId}:${stem}`, stem === 'pad' ? 2 : 1, side => this.buffers.get(`half:${mood}:${planetId}:${stem}:${side}`)); for (const side of [0, 1]) this.buffers.delete(`half:${mood}:${planetId}:${stem}:${side}`); }
    if (!this.ready) return; for (const stem of STEMS) this.stems[stem] = this.bed(`stem-${stem}`, this.buffers.get(`stem:${mood}:${planetId}:${stem}`), this.score);
  }
  playCue(id, options = {}) {
    options = { ...this.where, ...options }; if (!this.spatial || !options.place) return super.playCue(id, options); if (!this.ready || !PLAYED_CUES[id]) return false;
    const c = this.context, { pan, gain: level, cutoff } = options.place, panner = c.createStereoPanner(), near = c.createGain(), dull = c.createBiquadFilter(); panner.pan.value = pan; near.gain.value = level; dull.type = 'lowpass'; dull.frequency.value = Math.min(cutoff, c.sampleRate * .45);
    panner.connect(near).connect(dull); dull.connect(this.master); if (!DRY.has(id)) dull.connect(this.send);
    const main = this.master; this.master = panner; let played; try { played = super.playCue(id, options); if (played && BODY[id]) this.thump(...BODY[id], options.weight || 1); } finally { this.master = main; }
    setTimeout(() => { panner.disconnect(); near.disconnect(); dull.disconnect(); }, (PLAYED_CUES[id].duration + 2) * 1000); return played;
  }
  thump(pitch, seconds, level, weight) { const c = this.context, tone = c.createOscillator(), gain = c.createGain(), at = c.currentTime, f = pitch / weight ** .3; tone.frequency.setValueAtTime(f * 2.4, at); tone.frequency.exponentialRampToValueAtTime(f, at + seconds * .25); gain.gain.setValueAtTime(level * Math.min(1.35, weight ** .4), at); gain.gain.exponentialRampToValueAtTime(.001, at + seconds); tone.connect(gain).connect(this.master); tone.start(at); tone.stop(at + seconds); tone.onended = () => { tone.disconnect(); gain.disconnect(); }; }
  event(event, game = null) { this.where = this.spatial && game?.player ? { place: placeOf(event, game), weight: (game.walker?.weight || 45) / 45 } : null; try { return super.event(event, game); } finally { this.where = null; } }
  update(game) {
    const changes = super.update(game); if (!this.spatial || !this.ready || !game?.player || !this.beds.size) return changes;
    const now = this.context.currentTime, set = (bed, level, rate) => { const b = this.beds.get(bed); if (!b) return; b.gain.gain.setTargetAtTime(level, now, .12); if (rate) b.source.playbackRate.setTargetAtTime(rate, now, .15); }, p = game.player, heat = clamp((p.heat || 0) / 100, 0, 1), speed = clamp(Math.abs(p.vx || 0) / 90, 0, 1);
    set('hum', .05 + speed * .07 + heat * .06, .82 + speed * .3 + heat * .32); const sky = atmosphereAt({ missionId: game.missionId, planetId: game.planetId, time: game.elapsed }); set('wind', clamp(Math.abs(sky?.wind || 0) / 130, 0, 1) * .3, .8 + clamp(Math.abs(sky?.wind || 0) / 200, 0, .6)); set('rain', clamp(sky?.rain || 0, 0, 1) * .26);
    const aim = tensionOf(game), dt = clamp(now - (this.heardAt ?? now), 0, .25); this.heardAt = now; this.tension += (aim - this.tension) * (1 - Math.exp(-dt / (aim > this.tension ? 1.1 : 6)));
    if (this.stems) for (const [stem, level] of Object.entries(mixOf(this.tension))) set(`stem-${stem}`, game.decision?.active ? level * .45 : level); return changes;
  }
  async dispose() { this.stopBeds(); for (const node of [this.limiter, this.room, this.send, this.score]) node?.disconnect(); this.spatial = false; await super.dispose(); }
}
