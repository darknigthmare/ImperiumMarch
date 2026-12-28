import { drawEngagementRigs, drawVehicleGround, drawEngagementSites, drawEngagementPeople, drawAdversary, drawAdversaryTell, drawEngagementFront, drawEngagementLabels, drawEngagementHud } from './engagement-renderer.mjs';
import { unitPresent } from './engagement-simulation.mjs';
import { drawSoil, drawSoilFront, drawSoilLabels } from './soil-renderer.mjs';
import { drawField, drawFieldFront, drawFieldLabels } from './field-renderer.mjs';
import { lookAhead } from './machine-simulation.mjs';
import { drawNature, drawNatureFront, drawNatureLabels } from './biotope-renderer.mjs';
import { drawMountedArm, drawMountedGun, drawArmsWorld, drawArmsSmoke, drawArmShot, drawArmsHud } from './arms-renderer.mjs';
import { sortieForcePresent } from './sorties/engine.mjs';
import { groundUnder, terrainAt, radiatorBounds, channelSurfaceAt, departureGateBounds, departureWindow } from './simulation.mjs';
import { drawProductionPart, productionLegPose } from './production-assets.mjs';
import { drawPaintedWalkerPart, isPaintedWalkerPartReady } from './painted-walkers.mjs';
import { drawLivingRouteSite, drawLivingRouteActors, drawLivingRouteLabels } from './thyr-renderer.mjs';
import { drawChemicalSite, drawChemicalLabels } from './chemical-renderer.mjs';
import { drawVoiceSite, drawVoiceActor, drawVoiceLabels } from './voice-renderer.mjs';
import { drawRelaySite, drawRelayActor, drawRelayLabels } from './relay-renderer.mjs';
import { drawFoundrySite, drawFoundryCarrier, drawFoundryInstrument } from './foundry-renderer.mjs';
import { drawTrialSky, drawTrialBack, drawTrialGround, drawTrialFront, drawTrialLabels, trialTilt, tiltAnchor } from './trial-renderer.mjs';
import { drawSortieBackdrop, drawSortieSite, drawSortieActors, drawSortieLabels, drawSortieInstrument, drawSortieMarkers, drawSortieForce, sortieForceName, sortieIndoors } from './sortie-renderer.mjs';
import { drawWorkshopSite, drawWorkshopActors, drawWorkshopLabels, drawWorkshopInstrument } from './workshop-renderer.mjs';
import { WALKERS } from './content.mjs';
import { drawPaintedHangarPart } from './painted-hangar.mjs';
import { drawFarGround, drawFarLife, drawFarProp, farEdge, farHorizon, farSoil } from './far-worlds.mjs';
import { drawPaintedWorld, worldPanoramaProjection } from './painted-worlds.mjs';
import { drawPaintedCombatEnemy, drawPaintedCombatCivilian, drawPaintedCombatConvoy, drawCombatWeapon, combatMotion } from './painted-combat.mjs';
import { ENEMY_WEAPON_RIGS, enemyWeaponPose } from './enemy-weapon-pose.mjs';
import { drawPaintedThyrFauna, thyrMotion } from './painted-thyr.mjs';
import { cerbereWeaponPose } from './cerbere-weapon-pose.mjs';
import { drawCerbere } from './painted-cerbere.mjs';
import { drawPaintedVesperPart, drawPaintedVesperWinch, drawPaintedVesperTurbine, drawPaintedVesperGroundStrip, vesperNetworkState } from './painted-vesper.mjs';
import { drawPaintedVesperTerrain, drawPaintedVesperDeck, drawPaintedVesperBrace, drawPaintedVesperSceneryPart, vesperGroundProp } from './painted-vesper-scenery.mjs';
import { drawPaintedTrainCar, trainCouplerPose } from './painted-transport.mjs';
import { careMotion, drawCareLights, drawCareStep, stepLift } from './care-motion.mjs';
import { dikeMotion, drawBasinSurface, drawPanelLoad, drawPipeFlow, drawShelterDoor, drawWorkGesture } from './dike-motion.mjs';
import { cablePoints, derailPose, drawRailEffects, railMotion, railStroke } from './rail-motion.mjs';
import { drawPaintedNacreBoat, drawPaintedNacreAmbulance, drawPaintedNacreEquipment } from './painted-nacre.mjs';
import { drawPaintedNacrePerson } from './painted-nacre-people.mjs';
import { drawPaintedNacreCivilian } from './painted-nacre-civilians.mjs';
import { drawPaintedNacreTerrain, drawPaintedNacreSceneryPart, nacreGroundProp } from './painted-nacre-scenery.mjs';
import { drawPaintedThyrTerrain, drawPaintedThyrSceneryPart, thyrGroundProp } from './painted-thyr-scenery.mjs';
import { drawLevelFar, drawLevelSet, drawLevelFront } from './level-design.mjs';
import { observeFeel, drawHitMark, drawBlows } from './combat-feel.mjs';
import { drawPaintedKharonTerrain, drawPaintedKharonSceneryPart, kharonGroundProp } from './painted-kharon-scenery.mjs';
import { drawPaintedParticle, drawPaintedSmokePuff } from './painted-particles.mjs';
import { drawPaintedProjectile } from './painted-projectiles.mjs';
import { drawPaintedImpactParticle } from './painted-particle-impacts.mjs';
import { drawPaintedFieldProp } from './painted-field-props.mjs';
import { drawPaintedVesperIndustryPart, drawPaintedVesperIndustryMaintenance } from './painted-vesper-industry.mjs';
import { drawPaintedMuzzleFlash, drawPaintedVentPuff } from './painted-walker-fx.mjs';
import { SceneAtmosphere } from './scene-atmosphere.mjs';
import { dressBeam, dressing, dressPlate, drawGroundCover } from './surface-dress.mjs';
import { drawAirTraces, drawGroundTraces, gunRecoil, muzzleFlash } from './combat-traces.mjs';
import { leaned, walkerMotion } from './walker-motion.mjs';
import { drawPaintedNacreSitePart, drawPaintedNacreSiteGate, drawPaintedNacreSiteGateControl,
  drawPaintedNacreSitePump, drawPaintedNacreSiteValve, drawPaintedNacreSiteLatch, drawPaintedNacreSiteWinch,
  drawPaintedNacreSiteDeck, drawPaintedNacreSiteDepartureRamp, nacreSiteDamageState } from './painted-nacre-sites.mjs';

