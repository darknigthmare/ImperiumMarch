/** Connects the weather model and GPU passes to the 2D renderer. Reads the game; never writes to it. */
import { atmosphereAt, GRAPHICS_TIERS } from './atmosphere-model.mjs';
import { GpuAtmosphere } from './gpu-atmosphere.mjs';
import { farHorizon } from './far-worlds.mjs';
import { paintedWorldImage, worldPanoramaProjection } from './painted-worlds.mjs';
import { groundUnder, terrainAt } from './simulation.mjs';
import { clipHalls, hallLamps, openHalls } from './sortie-renderer.mjs';
import { muzzleFlash } from './combat-traces.mjs';
import { observeSpray } from './gpu-particles.mjs';

const W = 1600, H = 900, FIELD_W = 512, FIELD_H = 288, TAU = Math.PI * 2;
const hash = n => { const x = Math.sin(n * 127.13 + 311.7) * 43758.5453; return x - Math.floor(x); };
const modulo = (n, d) => ((n % d) + d) % d;
const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });

const SHOT_LIGHT = Object.freeze({ flame: [30, [150, 62, 18]], plasma: [40, [255, 140, 62]], slug: [18, [255, 205, 140]], burst: [12, [120, 220, 220]], pellet: [7, [190, 120, 52]] });
/** World-space light sources that already exist in the simulation or its effects: [x, y, radius, r, g, b]. */
export function sceneLights(s, { still = false } = {}) {
  const lights = [], p = s.player;
  if (muzzleFlash(p, s.walker) > 0 && s.status === 'playing') {
    const length = s.walker.legs === 4 ? 112 : s.walker.legs === 6 ? 101 : 92;
    lights.push([p.x + 9 + Math.cos(p.aimAngle) * length, p.y + 8 + Math.sin(p.aimAngle) * length, 34, 255, 190, 105]);
  }
  if (p.heat > 55) lights.push([p.x, p.y - 8, 20, (p.heat - 45) * 2.6, (p.heat - 45) * .9, 12]);
  for (const shot of s.projectiles) lights.push([shot.x, shot.y, SHOT_LIGHT[shot.kind]?.[0] || (shot.type === 'rocket' ? 20 : 11), ...(SHOT_LIGHT[shot.kind]?.[1] || (shot.team === 'player' ? [235, 165, 82] : [225, 112, 66]))]);
  for (const part of s.particles) {
    if (part.type === 'smoke' || part.type === 'dust') continue; // Matter in the air is lit; it is not a light.
    const k = Math.max(0, part.life / part.maxLife), size = part.type === 'blast' ? 26 : 9;
    lights.push([part.x, part.y, size, 215 * k, 118 * k, 48 * k]);
  }
  for (const e of s.enemies) if (!e.dead && e.active && e.telegraph > 0) lights.push([e.x, e.y, 14, 190, 66, 34]);
  if (s.sortie) for (const lamp of hallLamps(s, { still })) lights.push([lamp.x, lamp.y + 10, 46, ...lamp.tone.map(v => v * (lamp.dead ? .2 : .8) * lamp.beat)]);
  return lights;
}

export class SceneAtmosphere {
  constructor(renderer) { this.renderer = renderer; this.gpu = null; this.state = null; this.lit = false; }
  status() { return { tier: this.tierName, lit: this.lit, weather: this.state && { cover: this.state.cover, rain: this.state.rain, fog: this.state.fog }, gpu: this.gpu?.status() || null }; }

  begin(s, { graphics, reducedMotion = false, highContrast = false, softFlash = false }) {
    const r = this.renderer;
    this.game = s; this.tierName = graphics; this.tier = GRAPHICS_TIERS[graphics] || GRAPHICS_TIERS.low;
    this.reducedMotion = reducedMotion; this.strength = highContrast ? .5 : 1;
    this.state = atmosphereAt({ missionId: s.missionId, planetId: s.planetId, time: s.elapsed, reducedMotion });
    this.softFlash = softFlash; if (softFlash && this.state) this.state = { ...this.state, lightning: 0 };
    if (this.tier.gpu && !this.gpu) this.gpu = new GpuAtmosphere(makeCanvas(1, 1));
    this.lit = Boolean(this.state && this.tier.gpu && this.gpu.available);
    // Mip-mapped sampling is the texture level of detail: atlases are often drawn at a quarter of their size.
    r.ctx.imageSmoothingQuality = this.tier.smoothing;
    if (!this.lit) return;
    this.gpu.frame++;
    const camera = r.cameraX; this.gpu.particles.drawn = 0; this.pose = null;
    this.gpu.setGround(x => r.tilt ? 2000 : groundUnder(s, x + camera));
    if (this.game !== this.lastGame) { this.lastGame = s; this.gpu.lightCamera = null; }
  }

  panorama() {
    const { planetId } = this.state, r = this.renderer;
    return planetId === 'PL01' ? r.panoramaReady ? r.panorama : null : paintedWorldImage(planetId) || farHorizon(planetId);
  }
  drawFar() {
    if (!this.state) return;
    const r = this.renderer, s = this.game, image = this.panorama();
    if (this.lit && image) {
      this.gpu.setPanorama(image, this.state.climate, makeCanvas);
      const pose = this.pose = worldPanoramaProjection({ imageWidth: image.naturalWidth || image.width, imageHeight: image.naturalHeight || image.height,
        cameraX: r.cameraX, worldLength: s.mission.length, width: W, height: 740, reducedMotion: this.reducedMotion });
      this.gpu.drawSky(r.ctx, this.state, this.tier, pose);
      if (this.tier.material) this.gpu.material.drawWater(r.ctx, this.state, image, pose, this.strength);
    }
  }
  /** Air between the eye and everything far, then the weather that falls there. */
  drawFarAir() {
    if (!this.state) return;
    if (this.lit && this.tier.material && !this.renderer.tilt) this.gpu.sun.scatter(this.renderer.ctx, this.state, this.pose, this.strength);
    this.drawPrecipitation(0);
  }

  sceneLayer() {
    const { canvas } = this.renderer;
    this.layer ||= makeCanvas(1, 1); this.small ||= makeCanvas(FIELD_W, FIELD_H); this.glow ||= makeCanvas(FIELD_W, FIELD_H);
    if (this.layer.width !== canvas.width || this.layer.height !== canvas.height) { this.layer.width = canvas.width; this.layer.height = canvas.height; }
    const c = this.layer.getContext('2d');
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round'; c.imageSmoothingQuality = this.tier.smoothing;
    return c;
  }

  composite() {
    if (!this.state) return;
    const r = this.renderer, screen = r.ctx;
    if (this.lit) {
      const layer = this.layer.getContext('2d'), small = this.small.getContext('2d'), camera = r.cameraX;
      small.clearRect(0, 0, FIELD_W, FIELD_H); small.drawImage(this.layer, 0, 0, FIELD_W, FIELD_H);
      if (this.game.sortie && !r.tilt) openHalls(small, this.game, camera, FIELD_W / W);
      this.gpu.updateLight(this.small, this.drawEmission(), this.state, this.tier, camera);
      if (this.tier.material) this.gpu.material.relight(this.layer, this.state, { camera, strength: this.strength, still: this.reducedMotion });
      // source-atop keeps transparent air transparent: light can never spill a halo onto the horizon.
      layer.globalCompositeOperation = 'source-atop'; this.gpu.drawShade(layer, this.state, .62 * this.strength); layer.globalCompositeOperation = 'source-over';
      this.gpu.renderAir(this.state, camera, this.strength);
      screen.save(); screen.globalCompositeOperation = 'screen'; this.gpu.blit(screen, W, H); screen.restore();
      screen.drawImage(this.layer, 0, 0, W, H);
      if (this.tier.reflections && this.state.wet && !r.tilt) this.drawReflections();
      screen.save(); screen.globalCompositeOperation = 'screen'; screen.globalAlpha = .5; this.gpu.blit(screen, W, H); screen.restore();
      if (this.tier.material && !r.tilt) {
        screen.save(); if (this.game.sortie) clipHalls(screen, this.game, camera); // No sunbeam crosses a roof.
        this.gpu.sun.rays(screen, this.state, this.pose, { strength: this.strength, still: this.reducedMotion }); screen.restore();
      }
    }
    this.drawPrecipitation(1);
    if (this.lit && this.tier.material) this.gpu.material.finish(screen, r.canvas, this.state, { strength: this.strength, glow: this.softFlash ? .08 : .3 });
  }