const W = 1600, H = 900;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const hash = (n) => { const x = Math.sin(n * 127.13 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TAU = Math.PI * 2;

function poly(c, pts, fill, stroke, lw = 1) {
  c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function line(c, x1, y1, x2, y2, color, width = 1) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = color; c.lineWidth = width; c.stroke(); dressBeam(c, x1, y1, x2, y2, color, width);
}
function circle(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function label(c, text, x, y, size = 12, color = '#d5d1bc', align = 'left') {
  c.font = `500 ${size}px "IBM Plex Mono", "Courier New", monospace`; c.textAlign = align; c.fillStyle = color; c.fillText(text, x, y);
}
function glow(c, x, y, radius, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, color); g.addColorStop(1, 'transparent');
  c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function plate(c, pts, top = '#81847a', bottom = '#363e3d') {
  const ys = pts.map(p => p[1]); const g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
  g.addColorStop(0, top); g.addColorStop(1, bottom); poly(c, pts, g, '#151e20', 2); dressPlate(c, pts);
  line(c, pts[0][0] + 1, pts[0][1] + 2, pts[1][0], pts[1][1] + 2, '#b4b4a0', 1);
}
function bolt(c, x, y, r = 2.4) {
  circle(c, x, y, r + 1, '#1b2628'); circle(c, x, y - 0.4, r, '#a5a591'); line(c, x - r / 2, y, x + r / 2, y, '#414d4b', 0.8);
}
function strut(c, ax, ay, bx, by, width, back = false) {
  const angle = Math.atan2(by - ay, bx - ax), len = Math.hypot(bx - ax, by - ay);
  c.save(); c.translate(ax, ay); c.rotate(angle);
  plate(c, [[0, -width / 2], [len - 7, -width / 2], [len, -width / 3], [len, width / 3], [len - 7, width / 2], [0, width / 2]], back ? '#576363' : '#8c8e7a', back ? '#283738' : '#3b4848');
  c.fillStyle = '#26383b'; c.fillRect(9, -width / 2 + 4, Math.max(5, len * 0.48), width - 8);
  line(c, 14, -width / 2 + 4, len * 0.66, -width / 2 + 4, back ? '#69716c' : '#c8bea0', 1.5);
  c.fillStyle = '#ba8d52'; c.fillRect(len * 0.45, -width / 2, 6, width);
  for (let k = 0; k < 3; k++) line(c, len * 0.65 + k * 6, -width / 3, len * 0.65 + k * 6, width / 3, '#202d2e', 2);
  bolt(c, 7, 0, 2); bolt(c, len - 8, 0, 2);
  c.restore();
}

// Keep production-assets independent from image loading and retain its exact
// SVG/Canvas geometry. Only the six explicitly identified playable rigs opt in.
function drawWalkerPart(c, options) {
  return drawPaintedWalkerPart(c, options) || drawProductionPart(c, options);
}

function ram(c, x1, y1, x2, y2, back) {
  const mx = mix(x1, x2, .56), my = mix(y1, y2, .56);
  line(c, x1, y1, x2, y2, back ? '#4d585a' : '#8f9891', 2.6);
  line(c, x1, y1, mx, my, '#12191c', 6.4); line(c, x1, y1 - .8, mx, my - .8, back ? '#2c3639' : '#46524f', 3.4);
}
function drawLeg(c, p, walker, f, back, motion) {
  const tilt = motion.foot(f), still = productionLegPose(p, walker, f);
  const pose = tilt || motion.lean ? productionLegPose(p, walker, f, { hip: leaned(p, motion.lean, still.hip), ankle: [f.x + Math.sin(tilt) * 8, f.y - Math.cos(tilt) * 8] }) : still, [hx, hy] = pose.hip, [kx, ky] = pose.knee;
  const thickness = walker.limb || (walker.legs === 2 ? 23 : 18), state = f.health < 45 ? 'damaged' : p.braced ? 'braced' : 'normal';
  // Painted plates already include their mechanical body. The old thick offset
  // underlays only support vector parts; keeping them behind the PNGs creates
  // detached dark bars and extends them below the true soles. Real hydraulic
  // links below remain attached to exactly the existing IK in both renderers.
  const canPaint = typeof c.drawImage === 'function';
  if (!canPaint || !isPaintedWalkerPartReady({ walkerId: walker.id, part: 'upper', state }))
    line(c, hx + 9, hy, kx + 10, ky, '#152123', thickness + 7);
  if (!canPaint || !isPaintedWalkerPartReady({ walkerId: walker.id, part: 'lower', state }))
    line(c, kx + 10, ky, f.x + 8, f.y - 6, '#152123', thickness + 5);
  for (const [part, start, end, height] of [['upper', pose.hip, pose.knee, thickness], ['lower', pose.knee, pose.ankle, thickness * .7]]) {
    drawWalkerPart(c, { walkerId: walker.id, part, x: start[0], y: start[1],
      width: Math.hypot(end[0] - start[0], end[1] - start[1]), height,
      rotation: Math.atan2(end[1] - start[1], end[0] - start[0]), back, state });
  }
  const ox = back ? -8 : 9;
  if (canPaint && isPaintedWalkerPartReady({ walkerId: walker.id, part: 'upper', state })) {
    // One ram per segment: a cased cylinder, then its polished rod, fixed on the limb and not beyond it.
    ram(c, mix(hx, kx, .14), mix(hy, ky, .14) + thickness * .55, mix(hx, kx, .86), mix(hy, ky, .86) + thickness * .3, back);
    ram(c, mix(kx, f.x, .16) + ox * .5, mix(ky, f.y, .16), mix(kx, f.x, .72) + ox * .3, mix(ky, f.y, .72), back);
  } else {
    line(c, hx + ox, hy + 12, mix(kx, f.x, .3) + ox, mix(ky, f.y, .3), '#101a1d', 8);
    line(c, hx + ox, hy + 12, kx + ox, ky + 9, back ? '#667377' : '#c6c9bd', 4);
    line(c, kx + ox, ky + 9, mix(kx, f.x, .3) + ox, mix(ky, f.y, .3), '#48595b', 6);
  }
  for (const [part, x, y, scale] of [['hip', hx, hy, 1.24], ['knee', kx, ky, 1.3]])
    drawWalkerPart(c, { walkerId: walker.id, part, x, y, width: thickness * scale, height: thickness * scale, back, state });
  drawWalkerPart(c, { walkerId: walker.id, part: 'foot', x: f.x, y: f.y, rotation: tilt, back, state });
}

/** The empty box drops under the breech, a full one comes up. It is drawn behind the gun, on the gun's own axis. */
function drawMagazine(c, p, { leaving, drop }) {
  const angle = p.aimAngle || 0;
  c.save(); c.translate(p.x + 9, p.y + 8); c.rotate(angle); if (Math.cos(angle) < 0) c.scale(1, -1);
  c.globalAlpha *= 1 - drop * .95; c.translate(12, 9 + drop * 30); if (leaving) c.rotate(drop * .35);
  plate(c, [[-9, 0], [9, 0], [8, 21], [-8, 21]], '#7d7f70', '#39423f'); line(c, -8, 6, 8, 6, '#ba8d52', 2.5); line(c, -7, 16, 7, 16, '#202d2e', 1.5);
  c.restore();
}

/** World labels fade where the walker stands in front of them: the hull is read before the name of what it hides. Returns the undo. */
function hushOver(c, p) {
  const { fillText, strokeText } = c, own = Object.hasOwn(c, 'fillText'), pad = 12;
  const quiet = draw => function (text, x, y, ...rest) {
    const width = c.measureText?.(text)?.width || 0, left = c.textAlign === 'center' ? x - width / 2 : c.textAlign === 'right' ? x - width : x;
    const over = Math.min(left + width, p.x + p.width / 2 + pad) - Math.max(left, p.x - p.width / 2 - pad);
    if (!(over > 0) || Math.abs(y - p.y) > p.height / 2 + pad) return draw.call(c, text, x, y, ...rest);
    const alpha = c.globalAlpha; c.globalAlpha = alpha * .12; draw.call(c, text, x, y, ...rest); c.globalAlpha = alpha;
  };
  c.fillText = quiet(fillText); c.strokeText = quiet(strokeText);
  return () => { if (own) { c.fillText = fillText; c.strokeText = strokeText; } else { delete c.fillText; delete c.strokeText; } };
}

export function drawWalker(c, p, walker, t, options = {}) {
  const motion = walkerMotion(p, walker, { elapsed: t, ground: options.ground, reducedMotion: options.reducedMotion || !options.traces, hangar: options.hangar });
  const recoil = (options.traces ? gunRecoil(p, walker, options) : 0) + motion.stroke, [hullX, hullY] = leaned(p, motion.lean, [p.x, p.y]);
  c.save();
  for (const f of p.feet.filter(f => f.side === 'back')) drawLeg(c, p, walker, f, true, motion);
  drawWalkerPart(c, { walkerId: walker.id, part: 'hull', x: hullX, y: hullY, rotation: motion.lean, width: p.width, height: p.height,
    facing: p.facing || 1, state: p.hull / p.maxHull < .45 ? 'damaged' : p.braced ? 'braced' : 'normal' });
  for (const f of p.feet.filter(f => f.side !== 'back')) drawLeg(c, p, walker, f, false, motion);
  if (motion.magazine) drawMagazine(c, p, motion.magazine);
  drawWalkerPart(c, { walkerId: walker.id, part: 'turret', x: p.x + 9 - Math.cos(p.aimAngle || 0) * recoil, y: p.y + 8 - Math.sin(p.aimAngle || 0) * recoil, rotation: p.aimAngle || 0 });
  if (walker.gun) drawMountedGun(c, p, walker, { x: p.x + 9 - Math.cos(p.aimAngle || 0) * recoil, y: p.y + 8 - Math.sin(p.aimAngle || 0) * recoil, time: t, still: options.reducedMotion });
  const lit = muzzleFlash(p, walker);
  if (lit > 0 && !options.hangar) {
    const barrel = walker.legs === 4 ? 105 : walker.legs === 6 ? 94 : 85;
    c.save(); c.translate(p.x + 9, p.y + 8); c.rotate(p.aimAngle || 0); if (options.softFlash) c.globalAlpha *= .35;
    glow(c, barrel + 15, 0, 42, '#ffd58766');
    if (!drawPaintedMuzzleFlash(c, { ...(walker.gun ? { fireCooldown: .1 + lit * .1, fireRate: .2 } : { fireCooldown: p.fireCooldown, fireRate: walker.fireRate }),
      muzzleX: barrel + 7, hangar: options.hangar, reducedMotion: options.reducedMotion }))
      poly(c, [[barrel + 7, -7], [barrel + 40, -3], [barrel + 25, 0], [barrel + 48, 4], [barrel + 8, 8]], '#ffe2a2');
    c.restore();
  }
  if (p.venting || p.heat > 70) {
    for (let i = 0; i < 5; i++) {
      const phase = (t * .8 + i * .23) % 1;
      c.globalAlpha = (1 - phase) * .18;
      const x = p.x - (p.facing || 1) * (p.width * .47 + phase * 20), y = p.y - 30 - phase * 85, radius = 9 + phase * 27;
      if (!drawPaintedVentPuff(c, { x, y, radius, phase })) circle(c, x, y, radius, '#d2d5c6');
    }
    c.globalAlpha = 1;
  }
  if (p.flash > 0) glow(c, p.x, p.y, p.width, '#ff8c5345');
  c.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.cameraX = 0;
    this.width = W; this.height = H; this.lastGame = null;
    this.panorama = new Image();
    this.panoramaReady = false; this.panorama.onload = () => { this.panoramaReady = true; };
    this.panorama.onerror = () => { this.panoramaReady = false; };
    this.panorama.src = new URL('../assets/art/vesper-panorama.png', import.meta.url).href;
  }

  worldPoint(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const x = (clientX - r.left) / r.width * this.width, y = (clientY - r.top) / r.height * this.height;
    return this.tilt ? this.fromScreen(x, y) : { x: x + this.cameraX, y };
  }

  /** The climb of CT21 is seen upright: these two are exact inverses of the transform used by enterWorld. */
  toScreen(x, y) {
    const v = this.tilt; if (!v) return [x - this.cameraX, y];
    const dx = x - v.x, dy = y - v.y, cos = Math.cos(v.angle), sin = Math.sin(v.angle); return [v.sx + dx * cos - dy * sin, v.sy + dx * sin + dy * cos];
  }
  fromScreen(x, y) {
    const v = this.tilt, dx = x - v.sx, dy = y - v.sy, cos = Math.cos(v.angle), sin = Math.sin(v.angle); return { x: v.x + dx * cos + dy * sin, y: v.y - dx * sin + dy * cos };
  }

  prepare(width, height) {
    this.width = width; this.height = height;
    // Never under seven tenths of a real pixel : signs in the scene have to stay readable.
    const screen = Math.min(2, window.devicePixelRatio || 1), dpr = Math.max(Math.min(.7, screen), screen * (this.resolution || 1));
    if (this.canvas.width !== Math.round(width * dpr) || this.canvas.height !== Math.round(height * dpr)) {
      this.canvas.width = Math.round(width * dpr); this.canvas.height = Math.round(height * dpr);
    }
    if (this.screen) { this.ctx = this.screen; this.screen = null; } // A lit frame was interrupted.
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.lineCap = 'round'; this.ctx.lineJoin = 'round';
  }

  render(s, options = {}) {
    this.prepare(W, H);
    this.combatReducedMotion = Boolean(options.reducedMotion); this.softFlash = Boolean(options.softFlash); this.routeTop = Boolean(options.routeTop);
    let c = this.ctx; dressing(options.graphics && options.graphics !== 'classic'); this.modern = Boolean(options.graphics && options.graphics !== 'classic');
    const targetCamera = clamp(s.player.x - W * 0.33 + ((s.walker.mast || 0) + lookAhead(s)) * s.player.facing, 0, s.mission.length - W + 100);
    const shot = options.shot; // A scene places the camera itself and leaves out the walker and the instruments.
    if (shot) { this.cameraX = shot.x; this.lastGame = null; }
    else if (this.lastGame !== s) { this.cameraX = targetCamera; this.lastGame = s; }
    else this.cameraX = mix(this.cameraX, targetCamera, options.reducedMotion ? 1 : 0.12);
    const t = options.reducedMotion ? 0 : s.elapsed;
    const view = this.cameraX, tilt = this.tilt = s.sortie ? trialTilt(s) : null;
    if (tilt) { [tilt.sx, tilt.sy] = tiltAnchor(tilt, view); this.cameraX = mix(view, 0, tilt.k); } // The horizon does not slide while the walker climbs.
    c.clearRect(0, 0, W, H);
    const air = options.graphics && options.graphics !== 'classic' ? (this.atmosphere ||= new SceneAtmosphere(this)) : null;
    air?.begin(s, options);
    this.drawBackground(s, t);
    air?.drawFar();
    if (tilt) drawTrialSky(c, tilt);
    // The game always passes a graphics setting; reception tools without one keep the historical framing.
    if (options.graphics && !tilt) { drawLevelFar(c, s, this.cameraX); if (!s.engagement?.nature) drawFarLife(c, s.planetId, { cameraX: this.cameraX, time: t, still: this.combatReducedMotion }); }
    air?.drawFarAir();
    const shake = options.shake !== false && !options.reducedMotion && s.cameraShake > 0.01;
    const enterWorld = () => {
      this.ctx.save();
      if (shake) this.ctx.translate(Math.sin(t * 127) * s.cameraShake * 6, Math.cos(t * 97) * s.cameraShake * 4);
      if (tilt) { this.ctx.translate(tilt.sx, tilt.sy); this.ctx.rotate(tilt.angle); this.ctx.translate(-tilt.x, -tilt.y); } else this.ctx.translate(-this.cameraX, 0);
    };
    if (tilt) this.cameraX = tilt.x - W / 2; // Visibility tests now centre on the walker.
    // With light enabled, solid matter is drawn on its own layer: its alpha is the occluder.
    if (air?.lit) { this.screen = c; c = this.ctx = air.sceneLayer(); }
    enterWorld();
    if (options.graphics) drawLevelSet(this.ctx, s, this.cameraX);
    if (s.sortie) { drawSortieBackdrop(this, s, t); drawTrialBack(this, s, t); }
    this.drawTerrain(s, t);
    if (s.sortie) drawTrialGround(this, s, t);
    if (options.graphics) drawGroundTraces(this.ctx, s, this.cameraX, W);
    if (s.campaign) this.drawCampaignLandmarks(s, t);
    if (s.channel) this.drawChannel(s, t);
    const dike = s.dike && options.graphics ? dikeMotion(s, options) : null;
    if (s.dike) this.drawDike(s, t, dike);
    if (s.ambulance) this.drawAmbulanceSite(s, t);
    if (s.departure) this.drawDepartureSite(s, t);
    if (s.livingRoute) drawLivingRouteSite(this, s, t);
    if (s.chemical) drawChemicalSite(this, s, t);
    if (s.voice) drawVoiceSite(this, s, t);
    if (s.relay) drawRelaySite(this, s, t);
    if (s.foundry) drawFoundrySite(this, s, t);
    if (s.workshop) drawWorkshopSite(this, s, t);
    if (s.sortie) drawSortieSite(this, s, t);
    if (s.engagement) { drawSoil(this, s, t); drawField(this, s); drawVehicleGround(this, s); drawEngagementSites(this, s, t); drawNature(this, s, t); drawEngagementRigs(this, s, t); drawEngagementPeople(this, s, t); }
    for (const r of s.relays) if (this.visible(r.x, 150)) this.drawRelay(r, s);
    if (!s.train && !s.industrial && !s.dike && !s.ambulance && !s.departure && !s.livingRoute && !s.chemical && !s.voice && !s.relay && !s.foundry && !s.workshop && !s.sortie && !s.engagement) this.drawEvidence(s, t);
    if (!shot) this.drawExtraction(s, t);
    for (const item of s.pickups) if (!item.collected && this.visible(item.x, 100)) this.drawSupply(item, t);
    const visibleEnemies = s.enemies.filter(e => !e.dead && this.visible(e.x, 200) && (!s.engagement || unitPresent(s, e)) && (e.id !== 'holt-observer' || s.network?.scrutinyTriggered) && (e.id !== 'private-hauler' || !s.industrial?.retreatEscaped) && (!e.id.startsWith('seizure-drone-') || s.ambulance?.raidTriggered) && (!e.id.startsWith('aval-control-drone-') || s.departure?.alert.triggered) && (!e.id.startsWith('thyr-sniper-') || s.livingRoute?.alert.triggered) && (!e.id.startsWith('chemical-private-') || s.chemical?.alert.ready) && (!e.id.startsWith('voice-private-') || s.voice?.alert.ready) && (!e.id.startsWith('foundry-private-') || s.foundry?.alert.ready) && (e.id !== 'workshop-security-1' || s.workshop?.alert.ready) && (!s.sortie || sortieForcePresent(s, e)));
    for (const e of visibleEnemies) if (s.engagement && e.mode !== undefined) drawAdversaryTell(this, s, e); else this.drawTelegraph(e, s, t);
    for (const civilian of s.civilians) if (civilian.alive && !civilian.safe && this.visible(civilian.x, 100)) this.drawHuman(civilian, t, true);
    if (s.convoy && this.visible(s.convoy.x, 200)) this.drawConvoy(s.convoy, t);
    if (s.train) this.drawTrain(s, t, options.graphics ? railMotion(s, options) : null, shot?.derail ?? null);
    for (const e of visibleEnemies) if (e.kind !== 'air' && e.id !== 'workshop-security-1') this.drawEnemy(e, s, t);
    if (!shot) this.drawShadow(s.player.x, s.player.groundY, s.walker.width * 0.75, 15);
    if (!shot) drawWalker(c, s.player, s.walker, t, { reducedMotion: this.combatReducedMotion, softFlash: this.softFlash, traces: Boolean(options.graphics), ground: x => groundUnder(s, x) });
    if (s.loadout && !shot) drawMountedArm(c, s.player, s.loadout.arm);
    if (options.graphics) drawAirTraces(this.ctx, s, { reducedMotion: this.combatReducedMotion });
    if (!shot) this.drawRadiator(s, t);
    if (s.dike) { this.drawDikeControls(s, t); if (dike) { drawPipeFlow(c, s, dike); if (this.visible(s.dike.panel.x, 300)) drawPanelLoad(c, s, dike); } this.drawDikePeople(s, t, dike); }
    if (s.ambulance) { const care = options.graphics ? careMotion(s, options) : null; this.drawAmbulanceVehicle(s, t, care); if (care) { drawCareStep(c, s, care); drawCareLights(c, s, care); } this.drawAmbulancePeople(s, t, care); }
    if (s.departure) { this.drawDepartureBoats(s, t); this.drawDeparturePeople(s, t); }
    if (s.livingRoute) drawLivingRouteActors(this, s, t);
    if (s.voice) drawVoiceActor(this, s);
    if (s.relay) drawRelayActor(this, s, t);
    if (s.foundry) drawFoundryCarrier(this, s, t);
    if (s.workshop) drawWorkshopActors(this, s, t);
    if (s.sortie) drawSortieActors(this, s, t);
    for (const e of visibleEnemies) if (e.kind === 'air') this.drawEnemy(e, s, t);
    if (s.loadout) drawArmsWorld(this, s, t);
    this.drawShots(s);
    this.drawParticles(s);
    if (s.loadout) drawArmsSmoke(this, s, t);
    if (s.sortie) drawTrialFront(this, s, t);
    if (s.engagement) { drawSoilFront(this, s); drawFieldFront(this, s); drawNatureFront(this, s, t); drawEngagementFront(this, s, t); }
    if (!tilt && s.missionId !== 'CT19') this.drawForeground(s, t); // No fern grows under an arch.
    if (air) {
      c.restore();
      if (this.screen) { c = this.ctx = this.screen; this.screen = null; }
      air.composite(); enterWorld();
    }
    if (options.graphics && !tilt) { c.save(); c.translate(this.cameraX, 0); drawLevelFront(c, s, this.cameraX); c.restore(); }
    if (shot) { c.restore(); this.cameraX = view; this.drawAtmosphere(s, t); return; }
    const speak = options.graphics && !tilt ? hushOver(c, s.player) : null;
    if (s.train) this.drawTrainLabels(s);
    if (s.network) this.drawNetworkLabels(s);
    if (s.industrial) this.drawIndustrialLabels(s);
    if (s.channel) this.drawChannelLabels(s);
    if (s.dike) this.drawDikeLabels(s);
    if (s.ambulance) this.drawAmbulanceLabels(s);
    if (s.departure) this.drawDepartureLabels(s);
    if (s.livingRoute) drawLivingRouteLabels(this, s);
    if (s.chemical) drawChemicalLabels(this, s);
    if (s.voice) drawVoiceLabels(this, s);
    if (s.relay) drawRelayLabels(this, s);
    if (s.workshop) drawWorkshopLabels(this, s);
    if (s.engagement) { drawSoilLabels(this, s); drawFieldLabels(this, s); drawEngagementLabels(this, s); drawNatureLabels(this, s); }
    if (s.sortie && !tilt) { drawSortieLabels(this, s); drawTrialLabels(this, s); }
    speak?.();
    c.restore();
    if (tilt) drawTrialLabels(this, s, (x, y) => this.toScreen(x, y));
    this.cameraX = view;
    this.drawAtmosphere(s, t);
    const feel = options.graphics ? observeFeel(s) : null; if (feel) drawBlows(this.ctx, feel.blows, W, H, this.softFlash);
    this.drawMarkers(s);
    if (s.loadout && !tilt) drawArmsHud(this, s, W);
    if (s.engagement) drawEngagementHud(this, s);
    if (s.channel && options.tideInstrument !== false) this.drawChannelTide(s);
    if (s.departure && options.departureInstrument !== false) this.drawDepartureInstrument(s);
    if (s.foundry && options.foundryInstrument !== false) drawFoundryInstrument(this, s);
    if (s.workshop && options.workshopInstrument !== false) drawWorkshopInstrument(this, s);
    if (s.sortie && options.sortieInstrument !== false) drawSortieInstrument(this, s);
    if (options.pointer?.visible) this.drawReticle(options.pointer, s, feel);
    if (s.interaction && options.interactionPrompt !== false) this.drawInteraction(s);
  }

  drawDepartureSite(s, t) {
    const c = this.ctx, d = s.departure, settings = s.mission.departure;
    const from = Math.max(this.cameraX - 40, settings.intakeX - 65), to = Math.min(this.cameraX + W + 40, settings.refugeX + 180);
    if (to > from) {
      // The quay is a walkable bank. Water is below that contact plane; its
      // instrument and marked levels come from the simulated basin and tide.
      const water = c.createLinearGradient(0, 678, 0, 795);
      water.addColorStop(0, '#7aa994b3'); water.addColorStop(.22, '#356c70d9'); water.addColorStop(1, '#193e4a');
      c.fillStyle = water; c.fillRect(from, 680, to - from, 112);
      for (let row = 0; row < 7; row++) for (let x = Math.floor(from / 78) * 78; x < to; x += 78) {
        const drift = Math.sin(t * (1 + d.current) + row + x * .01) * 12;
        line(c, x + drift, 690 + row * 12, x + 29 + drift, 690 + row * 12, row < 2 ? '#b6d1aa50' : '#6eaba535', 1.5);
      }
      for (let x = Math.floor(from / 72) * 72; x < to; x += 72) {
        const y = terrainAt(x, s.planetId);
        c.fillStyle = '#354e4c'; c.fillRect(x - 2, y + 4, 5, 49);
        line(c, x - 4, y + 3, x + 65, terrainAt(x + 65, s.planetId) + 3, '#a8b594', 6);
        line(c, x - 4, y, x + 65, terrainAt(x + 65, s.planetId), '#d1c9a0', 1.5);
      }
    }
    for (const gate of d.locks) if (this.visible(gate.x, 380)) {
      const box = departureGateBounds(gate), mech = gate.mechanism;
      line(c, mech.x + 24, mech.y - 18, gate.x - 38, gate.y - 170, mech.destroyed ? '#7a6a55' : '#c3b683', 2);
      if (!drawPaintedNacreSiteGate(c, gate, { leafY: box.y })) drawProductionPart(c, { part: 'gate', x: gate.x, y: gate.y, width: gate.w, height: gate.h,
        state: gate.destroyed ? 'destroyed' : gate.hp < gate.maxHp * .5 ? 'damaged' : gate.working ? 'working' : 'normal', progress: gate.opening });
      if (!drawPaintedNacreSiteGateControl(c, mech, gate.progress)) drawProductionPart(c, { part: 'gate-mechanism', x: mech.x, y: mech.y, width: mech.w, height: mech.h,
        state: mech.destroyed ? 'destroyed' : gate.working ? 'working' : 'normal', progress: gate.progress });
      const color = gate.destroyed || mech.destroyed ? '#e1a178' : gate.working ? '#f0cf8d' : '#c4d5ae';
      circle(c, mech.x, mech.y - 34, 4, color, '#1b3c40', 1.5);
      c.fillStyle = '#183a40'; c.fillRect(mech.x - 28, mech.y + 35, 56, 4);
      c.fillStyle = color; c.fillRect(mech.x - 28, mech.y + 35, 56 * mech.hp / mech.maxHp, 4);
      if (gate.working || gate.scanning || gate.sealWorking) {
        const progress = gate.working ? gate.progress : gate.scanning ? gate.scanProgress : gate.sealProgress;
        c.fillStyle = '#19363a'; c.fillRect(mech.x - 32, mech.y - 44, 64, 4);
        c.fillStyle = '#e5c084'; c.fillRect(mech.x - 32, mech.y - 44, 64 * progress, 4);
      }
      const markerX = gate.x + 84, markerY = terrainAt(markerX, s.planetId) - 58;
      drawProductionPart(c, { part: 'tide-marker', x: markerX, y: markerY, width: 24, height: 110 });
      const localLevel = gate.kind === 'intake' ? d.basin : d.tide.level;
      line(c, markerX - 14, markerY + 50 - 92 * localLevel, markerX + 14, markerY + 50 - 92 * localLevel, '#c7e6c6', 3);
      if (gate.sealed || gate.sealWorking) {
        const progress = gate.sealed ? 1 : gate.sealProgress;
        for (let row = 0; row < 4 * progress; row++) {
          const y = terrainAt(mech.x + 56, s.planetId) - 8 - row * 10;
          plate(c, [[mech.x + 33, y], [mech.x + 78, y - 3], [mech.x + 81, y + 6], [mech.x + 32, y + 8]], '#afb28b', '#5d7360');
        }
      }
      if (gate.flash > 0) glow(c, box.x, box.y, gate.w, '#ffb26b44');
    }
    for (const [index, origin] of d.origins.entries()) if (this.visible(origin.x, 140)) {
      const y = terrainAt(origin.x, s.planetId);
      if (!drawPaintedNacreSitePart(c, { part: index === 1 ? 'house-b' : 'house-a', x: origin.x, y, width: 108, height: 96 }))
        drawProductionPart(c, { part: index === 1 ? 'house-b' : 'house-a', x: origin.x, y: y - 48, width: 108, height: 96 });
      c.fillStyle = '#163940'; c.fillRect(origin.x - 30, y - 93, 60, 17);
      label(c, index === 0 ? 'CHENAL' : index === 1 ? 'DIGUE' : 'SOINS', origin.x, y - 81, 8, '#d1d0a6', 'center');
      circle(c, origin.x + 42, y - 70, 3, origin.resolved ? '#b2d8b4' : '#e1bb77');
    }
    for (const post of [d.quay, d.refugeRadio, d.registry]) if (this.visible(post.x, 140)) {
      drawProductionPart(c, { part: 'maintenance-post', x: post.x, y: post.y, width: post.w, height: post.h,
        state: post.destroyed ? 'destroyed' : post.hp < post.maxHp * .5 ? 'damaged' : 'normal' });
      if (post !== d.registry && !post.destroyed) {
        line(c, post.x + 14, post.y - post.h / 2 + 5, post.x + 14, post.y - post.h / 2 - 29, '#bbc4a0', 2);
        circle(c, post.x + 14, post.y - post.h / 2 - 29, 3, post.contacted ? '#bee4b7' : '#e2ba7d');
      }
      if (post.working) {
        c.fillStyle = '#12343a'; c.fillRect(post.x - 35, post.y - post.h / 2 - 12, 70, 5);
        c.fillStyle = '#c5d6b0'; c.fillRect(post.x - 35, post.y - post.h / 2 - 12, 70 * post.progress, 5);
      }
    }
    if (this.visible(settings.serviceX, 100)) {
      const y = terrainAt(settings.serviceX, s.planetId);
      line(c, settings.serviceX - 22, y, settings.serviceX - 22, y - 100, '#455f5d', 4);
      poly(c, [[settings.serviceX - 22, y - 97], [settings.serviceX + 16, y - 88], [settings.serviceX - 22, y - 79]], '#b6c49d', '#244d53', 1);
      c.fillStyle = '#24484d'; c.fillRect(settings.serviceX - 13, y - 41, 26, 35);
      circle(c, settings.serviceX, y - 28, 6, d.vann.contacted && d.mara.contacted ? '#bce1ae' : '#d4b57b');
    }
    for (const building of [d.serviceShelter, d.shelter, d.refuge]) if (this.visible(building.x, 230)) {
      const paintedRefuge = drawPaintedNacreSitePart(c, { part: 'refuge', x: building.x, y: building.y + building.h / 2, width: building.w, height: building.h });
      if (!paintedRefuge) drawProductionPart(c, { part: 'refuge', x: building.x, y: building.y, width: building.w, height: building.h,
        state: building === d.refuge ? d.refugeRadio.contacted ? 'receiving' : 'normal' : building.prepared ? 'receiving' : 'normal' });
      else circle(c, building.x, building.y - building.h / 2 + 11, 3,
        (building === d.refuge ? d.refugeRadio.contacted : building.prepared) ? '#c7ddb6' : '#637c70', '#25464b', 1);
      const color = building === d.refuge ? '#c7ddb6' : '#e2c792';
      label(c, building === d.refuge ? 'REFUGE EN AVAL' : building === d.serviceShelter ? 'RELAIS D’AMENÉE' : 'ACCUEIL D’AVAL', building.x, building.y - building.h / 2 - 10, 9, color, 'center');
    }
    for (const x of [...settings.boatXs, ...settings.refugeDockXs]) if (this.visible(x, 160)) {
      if (!drawPaintedNacreSitePart(c, { part: 'dock', x, y: terrainAt(x, s.planetId) + 16, width: 240, height: 88 }))
        drawProductionPart(c, { part: 'dock', x, y: terrainAt(x, s.planetId) + 16, width: 240, height: 88 });
    }
    for (const ramp of d.ramps) if (this.visible(ramp.x, 120)) {
      if (!drawPaintedNacreSiteDepartureRamp(c, ramp)) drawProductionPart(c, { part: 'ramp', x: ramp.x, y: ramp.y, width: ramp.w, height: ramp.h,
        state: ramp.destroyed ? 'destroyed' : ramp.prepared ? 'prepared' : ramp.working ? 'working' : 'normal', progress: ramp.progress });
      if (ramp.working) {
        c.fillStyle = '#193b40'; c.fillRect(ramp.x - 40, ramp.y - 26, 80, 4);
        c.fillStyle = '#cdd5a6'; c.fillRect(ramp.x - 40, ramp.y - 26, 80 * ramp.progress, 4);
      }
    }
  }

  drawDepartureBoats(s, t) {
    const c = this.ctx, d = s.departure;
    for (const boat of d.boats) if (this.visible(boat.x, 160)) {
      const state = boat.destroyed ? 'destroyed' : boat.arrived ? 'arrived' : boat.moving ? 'moving' : boat.phase === 'boarding' ? 'boarding' : 'waiting';
      if (boat.moving) for (let i = 0; i < 4; i++) line(c, boat.x - boat.w / 2 - 8 - i * 11,
        boat.y + 24 + Math.sin(t * 4 + i) * 2, boat.x - boat.w / 2 + 12 - i * 11, boat.y + 24, '#c8d9ad88', 2);
      if (!drawPaintedNacreBoat(c, boat, { atlas: boat.kind === 'municipal' ? 'veille-aval' : 'rive-courte' }))
        drawProductionPart(c, { part: boat.kind === 'municipal' ? 'boat-veille-aval' : 'barge-rive-courte',
          x: boat.x, y: boat.y, width: boat.w, height: boat.h, state });
      if (!boat.destroyed && boat.hp < boat.maxHp) {
        c.fillStyle = '#193b40'; c.fillRect(boat.x - 36, boat.y + 41, 72, 4);
        c.fillStyle = boat.hp < boat.maxHp * .4 ? '#dfad86' : '#adcfae'; c.fillRect(boat.x - 36, boat.y + 41, 72 * boat.hp / boat.maxHp, 4);
      }
      if (boat.flash > 0) glow(c, boat.x, boat.y, 90, '#ffb16955');
    }
  }

  drawDeparturePeople(s, t) {
    const c = this.ctx;
    // Keep observing physical displacement when reduced motion freezes the
    // decorative clock: people still turn, while their walk cycle stays idle.
    const motionTime = s.elapsed;
    const colors = { refugee: '#9dc7b8', resident: '#d1c19a', patient: '#d7e1c8', staff: '#bed9cb', crew: '#94b0c2', technician: '#d6bd83', mara: '#cadfb3', harbourmaster: '#9eafcf' };
    for (const person of s.departure.people) {
      if (!person.alive || person.safe || ['origin', 'offsite'].includes(person.phase) || !this.visible(person.x, 60)) continue;
      const color = colors[person.role], aboard = ['aboard', 'en-route'].includes(person.phase);
      if (aboard) {
        // Occupants are drawn once, at their simulated deck positions. Their
        // lower bodies remain behind the hull, instead of duplicating a queue.
        if (person.role === 'patient') line(c, person.x - 6, person.y - 5, person.x + 6, person.y - 5, color, 3);
        else circle(c, person.x, person.y - 7, 2.5, color, '#264a50', 1);
        continue;
      }
      const bottom = person.y + person.h / 2;
      if (person.role === 'patient') {
        this.drawShadow(person.x, bottom, 17, 3);
        if (!drawPaintedNacrePerson(c, person, { time: motionTime, reducedMotion: this.combatReducedMotion })) {
        line(c, person.x - 15, bottom - 6, person.x + 15, bottom - 6, '#a2b6ab', 3);
        circle(c, person.x - 10, bottom - 3, 2.5, '#173740'); circle(c, person.x + 10, bottom - 3, 2.5, '#173740');
        c.fillStyle = '#d8dbb7'; c.fillRect(person.x - 10, bottom - 17, 20, 10);
        circle(c, person.x + 9, bottom - 18, 3.6, '#d5bc98');
        line(c, person.x - 2, bottom - 16, person.x - 2, bottom - 9, '#639487', 2);
        }
      } else {
        const moving = ['joining', 'boarding', 'returning', 'landing'].includes(person.phase), pace = moving ? Math.sin(t * 8 + person.x * .13) * 3 : 0;
        this.drawShadow(person.x, bottom, 10, 3);
        if (!drawPaintedNacrePerson(c, person, { time: motionTime, reducedMotion: this.combatReducedMotion })
            && !drawPaintedNacreCivilian(c, person, { time: motionTime, reducedMotion: this.combatReducedMotion })) {
        line(c, person.x - 3, bottom - 13, person.x - 4 - pace, bottom - 1, '#1b3439', 3);
        line(c, person.x + 3, bottom - 13, person.x + 4 + pace, bottom - 1, '#29474a', 3);
        poly(c, [[person.x - 6, bottom - 26], [person.x + 6, bottom - 26], [person.x + 8, bottom - 11], [person.x - 7, bottom - 11]], color, '#294a4e', 1);
        circle(c, person.x, bottom - 30, 3.8, '#ccb896');
        if (person.role === 'technician') line(c, person.x - 6, bottom - 33, person.x + 6, bottom - 33, '#d8c88f', 3);
        if (['staff', 'mara'].includes(person.role)) { line(c, person.x - 3, bottom - 21, person.x + 3, bottom - 21, '#456d60', 1.5); line(c, person.x, bottom - 24, person.x, bottom - 18, '#456d60', 1.5); }
        if (person.role === 'crew') line(c, person.x - 5, bottom - 33, person.x + 4, bottom - 33, '#456b79', 3);
        }
      }
      if (person.phase === 'boarding' && person.boardingProgress > 0) {
        c.fillStyle = '#1c3b40'; c.fillRect(person.x - 9, person.y - person.h / 2 - 8, 18, 3);
        c.fillStyle = '#d8d9a9'; c.fillRect(person.x - 9, person.y - person.h / 2 - 8, 18 * person.boardingProgress, 3);
      }
    }
  }

  drawDepartureLabels(s) {
    const c = this.ctx, d = s.departure, f = s.campaign, entries = [];
    const joining = d.people.filter(p => p.alive && p.phase === 'joining' && p.role !== 'technician').length;
    const nearestGate = [...d.locks].sort((a, b) => Math.abs(a.controlX - s.player.x) - Math.abs(b.controlX - s.player.x))[0];
    if (Math.abs(nearestGate.controlX - s.player.x) < 660) {
      const gate = nearestGate, damaged = gate.destroyed || gate.mechanism.destroyed;
      entries.push({ title: gate.kind === 'intake' ? 'AMENÉE · RÈGLE L’APPORT AU BASSIN' : 'PASSAGE · OUVRE LA ROUTE DES BATEAUX',
        detail: gate.sealWorking ? `OBTURATION ${Math.round(gate.sealProgress * 100)} % · ANCRAGE REQUIS` : gate.scanning ? `INSPECTION ${Math.round(gate.scanProgress * 100)} %`
          : damaged ? `AVARIE · OUVERTURE CONSERVÉE ${Math.round(gate.opening * 100)} %` : gate.working ? `MANŒUVRE ${Math.round(gate.progress * 100)} % · ANCRAGE REQUIS` : `OUVERTURE ${Math.round(gate.opening * 100)} % · PRESSION ${Math.round(gate.pressure * 100)} %`,
        sub: gate.sealed ? 'Obturation posée · mécanisme toujours perdu' : `Fatigue ${Math.round(gate.fatigue)} % · ${gate.kind === 'intake' ? 'le niveau évolue progressivement' : 'une ouverture ne suffit pas à traverser'}`,
        color: damaged ? '#e2ac85' : '#c3d6b1' });
    }
    const origin = d.origins.find(origin => Math.abs(origin.x - s.player.x) < 260 && (!origin.resolved || origin.working));
    if (origin) entries.push({ title: origin.sourceMission === 'MI05' ? 'LES PASSAGERS DU CHENAL' : origin.sourceMission === 'MI06' ? 'LES PERSONNES DE L’ABRI DE LA DIGUE' : 'LES PERSONNES DE L’ACCUEIL SANITAIRE',
      detail: origin.working ? `INVITATION EN COURS ${Math.round(origin.progress * 100)} %` : `${origin.total} PERSONNES À CONTACTER · ÉCHANGE À EFFECTUER`,
      sub: 'Rejoindre le quai précède l’accord de destination', color: '#c8d9b9' });
    if (d.quay.working || !d.quay.resolved && Math.abs(s.player.x - d.quay.x) < 240) entries.push({ title: 'RESPONSABLE DU QUAI D’AVAL',
      detail: d.quay.working ? `CONSULTATION ${Math.round(d.quay.progress * 100)} % · CAPACITÉS À VÉRIFIER` : 'E · ÉTABLIR LES PLACES ET LES SERVICES',
      sub: `${joining} personnes rejoignent le quai · aucune place encore attribuée`, color: '#d8cc9f' });
    if (d.refugeRadio.working || !d.refugeRadio.resolved && Math.abs(s.player.x - d.refugeRadio.x) < 240) entries.unshift({ title: 'LIAISON DU REFUGE EN AVAL',
      detail: d.refugeRadio.working ? `ÉCHANGE ${Math.round(d.refugeRadio.progress * 100)} % · ACCUEIL À CONFIRMER` : 'E · DEMANDER LA CAPACITÉ RÉELLE DU REFUGE',
      sub: d.refugeRadio.destroyed ? 'Radio perdue · aucune place distante confirmée' : 'Le contact doit être accompli avant de promettre une place', color: '#c5d5b5' });
    const visibleBoats = d.boats.filter(boat => this.visible(boat.x, 60));
    for (const boat of visibleBoats) {
      const members = d.people.filter(person => person.boatId === boat.id && person.alive), aboard = members.filter(person => ['aboard', 'en-route'].includes(person.phase)).length;
      const patients = members.filter(person => person.role === 'patient').length, landing = members.filter(person => person.phase === 'landing').length;
      const arrived = members.filter(person => person.phase === 'arrived').length, lost = d.people.filter(person => person.boatId === boat.id && !person.alive).length;
      const phase = boat.destroyed ? 'COQUE PERDUE · AUCUNE CAPACITÉ' : boat.arrived ? 'ACCOSTAGE ACQUIS · DÉBARQUEMENT VERS LA PORTE'
        : boat.returning ? 'RETOUR MATÉRIEL AU QUAI' : boat.returned ? 'RETOUR AU QUAI ACQUIS' : boat.departed ? 'DÉPART ACQUIS · REFUGE ENCORE À REJOINDRE'
          : boat.moving ? 'TRAJET DANS LE BASSIN' : boat.departureOrdered ? `ATTENTE · ${departureWindow(s, boat) ? 'FENÊTRE PRATICABLE' : 'COURANT OU PASSAGE À ATTENDRE'}` : boat.available ? 'ÉQUIPAGE AYANT ACCEPTÉ CE VOYAGE' : 'SERVICE À CONFIRMER AU QUAI';
      entries.push({ title: `${boat.name.toUpperCase()} · ${boat.seatCapacity} SIÈGES / ${boat.stretcherCapacity} BRANCARDS / ${boat.crewCapacity} ÉQUIPIER${boat.crewCapacity > 1 ? 'S' : ''}`, detail: phase,
        sub: boat.destroyed ? `${lost} occupants perdus · les places de l’épave sont retirées`
          : boat.arrived ? `${landing} débarquent · ${arrived} accueillis · ${patients} brancards`
            : `${aboard} à bord / ${members.length} attendus · ${patients} brancards réservés`, color: boat.destroyed ? '#e0a887' : '#badbc6' });
    }
    const receiving = Math.abs(s.player.x - d.refuge.x) < 420 ? d.refuge : Math.abs(s.player.x - d.shelter.x) < 330 ? d.shelter : null;
    if (receiving) entries.unshift({ title: receiving === d.refuge ? 'PORTE DU REFUGE EN AVAL' : 'ACCUEIL LOCAL D’AVAL',
      detail: receiving === d.refuge ? `${f.peopleArrived} PERSONNES ACCUEILLIES · ARRIVÉES INDIVIDUELLES`
        : d.shelter.working ? `PRÉPARATION ${Math.round(d.shelter.progress * 100)} %` : `${f.peopleLocal} PERSONNES À L’ABRI · ${d.shelter.prepared ? 'ACCUEIL OUVERT' : 'ACCUEIL À PRÉPARER'}`,
      sub: receiving === d.refuge ? `${d.people.filter(p => p.phase === 'landing').length} débarquent encore · ${f.patientsArrived} patients accueillis`
        : `${f.patientsLocal} patients accueillis · rester à Aval ne signifie pas être perdu`, color: '#cad7b1' });
    if (Math.abs(s.player.x - d.registry.x) < 360) entries.push({ title: f.reportTransmitted ? 'BILAN TRANSMIS À HOLT' : 'REGISTRE DE RELOGEMENT',
      detail: d.report.working ? `TRANSMISSION ${Math.round(d.report.progress * 100)} %` : d.registry.working ? `EXAMEN ${Math.round(d.registry.progress * 100)} %` : d.registry.copied ? 'PAGES COPIÉES · OBLIGATION DE TRAVAIL CONSTATÉE' : d.registry.destroyed ? 'RUINES · PAGES NON RECONSTITUÉES' : 'E · OUVRIR ET COPIER LES PAGES',
      sub: `${f.peopleArrived} au refuge · ${f.peopleLocal} à Aval · ${f.peopleLost} perdus`, color: '#ddd1a4' });
    if (d.boarding.working) entries.unshift({ title: d.boarding.recallOrdered ? 'ACCORD DE REPLI LOCAL' : 'ACCORDS DE DESTINATION AU QUAI',
      detail: `ÉCHANGE ${Math.round(d.boarding.progress * 100)} % · PLACES NON ENCORE ACQUISES`, sub: 'L’embarquement et l’arrivée restent des étapes physiques', color: '#e2cc98' });
    if (d.alert.announced && !d.alert.triggered) entries.unshift({ title: 'CONTRÔLE D’AVAL ANNONCÉ',
      detail: `DEUX DRONES DANS ${Math.ceil(s.mission.departure.alertDelay - d.alert.elapsed)} s`, sub: 'Protéger les personnes encore exposées', color: '#e5b187' });
    if (!entries.length && s.player.x > 2500) entries.push({ title: f.boardingOrdered ? 'SUIVI DES PERSONNES D’AVAL' : 'PRÉPARER CHAQUE ACCUEIL',
      detail: `${joining} REJOIGNENT LE QUAI · ${f.peopleAtQuay} PRÉSENTES · ${f.peopleAboard} À BORD`,
      sub: `${f.peopleArrived} au refuge · ${f.peopleLocal} à Aval · ${f.peopleLost} perdus`, color: '#c2d7b6' });
    // The central sky is reserved for scene cards. Left objectives/instruments,
    // right radio and lower gauges keep the same free areas as MI07.
    const shown = entries.slice(0, 3), height = shown.length * 75 - 8, top = clamp(350 - height / 2, 200, 500 - height);
    for (const [index, entry] of shown.entries()) {
      const width = 414, x = this.cameraX + clamp(W * .55, W * .35 + width / 2, W * .74 - width / 2), y = top + index * 75;
      c.fillStyle = '#12333aee'; c.fillRect(x - width / 2, y, width, 67); line(c, x - width / 2, y, x + width / 2, y, entry.color, 1.5);
      label(c, entry.title, x, y + 18, 10, entry.color, 'center'); label(c, entry.detail, x, y + 37, 9, '#d9dec3', 'center'); label(c, entry.sub, x, y + 55, 9, '#abc9b8', 'center');
    }
  }

  drawDepartureInstrument(s) {
    const c = this.ctx, d = s.departure, f = s.campaign, x = 1196, y = 698, width = 360;
    const joining = d.people.filter(p => p.alive && p.phase === 'joining').length, uninvited = d.people.filter(p => p.alive && p.phase === 'origin').length;
    c.fillStyle = '#102f39ed'; c.fillRect(x, y, width, 162); line(c, x, y, x + width, y, '#97c2b1', 2);
    label(c, 'AVAL · PRESSION, COURANT ET PERSONNES', x + 14, y + 21, 11, '#d4d9ae');
    label(c, `BASSIN ${Math.round(d.basin * 100)} % · COURANT ${Math.round(d.current * 100)} %`, x + 14, y + 41, 10, '#bcd9c4');
    label(c, d.tide.slack ? `RENVERSE · ${Math.ceil(d.tide.remaining)} s restantes` : `PROCHAINE RENVERSE · ${Math.ceil(d.tide.nextSlack)} s`, x + 14, y + 59, 10, '#e0c38c');
    label(c, `Amenée ${Math.round(d.locks[0].opening * 100)} % · Passage ${Math.round(d.locks[1].opening * 100)} %`, x + 14, y + 78, 10, '#c4d4b4');
    label(c, `${joining} rejoignent le quai · ${uninvited} à contacter`, x + 14, y + 96, 10, '#bbcdb0');
    label(c, `${f.peopleAtQuay} au quai · ${f.peopleAboard} à bord · ${f.peopleEnRoute} vers refuge`, x + 14, y + 114, 10, '#d2d8ba');
    label(c, `${f.peopleArrived} refuge · ${f.peopleLocal} Aval · ${f.peopleLost} perdus`, x + 14, y + 132, 10, '#b7d8ba');
    label(c, `${f.patientsTotal} PATIENTS · ${f.patientsTotal - f.patientsArrived - f.patientsLocal - f.patientsLost} à accueillir · ${f.patientsLost} perdus`, x + 14, y + 150, 9, '#afc6b2');
  }

  drawAmbulanceSite(s, t) {
    const c = this.ctx, a = s.ambulance, facts = s.campaign, settings = s.mission.ambulance;
    const mint = '#b3dbc9', ochre = '#e8c58d';
    const ground = terrainAt(settings.stopX, s.planetId);
    if (this.visible(settings.stopX, 400)) {
      for (const side of [-1, 1]) {
        const x = settings.stopX + side * 190;
        line(c, x, ground, x, ground - 235, '#34565a', 12);
        line(c, x - 2, ground - 235, x - 2, ground - 5, '#6c8c80', 2);
      }
      line(c, settings.stopX - 190, ground - 235, settings.stopX + 190, ground - 235, '#637f75', 12);
      label(c, 'PORTIQUE DES SALINES', settings.stopX, ground - 247, 11, '#bed1bd', 'center');
      for (let x = settings.stopX - 158; x <= settings.stopX + 160; x += 36) line(c, x - 7, terrainAt(x, s.planetId) + 7, x + 7, terrainAt(x, s.planetId) + 1, facts.stopCleared ? mint : ochre, 4);
      label(c, facts.stopCleared ? 'AIRE D’ARRÊT DÉGAGÉE' : 'AIRE À DÉGAGER', settings.stopX, ground + 31, 9, facts.stopCleared ? mint : ochre, 'center');
    }
    for (const b of a.barriers) if (this.visible(b.x, 100)) {
      const y = b.y + b.h / 2;
      if (b.cleared) {
        line(c, b.x - 38, y + 14, b.x + 38, y + 14, b.destroyed ? '#6d796c' : '#b9b58d', 8);
        if (b.destroyed) for (let i = 0; i < 4; i++) line(c, b.x - 31 + i * 20, y + 11, b.x - 25 + i * 20, y + 19, '#607a70', 5);
      } else {
        plate(c, [[b.x - b.w / 2, y], [b.x - b.w / 2, y - b.h], [b.x + b.w / 2, y - b.h], [b.x + b.w / 2, y]], '#9b9c80', '#344f50');
        for (let x = b.x - 30; x < b.x + 30; x += 20) line(c, x - 6, y - 6, x + 12, y - b.h + 6, '#c7b477', 8);
        if (b.working) { c.fillStyle = mint; c.fillRect(b.x - 37, y - b.h - 9, 74 * b.progress, 4); }
        label(c, b.working ? `DÉGAGEMENT ${Math.round(b.progress * 100)} %` : 'E · DÉGAGER', b.x, y - b.h - 18, 8, ochre, 'center');
      }
    }
    const callX = settings.callX, cy = terrainAt(callX, s.planetId);
    if (this.visible(callX, 100)) {
      plate(c, [[callX - 24, cy], [callX - 24, cy - 65], [callX + 24, cy - 65], [callX + 24, cy]], '#8fa48b', '#29494b');
      line(c, callX + 9, cy - 62, callX + 9, cy - 106, '#a2b9a4', 3);
      circle(c, callX, cy - 42, 11, a.vehicle.called ? '#a5d6bc' : '#d9bd84');
      label(c, a.vehicle.called ? 'APPEL TRANSMIS' : 'E · APPEL DU TRANSPORT', callX, cy - 119, 9, mint, 'center');
    }
    const ex = s.evidence.x, ey = terrainAt(ex, s.planetId);
    if (this.visible(ex, 130)) {
      plate(c, [[ex - 35, ey], [ex - 35, ey - 84], [ex + 35, ey - 84], [ex + 35, ey]], '#8c9e85', '#2b4d4f');
      c.fillStyle = '#152e37'; c.fillRect(ex - 25, ey - 73, 50, 38);
      for (let i = 0; i < 5; i++) line(c, ex - 19, ey - 65 + i * 5, ex + 13 + i % 2 * 6, ey - 65 + i * 5, facts.manifestRead ? mint : ochre, 1);
      label(c, 'RELEVÉ LOCAL', ex, ey - 101, 9, mint, 'center');
      if (s.evidence.scanning) { c.fillStyle = mint; c.fillRect(ex - 30, ey - 92, 60 * s.evidence.scanProgress, 4); }
    }
    for (const radio of [a.mara, a.technical]) if (this.visible(radio.x, 100)) {
      const isMara = radio === a.mara, y = terrainAt(radio.x, s.planetId);
      const available = isMara || radio.available;
      plate(c, [[radio.x - 20, y], [radio.x - 20, y - 47], [radio.x + 20, y - 47], [radio.x + 20, y]], available ? '#7e9d88' : '#566f65', '#29474a');
      line(c, radio.x + 9, y - 46, radio.x + 9, y - 83, '#99b5a2', 2);
      circle(c, radio.x, y - 28, 8, radio.contacted ? mint : available ? ochre : '#3c5654');
      label(c, isMara ? 'MARA · RADIO' : available ? 'GÉNIE · RADIO' : 'GÉNIE ABSENT', radio.x + (isMara ? -20 : 18), y - (isMara ? 101 : 124), 8, available ? mint : '#839b8b', 'center');
      if (radio.working) { c.fillStyle = mint; c.fillRect(radio.x - 20, y - 58, 40 * radio.progress, 4); }
    }
    const ramp = a.ramp;
    if (this.visible(ramp.x, 230)) {
      const left = ramp.x - ramp.w / 2, right = ramp.x + ramp.w / 2;
      c.fillStyle = '#24474d'; c.fillRect(left, ramp.y + 2, ramp.w, ramp.h);
      if (ramp.prepared) {
        for (let x = left; x < right; x += 20) {
          if (!drawPaintedNacreSiteDeck(c, x, terrainAt(x, s.planetId), x + 18, terrainAt(x + 18, s.planetId))) {
          line(c, x, terrainAt(x, s.planetId), x + 18, terrainAt(x + 18, s.planetId), '#afc7a7', 8);
          line(c, x + 2, terrainAt(x, s.planetId) + 6, x + 16, terrainAt(x, s.planetId) + 6, '#5b7e71', 2);
          }
        }
      } else {
        if (!drawPaintedNacreSitePart(c, { part: 'ramp-folded', x: ramp.x, y: ramp.y - 2 }))
          plate(c, [[ramp.x - 43, ramp.y - 2], [ramp.x - 43, ramp.y - 34], [ramp.x + 43, ramp.y - 34], [ramp.x + 43, ramp.y - 2]], '#9ea78b', '#3a5b59');
        for (let x = left; x <= right; x += 35) line(c, x - 7, ramp.y + 3, x + 7, ramp.y + 3, ochre, 3);
      }
      label(c, `RAMPE ${facts.route === 'main' ? 'PRINCIPALE' : 'SECONDAIRE'}`, ramp.x, ramp.y + 49, 10, ramp.prepared ? mint : ochre, 'center');
      if (ramp.prepared) label(c, facts.route === 'main' ? 'DÉPLOYÉE · PANNEAU VERROUILLÉ' : 'DÉPLOYÉE · DÉTOUR SÉCURISÉ', ramp.x, ramp.y + 66, 9, mint, 'center');
    }
    for (const reception of a.receptions) if (this.visible(reception.x, 300)) {
      const x = reception.x, y = reception.y + reception.h / 2, half = reception.w / 2;
      const selected = facts.destination === reception.kind, color = reception.kind === 'clinic' ? mint : '#d3bd94';
      c.save(); c.globalAlpha = facts.destination === 'unselected' || selected ? 1 : .5;
      const paintedReception = drawPaintedNacreSitePart(c, { part: reception.kind, x, y, width: reception.w, height: reception.h });
      if (!paintedReception) {
      plate(c, [[x - half, y], [x - half, y - reception.h], [x + half, y - reception.h], [x + half, y]], '#8ea38d', '#30575a');
      plate(c, [[x - half - 10, y - reception.h], [x - half + 4, y - reception.h - 17], [x + half - 4, y - reception.h - 17], [x + half + 10, y - reception.h]], '#a3b29a', '#486d67');
      c.fillStyle = '#163039'; c.fillRect(x - 29, y - 85, 58, 85);
      c.fillStyle = color; c.fillRect(x - 4, y - 127, 8, 25); c.fillRect(x - 13, y - 118, 26, 8);
      }
      line(c, x - 29, y - 85, x + 29, y - 85, reception.ready ? color : '#728e7c', 4);
      const title = reception.kind === 'imperial' ? 'POSTE MÉDICAL IMPÉRIAL' : facts.context.homesUninhabitable > 0 ? 'PONTON MÉDICAL DE REPLI' : 'ACCUEIL CIVIL DU QUAI';
      label(c, title, x, y - reception.h - 32, 11, color, 'center');
      label(c, selected ? reception.ready ? `${facts.patientsArrived} / 4 PATIENTS ARRIVÉS` : reception.working ? `PRÉPARATION ${Math.round(reception.progress * 100)} %` : 'E · PRÉPARER L’ACCUEIL' : 'DESTINATION NON RETENUE', x, y - reception.h - 49, 9, color, 'center');
      const bayX = x - 180;
      for (let sx = bayX - 80; sx < bayX + 80; sx += 30) line(c, sx - 7, terrainAt(sx, s.planetId) + 9, sx + 7, terrainAt(sx, s.planetId) + 2, color, 3);
      label(c, 'QUAI · PUIS TRANSFERT À LA PORTE', bayX, terrainAt(bayX, s.planetId) + 31, 8, color, 'center');
      c.restore();
    }
  }

  drawAmbulanceVehicle(s, t, care = null) {
    const c = this.ctx, a = s.ambulance, v = a.vehicle, x = v.x, y = v.y;
    if (!this.visible(x, 240)) return;
    this.drawShadow(x, terrainAt(x, s.planetId), 112, 11);
    const paintedAmbulance = drawPaintedNacreAmbulance(c, v, { groundY: terrainAt(x, s.planetId), reducedMotion: this.combatReducedMotion, dip: care?.dip });
    if (!paintedAmbulance) {
    if (v.destroyed) {
      poly(c, [[x - 90, y + 54], [x - 84, y - 5], [x - 55, y + 8], [x - 23, y - 20], [x + 12, y + 15], [x + 48, y - 12], [x + 84, y + 10], [x + 89, y + 54]], '#485d58', '#9f9c7d', 3);
      line(c, x - 72, y + 30, x + 75, y + 47, '#7b8070', 8);
    } else {
      for (const side of [-1, 1]) {
        circle(c, x + side * 58, terrainAt(x, s.planetId) - 11, 12, '#172b32', '#889a85', 3);
        circle(c, x + side * 58, terrainAt(x, s.planetId) - 11, 5, '#c1b98f');
      }
      plate(c, [[x - v.w / 2, y + v.h / 2], [x - v.w / 2, y - v.h / 2 + 13], [x - 70, y - v.h / 2], [x + 56, y - v.h / 2], [x + v.w / 2, y - 14], [x + v.w / 2, y + v.h / 2]], '#c0c5a7', '#547b72');
      c.fillStyle = '#203d47'; c.fillRect(x - 72, y - 27, 40, 26);
      poly(c, [[x + 46, y - 27], [x + 57, y - 27], [x + 76, y - 11], [x + 76, y - 1], [x + 46, y - 1]], '#6c9e9b', '#203b43', 2);
      line(c, x - 77, y + 21, x + 76, y + 21, '#b9dbbb', 7);
      c.fillStyle = '#bde3c3'; c.fillRect(x - 2, y - 22, 8, 27); c.fillRect(x - 11, y - 13, 26, 8);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = a.patients[i].alive ? a.patients[i].phase === 'aboard' ? '#e4d0a2' : '#6d9584' : '#526a62';
        c.fillRect(x - 65 + i * 10, y - 19, 6, 12);
      }
      label(c, 'QUAI · SOINS', x + 3, y + 34, 8, '#183b42', 'center');
      if (v.hp < v.maxHp * .7) { line(c, x + 21, y - 26, x + 5, y + 18, '#314b4a', 3); line(c, x - 70, y - 4, x - 48, y + 14, '#314b4a', 3); }
      if (v.flash) { c.fillStyle = '#ffe2b85c'; c.fillRect(x - v.w / 2, y - v.h / 2, v.w, v.h); }
      c.fillStyle = '#193740'; c.fillRect(x - 70, y - 50, 140, 4);
      c.fillStyle = v.hp > v.maxHp * .4 ? '#a2d6b8' : '#dba077'; c.fillRect(x - 70, y - 50, 140 * v.hp / v.maxHp, 4);
    }
    } else if (!v.destroyed) {
      // Existing four patient indicators remain factual overlays, never painted occupants.
      for (let i = 0; i < 4; i++) {
        c.fillStyle = a.patients[i].alive ? a.patients[i].phase === 'aboard' ? '#e4d0a2' : '#6d9584' : '#526a62';
        c.fillRect(x - 60 + i * 10, y - 9, 5, 8);
      }
      label(c, 'QUAI · SOINS', x + 3, y + 34, 8, '#183b42', 'center');
      if (v.flash) { c.fillStyle = '#ffe2b85c'; c.fillRect(x - v.w / 2, y - v.h / 2, v.w, v.h); }
      c.fillStyle = '#193740'; c.fillRect(x - 70, y - 50, 140, 4);
      c.fillStyle = v.hp > v.maxHp * .4 ? '#a2d6b8' : '#dba077'; c.fillRect(x - 70, y - 50, 140 * v.hp / v.maxHp, 4);
    }
    const cargo = a.cargo;
    if (paintedAmbulance) {
      // Roof cradle connects the independently simulated case to the vehicle,
      // including the retained mount after the roof/case has been damaged.
      for (const side of [-1, 1]) {
        const mountX = cargo.x + side * cargo.w * .36, topY = cargo.y + cargo.h / 2;
        line(c, mountX, topY, mountX, v.y - (v.destroyed ? 10 : 27), '#2c4749', 3);
        line(c, mountX - .7, topY, mountX - .7, v.y - (v.destroyed ? 10 : 27), '#9cac91', 1);
      }
      line(c, cargo.x - cargo.w * .4, cargo.y + cargo.h / 2, cargo.x + cargo.w * .4, cargo.y + cargo.h / 2, '#9eae94', 2);
    }
    const paintedCargo = drawPaintedNacreEquipment(c, 'case', cargo);
    if (!cargo.destroyed) {
      if (!paintedCargo) {
      plate(c, [[cargo.x - cargo.w / 2, cargo.y + cargo.h / 2], [cargo.x - cargo.w / 2, cargo.y - cargo.h / 2], [cargo.x + cargo.w / 2, cargo.y - cargo.h / 2], [cargo.x + cargo.w / 2, cargo.y + cargo.h / 2]], '#a5b89b', '#355e5c');
      line(c, cargo.x - 25, cargo.y - 12, cargo.x - 25, cargo.y + 12, '#d6d1a5', 4);
      line(c, cargo.x + 25, cargo.y - 12, cargo.x + 25, cargo.y + 12, '#d6d1a5', 4);
      }
      label(c, cargo.verified ? 'SOINS' : '?', cargo.x, cargo.y + 4, 9, '#dfe5bf', 'center');
      if (cargo.scanning) { c.fillStyle = '#b1d8b5'; c.fillRect(cargo.x - 37, cargo.y - 22, 74 * cargo.scanProgress, 3); }
    } else if (!paintedCargo) {
      line(c, cargo.x - 29, cargo.y + 13, cargo.x + 24, cargo.y + 15, '#718778', 6);
      line(c, cargo.x - 14, cargo.y + 9, cargo.x + 3, cargo.y + 17, '#b0aa80', 4);
    }
    const beacon = a.beacon;
    if (!beacon.recovered) {
      line(c, v.x - 84, v.y + 13, beacon.x + 9, beacon.y - 6, '#aeb99e', 4);
      if (!drawPaintedNacreEquipment(c, 'beacon', beacon)) {
      plate(c, [[beacon.x - beacon.w / 2, beacon.y + beacon.h / 2], [beacon.x - beacon.w / 2, beacon.y - beacon.h / 2], [beacon.x + beacon.w / 2, beacon.y - beacon.h / 2], [beacon.x + beacon.w / 2, beacon.y + beacon.h / 2]], beacon.destroyed ? '#4d5a51' : '#b09a67', '#304849');
      if (!beacon.destroyed) {
        circle(c, beacon.x, beacon.y - 1, 4, '#ebc28b');
        line(c, beacon.x + 7, beacon.y - 9, beacon.x + 7, beacon.y - 18, '#c9ccae', 2);
      } else line(c, beacon.x - 7, beacon.y - 6, beacon.x + 7, beacon.y + 6, '#1c3439', 3);
      }
      if (beacon.working) { c.fillStyle = '#b9dbbe'; c.fillRect(beacon.x - 30, beacon.y + 16, 60 * beacon.progress, 3); }
    } else {
      line(c, v.x - 91, v.y + 18, v.x - 83, v.y + 18, '#d3dfbf', 3);
    }
    if (v.towing && !v.destroyed && !v.arrived) {
      line(c, x + (s.player.x > x ? 80 : -80), y + 22, s.player.x, s.player.y + s.player.height / 2, '#c6b780', 3);
      label(c, 'TREUIL', (x + s.player.x) / 2, y + 12, 8, '#d7c89e', 'center');
    }
  }

  drawAmbulancePeople(s, t, care = null) {
    const c = this.ctx, a = s.ambulance, onStep = (person, draw) => { const lift = care ? stepLift(person, a.vehicle) : 0; if (!lift) return draw(); c.save(); c.translate(0, -lift); const drawn = draw(); c.restore(); return drawn; };
    for (const person of a.staff) {
      if (!this.visible(person.x, 60) || person.safe || person.phase === 'aboard') continue;
      if (!person.alive) {
        if (!drawPaintedNacrePerson(c, person, { time: s.elapsed, allowLost: true }))
          line(c, person.x - 11, person.y + 14, person.x + 12, person.y + 14, '#9b9b81', 4);
        continue;
      }
      if (!onStep(person, () => drawPaintedNacrePerson(c, person, { time: s.elapsed, reducedMotion: this.combatReducedMotion,
        shadow: (...args) => this.drawShadow(...args) }))) this.drawHuman(person, t, true, null);
      const offset = person.role === 'driver' ? 0 : 14;
      label(c, person.role === 'driver' ? 'CONDUCTRICE' : 'SOIGNANT', person.x, person.y - person.h / 2 - 16 - offset, 8, '#c0dacc', 'center');
      if (person.hp < person.maxHp) { c.fillStyle = '#d0b18a'; c.fillRect(person.x - 13, person.y - person.h / 2 - 8, 26 * person.hp / person.maxHp, 3); }
    }
    for (const person of a.patients) {
      if (!this.visible(person.x, 50) || person.safe || person.phase === 'aboard') continue;
      const x = person.x, y = person.y;
      if (!person.alive) {
        if (!drawPaintedNacrePerson(c, person, { role: 'patient', time: s.elapsed, allowLost: true }))
          line(c, x - 13, y + 9, x + 13, y + 9, '#91947b', 5);
        continue;
      }
      if (onStep(person, () => drawPaintedNacrePerson(c, person, { role: 'patient', time: s.elapsed, reducedMotion: this.combatReducedMotion }))) continue;
      line(c, x - 15, y + 5, x + 15, y + 5, '#bdc9a8', 4);
      for (const side of [-1, 1]) circle(c, x + side * 9, y + 10, 3, '#1b343c', '#a9bc9d', 1);
      c.fillStyle = '#82a99a'; c.fillRect(x - 9, y - 4, 19, 9);
      circle(c, x - 11, y - 3, 4, '#d0c49e');
      line(c, x - 14, y - 8, x - 14, y + 4, '#9cb9a1', 2);
    }
  }

  drawAmbulanceLabels(s) {
    const c = this.ctx, a = s.ambulance, facts = s.campaign, v = a.vehicle;
    const entries = [];
    if (this.visible(v.x, 0)) {
      const work = a.consent.working ? `ACCORD À L’EXAMEN ${Math.round(a.consent.progress * 100)} %`
        : a.cargo.scanning ? `EXAMEN CAISSE ${Math.round(a.cargo.scanProgress * 100)} %`
        : a.beacon.working ? `BALISE ${Math.round(a.beacon.progress * 100)} %`
        : a.witness.working ? `CONSENTEMENT À TÉMOIGNER ${Math.round(a.witness.progress * 100)} %`
        : v.towWorking ? `ATTELAGE ${Math.round(v.towProgress * 100)} %`
        : a.handover.working ? `CHARIOTS ${Math.round(a.handover.progress * 100)} %`
        : v.destroyed ? 'VÉHICULE PERDU · CONSTAT POSSIBLE'
        : v.arrived ? facts.vehicleSeized ? 'ARRIVÉE AU POSTE · VÉHICULE SOUS SAISIE' : 'ARRIVÉE CIVILE · VÉHICULE CONSERVÉ'
        : v.moving ? v.towing ? 'REMORQUAGE EN COURS' : 'DÉPLACEMENT SANITAIRE EN COURS'
        : v.stopReached ? 'ARRÊT RÉEL SOUS LE PORTIQUE' : 'ATTENTE DE L’APPEL ET D’UNE AIRE SÛRE';
      const status = `${facts.patientsArrived} arrivés · ${a.patients.filter(p => p.phase === 'transferring' && p.alive).length} en route · ${a.patients.filter(p => p.phase === 'aboard' && p.alive).length} à bord · ${facts.patientsLost} perdus`;
      entries.push({ title: 'AMBULANCE QUAI · 4 PATIENTS / 2 PERSONNELS', detail: work, sub: status, color: v.destroyed ? '#e1ac8b' : '#c2dec6', width: 352 });
      if (facts.cargoInspected) entries.push({ title: facts.medicalCargoVerified ? 'CAISSE SANITAIRE EXAMINÉE AVEC ACCORD' : 'CONSTAT · CONTENU NON VÉRIFIÉ',
        detail: facts.beaconRecovered ? 'BALISE + ATTACHES + JOURNAL RÉCUPÉRÉS' : facts.beaconDestroyed ? 'BALISE DÉTRUITE · DONNÉES PERDUES' : 'BOÎTIER AJOUTÉ À DÉMONTER SÉPARÉMENT',
        sub: 'Provenance de pose encore à recouper', color: '#b1c9b5', width: 322, compact: true });
    }
    if (!a.ramp.prepared && this.visible(a.ramp.x, 80)) {
      entries.push({ title: `RAMPE ${facts.route === 'main' ? 'PRINCIPALE' : 'SECONDAIRE'}`,
        detail: a.ramp.working ? `TRAVAIL ${Math.round(a.ramp.progress * 100)} %` : 'E · PRÉPARER LE PASSAGE',
        sub: a.technical.contacted ? 'Aide du génie obtenue · 4 s' : 'Préparation locale · 8 s', color: '#e5c38a', width: 270 });
    }
    if (a.signalAnnounced && !a.raidTriggered) entries.push({ title: 'SIGNAL DE SAISIE REÇU', detail: `DEUX DRONES ANNONCÉS · ${Math.ceil(s.mission.ambulance.seizureDelay - a.signalElapsed)} s`, sub: 'Protéger l’ambulance et ses personnes', color: '#e5c38a', width: 305 });
    // Keep the at-most-four cards in the viewport's central sky. Their former
    // world positions could put them under the HTML objectives at left. This
    // column also leaves the radio at right and the lower gauges unobstructed.
    const stackHeight = entries.length * 73 - 8, top = clamp(350 - stackHeight / 2, 200, 500 - stackHeight);
    for (const [index, entry] of entries.entries()) {
      const half = entry.width / 2, x = this.cameraX + clamp(W * .55, W * .35 + half, W * .74 - half), y = top + index * 73;
      c.fillStyle = '#12333aee'; c.fillRect(x - half, y, entry.width, 65);
      line(c, x - half, y, x + half, y, entry.color, 1.5);
      label(c, entry.title, x, y + 18, entry.compact ? 9 : 10, entry.color, 'center');
      label(c, entry.detail, x, y + 36, 9, '#d2ddbe', 'center');
      label(c, entry.sub, x, y + 53, 9, '#a8c9b8', 'center');
    }
  }

  drawDike(s, t, motion = null) {
    const c = this.ctx, site = s.dike, facts = s.campaign, settings = s.mission.dike;
    const mint = '#aad8c2', ochre = '#e7c48c';
    const shelterX = settings.shelterX, shelterGround = terrainAt(shelterX, s.planetId);
    if (this.visible(shelterX, 170)) {
      // Arrivals disappear through this doorway; sheltered people are no longer exposed actors.
      if (!drawPaintedNacreSitePart(c, { part: 'quay-shelter', x: shelterX, y: shelterGround })) {
      plate(c, [[shelterX - 71, shelterGround], [shelterX - 71, shelterGround - 102], [shelterX + 71, shelterGround - 102], [shelterX + 71, shelterGround]], '#6e8c80', '#24484d');
      plate(c, [[shelterX - 80, shelterGround - 100], [shelterX - 62, shelterGround - 118], [shelterX + 65, shelterGround - 118], [shelterX + 80, shelterGround - 100]], '#adbaa2', '#4c716c');
      c.fillStyle = '#132c35'; c.fillRect(shelterX - 23, shelterGround - 74, 46, 74);
      line(c, shelterX - 24, shelterGround - 74, shelterX - 24, shelterGround, mint, 3);
      c.fillStyle = mint; c.fillRect(shelterX + 36, shelterGround - 86, 8, 24); c.fillRect(shelterX + 28, shelterGround - 78, 24, 8);
      }
      if (motion) drawShelterDoor(c, shelterX, shelterGround, motion);
      label(c, 'ABRI DU QUAI OUEST', shelterX, shelterGround - 138, 11, '#c5e1ce', 'center');
      label(c, `${facts.residentsSafe} / ${facts.residentsTotal} ARRIVÉS`, shelterX, shelterGround - 122, 10, mint, 'center');
      label(c, 'MARA · RADIO', shelterX - 47, shelterGround - 18, 7, '#b3cabc', 'center');
    }
    for (const house of site.houses) {
      if (!this.visible(house.x, 230)) continue;
      const half = house.w / 2, ground = house.y + house.h / 2, top = ground - house.h;
      c.save();
      const paintedHouse = drawPaintedNacreSitePart(c, { part: house.id === 'house-white-mark' ? 'house-a' : 'house-b',
        state: nacreSiteDamageState(house, .75), x: house.x, y: ground, width: house.w, height: house.h });
      if (!paintedHouse) {
      if (house.destroyed) {
        poly(c, [[house.x - half, ground], [house.x - half, ground - 33], [house.x - 48, ground - 16], [house.x - 21, ground - 61], [house.x + 5, ground - 24], [house.x + 43, ground - 44], [house.x + half, ground - 21], [house.x + half, ground]], '#3d5251', '#889a86', 2);
        for (let i = 0; i < 5; i++) line(c, house.x - 66 + i * 29, ground - 5, house.x - 59 + i * 29, ground - 27 - hash(house.x + i) * 25, '#b0ab8a', 3);
      } else {
        plate(c, [[house.x - half, ground], [house.x - half, top], [house.x + half, top], [house.x + half, ground]], '#a3ac90', '#456665');
        c.fillStyle = '#394f50'; c.fillRect(house.x - half + 4, top + 5, house.w - 8, 17);
        label(c, house.id === 'house-white-mark' ? 'MAISON 01' : 'MAISON 02', house.x, top + 17, 10, '#d4d7b6', 'center');
        for (const side of [-1, 1]) {
          const wx = house.x + side * 47 - 16, wy = ground - 67;
          c.fillStyle = '#17313a'; c.fillRect(wx - 3, wy - 3, 38, 44);
          c.fillStyle = house.flooded ? '#416f72' : '#d2c191'; c.fillRect(wx, wy, 32, 37);
          line(c, wx + 15, wy, wx + 15, wy + 37, '#4a6663', 2);
          line(c, wx, wy + 19, wx + 32, wy + 19, '#4a6663', 2);
        }
        c.fillStyle = '#1f3b43'; c.fillRect(house.x - 14, ground - 57, 28, 57);
        line(c, house.x + 8, ground - 52, house.x + 8, ground - 6, '#8fa58d', 2);
        if (house.hp < house.maxHp * .75) {
          line(c, house.x - 10, top + 26, house.x + 6, ground - 76, '#273e42', 3);
          line(c, house.x + 6, ground - 76, house.x - 2, ground - 40, '#273e42', 3);
        }
      }
      }
      // The painted prescription and basin surface share the simulated flood threshold (.65).
      const markY = ground - 126 * .65, waterY = ground - 126 * site.waterLevel;
      if (house.destroyed) {
        line(c, house.x - half + 3, ground, house.x - half + 3, markY - 10, '#718c7b', 9);
        line(c, house.x - half - 8, markY, house.x - half + 14, markY, '#eef0d8', 4);
      } else line(c, house.x - half - 8, markY, house.x + half + 8, markY, '#eef0d8', 4);
      line(c, house.x - half - 11, markY - 6, house.x - half - 11, markY + 6, '#eef0d8', 2);
      c.fillStyle = '#33748399'; c.fillRect(house.x - half - 8, waterY, house.w + 16, Math.max(0, ground - waterY));
      line(c, house.x - half - 8, waterY, house.x + half + 8, waterY, '#aad9d2bb', 2);
      if (motion) drawBasinSurface(c, s, house, motion);
      for (let x = house.x - half + 5; x < house.x + half; x += 39) line(c, x, waterY + 6, x + 19, waterY + 6, '#b4ded54d', 1);
      // The service lane remains on its actual terrain contact line in front of the basin.
      line(c, house.x - half - 18, ground + 2, house.x + half + 18, ground + 2, '#c8c9ab', 5);
      if (house.flash) { c.fillStyle = '#ffdcb966'; c.fillRect(house.x - half, top, house.w, house.h); }
      c.restore();
    }
    for (const cover of site.covers) {
      if (!this.visible(cover.x, 100)) continue;
      const half = cover.w / 2, ground = cover.y + cover.h / 2, top = cover.y - cover.h / 2;
      if (cover.destroyed) {
        poly(c, [[cover.x - half, ground], [cover.x - half + 8, ground - 15], [cover.x, ground - 7], [cover.x + 11, ground - 21], [cover.x + half, ground]], '#3e5655', '#7e9581', 2);
      } else {
        plate(c, [[cover.x - half, ground], [cover.x - half, top], [cover.x + half, top], [cover.x + half, ground]], '#8f9e85', '#385755');
        for (let y = top + 12; y < ground - 6; y += 15) line(c, cover.x - half + 5, y, cover.x + half - 5, y, '#344f50', 4);
        line(c, cover.x - half + 4, top + 5, cover.x + half - 4, top + 5, ochre, 3);
        if (cover.flash) glow(c, cover.x, cover.y, cover.w, '#ffdeb54d');
      }
    }
    const panel = site.panel, ground = panel.y + panel.h / 2;
    if (this.visible(panel.supportX, 450)) {
      // This pad is an instruction mark; only panel.supported draws the load-bearing brace.
      for (let x = panel.supportX - 230; x <= panel.supportX + 230; x += 38) {
        const y = terrainAt(x, s.planetId);
        line(c, x - 11, y + 8, x + 8, y + 2, panel.supported ? mint : '#d8bc81', 4);
      }
      const supportGround = terrainAt(panel.supportX, s.planetId);
      label(c, 'ZONE D’APPUI', panel.supportX, supportGround + 35, 10, panel.supported ? mint : '#cabb8d', 'center');
      const paintedPanel = drawPaintedNacreSitePart(c, { part: 'panel', state: nacreSiteDamageState(panel),
        x: panel.x + (motion?.shake || 0), y: panel.y, width: panel.w, height: panel.h });
      if (!paintedPanel) {
      if (!panel.destroyed) {
        const half = panel.w / 2, top = panel.y - panel.h / 2;
        plate(c, [[panel.x - half, ground], [panel.x - half, top], [panel.x + half, top], [panel.x + half, ground]], '#9ca98c', '#345552');
        for (let y = top + 18; y < ground - 8; y += 27) {
          line(c, panel.x - half + 7, y, panel.x + half - 7, y, '#244549', 11);
          line(c, panel.x - half + 8, y - 3, panel.x + half - 8, y - 3, '#adc1a4', 2);
        }
        for (const yy of [top + 8, ground - 9]) for (const side of [-1, 1]) bolt(c, panel.x + side * (half - 8), yy, 3);
        circle(c, panel.x - half + 5, panel.y - 8, 10, '#203d43', panel.locked ? mint : ochre, 2);
        line(c, panel.x - half - 4, panel.y - 8, panel.x - half + (panel.locked ? 16 : 4), panel.y - (panel.locked ? 8 : 22), panel.locked ? mint : ochre, 4);
        if (panel.hp < panel.maxHp * .7) line(c, panel.x + 7, top + 12, panel.x - 2, ground - 20, '#1a3339', 4);
        if (panel.flash) glow(c, panel.x, panel.y, 100, '#ffd8ac55');
      } else {
        poly(c, [[panel.x - 45, ground], [panel.x - 37, ground - 24], [panel.x - 9, ground - 8], [panel.x + 13, ground - 41], [panel.x + 43, ground - 12], [panel.x + 45, ground]], '#3b5351', '#9e9d7f', 3);
        line(c, panel.x - 27, ground - 9, panel.x + 24, ground - 54, '#647d70', 8);
      }
      } else if (!panel.destroyed) {
        if (!drawPaintedNacreSiteLatch(c, panel)) {
          circle(c, panel.x - panel.w / 2 + 5, panel.y - 8, 10, '#203d43', panel.locked ? mint : ochre, 2);
          line(c, panel.x - panel.w / 2 - 4, panel.y - 8, panel.x - panel.w / 2 + (panel.locked ? 16 : 4), panel.y - (panel.locked ? 8 : 22), panel.locked ? mint : ochre, 4);
        } else circle(c, panel.x - panel.w / 2 + 5, panel.y - 8, 10, null, panel.locked ? mint : ochre, 1.5);
        if (panel.flash) glow(c, panel.x, panel.y, 100, '#ffd8ac55');
      }
      if (panel.supported) {
        const attachmentX = s.player.x + s.player.width * .38, attachmentY = s.player.y + 32;
        strut(c, attachmentX, attachmentY, panel.x - panel.w / 2, panel.y + 16, 10, true);
        circle(c, attachmentX, attachmentY, 6, '#9bc7b0', '#1b343b', 2);
      }
      if (panel.emergencyShoring || panel.manualWorking) {
        c.save(); c.globalAlpha = panel.emergencyShoring ? 1 : .35 + panel.manualProgress * .55;
        strut(c, panel.supportX + 55, supportGround - 1, panel.x + 19, ground - 99, 13, true);
        line(c, panel.supportX + 48, supportGround + 1, panel.supportX + 79, supportGround + 1, '#d4c59a', 7);
        plate(c, [[panel.x + 8, ground - 102], [panel.x + 35, ground - 102], [panel.x + 35, ground - 87], [panel.x + 8, ground - 87]], '#b1c1a1', '#3f625b');
        c.restore();
      }
    }

  }

  // Interactive controls occupy the foreground service lane. Their fixed
  // collision coordinates remain visible when a wide walker straddles them.
  drawDikeControls(s, t) {
    const c = this.ctx, site = s.dike, facts = s.campaign;
    const mint = '#aad8c2', ochre = '#e7c48c';
    const auxiliary = site.auxiliary;
    if (this.visible(auxiliary.x, 120)) {
      const x = auxiliary.x, y = auxiliary.y, half = auxiliary.w / 2;
      const paintedPump = drawPaintedNacreSitePump(c, auxiliary, t, { reducedMotion: this.combatReducedMotion });
      if (!paintedPump) {
      plate(c, [[x - half, y + auxiliary.h / 2], [x - half, y - auxiliary.h / 2], [x + half, y - auxiliary.h / 2], [x + half, y + auxiliary.h / 2]], auxiliary.destroyed ? '#53635c' : '#88977d', '#2f4c4b');
      circle(c, x - 6, y - 2, 23, '#1b353c', auxiliary.active ? mint : '#9b9f7d', 3);
      c.save(); c.translate(x - 6, y - 2); c.rotate(auxiliary.active ? t * 3.4 : .4);
      for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); poly(c, [[3, -4], [17, -8], [20, -1], [5, 7]], auxiliary.destroyed ? '#414a44' : '#afae86', '#203a3e', 1); }
      c.restore(); circle(c, x - 6, y - 2, 6, '#809c88');
      }
      line(c, x + 18, y + 8, x + 30, y + 8, '#1e363b', 9);
      line(c, x + 30, y + 8, x + 37, y + 31, '#1e363b', 7);
      c.fillStyle = auxiliary.connected ? '#adceb0' : '#9a8661'; c.fillRect(x - 30, y - 29, 13, 7);
      if (auxiliary.destroyed && !paintedPump) { line(c, x - half + 8, y - 24, x + 18, y + 22, '#1b2f33', 6); }
      if (auxiliary.flash) glow(c, x, y, 60, '#ffdbad44');
    }
    const valve = site.valve;
    if (this.visible(valve.x, 190)) {
      const half = valve.w / 2, top = valve.y - valve.h / 2, bottom = valve.y + valve.h / 2;
      for (const side of [-1, 1]) {
        const active = valve.completed && (side < 0 ? facts.circuit === 'diversion' : facts.circuit === 'imperial');
        line(c, valve.x + side * 18, bottom - 15, valve.x + side * 114, bottom - 15, '#19363e', 14);
        line(c, valve.x + side * 18, bottom - 18, valve.x + side * 114, bottom - 18, active ? mint : '#758e7c', 5);
        const arrowX = valve.x + side * 88;
        poly(c, [[arrowX, bottom - 20], [arrowX + side * 11, bottom - 15], [arrowX, bottom - 10]], active ? mint : '#8eaa92');
        label(c, side < 0 ? 'DÉRIVATION' : 'QUAI PRIVÉ', valve.x + side * 93, bottom + 17, 8, active ? mint : '#b0c2ab', 'center');
      }
      if (!drawPaintedNacreSiteValve(c, valve, t, { reducedMotion: this.combatReducedMotion })) {
      plate(c, [[valve.x - half, bottom], [valve.x - half, top], [valve.x + half, top], [valve.x + half, bottom]], '#809d88', '#294a4d');
      c.fillStyle = '#172f39'; c.fillRect(valve.x - 22, top + 8, 44, 17);
      for (let i = 0; i < 4; i++) line(c, valve.x - 17, top + 12 + i * 3, valve.x + 15, top + 12 + i * 3, facts.manifestRead ? mint : ochre, 1);
      circle(c, valve.x, valve.y + 11, 19, '#233f45', valve.completed ? mint : ochre, 3);
      const angle = valve.working ? t * 2.2 : valve.completed ? Math.PI / 4 : 0;
      for (let i = 0; i < 3; i++) {
        const a = angle + i * TAU / 3;
        line(c, valve.x, valve.y + 11, valve.x + Math.cos(a) * 16, valve.y + 11 + Math.sin(a) * 16, valve.completed ? mint : ochre, 3);
      }
      } else circle(c, valve.x, valve.y + 11, 20, null, valve.completed ? mint : ochre, 1.5);
    }
  }

  drawDikePeople(s, t, motion = null) {
    // People keep their simulated positions but draw in the service lane, in front of walker legs.
    for (const person of [...s.dike.residents, ...s.dike.technicians]) {
      if (!this.visible(person.x, 60) || person.safe || person.phase === 'home') continue;
      const technician = !person.homeId;
      if (!person.alive) {
        if (technician && drawPaintedNacrePerson(this.ctx, person, { role: 'technician', time: s.elapsed, allowLost: true })) continue;
        if (!technician && drawPaintedNacreCivilian(this.ctx, person, { role: 'resident', time: s.elapsed, allowLost: true })) continue;
        const groundY = person.y + person.h / 2;
        line(this.ctx, person.x - 10, groundY - 3, person.x + 9, groundY - 3, technician ? '#b6a779' : '#7fa79b', 5);
        circle(this.ctx, person.x + 12, groundY - 5, 4, '#a69678');
        continue;
      }
      this.drawDikePerson(person, t, technician, s.elapsed); if (motion && technician) drawWorkGesture(this.ctx, s, person, motion);
    }
  }

  drawDikePerson(person, t, technician, motionTime = t) {
    const c = this.ctx, moving = person.phase === 'moving' || person.phase === 'evacuating';
    const pace = moving ? Math.sin(t * 8 + person.x * .2) * 4 : 0;
    const bottom = person.y + person.h / 2, top = person.y - person.h / 2;
    this.drawShadow(person.x, bottom, 11, 3);
    const paintedPerson = technician
      ? drawPaintedNacrePerson(c, person, { role: 'technician', time: motionTime, reducedMotion: this.combatReducedMotion })
      : drawPaintedNacreCivilian(c, person, { role: 'resident', time: motionTime, reducedMotion: this.combatReducedMotion });
    if (!paintedPerson) {
    c.save(); c.translate(person.x, bottom);
    line(c, -3, -12, -4 - pace, -1, '#1b3035', 4); line(c, 3, -12, 4 + pace, -1, '#243c3e', 4);
    poly(c, [[-7, -26], [6, -26], [8, -11], [-7, -11]], technician ? '#bdad79' : '#83bab0', '#254247', 1);
    line(c, -6, -22, -9, -13, '#b8c4a3', 3); line(c, 6, -22, 10, -16, '#b8c4a3', 3);
    if (technician) {
      c.fillStyle = '#314e50'; c.fillRect(-5, -24, 10, 6);
      line(c, 9, -16, 14, -19, '#d6cba2', 2);
    }
    circle(c, 0, -30, 4, '#c7b996');
    if (technician) { poly(c, [[-6, -31], [-4, -36], [4, -36], [6, -31]], '#ded0a3', '#48615c', 1); }
    else line(c, -5, -33, 4, -33, '#c8cdb1', 3);
    c.restore();
    }
    if (technician) {
      const state = person.covering ? 'À COUVERT' : person.phase === 'locking' ? 'VERROUILLE' : person.arrived ? 'AUX VANNES' : person.called ? 'EN ROUTE' : 'EN ATTENTE';
      const y = top - (person.id.endsWith('2') ? 38 : 22);
      label(c, `G${person.id.endsWith('2') ? '2' : '1'} · ${state}`, person.x, y, 8, person.covering ? '#e6c48b' : '#c2dec8', 'center');
      if (person.hp < person.maxHp) {
        c.fillStyle = '#173139'; c.fillRect(person.x - 13, y + 5, 26, 3);
        c.fillStyle = '#e1b486'; c.fillRect(person.x - 13, y + 5, 26 * person.hp / person.maxHp, 3);
      }
    }
  }

  drawDikeLabels(s) {
    const c = this.ctx, site = s.dike, facts = s.campaign;
    const mint = '#b0dec7', ochre = '#e9c68d', danger = '#e7a389';
    const entries = site.houses.map((house, index) => {
      const people = site.residents.filter(r => r.homeId === house.id);
      const inside = people.filter(r => r.alive && r.phase === 'home').length, moving = people.filter(r => r.phase === 'evacuating').length, safe = people.filter(r => r.safe).length, lost = people.filter(r => !r.alive).length;
      const detail = house.scanning ? `RELEVÉ ${Math.round(house.scanProgress * 100)} %` : house.inspected ? 'MARQUE IMPÉRIALE RELEVÉE' : 'E · INSPECTER LA MARQUE BLANCHE';
      return { x: house.x, y: house.y - house.h / 2 - 83, title: `MAISON ${index + 1} · ${house.destroyed ? 'DÉTRUITE' : house.flooded ? 'INONDÉE' : 'HABITABLE'}`,
        detail, sub: `${inside} dedans · ${moving} en route · ${safe} abri · ${lost} perdus`, color: house.destroyed || house.flooded ? danger : house.inspected ? mint : ochre, progress: house.scanning ? house.scanProgress : null, width: 282 };
    });
    const panel = site.panel, auxiliary = site.auxiliary, valve = site.valve;
    entries.push({ x: auxiliary.x, y: auxiliary.y - auxiliary.h / 2 - 111, title: 'POMPE AUXILIAIRE · FACULTATIVE',
      detail: auxiliary.destroyed ? 'MACHINE DÉTRUITE' : auxiliary.active ? 'PRESSION ASSISTÉE' : auxiliary.working ? `RACCORDEMENT ${Math.round(auxiliary.progress * 100)} %` : facts.context.fuelAvailable >= 2 ? 'E · BRANCHER · 4 s' : 'SANS CARBURANT · VOIE MANUELLE',
      sub: facts.fuelSpent ? '2 lots consommés au raccordement' : '0 lot consommé · coût final : 2', color: auxiliary.destroyed ? danger : auxiliary.active ? mint : ochre, progress: auxiliary.working ? auxiliary.progress : null, width: 276 });
    entries.push({ x: panel.x, y: panel.y - panel.h / 2 - 110, title: `PANNEAU · ${panel.emergencyShoring ? 'ÉTAI POSÉ' : panel.destroyed ? 'DÉTRUIT' : panel.locked ? 'VERROUILLÉ' : panel.supported ? 'SOUTENU' : 'À SOUTENIR'}`,
      detail: panel.manualWorking ? `ÉTAI ${Math.round(panel.manualProgress * 100)} % · ANCRAGE REQUIS` : panel.latchProgress > 0 && !panel.locked ? `VERROU ${Math.round(panel.latchProgress * 100)} % · TENIR L’APPUI` : facts.panelSecured ? 'LE MARCHEUR PEUT QUITTER LE REPÈRE' : 'TOUS LES APPUIS POSÉS + ESPACE',
      sub: `Pression ${Math.round(site.pressure)} % · fatigue ${Math.round(panel.fatigue)} %`, color: facts.panelSecured || panel.supported ? mint : panel.destroyed ? danger : ochre,
      progress: panel.manualWorking ? panel.manualProgress : !panel.locked && panel.latchProgress > 0 ? panel.latchProgress : null, width: 306 });
    entries.push({ x: valve.x, y: valve.y - valve.h / 2 - 111, title: 'COMMANDE DES TROIS-VANNES',
      detail: valve.completed ? 'POMPES EN SERVICE' : valve.working ? `MANŒUVRE ${Math.round(valve.progress * 100)} %` : !facts.manifestRead ? 'E · COMPILER LES DEUX RELEVÉS' : !s.decision.resolved ? 'E · CHOISIR LE CIRCUIT' : 'E · ACTIONNER LA VANNE',
      sub: facts.circuit === 'imperial' ? `Quai privé · niveau ${Math.round(site.waterLevel * 100)} %` : facts.circuit === 'diversion' ? `Dérivation · niveau ${Math.round(site.waterLevel * 100)} %` : 'Le choix devra être suivi de travaux',
      color: valve.completed ? mint : ochre, progress: valve.working ? valve.progress : s.evidence.scanning ? s.evidence.scanProgress : null, width: 306 });
    for (const entry of entries) {
      if (!this.visible(entry.x, 0)) continue;
      const half = entry.width / 2, x = clamp(entry.x, this.cameraX + half + 12, this.cameraX + W - half - 12);
      const nearWalker = Math.abs(s.player.x - entry.x) < s.walker.width + 115;
      const y = Math.max(290, Math.min(entry.y, nearWalker ? s.player.y - 132 : entry.y));
      c.fillStyle = '#112e35ed'; c.fillRect(x - half, y, entry.width, 65);
      line(c, x - half, y, x + half, y, entry.color, 1.5);
      label(c, entry.title, x, y + 18, 11, entry.color, 'center');
      label(c, entry.detail, x, y + 36, 9, '#d1d9be', 'center');
      label(c, entry.sub, x, y + 53, 9, '#9ebeb0', 'center');
      if (entry.progress !== null) {
        c.fillStyle = '#35564f'; c.fillRect(x - half, y + 62, entry.width, 3);
        c.fillStyle = entry.color; c.fillRect(x - half, y + 62, entry.width * clamp(entry.progress, 0, 1), 3);
      }
    }
  }

  /** A mud bank follows the real ground; once covered, the water that covers it is transparent and moves. */
  drawBank(s, bank, surface, t) {
    const c = this.ctx, points = [], steps = 12, at = k => mix(bank.from, bank.to, k / steps);
    for (let k = 0; k <= steps; k++) points.push([at(k), terrainAt(at(k), s.planetId) - (k % steps ? 3 : 0)]);
    for (let k = steps; k >= 0; k--) points.push([at(k), terrainAt(at(k), s.planetId) + (k % steps ? 25 + hash(k + bank.from) * 12 : 6)]);
    const top = terrainAt(bank.from, s.planetId), mud = c.createLinearGradient(0, top - 4, 0, top + 38); mud.addColorStop(0, '#8b8f7a'); mud.addColorStop(.18, '#5d6355'); mud.addColorStop(1, '#2c3836');
    poly(c, points, mud); dressPlate(c, points.slice(0));
    for (let x = bank.from + 12; x < bank.to - 16; x += 23) { const y = terrainAt(x, s.planetId) + 6 + hash(x) * 11; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9, y - 4, x + 19, y); c.strokeStyle = '#c9d2c04a'; c.lineWidth = 1.6; c.stroke(); }
    if (!surface.submerged) return;
    const level = s.channel.tide.waterY, water = c.createLinearGradient(0, level, 0, level + 36); water.addColorStop(0, '#5fa3a8b8'); water.addColorStop(1, '#1d4c56e0');
    c.fillStyle = water; c.fillRect(bank.from, level, bank.to - bank.from, 36);
    c.beginPath(); for (let x = bank.from; x <= bank.to; x += 6) { const y = level + Math.sin(x * .06 + t * 1.8) * 1.4 + Math.sin(x * .021 - t * 1.1) * 1.3; if (x === bank.from) c.moveTo(x, y); else c.lineTo(x, y); } c.strokeStyle = '#d5efeacc'; c.lineWidth = 1.8; c.stroke();
  }

  drawChannel(s, t) {
    const c = this.ctx, site = s.channel;
    // Shore works, support points and vulnerable hulls use the simulation coordinates.
    for (const bank of site.banks) {
      if (!this.visible((bank.from + bank.to) / 2, bank.to - bank.from)) continue;
      const ground = terrainAt((bank.from + bank.to) / 2, s.planetId), surface = channelSurfaceAt(s, (bank.from + bank.to) / 2);
      if (this.modern) this.drawBank(s, bank, surface, t); else { c.fillStyle = surface.submerged ? '#337480dd' : '#8f9d85';
      c.fillRect(bank.from, surface.submerged ? site.tide.waterY : ground - 2, bank.to - bank.from, 36); }
      for (let x = bank.from + 10; x < bank.to; x += 31) {
        if (!this.modern) line(c, x, ground + 9, x + 15, ground + 5, surface.submerged ? '#a7d9d399' : '#546d63', 2);
        if (bank.bridgeRaised) {
          const supportY = terrainAt(x, s.planetId);
          line(c, x, supportY + 36, x, supportY - 3, '#28494b', 8);
          if (!drawPaintedNacreSiteDeck(c, x - 13, terrainAt(x - 13, s.planetId) - 3, x + 14, terrainAt(x + 14, s.planetId) - 3)) {
          line(c, x - 13, terrainAt(x - 13, s.planetId) - 3, x + 14, terrainAt(x + 14, s.planetId) - 3, '#d1ceaa', 8);
          line(c, x - 10, terrainAt(x - 10, s.planetId) - 7, x + 10, terrainAt(x + 10, s.planetId) - 7, '#f1dfb2', 2);
          }
        }
      }
      const sx = bank.stationX, sy = terrainAt(sx, s.planetId);
      if (this.modern && drawPaintedNacreSitePart(c, { part: 'gate-control', x: sx, y: sy - 31, width: 46, height: 62 })) circle(c, sx, sy - 68, 5, bank.bridgeRaised ? '#87cbb8' : '#e1b772', '#1b2a2c', 2);
      else {
      c.fillStyle = '#263d43'; c.fillRect(sx - 20, sy - 57, 40, 55);
      c.strokeStyle = bank.bridgeRaised ? '#a9d6bf' : '#e1c485'; c.strokeRect(sx - 20, sy - 57, 40, 55);
      circle(c, sx, sy - 40, 8, bank.bridgeRaised ? '#87cbb8' : '#e1b772');
      }
      if (bank.working) { c.fillStyle = '#a9d6bf'; c.fillRect(sx - 20, sy - 66, 40 * bank.progress, 4); }
    }
    for (let index = 0; index < site.winches.length; index++) {
      const w = site.winches[index], b = site.barges[index];
      if (!w.released) { line(c, w.x, w.y + 3, b.x, b.y - 15, '#172e36', 5); line(c, w.x, w.y, b.x, b.y - 18, '#ceb878', 2); }
      const g = terrainAt(w.x, s.planetId);
      line(c, w.x - 16, g, w.x - 11, w.y + 20, '#3a5e63', 10); line(c, w.x + 16, g, w.x + 11, w.y + 20, '#3a5e63', 10);
      if (!drawPaintedNacreSiteWinch(c, w)) {
      c.fillStyle = w.destroyed ? '#283d42' : '#5a7974'; c.fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
      c.strokeStyle = w.released ? '#83cbb9' : '#e4bd7e'; c.lineWidth = 2; c.strokeRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h);
      circle(c, w.x, w.y, 13, '#233f45', w.released ? '#83cbb9' : '#e4bd7e', 2);
      line(c, w.x - 8, w.y, w.x + 8, w.y, '#d2c49d', 3);
      } else if (!w.destroyed) circle(c, w.x, w.y, 14, null, w.released ? '#83cbb9' : '#e4bd7e', 1.5);
      if (w.flash) { c.fillStyle = '#ffe4ad88'; c.fillRect(w.x - w.w / 2, w.y - w.h / 2, w.w, w.h); }
    }
    for (const b of [...site.barges, site.boat]) {
      if (!this.visible(b.x, 210)) continue;
      const left = b.x - b.w / 2, top = b.y - b.h / 2;
      const boat = b === site.boat, base = b.destroyed ? '#293f44' : boat ? '#789a86' : b.kind === 'smuggler' ? '#547f7a' : '#7c8071';
      const paintedBoat = drawPaintedNacreBoat(c, b, { atlas: boat ? 'ferry' : b.kind === 'smuggler' ? 'rive-courte' : 'saisie',
        released: !boat && site.winches[site.barges.indexOf(b)]?.released === true });
      if (!paintedBoat) {
      poly(c, [[left, b.y + b.h * .06], [left + b.w, b.y + b.h * .06], [left + b.w - 18, b.y + b.h / 2], [left + 18, b.y + b.h / 2]], base, '#172f37', 3);
      c.fillStyle = b.destroyed ? '#314448' : base; c.fillRect(left + 19, top + 5, b.w - 38, b.h * .48);
      line(c, left + 8, b.y, left + b.w - 8, b.y, b.destroyed ? '#6c6d5b' : '#cfcaab', 3);
      }
      for (let i = 0; i < (boat ? 6 : 4); i++) {
        const wx = left + 26 + i * (b.w - 52) / (boat ? 6 : 4);
        if (!paintedBoat) { c.fillStyle = b.destroyed ? '#111e25' : '#192f3b'; c.fillRect(wx, top + 12, 10, 13); }
        if (!b.destroyed && !b.arrived && (boat || b.kind === 'smuggler')) circle(c, wx + 5, top + 15, 2.4, '#d5b993');
      }
      if (b.destroyed && !paintedBoat) { line(c, left + 17, top + 9, b.x + 30, b.y + 15, '#131f27', 7); line(c, b.x - 12, top, b.x + 24, b.y + 9, '#111f27', 5); }
      else if (!b.destroyed && boat && b.moving) { for (let i = 0; i < 3; i++) line(c, left - 12 - i * 8, b.y + b.h / 2 + 4 + i * 5, left + 7 - i * 8, b.y + b.h / 2 + 4 + i * 5, '#b6e2d9bb', 2); }
      if ('flash' in b && b.flash) { c.fillStyle = '#ffe1ad55'; c.fillRect(left, top, b.w, b.h); }
      if (b.scanning) { c.fillStyle = '#9bd5bf'; c.fillRect(left, top - 8, b.w * b.scanProgress, 4); }
    }
    const fuel = site.fuel;
    if (!fuel.collected) {
      c.fillStyle = fuel.destroyed ? '#2d4043' : '#99865c'; c.fillRect(fuel.x - fuel.w / 2, fuel.y - fuel.h / 2, fuel.w, fuel.h);
      c.strokeStyle = fuel.destroyed ? '#65766d' : '#d1c78d'; c.strokeRect(fuel.x - fuel.w / 2, fuel.y - fuel.h / 2, fuel.w, fuel.h);
      for (let i = -1; i <= 1; i++) line(c, fuel.x + i * 18, fuel.y - 29, fuel.x + i * 18, fuel.y + 29, '#324a47', 3);
      label(c, fuel.destroyed ? 'PERDU' : 'FUEL', fuel.x, fuel.y + 4, 11, '#e2ddc3', 'center');
      if (fuel.working) { c.fillStyle = '#a4d5bc'; c.fillRect(fuel.x - fuel.w / 2, fuel.y - fuel.h / 2 - 9, fuel.w * fuel.progress, 4); }
    }
  }

  drawChannelLabels(s) {
    const c = this.ctx, site = s.channel;
    for (const bank of site.banks) if (this.visible(bank.stationX, 200)) {
      label(c, bank.bridgeRaised ? 'PASSERELLE VERROUILLÉE' : 'COMMANDE DU TABLIER', bank.stationX, terrainAt(bank.stationX, s.planetId) - 85, 10, bank.bridgeRaised ? '#acddc7' : '#e4c48a', 'center');
      label(c, bank.bridgeRaised ? 'APPUIS PORTÉS' : site.tide.walkable ? 'ESTRAN · VASE' : 'BANC SUBMERGÉ', (bank.from + bank.to) / 2, terrainAt(bank.from, s.planetId) + 63, 11, '#d9dec1', 'center');
    }
    for (const w of site.winches) if (this.visible(w.x, 200)) label(c, w.released ? 'CÂBLE LIBÉRÉ' : 'TREUIL · CÂBLE TENDU', w.x, w.y - 39, 11, w.released ? '#acddc7' : '#e4c48a', 'center');
    for (const b of site.barges) if (this.visible(b.x, 200)) {
      const def = s.mission.channel.barges.find(item => item.id === b.id);
      label(c, def.name.toUpperCase(), b.x, b.y - b.h / 2 - 30, 12, '#e0debe', 'center');
      label(c, b.destroyed ? (b.inspected ? 'PERTES CONSTATÉES' : 'RUINES À VÉRIFIER') : b.inspected ? (b.kind === 'trafficker' ? 'FACTURE COPIÉE' : 'CONTACT ÉTABLI · 4 MEMBRES') : 'ÉQUIPAGE À VÉRIFIER', b.x, b.y - b.h / 2 - 15, 9, b.inspected ? '#a2d9c6' : '#d8c393', 'center');
    }
    const b = site.boat;
    if (this.visible(b.x, 250)) {
      label(c, b.arrived ? '12 PERSONNES AU DOCK' : b.destroyed ? 'BATEAU PERDU · 12 DÉCÈS' : 'BATEAU CIVIL · 12 PERSONNES', b.x, b.y - b.h / 2 - 34, 11, b.destroyed ? '#e6a286' : '#a6e0ce', 'center');
      if (!b.arrived && !b.destroyed) {
        label(c, b.moving ? 'PASSAGE EN COURS' : !s.campaign.channelOpen ? 'ATTENTE · CÂBLES TENDUS' : 'ATTENTE · EAU TROP BASSE', b.x, b.y - b.h / 2 - 19, 9, '#cddbc0', 'center');
        c.fillStyle = '#263e43'; c.fillRect(b.x - 58, b.y + b.h / 2 + 12, 116, 4);
        c.fillStyle = '#8dc9b5'; c.fillRect(b.x - 58, b.y + b.h / 2 + 12, 116 * b.hp / b.maxHp, 4);
      }
    }
  }

  drawChannelTide(s) {
    const c = this.ctx, tide = s.channel.tide, x = 1230, y = 715;
    c.fillStyle = '#102c36e8'; c.fillRect(x, y, 300, 83);
    c.strokeStyle = '#6ca9ad88'; c.strokeRect(x, y, 300, 83);
    const name = { low: 'BASSE MER', rising: 'MARÉE MONTANTE', high: 'PLEINE EAU', falling: 'MARÉE DESCENDANTE' }[tide.phase];
    label(c, `${name} · ${Math.ceil(tide.secondsToChange)} s`, x + 14, y + 22, 12, '#c7e6dc');
    c.fillStyle = '#213d47'; c.fillRect(x + 14, y + 35, 272, 5);
    c.fillStyle = tide.walkable ? '#a8c6ab' : '#84ced0'; c.fillRect(x + 14, y + 35, 272 * tide.level, 5);
    label(c, tide.walkable ? 'BANCS : VASE PRATICABLE' : 'BANCS : APPUIS EXPOSÉS À L’EAU', x + 14, y + 57, 9, tide.walkable ? '#b8d5bb' : '#e2be8b');
    label(c, tide.navigable ? 'CHENAL : TIRANT D’EAU SUFFISANT' : 'BATEAU : ATTENDRE LA MARÉE', x + 14, y + 73, 9, '#a9cdce');
  }

  visible(x, margin = 100) { return x > this.cameraX - margin && x < this.cameraX + W + margin; }

  drawRadiator(s, t) {
    const c = this.ctx, part = s.player.radiator, box = radiatorBounds(s);
    c.save(); c.translate(box.x, box.y);
    // Shared fins keep the authoritative radiator bounds used by projectiles.
    drawWalkerPart(c, { walkerId: s.walkerId, part: 'radiator', x: 0, y: 0, width: box.w, height: box.h,
      state: part.repairing ? 'repairing' : part.health < 50 ? 'damaged' : part.repairKits < part.maxRepairKits ? 'repaired' : 'normal',
      progress: part.repairProgress });
    if (part.repairing) {
      glow(c, 0, 0, 38, '#a6dec530');
      circle(c, 0, Math.sin(t * 6) * box.h * .3, 2.3, '#e0efbb');
      c.fillStyle = '#28443f'; c.fillRect(-22, -box.h / 2 - 11, 44, 4);
      c.fillStyle = '#bddcb9'; c.fillRect(-22, -box.h / 2 - 11, 44 * part.repairProgress, 4);
    }
    c.restore();
  }

  drawBackground(s, t) {
    const c = this.ctx, planet = s.planetId, cam = this.cameraX;
    const sky = c.createLinearGradient(0, 0, 0, 720);
    sky.addColorStop(0, s.mission.sky[0]); sky.addColorStop(0.54, s.mission.sky[1]); sky.addColorStop(1, s.mission.sky[2]);
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const horizon = farHorizon(planet), farPose = horizon && worldPanoramaProjection({ imageWidth: horizon.naturalWidth || horizon.width, imageHeight: horizon.naturalHeight || horizon.height,
      cameraX: cam, worldLength: s.mission.length, width: W, height: 740, reducedMotion: this.combatReducedMotion });
    if (farPose) c.drawImage(horizon, farPose.x, farPose.y, farPose.width, farPose.height);
    const worldPainted = Boolean(farPose) || drawPaintedWorld(c, { planetId: planet, cameraX: cam, worldLength: s.mission.length,
      width: W, height: 740, reducedMotion: this.combatReducedMotion });
    const vesperPose = planet === 'PL01' && this.panoramaReady
      ? worldPanoramaProjection({ imageWidth: this.panorama.width, imageHeight: this.panorama.height,
        cameraX: cam, worldLength: s.mission.length, width: W, height: 740, reducedMotion: this.combatReducedMotion }) : null;
    let vesperPainted = false;
    if (vesperPose) {
      c.save();
      try {
        c.globalAlpha = 0.8;
        c.drawImage(this.panorama, vesperPose.x, vesperPose.y, vesperPose.width, vesperPose.height);
        c.globalAlpha = 1;
        const tint = c.createLinearGradient(0, 0, 0, 720); tint.addColorStop(0, '#10232b55'); tint.addColorStop(1, '#d3a37811');
        c.fillStyle = tint; c.fillRect(0, 0, W, 720);
        vesperPainted = true;
      } catch { this.panoramaReady = false; }
      finally { c.restore(); }
    }
    if (!vesperPainted && !worldPainted) {
      const moonX = 1190 - cam * 0.02, moonY = planet === 'PL03' ? 180 : 210;
      glow(c, moonX, moonY, 180, planet === 'PL02' ? '#d1edce18' : '#ddb98e18');
      circle(c, moonX, moonY, planet === 'PL02' ? 69 : 94, planet === 'PL02' ? '#d4d9b539' : '#c6bc8d2a');
      if (planet === 'PL02') {
        c.save(); c.translate(moonX, moonY); c.rotate(-0.28); c.scale(1, 0.24); circle(c, 0, 0, 113, null, '#dddec04d', 8); c.restore();
      }
    }
    // Several independent ridgelines retain depth as the camera moves.
    const colors = planet === 'PL03' ? ['#38514f', '#2b4745', '#213f3d'] : planet === 'PL02' ? ['#446b73', '#325b66', '#244b56'] : ['#7a7770', '#656c66', '#3f5050'];
    for (let layer = 0; layer < (vesperPainted || worldPainted ? 0 : 3); layer++) {
      const pts = [[-50, 730]]; const step = 120, shift = cam * (0.09 + layer * 0.065);
      const start = Math.floor(shift / step) - 1;
      for (let i = start; i < start + 18; i++) {
        const xx = i * step - shift;
        const yy = 450 + layer * 58 - hash(i * 19 + layer * 71) * (160 - layer * 20);
        pts.push([xx, yy]);
      }
      pts.push([W + 150, 730]); poly(c, pts, colors[layer]);
    }
    if (planet === 'PL01') {
      c.save(); c.translate(0, 180); c.scale(1, 0.75); c.globalAlpha = 0.82;
      this.drawIndustry(cam, t); c.restore();
    }
    if (!worldPainted && planet === 'PL02') this.drawHarbor(cam, t);
    if (!worldPainted && planet === 'PL03') this.drawForest(cam, t);
    if (!worldPainted && planet === 'PL04') this.drawFoundryHorizon(cam, t);
    const haze = c.createLinearGradient(0, 470, 0, 700);
    haze.addColorStop(0, 'transparent'); haze.addColorStop(1, planet === 'PL01' ? '#d9ba8b45' : planet === 'PL02' ? '#b0c9bd30' : '#b3c59428');
    c.fillStyle = haze; c.fillRect(0, 470, W, 240);
  }

  drawIndustry(cam, t) {
    const c = this.ctx, shift = cam * 0.32;
    for (let i = Math.floor(shift / 620) - 1; i < Math.floor(shift / 620) + 5; i++) {
      const x = i * 620 - shift, height = 125 + hash(i) * 120;
      if (!drawPaintedVesperIndustryPart(c, { part: 'silo', x, h: height })) {
        c.fillStyle = '#354b4c'; c.fillRect(x, 600 - height, 70, height);
        poly(c, [[x - 6, 600 - height], [x + 15, 584 - height], [x + 66, 584 - height], [x + 80, 600 - height]], '#405653');
        for (let j = 0; j < 4; j++) line(c, x + 12 + j * 15, 602 - height, x + 12 + j * 15, 595, '#5b6960', 1.5);
      }
      if (!drawPaintedVesperIndustryPart(c, { part: 'chimney', x, h: height })) {
        c.fillStyle = '#324a4b'; c.fillRect(x + 93, 550 - height, 17, height + 50);
        c.fillRect(x + 89, 541 - height, 25, 13);
      }
      const paintedWorkshop = drawPaintedVesperIndustryMaintenance(c, { x });
      if (!paintedWorkshop) { c.fillStyle = '#324a4b'; c.fillRect(x + 147, 498, 96, 101); }
      line(c, x + 78, 554, x + 251, 554, '#405a58', 7);
      line(c, x + 135, 551, x + 135, 605, '#314a4d', 7);
      for (let j = 0; j < 4; j++) {
        const phase = (t * 0.025 + j * 0.25 + hash(i * 3)) % 1;
        c.globalAlpha = (1 - phase) * 0.14;
        const puffX = x + 103 + phase * 80, puffY = 535 - height - phase * 110, radius = 9 + phase * 40;
        if (!drawPaintedSmokePuff(c, puffX, puffY, radius, phase, '#dfc69a', this.combatReducedMotion)) {
          circle(c, puffX, puffY, radius, '#dfc69a');
        }
      }
      c.globalAlpha = 1;
      if (!paintedWorkshop) for (let j = 0; j < 5; j++) { c.fillStyle = hash(i + j) > 0.4 ? '#d2ae7455' : '#243e41'; c.fillRect(x + 156 + j * 16, 513, 6, 3); }
      line(c, x - 15, 617, x + 260, 617, '#1b363c', 10);
    }
  }

  drawFoundryHorizon(cam, t) {
    const c = this.ctx;
    // The refinery lives in world space at two distinct parallax depths.
    for (let layer = 0; layer < 2; layer++) {
      const shift = cam * (.15 + layer * .16), stride = 520;
      for (let i = Math.floor(shift / stride) - 1; i < (shift + W) / stride + 1; i++) {
        const x = i * stride - shift, base = 615 + layer * 35, h = 175 + hash(i + layer * 81) * 110;
        const steel = layer ? '#302f33' : '#514044', trim = layer ? '#68514c' : '#80615a';
        poly(c, [[x, base], [x + 18, base - h], [x + 105, base - h], [x + 133, base]], steel, trim, 1);
        for (let b = 0; b < 4; b++) line(c, x + 15, base - 35 - b * 42, x + 111, base - 35 - b * 42, trim, 3);
        c.fillStyle = steel; c.fillRect(x + 150, base - 124, 175, 124);
        for (let b = 0; b < 4; b++) {
          const fx = x + 168 + b * 38;
          c.fillStyle = '#e9985d66'; c.fillRect(fx, base - 74, 18, 44);
          line(c, fx + 9, base - 72, fx + 9, base - 32, '#ffbb7544', 2);
        }
        line(c, x + 105, base - 105, x + 350, base - 105, trim, 9);
        line(c, x + 346, base - 105, x + 346, base, steel, 12);
        line(c, x + 386, base, x + 386, base - h - 45, steel, 13);
        line(c, x + 385, base - h - 40, x + 502, base - h + 10, steel, 11);
        line(c, x + 498, base - h + 10, x + 498, base - 60, trim, 2);
        for (let k = 0; k < 4; k++) {
          const phase = (t * .025 + k / 4 + hash(i)) % 1;
          c.globalAlpha = (1 - phase) * .1;
          circle(c, x + 70 + phase * 60, base - h - phase * 140, 12 + phase * 45, '#d9a58d');
        }
        c.globalAlpha = 1;
      }
    }
    const furnaceGlow = c.createLinearGradient(0, 470, 0, 710);
    furnaceGlow.addColorStop(0, 'transparent'); furnaceGlow.addColorStop(1, '#d8663830');
    c.fillStyle = furnaceGlow; c.fillRect(0, 470, W, 240);
  }

  drawHarbor(cam, t) {
    const c = this.ctx;
    const ocean = c.createLinearGradient(0, 490, 0, 730); ocean.addColorStop(0, '#6f9395'); ocean.addColorStop(1, '#1b4c5b');
    c.fillStyle = ocean; c.fillRect(0, 490, W, 245);
    for (let i = 0; i < 60; i++) {
      const y = 500 + i * 3.5, x = hash(i * 5) * W - (cam * 0.13) % 200;
      line(c, x + Math.sin(t * 0.7 + i) * 6, y, x + 30 + hash(i) * 180, y, i % 4 === 0 ? '#a7c8bc55' : '#648d9344', 1);
    }
    const shift = cam * 0.34;
    for (let i = Math.floor(shift / 600) - 1; i < Math.floor(shift / 600) + 4; i++) {
      const x = i * 600 - shift;
      poly(c, [[x + 40, 537], [x + 270, 537], [x + 239, 571], [x + 80, 571]], '#254753');
      c.fillStyle = '#355962'; c.fillRect(x + 110, 496, 85, 41); c.fillRect(x + 143, 469, 37, 27);
      line(c, x + 158, 469, x + 158, 419, '#254751', 3);
      line(c, x + 158, 428, x + 210, 451, '#42646a', 2);
      line(c, x + 340, 599, x + 340, 305, '#2d505b', 17);
      line(c, x + 340, 310, x + 480, 375, '#345b64', 14);
      line(c, x + 340, 340, x + 480, 375, '#223f49', 3);
      line(c, x + 473, 376, x + 473, 475, '#32535c', 2);
      poly(c, [[x + 325, 305], [x + 349, 305], [x + 356, 291], [x + 321, 291]], '#496e72');
      // The freight stacks sit on a continuous pier, with piles descending into the water.
      c.fillStyle = '#2b4d55'; c.fillRect(x + 280, 589, 285, 11);
      for (let j = 0; j < 5; j++) line(c, x + 294 + j * 59, 598, x + 294 + j * 59, 646, '#294a53', 8);
      for (let j = 0; j < 7; j++) {
        for (let level = 0; level < (j % 3 === 1 ? 2 : 1); level++) {
          c.fillStyle = j % 2 ? '#4a6768' : '#6c7d71'; c.fillRect(x + 297 + j * 36, 558 - level * 33, 32, 31);
          for (let seam = 1; seam < 4; seam++) line(c, x + 297 + j * 36 + seam * 7, 561 - level * 33, x + 297 + j * 36 + seam * 7, 586 - level * 33, '#9ba58b22', 1);
        }
      }
    }
  }

  drawForest(cam, t) {
    const c = this.ctx;
    for (let layer = 0; layer < 2; layer++) {
      const shift = cam * (0.22 + layer * 0.18), step = layer ? 310 : 180;
      for (let i = Math.floor(shift / step) - 1; i < Math.floor(shift / step) + Math.ceil(W / step) + 2; i++) {
        const x = i * step - shift, h = 320 + hash(i * 7 + layer) * 230, width = layer ? 41 : 22;
        const color = layer ? '#203e3b' : '#36534b';
        poly(c, [[x - width, 677], [x - width * 0.46, 677 - h], [x + width * 0.18, 650 - h], [x + width * 0.5, 677 - h], [x + width, 677]], color);
        for (let j = 0; j < 4; j++) {
          const yy = 640 - h + j * h * 0.15, side = j % 2 ? 1 : -1;
          line(c, x, yy + 40, x + side * (90 + hash(i + j) * 50), yy - 9, color, width * 0.35);
          for (let k = 0; k < 3; k++) {
            c.save(); c.translate(x + side * (70 + k * 24), yy - k * 6); c.rotate(side * 0.25);
            c.fillStyle = layer ? '#294a3f' : '#45634e'; c.beginPath(); c.ellipse(0, 0, 52, 14, 0, 0, TAU); c.fill(); c.restore();
          }
        }
        line(c, x - 6, 670, x - 3, 695 - h, '#84997922', 2);
        for (let j = 0; j < 4; j++) {
          const yy = 430 + j * 56 + hash(i + j) * 15;
          circle(c, x + width * 0.3, yy, 2.5, '#a4b88377');
        }
      }
    }
    for (let i = 0; i < 30; i++) {
      const x = (hash(i * 71) * (W + 70) - cam * 0.28 + t * 4 * hash(i) + 10000) % (W + 70) - 35;
      const y = 250 + hash(i * 27) * 375 + Math.sin(t + i) * 7;
      glow(c, x, y, 7, '#dce1a526'); circle(c, x, y, 1.3, '#d2d99488');
    }
  }

  drawTerrain(s, t) {
    if (s.train) { this.drawRailViaduct(s, t); return; }
    const c = this.ctx, start = Math.floor((this.cameraX - 100) / 20) * 20, end = this.cameraX + W + 100;
    const pts = [[start, H + 30]];
    for (let x = start; x <= end; x += 20) pts.push([x, groundUnder(s, x)]);
    pts.push([end, H + 30]);
    const colors = farSoil(s.planetId) || (s.planetId === 'PL04' ? ['#756258', '#302d32'] : s.planetId === 'PL03' ? ['#607159', '#233b35'] : s.planetId === 'PL02' ? ['#7f8c82', '#263c40'] : ['#a99576', '#3a4846']);
    const soil = c.createLinearGradient(0, 650, 0, 900); soil.addColorStop(0, colors[0]); soil.addColorStop(0.35, colors[1]); soil.addColorStop(1, '#10252d');
    poly(c, pts, soil);
    const groundOptions = { from: start, to: end, groundAt: x => groundUnder(s, x) };
    const paintedGround = s.planetId === 'PL01' ? drawPaintedVesperTerrain(c, groundOptions)
      : s.planetId === 'PL02' ? drawPaintedNacreTerrain(c, groundOptions)
        : s.planetId === 'PL03' ? drawPaintedThyrTerrain(c, groundOptions)
          : s.planetId === 'PL04' ? drawPaintedKharonTerrain(c, groundOptions) : drawFarGround(c, s.planetId, groundOptions);
    c.beginPath(); for (let x = start; x <= end; x += 14) { const y = groundUnder(s, x); if (x === start) c.moveTo(x, y); else c.lineTo(x, y); }
    c.strokeStyle = farEdge(s.planetId) || (s.planetId === 'PL03' ? '#a8ac78' : '#d9bf8e'); c.lineWidth = 2; c.stroke();
    // Geologic layers are anchored in the world, so texture never swims with the camera.
    for (let k = Math.floor(start / 83); k < end / 83; k++) {
      const x = k * 83 + hash(k * 2) * 25, ground = groundUnder(s, x);
      if (!paintedGround) {
        line(c, x, ground + 35 + hash(k * 13) * 20, x + 40 + hash(k) * 45, ground + 42 + hash(k * 13) * 20, '#132a2e44', 2);
        const ry = ground + 15 + hash(k * 3) * 130;
        poly(c, [[x + 8, ry], [x + 23, ry - 3], [x + 32, ry + 4], [x + 17, ry + 8]], '#afad8a17');
      }
      if (k % 3 === 0 && !(s.sortie && sortieIndoors(s, x))) {
        const atGround = { x: x + 16, y: groundUnder(s, x + 16) };
        const paintedProp = s.planetId === 'PL01'
          ? drawPaintedVesperSceneryPart(c, { part: vesperGroundProp(k / 3), ...atGround })
          : s.planetId === 'PL02'
            ? drawPaintedNacreSceneryPart(c, { part: nacreGroundProp(k / 3), ...atGround })
            : s.planetId === 'PL03'
              ? drawPaintedThyrSceneryPart(c, { part: thyrGroundProp(k / 3), ...atGround })
              : s.planetId === 'PL04'
                ? drawPaintedKharonSceneryPart(c, { part: kharonGroundProp(k / 3), ...atGround }) : drawFarProp(c, s.planetId, k / 3, atGround.x, atGround.y);
        if (!paintedProp) poly(c, [[x, ground], [x + 8, ground - 9], [x + 22, ground - 11], [x + 32, ground - 1]], '#65756a', '#c0b88e55', 1);
      }
    }
    if (s.planetId === 'PL02') {
      for (let k = Math.floor(start / 145); k < end / 145; k++) {
        const x = k * 145, y = groundUnder(s, x);
        line(c, x, y + 4, x, y + 83, '#152d36', 3); line(c, x + 2, y + 5, x + 2, y + 80, '#a5af9c33', 1);
        line(c, x, y + 72, x + 143, groundUnder(s, x + 143) + 72, '#18323b', 2);
        for (let i = 0; i < 6; i++) line(c, x + 20 + i * 20, y + 18, x + 12 + i * 20, y + 27, '#bdb98d55', 3);
      }
    } else if (s.planetId === 'PL03' && !this.modern) {
      for (let k = Math.floor(start / 95); k < end / 95; k++) {
        const x = k * 95, y = groundUnder(s, x);
        for (let j = 0; j < 4; j++) {
          const xx = x + j * 12; line(c, xx, y - 1, xx + Math.sin(k + j) * 10, y - 13 - hash(j + k) * 19, '#7b9461', 2);
        }
      }
    }
    if (this.modern) this.drawCover(s, t, false);
  }

  /** Living ground: only on bare soil, never on a bridge, a floor or a root. */
  drawCover(s, t, front) {
    const air = this.atmosphere?.state, still = this.combatReducedMotion;
    drawGroundCover(this.ctx, { planetId: s.planetId, from: this.cameraX - 40, to: this.cameraX + W + 40, groundAt: x => terrainAt(x, s.planetId),
      free: x => Math.abs(groundUnder(s, x) - terrainAt(x, s.planetId)) < 1 && !(s.sortie && sortieIndoors(s, x)), feet: s.player.feet || [], wind: still ? 0 : air?.wind || 0, time: t, still, front });
  }

  drawShadow(x, y, width, height) { const c = this.ctx; c.fillStyle = '#10202b45'; c.beginPath(); c.ellipse(x, y + 3, width, height, 0, 0, TAU); c.fill(); }

  drawHuman(e, t, civilian = false, civilianLabel = 'CIVIL') {
    const c = this.ctx, x = e.x, y = e.y, dir = civilian ? (e.fleeing ? 1 : -1) : e.facing || -1;
    this.drawShadow(x, y + e.h / 2, 13, 4);
    if (civilian && drawPaintedCombatCivilian(c, e, { time: t, reducedMotion: this.combatReducedMotion, facing: dir })) {
      if (civilianLabel) label(c, civilianLabel, x, y - 30, 9, '#b6dfd1', 'center');
      return;
    }
    c.save(); c.translate(x, y); c.scale(dir, 1);
    const moving = combatMotion(e, t).moving && !this.combatReducedMotion && e.phase !== 'attack' && e.active !== false;
    const pace = moving ? Math.sin(t * 7 + x) * 5 : 2;
    line(c, -4, 5, -5 - pace, 17, '#1e2c2d', 5); line(c, 3, 5, 5 + pace, 17, '#26393a', 5);
    line(c, -5 - pace, 17, -1 - pace, 17, '#0d242a', 4); line(c, 5 + pace, 17, 9 + pace, 17, '#0d242a', 4);
    poly(c, [[-7, -10], [6, -10], [9, 7], [-8, 7]], civilian ? '#82beb6' : '#a79d7a', '#293c3d', 1);
    if (civilian) {
      line(c, -5, -7, -8, 3, '#b8cec1', 3); line(c, 5, -5, 10, 0, '#b8cec1', 3);
      poly(c, [[-8, -10], [-4, -15], [5, -13], [8, -5]], '#b8bfa5');
      line(c, -6, 0, 7, 0, '#edf1d166', 2);
    } else {
      c.fillStyle = '#50605a'; c.fillRect(-5, -7, 9, 10); line(c, -2, -6, -2, 3, '#d9bd80', 2);
      line(c, 3, -5, 13, -1, '#838e72', 4); line(c, -4, -4, 9, -1, '#838e72', 4);
      if (!ENEMY_WEAPON_RIGS[e.type]) line(c, 7, -3, 23, -3, '#192c31', 4);
    }
    circle(c, 0, -15, 5, '#c6ad88');
    if (!civilian) { poly(c, [[-6, -17], [-4, -22], [4, -22], [7, -17]], '#455a56'); line(c, 1, -16, 5, -16, '#d6ac68', 2); }
    c.restore();
    if (!civilian) drawCombatWeapon(c, e);
    if (civilian && civilianLabel) { label(c, civilianLabel, x, y - 30, 9, '#b6dfd1', 'center'); }
  }

  drawEnemy(e, s, t) {
    const c = this.ctx;
    const painted = s.engagement && drawAdversary(this, s, e, t) || s.sortie && drawSortieForce(this, s, e, t) || drawPaintedCombatEnemy(c, e, { time: t, reducedMotion: this.combatReducedMotion,
      shadow: (x, y, width, height) => this.drawShadow(x, y, width, height) });
    if (!painted) {
    if (e.kind === 'infantry') this.drawHuman(e, t);
    else if (e.type === 'skimmer') {
      this.drawShadow(e.x, e.y + e.h / 2, e.w * .56, 6);
      c.save(); c.translate(e.x, e.y); c.scale(e.facing || -1, 1);
      // Shallow hull and long runners distinguish the channel raider from wheeled buggies.
      for (const yy of [13, 21]) {
        poly(c, [[-48, yy - 6], [37, yy - 6], [49, yy - 13], [46, yy], [-43, yy]], '#536d65', '#172f37', 2);
        line(c, -39, yy - 5, 37, yy - 5, '#c0b88c', 2);
      }
      plate(c, [[-43, -10], [-26, -20], [24, -20], [44, -10], [37, 7], [-37, 7]], '#9a9f81', '#365852');
      plate(c, [[-19, -20], [-11, -31], [16, -31], [27, -19]], '#b2b28d', '#4d6c5d');
      poly(c, [[-9, -27], [13, -27], [20, -20], [-14, -20]], '#203e45', '#b6c6a6', 1.5);
      for (let i = 0; i < 4; i++) line(c, -33 + i * 7, -9, -30 + i * 7, 2, '#1f3e43', 3);
      bolt(c, -34, -5, 2); bolt(c, 31, -5, 2);
      c.fillStyle = '#d4b47d'; c.fillRect(34, -8, 5, 3);
      if (e.active && e.phase !== 'attack') for (let i = 0; i < 3; i++) line(c, -51 - i * 7, 17 - i * 3, -42 - i * 7, 17 - i * 3, '#b3d5c277', 1.5);
      c.restore();
    }
    else if (e.kind === 'vehicle') {
      this.drawShadow(e.x, e.y + e.h / 2, 53, 7);
      c.save(); c.translate(e.x, e.y); c.scale(e.facing || -1, 1);
      for (const x of [-29, 28]) { circle(c, x, 15, 16, '#13292d', '#5d6d61', 4); circle(c, x, 15, 7, '#79836d', '#1c363a', 3); }
      plate(c, [[-43, -10], [-25, -23], [12, -23], [41, -8], [39, 10], [-44, 10]], '#a58e70', '#4b5d54');
      poly(c, [[-22, -18], [-2, -18], [8, -6], [-30, -6]], '#293f43', '#bca784', 2);
      line(c, -41, -5, -49, -5, '#c9af72', 3); c.fillStyle = '#df8e5f'; c.fillRect(35, 0, 5, 4);
      c.fillStyle = '#344b4c'; c.fillRect(-7, -22, 22, 8);
      bolt(c, -34, 4); bolt(c, 29, 4); c.restore();
    } else if (e.kind === 'air') {
      c.save(); c.translate(e.x, e.y); c.rotate(Math.sin(t * 2 + e.x) * 0.06);
      glow(c, 0, 14, 36, '#a7ddce22');
      line(c, -35, 0, 35, 0, '#182f36', 7);
      for (const x of [-32, 32]) { c.fillStyle = '#203d43'; c.beginPath(); c.ellipse(x, 0, 18, 5, 0, 0, TAU); c.fill(); line(c, x - 16, -2, x + 16, -2, '#98b2a1', 1.5); }
      plate(c, [[-21, -10], [13, -10], [25, -1], [17, 12], [-16, 12], [-26, 0]], '#9ba48c', '#395b59');
      circle(c, -10, 1, 5, '#192d35', '#d8ad6e', 2); circle(c, -10, 1, 2, '#f0c482');
      c.restore();
    } else if (e.kind === 'fauna') {
      if (!drawPaintedThyrFauna(c, e, { time: s.elapsed ?? t, reducedMotion: this.combatReducedMotion,
        shadow: (x, y, width, height) => this.drawShadow(x, y, width, height) })) {
      c.save(); c.translate(e.x, e.y); c.scale(e.facing, 1);
      const motion = thyrMotion(e, s.elapsed ?? t), walking = motion.moving && e.active !== false && e.phase !== 'attack' && !this.combatReducedMotion;
      for (let i = 0; i < 4; i++) { const x = -20 + i * 12, step = walking ? Math.sin(motion.distance / Math.max(12, e.w * .65) * TAU + i * 2) * 6 : 0; line(c, x, 2, x - 7 + step, 17, '#273f3d', 4); }
      plate(c, [[-28, -1], [-16, -19], [10, -20], [28, -5], [21, 7], [-23, 8]], '#8f9d79', '#405f4e');
      for (let i = 0; i < 5; i++) poly(c, [[-18 + i * 9, -12], [-20 + i * 9, -27 - hash(i) * 8], [-10 + i * 9, -14]], '#b0b38b');
      circle(c, 22, -1, 3, '#dac884'); line(c, 24, 3, 35, 6, '#a5ae86', 3); c.restore();
      }
    } else if (e.kind === 'turret') {
      c.save(); c.translate(e.x, e.y);
      plate(c, [[-30, 35], [-23, -11], [20, -11], [30, 35]], '#727e6c', '#304a4c');
      plate(c, [[-24, -31], [22, -31], [27, -10], [-29, -10]], '#a39e80', '#4a665d');
      line(c, -16, 9, 16, 9, '#b58b59', 4); bolt(c, -15, 23); bolt(c, 14, 23); c.restore();
    } else if (e.kind === 'walker') {
      const ground = terrainAt(e.x, s.planetId);
      drawCerbere(c, e, { ground, time: t, reducedMotion: this.combatReducedMotion });
      label(c, e.phase === 'standdown' ? `${sortieForceName(s, e) || 'CERBÈRE'} · ${s.sortie ? 'FEU SUSPENDU' : 'REPLI AUTORISÉ'}` : sortieForceName(s, e) || 'CERBÈRE', e.x, ground - 265, 13, e.phase === 'standdown' ? '#a6c3aa' : '#f2ad83', 'center');
    }
    if (e.kind !== 'infantry') drawCombatWeapon(c, e);
    }
    if (e.hp < e.maxHp) {
      const width = e.kind === 'walker' ? 130 : Math.max(30, Math.min(70, e.w));
      const y = e.kind === 'walker' ? terrainAt(e.x, s.planetId) - 250 : e.y - e.h / 2 - 12;
      c.fillStyle = '#152a31'; c.fillRect(e.x - width / 2, y, width, 4);
      c.fillStyle = '#e0a078'; c.fillRect(e.x - width / 2, y, width * Math.max(0, e.hp / e.maxHp), 4);
    }
    if (e.flash > 0) glow(c, e.x, e.y, e.w, '#ffe1a54d');
  }

  drawTelegraph(e, s, t) {
    if (e.phase !== 'attack') return;
    const c = this.ctx;
    c.save(); c.setLineDash([8, 9]);
    const color = e.type === 'rocket' || e.type === 'boss' ? '#ec9b65' : '#d9bb8677';
    const origin = (enemyWeaponPose(e, { aiming: true }) || cerbereWeaponPose(e, { aiming: true }))?.muzzle || [e.x, e.y];
    line(c, origin[0], origin[1], e.targetX, e.targetY, color, e.type === 'boss' ? 2 : 1);
    c.setLineDash([]);
    circle(c, e.targetX, e.targetY, 17 + (1 - e.telegraph) * 13, null, color, 1.5);
    line(c, e.targetX - 7, e.targetY, e.targetX + 7, e.targetY, color, 1);
    circle(c, e.x, e.y - e.h / 2 - 24, 9, '#20333b', color, 1.5);
    label(c, '!', e.x, e.y - e.h / 2 - 20, 12, '#ffcf94', 'center');
    c.restore();
  }

  drawRelay(r, s) {
    const c = this.ctx, ground = r.y + r.h / 2;
    c.save(); c.translate(r.x, ground);
    if (r.destroyed) {
      if (!drawPaintedFieldProp(c, 'wreck')) {
        poly(c, [[-43, 0], [-30, -16], [-13, -10], [2, -40], [15, -16], [38, -5], [46, 0]], '#35494a', '#90896e', 2);
        line(c, -15, -14, 30, -55, '#5c6f65', 6); line(c, 30, -55, 39, -51, '#a58e62', 2);
      }
      c.restore(); return;
    }
    if (!drawPaintedFieldProp(c, 'relay')) {
      plate(c, [[-37, 0], [-27, -26], [28, -26], [39, 0]], '#89937d', '#314b4d');
      plate(c, [[-23, -24], [-18, -126], [16, -126], [24, -24]], '#899b85', '#334f50');
      c.fillStyle = '#213e44'; c.fillRect(-13, -95, 25, 51);
      for (let i = 0; i < 5; i++) line(c, -8, -87 + i * 8, 7, -87 + i * 8, i === 0 ? '#d8a36a' : '#738d7a', 3);
      circle(c, 0, -128, 20, '#415f5b', '#c8bd91', 2);
      line(c, -12, -141, 17, -117, '#a4ad8a', 3); circle(c, 0, -128, 5, '#d4ad70');
      line(c, 0, -146, 0, -172, '#485f5b', 3); circle(c, 0, -174, 3, '#f2bf78');
      bolt(c, -17, -30); bolt(c, 17, -30);
    }
    label(c, 'RELAIS', 0, -193, 11, '#e4bd84', 'center');
    c.fillStyle = '#1a3037'; c.fillRect(-27, -185, 54, 3); c.fillStyle = '#d9b077'; c.fillRect(-27, -185, 54 * r.hp / r.maxHp, 3);
    c.restore();
  }

  drawEvidence(s, t) {
    const c = this.ctx, e = s.evidence;
    if (!this.visible(e.x, 200)) return;
    const y = terrainAt(e.x, s.planetId);
    c.save(); c.translate(e.x, y);
    if (!drawPaintedFieldProp(c, 'terminal')) {
      plate(c, [[-27, 0], [-22, -69], [17, -69], [26, 0]], '#778b7a', '#2a484d');
      plate(c, [[-27, -67], [-20, -83], [27, -76], [28, -45], [-27, -47]], '#80927c', '#3f605c');
      poly(c, [[-19, -69], [18, -67], [18, -52], [-20, -54]], '#152e36', '#a6af8c', 1.5);
    }
    for (let i = 0; i < 3; i++) line(c, -14, -64 + i * 4, 8 + (i % 2) * 7, -63 + i * 4, e.collected ? '#9dc8b6' : '#e9bd79', 1.3);
    line(c, -12, -23, 12, -23, '#9ab09a', 2); circle(c, 15, -35, 2, '#dbb77d');
    glow(c, 0, -61, 70, e.collected ? '#8ad2bd12' : '#ecbd7628');
    const pulse = e.collected ? 1 : 0.5 + Math.sin(t * 3) * 0.3;
    c.globalAlpha = pulse;
    poly(c, [[0, -136], [8, -128], [0, -120], [-8, -128]], e.collected ? '#a6d5bc' : '#f0c78b');
    c.globalAlpha = 1;
    const evidenceLabel = s.network ? e.collected ? 'DOSSIER CONSIGNÉ' : 'TERMINAL DE LIAISON' : s.campaign ? e.collected ? 'MANIFESTE LU' : s.campaign.filtersDelivered ? 'MANIFESTE DES FILTRES' : 'POSTE · ATTEND LE CAMION' : e.collected ? 'REGISTRE RÉCUPÉRÉ' : 'REGISTRE';
    label(c, evidenceLabel, 0, -149, 11, e.collected ? '#c3dfc5' : '#f0c78b', 'center');
    if (e.scanning) {
      c.fillStyle = '#172e35'; c.fillRect(-60, -111, 120, 5); c.fillStyle = '#f0c78b'; c.fillRect(-60, -111, 120 * e.scanProgress, 5);
      label(c, `${Math.round(e.scanProgress * 100)} %`, 0, -91, 11, '#f2d6a7', 'center');
    }
    c.restore();
  }

  drawSupply(item, t) {
    const c = this.ctx;
    c.save(); c.translate(item.x, item.y);
    if (!drawPaintedFieldProp(c, 'supply')) {
      plate(c, [[-24, -15], [21, -15], [27, -7], [27, 18], [-24, 18]], '#85947d', '#3a5756');
      c.fillStyle = '#c7baa0'; c.fillRect(-3, -10, 7, 22); c.fillRect(-11, -3, 23, 7);
      line(c, -22, -10, -22, 14, '#3b5150', 2); line(c, 20, -10, 20, 14, '#3b5150', 2);
    }
    label(c, 'RAVITAILLEMENT', 0, -29, 9, '#bdd4b4', 'center');
    c.restore();
  }

  drawExtraction(s, t) {
    const e = { ...s.extraction, y: groundUnder(s, s.extraction.x) }, c = this.ctx;
    if (!this.visible(e.x, 250)) return;
    const color = e.active ? '#acd3b1' : '#9ca897';
    for (const side of [-1, 1]) {
      line(c, e.x + side * 85, e.y, e.x + side * 85, e.y - 108, '#3f5c5b', 6);
      circle(c, e.x + side * 85, e.y - 108, 4, color);
      if (e.active) glow(c, e.x + side * 85, e.y - 108, 32, '#b9e2a830');
    }
    c.save(); c.setLineDash([12, 7]); c.strokeStyle = color; c.lineWidth = 2;
    c.beginPath(); c.ellipse(e.x, e.y - 1, e.radius, 16, 0, 0, TAU); c.stroke(); c.restore();
    label(c, s.campaign ? e.active ? 'RETOUR AU HANGAR' : 'RAMPE DE RETOUR' : e.active ? 'EXTRACTION AUTORISÉE' : 'POINT D’EXTRACTION', e.x, e.y - 139, 12, color, 'center');
  }

  drawCampaignLandmarks(s, t) {
    if (s.channel || s.dike || s.ambulance || s.departure || s.livingRoute || s.chemical || s.voice || s.relay || s.foundry || s.workshop || s.sortie || s.engagement) return;
    if (s.train) { this.drawRailHarpoons(s, t); return; }
    if (s.network) { this.drawNetworkStations(s, t); return; }
    if (s.industrial) { this.drawIndustrialStation(s, t); return; }
    const c = this.ctx, a = s.campaign, passage = s.mission.passage;
    if (this.visible(passage.stationX, 180)) {
      const x = passage.stationX, y = terrainAt(x, s.planetId);
      c.save(); c.translate(x, y);
      if (!drawPaintedVesperWinch(c, { kind: 'slab', working: a.passageWorking, time: t, reducedMotion: this.combatReducedMotion })) {
        plate(c, [[-38, 0], [-29, -49], [27, -49], [36, 0]], '#9a9f85', '#354e4c');
        circle(c, 0, -31, 16, '#273c3d', '#c7ad76', 3);
        line(c, -15, -31, 15, -31, '#aa9870', 3); line(c, 0, -46, 0, -16, '#aa9870', 3);
      }
      line(c, 29, -21, passage.pipeFrom - x, -2, '#a79c77', 2);
      label(c, a.passageSecured ? 'DALLES VERROUILLÉES' : a.pipeIntact ? 'E · TREUIL DES DALLES' : 'RÉPARATION À PRÉVOIR', 0, -132, 11, a.passageSecured ? '#b7d8b9' : '#f0c78b', 'center');
      label(c, a.passageSecured ? 'CONDUITE PROTÉGÉE' : a.pipeIntact ? '4,5 s · rester à proximité' : '2 lots de pièces', 0, -113, 10, '#b9c6b0', 'center');
      if (a.passageWorking) {
        c.fillStyle = '#163039'; c.fillRect(-60, -69, 120, 5);
        c.fillStyle = '#d6bd83'; c.fillRect(-60, -69, 120 * a.passageProgress, 5);
      }
      c.restore();
    }
    if (this.visible((passage.pipeFrom + passage.pipeTo) / 2, 230)) {
      const from = passage.pipeFrom, to = passage.pipeTo, mid = (from + to) / 2;
      // Top surfaces coincide with terrainAt, where the simulation's foot contacts are tested.
      for (let x = from; x < to; x += 20) {
        const end = Math.min(to, x + 20), y1 = terrainAt(x, s.planetId), y2 = terrainAt(end, s.planetId);
        if (!a.pipeIntact && x < mid + 28 && end > mid - 28) continue;
        if (!drawPaintedVesperGroundStrip(c, { part: 'pipe', from: x, to: end, groundAt: px => terrainAt(px, s.planetId), offset: 1.5 })) {
          line(c, x, y1 + 8, end, y2 + 8, a.pipeIntact ? '#b9a06e' : '#5c6460', 13);
          line(c, x, y1 + 3, end, y2 + 3, '#d3bd87', 2);
        }
      }
      if (a.passageSecured || a.passageWorking) {
        const progress = a.passageSecured ? 1 : a.passageProgress;
        for (let x = from - 14; x < from - 14 + (to - from + 28) * progress; x += 28) {
          const end = Math.min(x + 27, to + 14), y1 = terrainAt(x, s.planetId), y2 = terrainAt(end, s.planetId);
          if (!drawPaintedVesperGroundStrip(c, { part: 'slab', from: x, to: end, groundAt: px => terrainAt(px, s.planetId) })) {
            poly(c, [[x, y1], [end, y2], [end, y2 + 13], [x, y1 + 13]], '#6f8a7c', '#c4c19b', 1);
            line(c, x + 5, y1 + 2, end - 4, y2 + 2, '#d8c27f', 2);
          }
        }
      }
      if (!a.pipeIntact) {
        for (let i = 0; i < 6; i++) {
          c.globalAlpha = 0.25 - i * 0.025;
          circle(c, mid + Math.sin(t * 2 + i) * (7 + i * 2), terrainAt(mid, s.planetId) - 6 - i * 13, 10 + i * 4, '#c4d0c1');
        }
        c.globalAlpha = 1;
      }
      label(c, a.passageSecured ? 'PASSAGE PROTÉGÉ' : a.pipeIntact ? 'CONDUITE FRAGILE' : 'CONDUITE ROMPUE', mid, terrainAt(mid, s.planetId) + 45, 10, a.pipeIntact ? '#d4c28f' : '#e7a77f', 'center');
      for (const x of [from - 20, to + 20]) {
        const y = terrainAt(x, s.planetId);
        line(c, x, y, x, y - 32, '#b39c65', 3);
        poly(c, [[x - 5, y - 30], [x + 7, y - 30], [x + 7, y - 19], [x - 5, y - 19]], '#d0b477');
      }
    }
    if (this.visible(s.mission.deliveryX, 260)) {
      const x = s.mission.deliveryX, y = terrainAt(x, s.planetId);
      c.save(); c.translate(x, y);
      if (!drawPaintedVesperPart(c, { part: 'depot', x: -19 })) {
      plate(c, [[-133, 0], [-133, -100], [-99, -121], [69, -121], [95, -99], [95, 0]], '#687b73', '#2d464b');
      c.fillStyle = '#162f35'; c.fillRect(-105, -77, 88, 77);
      c.fillStyle = '#b9af83'; c.fillRect(8, -80, 60, 12);
      }
      label(c, 'POSTE 42', -17, -137, 13, '#d8c395', 'center');
      label(c, a.filtersDelivered ? '24 CAISSES DÉCHARGÉES' : 'FILTRES ATTENDUS', -17, -155, 10, '#acd5bf', 'center');
      if (a.filtersDelivered) {
        for (let i = 0; i < 24; i++) {
          const cx = -300 + (i % 8) * 27, cy = terrainAt(x + cx + 12, s.planetId) - y - Math.floor(i / 8) * 17;
          if (!drawPaintedVesperPart(c, { part: 'filter-crate', x: cx + 12, y: cy - 1 })) {
          c.fillStyle = '#85957d'; c.fillRect(cx, cy - 15, 24, 14); c.strokeStyle = '#c5bd95'; c.lineWidth = 1; c.strokeRect(cx, cy - 15, 24, 14);
          line(c, cx + 12, cy - 14, cx + 12, cy - 2, '#465d55', 2);
          }
        }
      }
      c.restore();
    }
  }

  drawIndustrialStation(s, t) {
    const c = this.ctx, site = s.industrial;
    const pump = site.pump;
    if (this.visible(pump.x, 150)) {
      c.save(); c.translate(pump.x, pump.y);
      if (!drawPaintedVesperPart(c, { part: 'pump', state: pump.connected ? 'connected' : 'disconnected', y: pump.h / 2 })) {
      plate(c, [[-pump.w / 2, pump.h / 2], [-pump.w / 2, -pump.h / 2], [pump.w / 2, -pump.h / 2], [pump.w / 2, pump.h / 2]], '#a1a182', '#344e4f');
      circle(c, -13, 0, 17, '#293f43', '#b9af83', 3);
      line(c, -25, 0, -1, 0, pump.connected ? '#afd6bd' : '#c19866', 4);
      line(c, -13, -12, -13, 12, pump.connected ? '#afd6bd' : '#c19866', 4);
      c.fillStyle = '#1c343b'; c.fillRect(12, -15, 16, 23);
      circle(c, 20, -7, 3, pump.connected ? '#9cdbbd' : '#e0a272');
      line(c, 29, 13, 62, 13, '#647e72', 11); line(c, 62, 13, 75, 29, '#647e72', 11);
      }
      label(c, 'C-42', 0, 40, 10, '#c5c9ad', 'center');
      c.restore();
    }
    for (const turbine of site.turbines) {
      if (!this.visible(turbine.x, 200)) continue;
      c.save(); c.translate(turbine.x, turbine.y);
      const left = -turbine.w / 2, top = -turbine.h / 2;
      const paintedTurbine = drawPaintedVesperTurbine(c, { y: turbine.h / 2, cooled: turbine.cooled, time: t, reducedMotion: this.combatReducedMotion });
      if (!paintedTurbine) {
      plate(c, [[left, turbine.h / 2], [left, top + 13], [left + 14, top], [-left - 14, top], [-left, top + 13], [-left, turbine.h / 2]], '#9b9c83', '#31494b');
      circle(c, 0, -8, 36, '#192f37', '#c2b083', 4);
      c.save(); c.translate(0, -8); c.rotate(this.combatReducedMotion ? 0 : t * (turbine.cooled ? .15 : 2.3));
      for (let i = 0; i < 5; i++) {
        c.save(); c.rotate(i * TAU / 5);
        poly(c, [[4, -6], [28, -13], [30, -3], [12, 9]], turbine.cooled ? '#6f9488' : '#a18b64', '#2b4649', 1);
        c.restore();
      }
      c.restore(); circle(c, 0, -8, 9, '#82998a', '#1a323a', 2);
      const heatColor = turbine.cooled ? '#a2d5bd' : '#ecb376';
      glow(c, 0, -8, 64, turbine.cooled ? '#91d1b014' : '#df97532a');
      for (let i = 0; i < 4; i++) line(c, -25 + i * 16, 36, -25 + i * 16, 53, '#1b343a', 5);
      line(c, -35, top + 9, 35, top + 9, heatColor, 3);
      line(c, -58, 44, -42, 44, '#819682', 10); circle(c, -58, 44, 10, '#314b4b', heatColor, 2);
      label(c, turbine.id.endsWith('1') ? 'T-01' : 'T-02', 0, 61, 9, '#d0ceb1', 'center');
      } else {
        glow(c, 0, -8, 64, turbine.cooled ? '#91d1b014' : '#df97532a');
        label(c, turbine.id.endsWith('1') ? 'T-01' : 'T-02', 0, 61, 9, '#d0ceb1', 'center');
      }
      if (!turbine.cooled) for (let i = 0; i < 4; i++) {
        const phase = (t * .3 + i * .25) % 1;
        c.globalAlpha = (1 - phase) * .16;
        circle(c, 12 + Math.sin(phase * 4 + i) * 18, top - phase * 96, 8 + phase * 24, '#cab6a0');
      }
      c.restore();
    }
    const contact = site.contact;
    if (this.visible(contact.x, 130)) {
      c.save(); c.translate(contact.x, contact.y);
      if (!drawPaintedVesperPart(c, { part: 'radio', state: contact.contacted ? 'contacted' : contact.available ? 'available' : 'unavailable', y: contact.h / 2 })) {
      plate(c, [[-contact.w / 2, contact.h / 2], [-contact.w / 2, -contact.h / 2], [contact.w / 2, -contact.h / 2], [contact.w / 2, contact.h / 2]], '#819681', '#28484c');
      c.fillStyle = '#162d35'; c.fillRect(-16, -23, 32, 22);
      const color = contact.available ? '#a8d9c5' : '#586e66';
      for (let i = 0; i < 5; i++) line(c, -12 + i * 6, -13, -12 + i * 6, -13 - (contact.working ? 3 + Math.sin(t * 6 + i) * 5 : 2), color, 2);
      circle(c, 0, 16, 7, '#1d363e', color, 2);
      line(c, 13, -contact.h / 2, 13, -contact.h / 2 - 43, '#9cad90', 2);
      circle(c, 13, -contact.h / 2 - 44, 3, color);
      }
      c.restore();
    }
    const post = site.post;
    if (this.visible(post.x, 250)) {
      c.save(); c.translate(post.x, post.y);
      const half = post.w / 2, top = -post.h / 2, bottom = post.h / 2;
      const paintedPost = drawPaintedVesperPart(c, { part: 'maintenance', state: post.destroyed ? 'destroyed' : post.hp < post.maxHp * .75 ? 'damaged' : 'normal', y: bottom });
      if (!paintedPost) {
      if (post.destroyed) {
        poly(c, [[-half, bottom], [-half + 8, bottom - 48], [-half / 2, bottom - 28], [-10, bottom - 70], [25, bottom - 32], [half, bottom - 43], [half, bottom]], '#374649', '#8e8e76', 2);
        for (let i = 0; i < 6; i++) {
          const xx = -half + 12 + i * 23;
          line(c, xx, bottom - 8, xx + 6, bottom - 27 - hash(i + post.x) * 30, '#96977e', 3);
        }
        glow(c, 0, bottom - 22, 80, '#dc97521c');
      } else {
        plate(c, [[-half, bottom], [-half, top], [half, top], [half, bottom]], '#95947c', '#2d454a');
        c.fillStyle = '#243e44'; c.fillRect(-half + 7, top + 7, post.w - 14, 25);
        label(c, 'MAINTENANCE', 0, top + 24, 12, '#d2c39d', 'center');
        for (let i = 0; i < 3; i++) {
          const xx = -half + 17 + i * 45;
          c.fillStyle = '#152e37'; c.fillRect(xx, top + 46, 32, 35);
          c.fillStyle = s.evidence.collected ? '#8eac95' : '#c4b784'; c.fillRect(xx + 3, top + 50, 26, 25);
          line(c, xx + 16, top + 50, xx + 16, top + 76, '#344a4a', 2);
        }
        plate(c, [[-20, bottom], [-20, bottom - 59], [22, bottom - 59], [22, bottom]], '#728777', '#243e45');
        c.fillStyle = '#18333c'; c.fillRect(-12, bottom - 50, 26, 24);
        for (let i = 0; i < 4; i++) line(c, -8, bottom - 45 + i * 5, 8, bottom - 45 + i * 5, s.evidence.collected ? '#b4dac1' : '#edc98b', 1);
        line(c, -half, top + 36, half, top + 36, '#c0ad7a', 3);
        if (post.hp < post.maxHp * .75) {
          line(c, half - 13, top + 37, half - 36, top + 63, '#172c32', 4);
          line(c, half - 36, top + 63, half - 18, top + 94, '#172c32', 3);
        }
      }
      } else if (!post.destroyed) {
        drawPaintedVesperPart(c, { part: 'record-terminal', y: bottom });
        for (let i = 0; i < 4; i++) line(c, -10, bottom - 48 + i * 5, 10, bottom - 48 + i * 5, s.evidence.collected ? '#b4dac1' : '#edc98b', 1);
      }
      if (post.flash > 0) glow(c, 0, 0, post.w, '#ed9b583f');
      c.restore();
    }
  }

  drawIndustrialLabels(s) {
    const c = this.ctx, site = s.industrial;
    const entries = [
      [site.pump, 'CIRCUIT DE REFROIDISSEMENT', site.pump.connected ? 'CIRCUIT LOCAL ALIMENTÉ' : site.pump.working ? 'MISE EN PRESSION EN COURS' : 'E · RELANCER LA POMPE PORTATIVE', site.pump.connected ? '#a6d4ba' : '#e4c38d', site.pump.working ? site.pump.progress : null],
      ...site.turbines.map((turbine, index) => [turbine, `TURBINE ${index + 1} · ${Math.round(turbine.temperature)} °C`, turbine.cooled ? 'CIRCUIT STABILISÉ' : turbine.working ? 'REFROIDISSEMENT EN COURS' : 'E · OUVRIR LA VANNE', turbine.cooled ? '#a6d4ba' : '#e4b27c', turbine.working ? turbine.progress : null]),
      [site.contact, 'CANAL DU DISPENSAIRE', site.contact.contacted ? 'ÉCHANGE RECUEILLI' : site.contact.working ? 'LIAISON EN COURS' : site.contact.available ? 'E · ÉTABLIR LA LIAISON' : 'CONTACT INDISPONIBLE', site.contact.available ? '#a5d7c4' : '#a3afa1', site.contact.working ? site.contact.progress : null],
      [site.post, 'POSTE DE MAINTENANCE', s.campaign.logRecovered ? 'PT01 · COPIE CONSERVÉE' : s.campaign.turbinesCooled < 2 ? 'REFROIDIR LES DEUX TURBINES AVANT L’ACCÈS' : s.evidence.scanning ? 'RELEVÉ EN COURS' : site.post.destroyed ? s.campaign.maintenanceInspected ? 'JOURNAL PERDU · CONSTAT CONSIGNÉ' : 'JOURNAL DÉTRUIT · E POUR CONSTATER' : 'E · INSPECTER LE JOURNAL', site.post.destroyed ? '#e0a17d' : '#e4c38d', s.evidence.scanning ? s.evidence.scanProgress : null],
    ];
    for (const [object, title, detail, color, progress] of entries) {
      if (!this.visible(object.x, 0)) continue;
      const near = Math.abs(s.player.x - object.x) < s.player.width + 210;
      const y = Math.max(290, Math.min(object.y - object.h / 2 - 75, near ? s.player.y - 118 : 900));
      const labelX = clamp(object.x, this.cameraX + 163, this.cameraX + W - 163);
      if (labelX !== object.x) line(c, labelX, y + 52, object.x, object.y - object.h / 2, '#a6bba155', 1);
      c.fillStyle = '#102a31ed'; c.fillRect(labelX - 153, y, 306, 52);
      line(c, labelX - 153, y, labelX + 153, y, color, 1);
      label(c, title, labelX, y + 18, 11, color, 'center');
      label(c, detail, labelX, y + 36, 9, '#bfceb9', 'center');
      if (progress !== null) {
        c.fillStyle = '#28443f'; c.fillRect(labelX - 153, y + 49, 306, 3);
        c.fillStyle = color; c.fillRect(labelX - 153, y + 49, 306 * progress, 3);
      }
    }
  }

  drawNetworkStations(s, t) {
    const c = this.ctx;
    for (const station of s.network.stations) {
      if (!this.visible(station.x, 300)) continue;
      const ground = terrainAt(station.x, s.planetId), half = station.w / 2;
      const top = station.y - station.h / 2 - ground;
      const live = !station.destroyed && !station.disabled;
      const color = station.kind === 'military' ? '#d5b379' : '#a4d4c5';
      c.save(); c.translate(station.x, ground);
      const networkPart = station.kind === 'military' ? 'military' : station.kind === 'dispensary' ? 'dispensary' : 'housing';
      const paintedStation = drawPaintedVesperPart(c, { part: networkPart, state: vesperNetworkState(station), width: station.w, height: station.h });
      if (!paintedStation) {
      if (station.destroyed) {
        poly(c, [[-half - 10, 0], [-half + 5, -32], [-half / 2, -19], [-12, -61], [18, -24], [half - 9, -43], [half + 14, 0]], '#344345', '#8a8571', 2);
        for (let i = 0; i < 5; i++) {
          const xx = -half + i * half / 2;
          line(c, xx, -5, xx + 8, -30 - hash(i + station.x) * 20, '#777e70', 4);
        }
        line(c, -12, -55, half + 34, -84, '#9c9980', 4);
        circle(c, half + 35, -85, 14, '#33494b', '#7e8877', 2);
        glow(c, 0, -13, half + 30, '#ef985319');
      } else if (station.kind === 'military') {
        plate(c, [[-half, -4], [-half + 8, top + 23], [half - 8, top + 23], [half, -4]], '#8b947e', '#34494c');
        for (const yy of [top + 43, top + 83, top + 123]) {
          line(c, -half + 8, yy, half - 8, yy + 28, '#243b40', 5);
          line(c, -half + 8, yy + 28, half - 8, yy, '#bbc09c', 2);
        }
        circle(c, 0, top + 12, 23, '#425b59', '#bfc09a', 3);
        line(c, -14, top - 3, 18, top + 25, '#d1b47e', 3);
        line(c, 0, top - 10, 0, top - 32, '#638174', 4);
        circle(c, 0, top - 34, 3.5, live ? '#efc37b' : '#526662');
        poly(c, [[-half - 12, 0], [-half - 7, -20], [half + 7, -20], [half + 12, 0]], '#6c7d6c', '#233b40', 2);
      } else {
        // These occupied buildings sit behind the service lane. Their shell
        // matches the simulated projectile hitbox; the ground terminal is exposed.
        plate(c, [[-half, 0], [-half, top + 10], [half, top + 10], [half, 0]], '#747e6d', '#293f43');
        plate(c, [[-half - 9, top + 11], [-half + 4, top - 3], [half - 3, top - 3], [half + 10, top + 11]], '#a3a68b', '#596f65');
        line(c, -half + 7, top + 70, half - 7, top + 70, '#a5aa8866', 2);
        for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
          const wx = -half + 17 + col * (station.w - 37) / 4, wy = top + 24 + row * 54;
          const windowColor = live ? station.kind === 'dispensary' ? '#bddbc4' : '#d8bc83' : '#30494b';
          c.fillStyle = '#132b33'; c.fillRect(wx - 3, wy - 3, 25, 36);
          c.fillStyle = windowColor; c.fillRect(wx, wy, 19, 28);
          line(c, wx + 9, wy, wx + 9, wy + 28, '#2d4546', 2);
          line(c, wx, wy + 14, wx + 19, wy + 14, '#2d4546', 2);
          if (live) glow(c, wx + 9, wy + 14, 30, '#e0c89413');
        }
        plate(c, [[-17, 0], [-17, -44], [18, -44], [18, 0]], '#7c8d7a', '#284147');
        c.fillStyle = live ? '#cfbf91' : '#405453'; c.fillRect(-10, -37, 20, 24);
        if (station.kind === 'dispensary') {
          c.fillStyle = '#233f44'; c.fillRect(-36, top - 29, 72, 24);
          label(c, 'SOINS', 0, top - 12, 13, '#b9dfce', 'center');
        } else {
          line(c, -half - 28, top + 30, half + 22, top + 40, '#a89e7a', 1);
          for (let i = 0; i < 5; i++) {
            const xx = -half - 15 + i * 39;
            c.fillStyle = i % 2 ? '#697c70' : '#a29d7e'; c.fillRect(xx, top + 32 + i * 2, 17, 25);
          }
        }
        line(c, half - 19, top, half - 19, top - 37, '#859783', 4);
        line(c, half - 35, top - 27, half - 3, top - 27, '#adbb98', 2);
        circle(c, half - 19, top - 38, 3, live ? color : '#445c59');
        if (station.hp < station.maxHp * .75) {
          line(c, -half + 8, top + 75, -half + 28, top + 100, '#172c32', 4);
          line(c, -half + 28, top + 100, -half + 12, top + 129, '#172c32', 3);
        }
      }
      }
      if (!station.destroyed) {
        const secured = station.secured;
        const terminalOffset = half + 30, terminalY = terrainAt(station.x + terminalOffset, s.planetId) - ground;
        line(c, half - 5, -13, terminalOffset, terminalY - 10, '#9fa78b', 3);
        c.save(); c.translate(terminalOffset, terminalY);
        if (!drawPaintedVesperPart(c, { part: 'ground-terminal', state: secured ? 'protected' : 'exposed' })) {
        plate(c, [[-18, 0], [-16, -25], [16, -25], [18, 0]], secured ? '#83a38f' : '#a48f68', '#2a4245');
        if (secured) {
          for (let i = -1; i <= 1; i++) line(c, i * 9 - 3, -20, i * 9 + 2, -7, '#b8d1b4', 2);
        } else {
          c.fillStyle = '#182e34'; c.fillRect(-12, -21, 24, 14);
          line(c, -10, -13, -4, -19, '#d4a264', 2); line(c, -4, -19, 10, -10, '#abccbb', 2);
        }
        }
        c.restore();
        if (live) {
          c.save(); c.globalAlpha = .23 + Math.sin(t * 2 + station.x) * .08;
          c.strokeStyle = color; c.lineWidth = 1.5;
          for (let radius = 19; radius < 48; radius += 12) {
            c.beginPath(); c.arc(0, top - 30, radius, -2.6, -.55); c.stroke();
          }
          c.restore();
        }
      }
      if (station.flash > 0) glow(c, 0, top / 2, station.w, '#ed9b583f');
      c.restore();
    }
  }

  drawNetworkLabels(s) {
    const c = this.ctx;
    for (const station of s.network.stations) {
      if (!this.visible(station.x, 170)) continue;
      const spec = s.mission.network.stations.find(item => item.id === station.id || item.kind === station.kind);
      const near = Math.abs(s.player.x - station.x) < s.player.width + 210;
      const y = Math.max(290, Math.min(station.y - station.h / 2 - 65, near ? s.player.y - 115 : 900));
      const color = station.destroyed ? '#e3a080' : station.disabled ? '#a1afa3' : station.verified ? '#a7d8c7' : '#e4c38d';
      c.fillStyle = '#102a31ed'; c.fillRect(station.x - 148, y, 296, 61);
      line(c, station.x - 148, y, station.x + 148, y, color, 1);
      label(c, (spec?.label || station.kind).toUpperCase(), station.x, y + 17, 11, color, 'center');
      const state = station.destroyed ? 'INSTALLATION DÉTRUITE · ÉMISSION PERDUE' : station.disabled ? 'ÉMISSION COUPÉE' : !station.identified ? 'ÉMISSION À IDENTIFIER' : station.kind === 'military' ? 'RELAIS MILITAIRE IDENTIFIÉ' : 'USAGE CIVIL VÉRIFIÉ';
      label(c, state, station.x, y + 33, 9, '#bfceb9', 'center');
      const detail = station.destroyed ? `${station.casualties} PERTE${station.casualties === 1 ? '' : 'S'} CONSTATÉE${station.casualties === 1 ? '' : 'S'}` : station.scanning ? 'IDENTIFICATION EN COURS · RESTEZ À PORTÉE' : station.disabling ? 'COUPURE EN COURS · RESTEZ À PORTÉE' : station.kind === 'military' && station.identified && !station.disabled ? 'E · ISOLER LE RELAIS MILITAIRE' : station.secured ? 'TERMINAL PROTÉGÉ · SURVEILLEZ LES TIRS' : 'E · VÉRIFIER AVANT DE FRANCHIR';
      label(c, detail, station.x, y + 49, 9, '#a4baad', 'center');
      c.fillStyle = '#28443f'; c.fillRect(station.x - 148, y + 58, 296, 3);
      c.fillStyle = color; c.fillRect(station.x - 148, y + 58, 296 * station.hp / station.maxHp, 3);
    }
  }

  drawRailViaduct(s, t) {
    const c = this.ctx, start = Math.floor((this.cameraX - 120) / 24) * 24, end = this.cameraX + W + 120;
    const breakX = s.train.breakX;
    // The maintenance deck follows the simulated walking surface. The damaged
    // rails are a separate route: walkers can reach the ramp after the rail break.
    const ravine = c.createLinearGradient(0, 690, 0, H);
    ravine.addColorStop(0, '#6a6557'); ravine.addColorStop(1, '#122b34');
    c.fillStyle = ravine; c.fillRect(start, 705, end - start, H - 705);
    for (let x = Math.floor(start / 320) * 320; x < end; x += 320) {
      const y = terrainAt(x, s.planetId);
      if (!drawPaintedVesperSceneryPart(c, { part: 'pier', x, y: y + 31, width: 88, height: H + 30 - (y + 31) })) {
        poly(c, [[x - 44, y + 31], [x + 44, y + 31], [x + 32, H + 30], [x - 27, H + 30]], '#34494a', '#718477', 2);
        line(c, x - 18, y + 48, x - 9, H, '#9a9c7f44', 3);
      }
      if (!drawPaintedVesperBrace(c, { x1: x + 28, y1: y + 52, x2: x + 255, y2: terrainAt(x + 320, s.planetId) + 135, thickness: 10 }))
        line(c, x + 28, y + 52, x + 255, terrainAt(x + 320, s.planetId) + 135, '#344d4e', 10);
      if (!drawPaintedVesperBrace(c, { part: 'tie-rod', x1: x + 28, y1: y + 130, x2: x + 255, y2: terrainAt(x + 320, s.planetId) + 47, thickness: 5 }))
        line(c, x + 28, y + 130, x + 255, terrainAt(x + 320, s.planetId) + 47, '#5d6d60', 5);
      label(c, `V-${Math.floor(x / 320 + 1).toString().padStart(2, '0')}`, x - 21, y + 88, 10, '#b6ad87');
    }
    const paintedDeck = drawPaintedVesperDeck(c, { from: start, to: end, groundAt: x => terrainAt(x, s.planetId) });
    for (let x = start; x < end; x += 24) {
      const y = terrainAt(x, s.planetId), ny = terrainAt(x + 24, s.planetId);
      if (!paintedDeck) {
        poly(c, [[x, y], [x + 24, ny], [x + 24, ny + 37], [x, y + 37]], '#6c7668', '#334d4c', 1);
        line(c, x, y + 31, x + 24, ny + 31, '#b5a576', 3);
      }
      // A narrow service walkway stays continuous at the exact foot-contact height.
      line(c, x, y, x + 24, ny, '#c9b78c', 3);
      if (Math.abs(x - breakX) > 64) {
        line(c, x, y + 7, x + 24, ny + 7, '#293f43', 4);
        line(c, x, y + 11, x + 24, ny + 11, '#b5b7a0', 2);
        if (!drawPaintedVesperBrace(c, { part: 'sleeper', x1: x + 4, y1: y + 1, x2: x + 11, y2: y + 13, thickness: 4 }))
          line(c, x + 4, y + 1, x + 11, y + 13, '#243c42', 4);
      } else {
        line(c, x, y + 9, x + 17, y + 20 + Math.sin(x) * 7, '#293f43', 5);
      }
      if (Math.floor(x / 24) % 7 === 0) {
        if (!drawPaintedVesperSceneryPart(c, { part: 'stanchion', x: x + 5, y: y + 1, height: 39 })) {
          line(c, x + 5, y + 1, x + 5, y - 37, '#455c59', 3);
          circle(c, x + 5, y - 37, 2, '#d7b46d');
        }
      }
    }
    if (this.visible(breakX, 210)) {
      const y = terrainAt(breakX, s.planetId);
      for (const x of [breakX - 85, breakX + 85]) {
        line(c, x, terrainAt(x, s.planetId), x, y - 68, '#4c5143', 6);
        circle(c, x, y - 69, 6, '#df8c63');
        if (!s.train.stopped) glow(c, x, y - 69, 30, '#df75592a');
      }
      label(c, 'VOIE ROMPUE', breakX, y - 121, 13, '#f0b389', 'center');
      label(c, 'PASSERELLE LATÉRALE PRATICABLE', breakX, y - 101, 9, '#c7d0b3', 'center');
    }
  }

  drawRailHarpoons(s, t) {
    const c = this.ctx;
    for (const [i, harpoon] of s.train.harpoons.entries()) {
      if (!harpoon.released) {
        const attachment = s.train.wagons[i] || s.train;
        c.save(); c.setLineDash([8, 5]);
        line(c, harpoon.x + 24, harpoon.y - 22, attachment.x, attachment.y + 10, '#c4ab7d66', 2);
        c.restore();
      }
      if (!this.visible(harpoon.x, 200)) continue;
      c.save(); c.translate(harpoon.x, harpoon.y + 22);
      if (!drawPaintedVesperWinch(c, { kind: 'harpoon', released: harpoon.released, working: harpoon.working, time: t, reducedMotion: this.combatReducedMotion })) {
      plate(c, [[-39, 0], [-31, -48], [31, -48], [42, 0]], '#8c9278', '#2f494a');
      circle(c, 0, -27, 18, '#233c42', '#bea578', 3);
      circle(c, 0, -27, 9, harpoon.released ? '#8fbaa3' : '#886341');
      for (let j = 0; j < 4; j++) {
        const angle = j * Math.PI / 2 + (harpoon.working ? t * 2 : 0);
        line(c, Math.cos(angle) * 8, -27 + Math.sin(angle) * 8, Math.cos(angle) * 16, -27 + Math.sin(angle) * 16, '#c2ac80', 2);
      }
      }
      label(c, harpoon.released ? `HARPON ${i + 1} LIBÉRÉ` : `E · DÉFAIRE LE HARPON ${i + 1}`, 0, -112, 11, harpoon.released ? '#b8d5b6' : '#edc180', 'center');
      label(c, harpoon.released ? 'CÂBLE DÉTENDU' : '2,5 s · rester à proximité', 0, -94, 9, '#b6c2ad', 'center');
      if (harpoon.working) {
        c.fillStyle = '#143039'; c.fillRect(-50, -78, 100, 4);
        c.fillStyle = '#e7c285'; c.fillRect(-50, -78, 100 * harpoon.progress, 4);
      }
      c.restore();
    }
  }

  drawTrain(s, t, motion = null, derail = null) {
    const c = this.ctx, train = s.train, state = s.campaign;
    if (motion) for (const [i, harpoon] of train.harpoons.entries()) if (motion.cables[i] > 0 && this.visible(harpoon.x, 260)) railStroke(c, cablePoints(harpoon, motion.cables[i], s.planetId), '#a8946f', 2);
    const cars = [...train.wagons].sort((a, b) => a.x - b.x);
    for (const [index, wagon] of cars.entries()) {
      const next = cars[index + 1] || train;
      if (this.visible(wagon.x, 400) && !(derail > .3)) {
        const options = { painted: typeof c.drawImage === 'function' };
        const from = trainCouplerPose(wagon, train, state, 1, options), to = trainCouplerPose(next, train, state, -1, options);
        line(c, from.x, from.y, to.x, to.y, '#293e40', from.painted || to.painted ? 5 : 8);
        if (from.painted || to.painted) line(c, from.x, from.y - 1, to.x, to.y - 1, '#84907c', 1.5);
      }
    }
    for (const car of [...cars, train]) {
      if (!this.visible(car.x, 260)) continue;
      const lie = derail === null ? null : derailPose(car, train, derail);
      if (lie) { c.save(); c.translate(car.x + lie.dx, car.y + lie.dy); c.rotate(lie.angle); c.translate(-car.x, -car.y); }
      const painted = drawPaintedTrainCar(c, car, train, state, { reducedMotion: this.combatReducedMotion, door: motion?.door, time: motion && !motion.still ? t : null });
      if (lie) c.restore();
      if (painted) continue;
      const locomotive = car === train, occupied = car.kind === 'hostages' || car.id === 'hostages' || car.offset === -352;
      const half = car.w / 2, roof = -car.h / 2, bottom = car.h / 2;
      const integrity = clamp(car.hp / car.maxHp, 0, 1);
      c.save(); c.translate(car.x, car.y);
      for (const x of [-half + 24, half - 24]) {
        circle(c, x, bottom - 3, 15, '#18323a', '#7e8d7b', 3);
        circle(c, x, bottom - 3, 6, '#acac8d');
        const angle = train.moving ? car.x / 15 : 0;
        line(c, x - Math.cos(angle) * 10, bottom - 3 - Math.sin(angle) * 10, x + Math.cos(angle) * 10, bottom - 3 + Math.sin(angle) * 10, '#a0aa8d', 2);
      }
      plate(c, [[-half, roof + 12], [-half + 13, roof], [half - (locomotive ? 26 : 6), roof], [half, roof + (locomotive ? 25 : 10)], [half, bottom - 18], [-half, bottom - 18]], integrity > 0 ? occupied ? '#72938a' : locomotive ? '#a69b76' : '#8c8d73' : '#414b46', '#304b4e');
      line(c, -half + 4, bottom - 20, half - 4, bottom - 20, '#c4b68b', 3);
      if (locomotive) {
        poly(c, [[half - 49, roof + 8], [half - 27, roof + 8], [half - 10, roof + 27], [half - 49, roof + 27]], '#24414b', '#c0c6a3', 1.5);
        c.fillStyle = '#384d47'; c.fillRect(-half + 13, roof + 17, 52, 34);
        for (let i = 0; i < 6; i++) line(c, -half + 19 + i * 8, roof + 20, -half + 19 + i * 8, roof + 45, '#a9ae8a', 2);
        label(c, 'R–08', half - 32, bottom - 28, 13, '#d9d1a4', 'center');
        if (train.moving) {
          for (let i = 0; i < 4; i++) { c.globalAlpha = .15 - i * .025; circle(c, -half - i * 13, roof - 15 - i * 11 + Math.sin(t + i) * 4, 10 + i * 5, '#cfceaf'); }
          c.globalAlpha = 1;
        }
      } else if (occupied) {
        const freed = state.rescueResolved;
        c.fillStyle = '#1b363f'; c.fillRect(-half + 18, roof + 11, car.w - 36, 28);
        for (let i = 0; i < Math.max(0, state.hostagesTotal - state.hostagesLost); i++) {
          if (!freed) { const x = -half + 27 + i * 14; circle(c, x, roof + 21, 4, '#bbd3bd'); line(c, x, roof + 25, x, roof + 36, '#a6c1ae', 5); }
        }
        if (!freed) for (let x = -half + 26; x < half - 18; x += 16) line(c, x, roof + 10, x, roof + 40, '#849e8a', 2);
        else { c.fillStyle = '#1c3740'; c.fillRect(-18, roof + 5, 37, car.h - 25); line(c, -15, roof + 8, -15, bottom - 23, '#a5c6aa', 2); }
      } else {
        for (let x = -half + 12; x < half - 10; x += 20) line(c, x, roof + 5, x, bottom - 25, '#beb59666', 3);
        for (let i = 0; i < 6; i++) poly(c, [[-half + i * 23 + 7, roof], [-half + i * 23 + 14, roof - 9 - hash(i) * 8], [-half + i * 23 + 30, roof]], '#5c7469', '#a1aa84', 1);
        label(c, 'MINERAI / VESPER', 0, roof + 34, 10, '#d1c6a3', 'center');
      }
      if (integrity < .72) {
        const damagedX = -half + car.w * .32;
        line(c, damagedX, roof + 5, damagedX + 12, roof + 25, '#202e30', 3);
        line(c, damagedX + 12, roof + 25, damagedX - 7, bottom - 21, '#202e30', 3);
        if (integrity < .3) { circle(c, half - 23, roof + 38, 12, '#252f2c'); glow(c, half - 23, roof + 38, 34, '#e9915833'); }
      }
      c.restore();
    }
    if (motion) drawRailEffects(c, s, motion, { derail, softFlash: this.softFlash });
  }

  drawTrainLabels(s) {
    const c = this.ctx, train = s.train, state = s.campaign;
    const wagon = train.wagons.find(car => car.kind === 'hostages');
    for (const car of [train, wagon]) {
      if (!car || !this.visible(car.x, 180)) continue;
      const isEngine = car === train;
      const nearWalker = Math.abs(s.player.x - car.x) < s.walker.width + 85;
      const top = Math.min(car.y - car.h / 2 - 60, nearWalker ? s.player.y - s.player.height / 2 - 74 : Infinity);
      line(c, car.x, top + 46, car.x, car.y - car.h / 2 - 4, '#b5c1a85c', 1);
      c.fillStyle = '#12282fdf'; c.fillRect(car.x - 132, top, 264, 48);
      c.strokeStyle = '#a6b29b48'; c.lineWidth = 1; c.strokeRect(car.x - 132, top, 264, 48);
      const title = isEngine ? train.stopped ? 'FREIN VERROUILLÉ' : 'E · FREIN D’URGENCE'
        : state.rescueResolved ? `${state.hostagesRescued} LIBÉRÉS · ${state.hostagesLost} PERDUS` : 'OUVRIERS À BORD · RETENEZ VOS TIRS';
      const subtitle = isEngine ? train.brakeWorking ? `LIAISON ${Math.round(train.brakeProgress * 100)} %` : train.moving ? 'RESTER À PORTÉE PENDANT 4 s' : train.stopped ? 'LOCOMOTIVE SÉCURISÉE' : 'LIBÉRER LES DEUX HARPONS'
        : !train.stopped ? 'ATTENDRE L’ARRÊT DU TRAIN' : !state.rescueResolved ? 'E · OUVRIR LE WAGON' : s.evidence.collected ? state.evidencePreserved ? 'REGISTRE DE VENTE LU' : 'PERTE DU REGISTRE CONSTATÉE' : 'E · INSPECTER LE REGISTRE';
      label(c, title, car.x, top + 16, 10, isEngine ? '#e4c491' : '#b8dfcf', 'center');
      label(c, subtitle, car.x, top + 31, 9, '#b8c6ae', 'center');
      const progress = isEngine ? train.brakeWorking ? train.brakeProgress : car.hp / car.maxHp : state.rescueWorking ? state.rescueProgress : s.evidence.scanning ? s.evidence.scanProgress : car.hp / car.maxHp;
      c.fillStyle = '#25434a'; c.fillRect(car.x - 119, top + 39, 238, 3);
      c.fillStyle = '#b7cda2'; c.fillRect(car.x - 119, top + 39, 238 * clamp(progress, 0, 1), 3);
    }
  }

  drawConvoy(v, t) {
    const c = this.ctx;
    this.drawShadow(v.x, v.y + v.h / 2, 69, 8);
    const painted = drawPaintedCombatConvoy(c, v, { time: t, reducedMotion: this.combatReducedMotion });
    if (!painted) {
    c.save(); c.translate(v.x, v.y);
    for (const x of [-36, -9, 35]) { circle(c, x, 26, 14, '#162f35', '#667e72', 3); circle(c, x, 26, 6, '#9aa48b', '#263e43', 2); }
    plate(c, [[-59, -25], [21, -25], [21, 18], [-59, 18]], '#a0a78d', '#456a64');
    plate(c, [[20, -16], [44, -16], [58, 1], [59, 19], [20, 19]], '#839e8b', '#3c625e');
    poly(c, [[27, -10], [41, -10], [51, 0], [27, 0]], '#2f5359', '#b7c4a5', 1.5);
    for (let i = 0; i < 6; i++) line(c, -51 + i * 11, -18, -51 + i * 11, 13, '#c7c8a655', 1.5);
    if (v.cargo) {
      c.fillStyle = '#284840'; c.fillRect(-51, -11, 63, 20);
      label(c, 'FILTRES', -20, 2, 10, '#d8d6af', 'center');
    } else {
      c.fillStyle = '#c8d7bd'; c.fillRect(-27, -14, 9, 22); c.fillRect(-34, -7, 23, 8);
    }
    c.fillStyle = '#e7d8a7'; c.fillRect(53, 5, 5, 4); c.restore();
    }
    label(c, v.cargo ? v.arrived ? 'SAMI · LIVRAISON TERMINÉE' : v.waitTime > 0 ? `SAMI · ATTENTE ${Math.ceil(v.waitTime)} s` : 'SAMI · 24 CAISSES DE FILTRES' : v.arrived ? 'TRANSPORT À L’ABRI' : v.moving ? 'CONVOI CIVIL' : 'CONVOI · EN ATTENTE', v.x, v.y - 51, 10, '#c1ded0', 'center');
    c.fillStyle = '#183038'; c.fillRect(v.x - 45, v.y - 44, 90, 4); c.fillStyle = '#95c6b3'; c.fillRect(v.x - 45, v.y - 44, 90 * v.hp / v.maxHp, 4);
  }

  drawShots(s) {
    const c = this.ctx;
    for (const p of s.projectiles) {
      if (!this.visible(p.x, 100)) continue;
      const friendly = p.team === 'player';
      if (p.kind && drawArmShot(c, p)) continue;
      if (p.type === 'rocket') {
        for (let i = 0; i < p.trail.length; i++) {
          const point = p.trail[i], age = 1 - i / p.trail.length;
          const radius = 3 + (p.trail.length - i) * 0.7;
          c.globalAlpha = i / p.trail.length * 0.35;
          if (!drawPaintedSmokePuff(c, point.x, point.y, radius, age, '#c0bba2', this.combatReducedMotion)) {
            circle(c, point.x, point.y, radius, '#c0bba2');
          }
        }
        c.globalAlpha = 1; glow(c, p.x, p.y, 17, '#ffcb8055');
        this.drawShotSegment('rocket', p.x - p.vx * 0.014, p.y - p.vy * 0.014, p.x, p.y, friendly ? '#ffdb9a' : '#f39a6e', 4);
      } else {
        this.drawShotSegment('bullet', p.prevX, p.prevY, p.x, p.y, friendly ? '#fbd68e' : '#eb9b75', friendly ? 2.5 : 2);
        this.drawShotSegment('bullet', p.x - p.vx * 0.025, p.y - p.vy * 0.025, p.x, p.y, friendly ? '#f6c87944' : '#d9896844', 3);
      }
    }
  }

  drawShotSegment(type, x1, y1, x2, y2, color, width) {
    if (!drawPaintedProjectile(this.ctx, type, x1, y1, x2, y2, color, width)) {
      line(this.ctx, x1, y1, x2, y2, color, width);
    }
  }

  drawParticles(s) {
    const c = this.ctx;
    for (const p of s.particles) {
      if (!this.visible(p.x, 100)) continue;
      c.globalAlpha = clamp(p.life / p.maxLife, 0, 1) * (p.type === 'smoke' ? 0.32 : 1);
      if (drawPaintedParticle(c, p, { reducedMotion: this.combatReducedMotion })) continue;
      if (drawPaintedImpactParticle(c, p, { reducedMotion: this.combatReducedMotion })) continue;
      if (p.type === 'spark') line(c, p.x, p.y, p.x - p.vx * 0.025, p.y - p.vy * 0.025, p.color, 2);
      else circle(c, p.x, p.y, p.size * (p.type === 'smoke' ? 2 - p.life / p.maxLife : 1), p.color);
    }
    c.globalAlpha = 1;
  }

  drawForeground(s, t) {
    const c = this.ctx;
    if (this.modern && !s.train) this.drawCover(s, t, true);
    if (s.planetId === 'PL03') {
      for (let i = Math.floor(this.cameraX / 460) - 1; i < (this.cameraX + W) / 460 + 1; i++) {
        const x = i * 460 + hash(i) * 120, y = terrainAt(x, s.planetId) + 50;
        if (drawPaintedThyrSceneryPart(c, { part: 'ground-fern', x, y, width: 122, height: 70, tint: this.modern ? undefined : '#254a39' })) continue;
        for (let j = 0; j < 7; j++) {
          const a = -Math.PI + j / 6 * Math.PI;
          const tipX = x + Math.cos(a) * 61, tipY = y + Math.sin(a) * 70;
          c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 38, y - 25, tipX, tipY); c.strokeStyle = '#15382f'; c.lineWidth = 5; c.stroke();
          for (let k = 1; k < 5; k++) { const bx = mix(x, tipX, k / 5), by = mix(y, tipY, k / 5); line(c, bx - 12, by - 7, bx + 10, by + 3, '#254a39', 4); }
        }
      }
    }
  }

  drawAtmosphere(s, t) {
    const c = this.ctx;
    const vignette = c.createRadialGradient(W / 2, 420, 260, W / 2, 420, 1000);
    vignette.addColorStop(0, 'transparent'); vignette.addColorStop(0.7, '#0a1a2015'); vignette.addColorStop(1, '#09171ec0');
    c.fillStyle = vignette; c.fillRect(0, 0, W, H);
    const bottom = c.createLinearGradient(0, 750, 0, 900); bottom.addColorStop(0, 'transparent'); bottom.addColorStop(1, '#08191ed9');
    c.fillStyle = bottom; c.fillRect(0, 750, W, 150);
    for (let i = 0; i < 38; i++) {
      const x = (hash(i * 9) * W + t * (5 + hash(i) * 10) + this.cameraX * 0.03) % W;
      const y = hash(i * 3) * 700 + 70;
      c.globalAlpha = 0.1 + hash(i * 7) * 0.22;
      line(c, x, y, x + 3 + hash(i) * 4, y - 1, s.planetId === 'PL01' ? '#f2d8b1' : '#c5dfc4', 1);
    }
    c.globalAlpha = 1;
  }

  drawMarkers(s) {
    const c = this.ctx;
    const x = s.player.x - this.cameraX;
    const ratio = Math.max(0, s.player.hull / s.player.maxHull);
    if (ratio < 0.3) {
      c.strokeStyle = '#b5664c66'; c.lineWidth = 4; c.strokeRect(3, 3, W - 6, H - 6);
    }
    // Tactical route: one restrained line, objectives and vehicle retain their real world positions.
    const bx = 600, by = this.routeTop ? 50 : 853, bw = 400, toX = (v) => bx + clamp(v / s.mission.length, 0, 1) * bw;
    if (this.routeTop) { c.fillStyle = '#0c1719c4'; c.beginPath(); c.roundRect(bx - 26, by - 26, bw + 104, 44, 6); c.fill(); }
    line(c, bx, by, bx + bw, by, this.routeTop ? '#a9bcb0b0' : '#8da29740', 2);
    for (const r of s.relays) circle(c, toX(r.x), by, 3, r.destroyed ? '#607d72' : '#c59464');
    if (s.campaign && s.mission.passage) {
      circle(c, toX(s.mission.passage.stationX), by, 4, s.campaign.passageSecured ? '#91bea8' : '#d4ae73');
      line(c, toX(s.mission.passage.pipeFrom), by + 5, toX(s.mission.passage.pipeTo), by + 5, s.campaign.pipeIntact ? '#afb68a' : '#d88e6b', 3);
    }
    if (!s.livingRoute && !s.chemical && !s.voice && !s.relay && !s.foundry && !s.workshop && !s.sortie && !s.engagement) { const ex = toX(s.evidence.x); poly(c, [[ex, by - 5], [ex + 4, by], [ex, by + 5], [ex - 4, by]], s.evidence.collected ? '#91bea8' : '#e6c284'); }
    if (s.convoy) { c.fillStyle = '#91d2c4'; c.fillRect(toX(s.convoy.x) - 3, by - 3, 6, 6); }
    if (s.train) {
      for (const h of s.train.harpoons) circle(c, toX(h.x), by, 4, h.released ? '#91bea8' : '#d4ae73');
      c.fillStyle = '#a9cfbd'; c.fillRect(toX(s.train.x) - 6, by - 4, 12, 7);
      const dangerX = toX(s.train.breakX); line(c, dangerX - 4, by - 5, dangerX + 4, by + 5, '#e6a07e', 2); line(c, dangerX - 4, by + 5, dangerX + 4, by - 5, '#e6a07e', 2);
    }
    if (s.network) for (const station of s.network.stations) {
      const color = station.destroyed ? '#d18a72' : station.disabled ? '#768b80' : station.verified ? '#9ed6c5' : '#e6c284';
      c.fillStyle = color; c.fillRect(toX(station.x) - 3, by - 4, 6, 8);
    }
    if (s.industrial) {
      for (const turbine of s.industrial.turbines) circle(c, toX(turbine.x), by, 4, turbine.cooled ? '#a6d4ba' : '#e4b27c');
      const contact = s.industrial.contact;
      if (contact.available) circle(c, toX(contact.x), by, 3, contact.contacted ? '#a6d4ba' : '#e4c38d');
      circle(c, toX(s.industrial.pump.x), by, 3, s.industrial.pump.connected ? '#a6d4ba' : '#e4b27c');
    }
    if (s.channel) {
      for (const bank of s.channel.banks) line(c, toX(bank.from), by + 6, toX(bank.to), by + 6, bank.bridgeRaised ? '#a9d6bf' : s.channel.tide.walkable ? '#ccb483' : '#85d2d2', 3);
      for (const w of s.channel.winches) circle(c, toX(w.x), by, 3, w.released ? '#9fd5bd' : '#e3b476');
      const boat = s.channel.boat; c.fillStyle = boat.destroyed ? '#d58c73' : '#9cd9ce'; c.fillRect(toX(boat.x) - 4, by - 4, 8, 7);
    }
    if (s.ambulance) {
      const a = s.ambulance;
      circle(c, toX(a.vehicle.x), by, 5, a.vehicle.destroyed ? '#dca085' : '#bed8b9');
      circle(c, toX(a.ramp.x), by + 6, 3, a.ramp.prepared ? '#a9d3bb' : '#e2c486');
      for (const reception of a.receptions) {
        line(c, toX(reception.x), by - 6, toX(reception.x), by + 6, reception.kind === s.campaign.destination ? '#b0d8bd' : '#6e8f7d', 3);
      }
      for (const p of a.patients) if (p.alive && !p.safe && p.phase === 'transferring') circle(c, toX(p.x), by - 7, 2, '#e0d0a2');
    }
    if (s.dike) {
      for (const house of s.dike.houses) {
        c.fillStyle = house.destroyed || house.flooded ? '#dc997b' : house.inspected ? '#a2d3bb' : '#e3c184';
        c.fillRect(toX(house.x) - 3, by - 4, 6, 8);
      }
      circle(c, toX(s.dike.panel.x), by, 4, s.campaign.panelSecured ? '#a2d3bb' : '#e3c184');
      circle(c, toX(s.dike.auxiliary.x), by + 7, 3, s.dike.auxiliary.destroyed ? '#dc997b' : s.dike.auxiliary.active ? '#a2d3bb' : '#708d7c');
      for (const person of s.dike.technicians) if (person.alive) circle(c, toX(person.x), by - 7, 2, '#cce3cb');
      line(c, toX(s.mission.dike.shelterX), by - 5, toX(s.mission.dike.shelterX), by + 5, '#9fd7c6', 3);
    }
    if (s.livingRoute) {
      const route = s.livingRoute;
      for (const o of route.roots) line(c, toX(o.x - o.w / 2), by + 6, toX(o.x + o.w / 2), by + 6, o.destroyed ? '#cf9474' : '#b3c68d', 3);
      for (const o of route.migrators) circle(c, toX(o.x), by - 5, o.age === 'young' ? 2 : 3, o.destroyed ? '#cf9474' : o.phase === 'arrived' ? '#c8dfa2' : '#d6c797');
      circle(c, toX(route.barrier.x), by, 3, route.barrier.opening > .99 ? '#b9cf94' : '#d5ab77');
      c.fillStyle = route.logistics.destroyed ? '#d58c73' : '#adc79e'; c.fillRect(toX(route.logistics.x) - 4, by - 3, 8, 6);
    }
    if (s.chemical) {
      for (const tank of s.chemical.tanks) { c.fillStyle = tank.destroyed ? '#d99b77' : tank.secured ? '#bace96' : tank.identified ? '#e1cf8d' : '#859b7d'; c.fillRect(toX(tank.x) - 3, by - 4, 6, 8); }
      for (const canal of s.chemical.canals) line(c, toX(canal.x - canal.w / 2), by + 5, toX(canal.x + canal.w / 2), by + 5, canal.destroyed || canal.contamination >= s.mission.chemical.contaminationLimit ? '#d99b77' : '#a4d3bf', 3);
      circle(c, toX(s.chemical.sampler.x), by - 5, 4, s.chemical.sampler.collected ? '#c9dfa7' : s.chemical.sampler.lost ? '#d99b77' : '#dfc687');
      for (const plume of s.chemical.plumes) if (plume.phase === 'flowing') circle(c, toX(plume.x), by + 9, 1.5, '#d3c576');
    }
    if (s.voice) {
      const d = s.voice;
      for (const point of d.listening) circle(c, toX(point.x), by, 3, point.detected ? '#c5dfb3' : point.destroyed ? '#d89f7f' : '#a3b7a3');
      if (d.ridge.surveyed) line(c, toX(s.mission.voice.ridgeStart), by + 6, toX(s.mission.voice.ridgeEnd), by + 6, d.ridge.destroyed ? '#d89f7f' : '#c4d29d', 3);
      if (s.campaign.sourceLocated) { c.fillStyle = d.emitter.destroyed ? '#d89f7f' : d.emitter.seized ? '#b5bc9e' : '#a5d5bd'; c.fillRect(toX(d.emitter.x) - 3, by - 5, 6, 10); }
      if (d.leth.met || d.leth.encountered) circle(c, toX(d.leth.x), by - 7, 3, d.leth.alive ? '#d9d6ad' : '#ca8e70');
    }
    if (s.relay) {
      const d = s.relay;
      for (const r of d.relays) circle(c, toX(r.x), by, 3, r.destroyed ? '#c88a74' : r.isolated ? '#9cd7bb' : r.erased ? '#a6aaa4' : '#efbd83');
      c.fillStyle = d.copy.copied ? '#a6d6bb' : d.copy.lost || d.copy.expired ? '#c88a74' : '#e5ca91';
      c.fillRect(toX(d.copy.x) - 2, by - 10, 4, 6);
      circle(c, toX(d.report.x), by, 3, d.report.transmitted ? '#a6d6bb' : '#e5ca91');
      if (d.alert.ready) {
        const px = toX(d.praetor.x);
        poly(c, [[px, by - 5], [px + 4, by], [px, by + 5], [px - 4, by]], d.praetor.destroyed ? '#82948a' : '#d88e73');
      }
    }
    if (s.foundry) {
      const d = s.foundry;
      c.fillStyle = d.carrier.destroyed ? '#d29275' : '#bbd3b7'; c.fillRect(toX(d.carrier.x) - 5, by - 4, 10, 8);
      for (const bridge of d.bridges) line(c, toX(bridge.start), by + 5, toX(bridge.end), by + 5, bridge.temperature > 50 ? '#ec9c6b' : '#a6d0b5', 3);
    }
    if (s.workshop) {
      const d = s.workshop;
      for (const person of d.workers) circle(c, toX(person.x), by - 6, 1.5, !person.alive ? '#d69a7e' : person.sheltered ? '#a8d3ba' : '#e4bd7e');
      for (const body of [d.valve, d.cooler, d.lot, d.control]) {
        c.fillStyle = body.destroyed ? '#d69a7e' : body.closed || body.repaired || body.copied || body.operated ? '#b7d4b9' : '#d8b883';
        c.fillRect(toX(body.x) - 2, by - 3, 4, 7);
      }
      if (d.alert.ready) {
        const unit = s.enemies.find(e => e.id === 'workshop-security-1');
        if (unit) circle(c, toX(unit.x), by + 7, 3, unit.dead ? '#82948a' : '#d88e73');
      }
    }
    if (s.sortie) drawSortieMarkers(c, s, toX, by);
    const px = toX(s.player.x); poly(c, [[px, by - 8], [px + 5, by - 15], [px - 5, by - 15]], '#e2c893');
    const exitX = toX(s.extraction.x); line(c, exitX, by - 7, exitX, by + 7, s.extraction.active ? '#c6dfb1' : '#657b73', 2);
    const done = `${Math.min(100, Math.round(s.player.x / s.mission.length * 100))} %`;
    if (this.routeTop) { label(c, done, bx + bw + 66, by + 5, 14, '#dfe6d3', 'right'); return; }
    label(c, 'ROUTE OPÉRATIONNELLE', bx, by + 24, 9, '#899b92');
    label(c, done, bx + bw, by + 24, 10, '#a9b8a4', 'right');
  }

  drawReticle(pointer, s, feel = null) {
    const c = this.ctx;
    // Accept client coordinates or already-converted logical screen coordinates.
    let x = pointer.x, y = pointer.y;
    if (pointer.clientX !== undefined) { const p = this.worldPoint(pointer.clientX, pointer.clientY); [x, y] = this.toScreen(p.x, p.y); }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (pointer.world) [x, y] = this.toScreen(x, y);
    const color = s.player.overheated || s.player.venting ? '#e99b75' : '#e3cc9d';
    circle(c, x, y, 13, null, color, 1);
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) line(c, x + Math.cos(a) * 18, y + Math.sin(a) * 18, x + Math.cos(a) * 24, y + Math.sin(a) * 24, color, 1.5);
    circle(c, x, y, 1.6, color); if (feel) drawHitMark(c, x, y, feel);
  }

  drawInteraction(s) {
    const c = this.ctx, y = 767;
    c.font = '500 13px "IBM Plex Mono", "Courier New", monospace';
    const width = Math.min(1040, c.measureText(s.interaction).width + 44);
    const x = clamp(s.player.x - this.cameraX, width / 2 + 30, W - width / 2 - 30);
    c.fillStyle = '#10282ee6'; c.fillRect(x - width / 2, y - 21, width, 37);
    line(c, x - width / 2, y - 21, x + width / 2, y - 21, '#c0a16a', 1);
    label(c, s.interaction, x, y + 2, 13, '#ead3a6', 'center');
  }

  renderHangar(walker, time = 0, kit = null) {
    this.prepare(960, 480); this.cameraX = 0;
    const c = this.ctx, t = time;
    c.clearRect(0, 0, 960, 480);
    if (!drawPaintedHangarPart(c, 'bay')) {
      const bg = c.createLinearGradient(0, 0, 0, 480); bg.addColorStop(0, '#132a32'); bg.addColorStop(0.65, '#254048'); bg.addColorStop(1, '#0b222a');
      c.fillStyle = bg; c.fillRect(0, 0, 960, 480);
      for (let i = 0; i < 9; i++) {
        const x = i * 124;
        c.fillStyle = i % 2 ? '#142e37' : '#1b353e'; c.fillRect(x, 20, 114, 330);
        line(c, x + 6, 28, x + 6, 347, '#41605d55', 1);
        line(c, x + 110, 28, x + 110, 347, '#081f29', 5);
        c.fillStyle = '#bdd1b230'; c.fillRect(x + 19, 49, 74, 4);
      }
      for (let i = 0; i < 4; i++) line(c, 0, 75 + i * 83, 960, 75 + i * 83, '#24444a', 6);
      poly(c, [[0, 360], [960, 360], [960, 480], [0, 480]], '#1e373c');
      for (let i = 0; i < 10; i++) line(c, 480 + (i - 4.5) * 63, 360, 480 + (i - 4.5) * 170, 480, '#6b7c692b', 1);
      for (const y of [377, 405, 453]) line(c, 0, y, 960, y, '#8b94732b', 1);
      for (let i = 0; i < 20; i++) {
        const x = 23 + i * 49; poly(c, [[x, 443], [x + 22, 443], [x + 11, 451], [x - 11, 451]], '#a8a27360');
      }
      line(c, 95, 8, 95, 235, '#16313a', 10); line(c, 96, 232, 127, 263, '#627a6c', 6);
      line(c, 866, 8, 866, 235, '#16313a', 10); line(c, 865, 232, 834, 263, '#627a6c', 6);
      line(c, 0, 20, 960, 20, '#60776b', 8); line(c, 0, 15, 960, 15, '#a4aa8a44', 1);
      for (const x of [165, 800]) {
        c.save(); c.globalAlpha = 0.16;
        const light = c.createLinearGradient(0, 52, 0, 430); light.addColorStop(0, '#e7dfb4'); light.addColorStop(1, 'transparent');
        poly(c, [[x - 30, 48], [x + 30, 48], [x + 180, 420], [x - 150, 420]], light); c.restore();
      }
    }
    // Keep one scale for the fleet: height is a meaningful chassis choice.
    const scale = Math.min(1.5, 326 / (Math.max(walker.height, ...WALKERS.map(w => w.height)) + 82));
    const centre = 485, floor = 407;
    this.drawShadow(centre, floor, 205, 22);
    glow(c, centre, floor - 100, 260, '#b0bea016');
    c.save(); c.translate(centre, floor); c.scale(scale, scale);
    const offsets = walker.footOffsets || (walker.legs === 2 ? [-40, 40] : walker.legs === 4 ? [-71, 71, -89, 89] : [-88, 0, 88, -105, 5, 105]);
    const bob = Math.sin(t * 0.8) * 0.8;
    const p = { x: 0, y: -walker.height + bob, width: walker.width, height: walker.bodyHeight || (walker.legs === 2 ? 70 : 62),
      aimAngle: -0.045 + Math.sin(t * 0.3) * 0.02, heat: 0, flash: 0,
      feet: offsets.map((o, i) => ({ x: o, y: 0, homeOffset: o, side: i < walker.legs / 2 ? 'back' : 'front', health: 100, phase: 'stance', contact: true })) };
    drawWalker(c, p, walker, t, { hangar: true });
    if (kit) drawMountedArm(c, p, kit.arm);
    c.restore();
    // Small scale cues: service platforms, tool cases and a single crew silhouette.
    if (!drawPaintedHangarPart(c, 'chest')) {
      plate(c, [[70, 397], [148, 397], [148, 422], [70, 422]], '#5b7569', '#28454a');
      line(c, 82, 405, 137, 405, '#b6b58a', 3); line(c, 86, 412, 86, 422, '#8c9c7f', 2);
    }
    if (!drawPaintedHangarPart(c, 'crew')) {
      const crew = { x: 796, y: 394, h: 34, w: 18, facing: -1, phase: 'attack' };
      this.drawHuman(crew, 0);
    }
    if (!drawPaintedHangarPart(c, 'stand')) {
      line(c, 762, 405, 762, 362, '#60796c', 3); line(c, 749, 362, 778, 362, '#b8b590', 4);
    }
    const shade = c.createLinearGradient(0, 0, 960, 0); shade.addColorStop(0, '#071d24bb'); shade.addColorStop(0.25, 'transparent'); shade.addColorStop(0.78, 'transparent'); shade.addColorStop(1, '#071d2499');
    c.fillStyle = shade; c.fillRect(0, 0, 960, 480);
    label(c, 'BAIE 07 / MAINTENANCE', 30, 45, 10, '#b4bd9b');
    label(c, `${walker.legs} APPUIS · ${walker.profile.toUpperCase()}`, 930, 45, 10, '#b4c9ab', 'right');
    line(c, 30, 58, 190, 58, '#b6b78966', 1);
  }
}