  drawEmission() {
    const c = this.glow.getContext('2d'), k = FIELD_W / W;
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, FIELD_W, FIELD_H); c.globalCompositeOperation = 'lighter';
    for (const [x, y, radius, ...light] of sceneLights(this.game, { still: this.reducedMotion })) {
      const [red, green, blue] = this.softFlash ? light.map(value => value * .3) : light;
      const at = this.renderer.toScreen(x, y), px = at[0] * k, py = at[1] * k, size = Math.max(4, radius * k);
      if (px < -size || px > FIELD_W + size) continue;
      const g = c.createRadialGradient(px, py, 0, px, py, size);
      g.addColorStop(0, `rgb(${red | 0},${green | 0},${blue | 0})`); g.addColorStop(1, '#000');
      c.fillStyle = g; c.fillRect(px - size, py - size, size * 2, size * 2);
    }
    return this.glow;
  }

  /** Wet ground mirrors the drawn layer, strip by strip, about the authoritative terrain height. */
  drawReflections() {
    const { ctx: c, cameraX, canvas } = this.renderer, s = this.game, scale = canvas.width / W, step = 32, depth = 46;
    c.save(); c.globalAlpha = .2 * this.state.wet;
    for (let world = Math.floor(cameraX / step) * step; world < cameraX + W; world += step) {
      const x = world - cameraX, y = groundUnder(s, world + step / 2) + 3, ripple = this.reducedMotion ? 0 : Math.sin(s.elapsed * 2.1 + world * .13) * 1.5;
      const left = Math.max(0, x), width = Math.min(W, x + step) - left;
      if (width <= 0) continue;
      c.save(); c.translate(ripple, y * 2); c.scale(1, -1);
      c.drawImage(this.layer, left * scale, (y - depth * 2.4) * scale, width * scale, depth * 2.4 * scale, left, y - depth, width + .5, depth);
      c.restore();
    }
    c.restore();
  }

  /** Flakes ride the wind; past half strength the gusts draw streaks close to the ground. */
  drawSnow(plane, snow, streaksOnly = false) {
    const { wind, time: t } = this.state, c = this.renderer.ctx, camera = this.renderer.cameraX;
    for (const depth of streaksOnly ? [] : plane ? [.8, 1.25] : [.3, .5]) {
      const count = Math.round((plane ? 90 : 170) * snow * this.tier.drops), fall = 50 + 70 * depth, span = W + 260, slant = this.state.drift * (.4 + depth * .8);
      c.beginPath();
      for (let i = 0; i < count; i++) {
        const k = i + depth * 1000, y = modulo(hash(k * 3) * H + t * fall * (.7 + hash(k) * .6), H + 40) - 20, x = modulo(hash(k * 5) * span + slant + Math.sin(t * 1.3 + k) * 13 - camera * depth, span) - 130, size = (.9 + hash(k * 9) * 1.5) * (.5 + depth * .7);
        if (plane && y > groundUnder(this.game, x + camera) + 20) continue;
        c.moveTo(x + size, y); c.arc(x, y, size, 0, TAU);
      }
      c.fillStyle = `rgba(240,248,252,${(.28 + depth * .34).toFixed(3)})`; c.fill();
    }
    if (!plane || snow < .5) return;
    c.beginPath(); c.lineWidth = 1.3; const count = Math.round(46 * (snow - .4) * this.tier.drops), direction = Math.sign(wind) || 1;
    for (let i = 0; i < count; i++) {
      const x = modulo(hash(i * 7) * (W + 500) + this.state.drift * (2.6 + hash(i) * 1.6) - camera, W + 500) - 250, y = groundUnder(this.game, x + camera) - 4 - hash(i * 5) ** 2 * 170, length = 60 + hash(i * 11) * 130;
      c.moveTo(x, y); c.quadraticCurveTo(x - direction * length * .5, y - 5, x - direction * length, y - 1);
    }
    c.strokeStyle = `rgba(236,246,250,${(.16 + snow * .2).toFixed(3)})`; c.stroke();
  }

  /** plane 0 falls behind the actors, plane 1 in front. Reduced motion shows no precipitation. */
  drawPrecipitation(plane) {
    const { rain, ash, wind, time: t, planetId } = this.state, c = this.renderer.ctx, camera = this.renderer.cameraX;
    if (this.reducedMotion) return;
    c.save(); c.lineCap = 'round';
    if (this.game.sortie) clipHalls(c, this.game, camera);
    if (this.lit && this.gpu.particles.ready) {
      const { particles } = this.gpu, canvas = this.renderer.canvas; particles.fall(c, canvas, this.state, { plane, camera, share: this.tier.drops });
      if (this.state.snow > .02) this.drawSnow(plane, this.state.snow, true);
      c.restore(); if (plane && !this.renderer.tilt) particles.spray(c, canvas, this.state, observeSpray(this.game), { camera, time: this.game.elapsed }); return;
    }
    if (rain > .02) {
      for (const depth of plane ? [.72, 1.15] : [.3, .48]) {
        const count = Math.round((plane ? 105 : 190) * rain * this.tier.drops), speed = 780 + 720 * depth, slant = wind * 1.9 / speed, length = 20 + 34 * depth, span = W + 400;
        c.beginPath();
        for (let i = 0; i < count; i++) {
          const k = i + depth * 1000, cycle = t * speed / (H + 120) + hash(k * 3.1), row = Math.floor(cycle), y = (cycle - row) * (H + 120) - 60;
          // Each fall starts at a new place, so no column of rain repeats visibly.
          const x = modulo(hash(k + row * 17.3) * span - camera * depth, span) - 200 + slant * y;
          if (y > terrainAt(x + camera, planetId) + 24 * plane) continue;
          c.moveTo(x, y); c.lineTo(x - slant * length, y - length);
        }
        c.strokeStyle = `rgba(196,216,222,${(.1 + depth * .15).toFixed(3)})`; c.lineWidth = .7 + depth * .75; c.stroke();
      }
      if (plane) {
        c.beginPath();
        for (let slot = Math.floor(camera / 19); slot < (camera + W) / 19; slot++) {
          const cycle = t * 2.3 + hash(slot) * 9, row = Math.floor(cycle), age = (cycle - row) / .4;
          if (age > 1 || hash(slot * 7 + row) > rain * .75) continue;
          const world = slot * 19 + hash(slot + row * 5) * 19, x = world - camera, y = terrainAt(world, planetId), size = 3 + age * 7;
          c.moveTo(x - size, y - 5 * age * (1 - age) * 4); c.lineTo(x - size * .55, y - 1); c.moveTo(x + size * .55, y - 1); c.lineTo(x + size, y - 5 * age * (1 - age) * 4);
        }
        c.strokeStyle = 'rgba(208,226,228,.42)'; c.lineWidth = 1.1; c.stroke();
      }
    }
    const { snow } = this.state;
    if (snow > .02) this.drawSnow(plane, snow);
    if (ash > .02) {
      const count = Math.round((plane ? 60 : 90) * ash * this.tier.drops), depth = plane ? 1 : .4, span = W + 120;
      for (let i = 0; i < count; i++) {
        const k = i + plane * 500, fall = 26 + 34 * hash(k) * (.6 + depth), y = modulo(hash(k * 3) * H + t * fall, H + 40) - 20;
        const x = modulo(hash(k * 5) * span + this.state.drift * (.5 + depth * .7) + Math.sin(t * .9 + k) * 16 - camera * depth, span) - 60, size = (1 + hash(k * 9) * 1.8) * (.6 + depth * .5);
        const ember = planetId === 'PL04' && hash(k * 11) > .9;
        c.fillStyle = ember ? `rgba(255,142,66,${.45 + .35 * Math.sin(t * 5 + k)})` : planetId === 'PL04' ? 'rgba(168,160,158,.38)' : 'rgba(214,190,160,.34)';
        c.beginPath(); c.ellipse(x, y, size, size * .55, t * .7 + k, 0, TAU); c.fill();
      }
    }
    c.restore();
  }
}
