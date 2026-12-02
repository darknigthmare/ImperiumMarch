/** Repose the original painted parts on each authored silhouette, using the game's contact timings. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(process.argv[2] || defaultRoot);
const out = resolve(process.argv[3] || resolve(root, 'assets/production/marches-catalogue'));
const moduleAt = name => import(pathToFileURL(resolve(root, 'src', name + '.mjs')));
const { productionSilhouetteGeometry } = await moduleAt('production-assets');
const { WALKER_CORPS } = await moduleAt('walker-corps');
const { createGame, updateGame, terrainAt } = await moduleAt('simulation');
const require = createRequire(import.meta.url);
let canvas;
try { canvas = require('@napi-rs/canvas'); }
catch (error) {
  if (!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES) throw error;
  canvas = require(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES, '@napi-rs/canvas'));
}
const { createCanvas, loadImage } = canvas;
const catalog = resolve(root, 'assets/production/catalogue-peint');
const { sheets } = JSON.parse(readFileSync(resolve(catalog, 'manifest.json')));
const bible = JSON.parse(readFileSync(resolve(root, 'data/bible.json')));
const entries = new Map(bible.sheets.flatMap(s => s.rows).filter(r => /^WK\d\d$/.test(r.id)).map(r => [r.id, r]));
const width = 448, height = 360, origin = [width / 2, height - 26], dt = 1 / 120;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const round = x => Math.round(x * 100) / 100;
const span = values => Math.max(...values) - Math.min(...values);
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function silhouette(id) {
  const corps = WALKER_CORPS.find(w => w.id === id);
  if (corps) {
    const { geometry: g } = corps;
    return { name: corps.name + ' ' + corps.designation, heightM: corps.heightM, legCount: corps.legs,
      hulls: g.hulls.flat(), legs: g.legs, ground: g.ground,
      gun: { x: g.gun.x, y: g.gun.y, length: g.gun.len + 12 }, source: 'src/walker-corps.mjs' };
  }
  const { shapes, model } = productionSilhouetteGeometry(id);
  const row = entries.get(id);
  assert.equal(model.legs, Number(row.legs));
  assert.equal(model.height, parseFloat(row.height));
  // Each authored limb ends in a knee ring and a four-cornered sole.
  const legs = [];
  for (let i = 0; i + 3 < shapes.length; i++) {
    const [upper, lower, ring, sole] = shapes.slice(i, i + 4);
    if (upper.type !== 'line' || lower.type !== 'line' || ring.type !== 'circle' || sole.type !== 'polygon') continue;
    if (upper.x2 !== lower.x1 || upper.y2 !== lower.y1 || lower.y2 !== 0) continue;
    legs.push({ hip: [upper.x1, upper.y1], knee: [lower.x1, lower.y1], foot: [lower.x2, lower.y2], footW: 2 * upper.strokeWidth + 6 });
  }
  assert.equal(legs.length, model.legs, id);
  // Pair front and rear legs by their longitudinal position, then order each bank from stern to bow.
  legs.sort((a, b) => a.foot[0] - b.foot[0]);
  const byDepth = [...legs.filter((_, i) => !(i % 2)), ...legs.filter((_, i) => i % 2)];
  const hulls = shapes.find(s => s.type === 'polygon' && s.points.length > 4).points;
  const guns = shapes.filter(s => s.type === 'rect' && s.w >= 40 && s.h <= 15 && s.x > 0);
  const gun = guns.sort((a, b) => b.w - a.w)[0];
  return { name: row.name, heightM: model.height, legCount: model.legs, hulls, legs: byDepth, ground: 0,
    gun: gun ? { x: gun.x, y: gun.y + gun.h / 2, length: gun.w } : null, source: 'src/production-assets.mjs' };
}

// The simulation supplies step direction, displacement and contacts. Retarget the motion to the lengths of the concept rig.
function capture(reference, direction) {
  const s = createGame({ walkerId: reference, missionId: 'MI01', difficulty: 'story', seed: 1533 });
  const p = s.player;
  p.x = 2000; p.anchorX = p.x; p.groundY = terrainAt(p.x, s.planetId); p.y = p.groundY - s.walker.height;
  for (const f of p.feet) {
    f.x = f.fromX = f.targetX = p.x + f.homeOffset;
    f.y = f.fromY = f.targetY = terrainAt(f.x, s.planetId);
  }
  const frames = [];
  for (let tick = 0; tick < 1600 && frames.length < 12; tick++) {
    updateGame(s, dt, { move: direction });
    const swing = p.feet.find(f => !f.contact);
    const step = 7 + Math.floor(frames.length / 6);
    if (!swing || s.stats.steps !== step || swing.progress < frames.length % 6 / 6) continue;
    frames.push({ group: p.lastGroup, progress: round(swing.progress), time: round(s.elapsed),
      bob: (p.y - p.groundY + s.walker.height) / s.walker.height,
      feet: p.feet.map(f => ({ dx: (f.x - p.x - f.homeOffset) / s.walker.stride,
        lift: Math.max(0, terrainAt(f.x, s.planetId) - f.y) / (s.walker.legs === 2 ? 65 : 43), contact: f.contact })) });
  }
  assert.equal(frames.length, 12, reference);
  assert.deepEqual([...new Set(frames.map(f => f.group))], [0, 1]);
  return frames;
}

function articulatedLeg(leg, sample, bob, ground) {
  const footH = Math.min(leg.footW * .43, (ground - leg.hip[1]) * .27);
  const restAnkle = [leg.foot[0], leg.foot[1] - footH * .78];
  const a = distance(leg.hip, leg.knee), b = distance(leg.knee, restAnkle);
  const hip = [leg.hip[0], leg.hip[1] + bob];
  const foot = [leg.foot[0] + sample.dx, leg.foot[1] - sample.lift];
  const ankle = [foot[0], foot[1] - footH * .78];
  const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1], d = Math.max(.001, Math.hypot(dx, dy));
  const restCross = (restAnkle[0] - leg.hip[0]) * (leg.knee[1] - leg.hip[1]) - (restAnkle[1] - leg.hip[1]) * (leg.knee[0] - leg.hip[0]);
  // Telescopic pistons extend equally at maximum reach. The painted ankle remains on the recorded sole.
  const extension = Math.max(1, d / (a + b - .01));
  const A = a * extension, B = b * extension;
  const along = Math.max(-A, Math.min(A, (A*A - B*B + d*d) / (2*d)));
  const normal = (Math.sign(restCross) || 1) * Math.sqrt(Math.max(0, A*A - along*along));
  const knee = [hip[0] + (along*dx - normal*dy)/d, hip[1] + (along*dy + normal*dx)/d];
  return { hip, knee, ankle, foot, footH, footW: leg.footW, contact: sample.contact };
}

function buildPose(ctx, img, cells, rig, sample, state, scale, center) {
  const hull = rig.hulls, left = Math.min(...hull.map(p => p[0])), top = Math.min(...hull.map(p => p[1]));
  const hullW = span(hull.map(p => p[0])), hullH = span(hull.map(p => p[1]));
  const clearance = rig.legs.reduce((n, l) => n + rig.ground - l.hip[1], 0) / rig.legs.length;
  const bob = state === 'ancrage' ? clearance * .10 : sample.bob * clearance;
  const partsUsed = new Set();
  const paint = (name, x, y, w, h, ax=.5, ay=.5, angle=0) => {
    partsUsed.add(name);
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    ctx.drawImage(img, ...cells[name], -w*ax, -h*ay, w, h); ctx.restore();
  };
  const legs = rig.legs.map((l,i) => {
    const f = sample.feet[i];
    return articulatedLeg(l, { dx: f.dx * Math.min(clearance * .46, hullW * .46),
      lift: f.lift * Math.min(clearance * .30, hullW * .20), contact: f.contact }, bob, rig.ground);
  });
  const damaged = state === 'endommage' ? '-damaged' : '';
  function drawLeg(l) {
    const jointW = Math.min(l.footW * .68, clearance * .22);
    for (const [name, start, end, thickness] of [['upper',l.hip,l.knee,jointW],['lower',l.knee,l.ankle,jointW * .80]]) {
      const angle = Math.atan2(end[1]-start[1],end[0]-start[0]);
      // The axle centers on these original paintings lie near 11% and 89% of the crop width.
      paint(name+damaged, ...start, distance(start,end)/.78, thickness, .11, .5, angle);
    }
    paint('hip', ...l.hip, jointW * 1.18, jointW * 1.18);
    paint('knee', ...l.knee, jointW, jointW);
    paint('foot' + (state === 'ancrage' ? '-braced' : damaged), ...l.foot, l.footW, l.footH, .40, 1);
  }
  ctx.save(); ctx.translate(...origin); ctx.scale(scale,scale); ctx.translate(-center,-rig.ground);
  ctx.save(); ctx.filter='brightness(0.68)'; legs.slice(0,legs.length/2).forEach(drawLeg); ctx.restore();
  paint('hull' + (state === 'ancrage' ? '-braced' : damaged), left, top+bob, hullW, hullH, 0,0);
  paint('radiator' + (state === 'repare' ? '-repaired' : damaged), left+hullW*.075, top+hullH*.61+bob, hullW*.14, hullH*.47);
  legs.slice(legs.length/2).forEach(drawLeg);
  const gun = rig.gun || { x: left+hullW*.62, y: top+hullH*.53, length: hullW*.44 };
  // The rectangle of the painted hull lacks the secondary nose polygons of some blueprint views.
  // Keep the receiver inside the painted armor while retaining the designed muzzle projection.
  const mountX = Math.min(gun.x, left + hullW * .78);
  const mountY = Math.max(top + hullH * .25, Math.min(gun.y, top + hullH * .68));
  const barrelLength = gun.length + gun.x - mountX;
  paint('turret', mountX, mountY + bob, barrelLength * 1.22, Math.min(hullH * .38, barrelLength * .32), .16, .52);
  ctx.restore();
  const feet = legs.map(l => [round(origin[0]+(l.foot[0]-center)*scale), round(origin[1]+(l.foot[1]-rig.ground)*scale)]);
  for (let i=0;i<legs.length;i++) if (sample.feet[i].contact) assert.equal(feet[i][1],origin[1]);
  return { feet, partsUsed };
}

mkdirSync(out, { recursive: true });
const atlases = [], samples = new Map();
for (const sheet of sheets.filter(s => s.id.startsWith('rig-wk'))) {
  const id = sheet.frames[0].id.split('-')[0], rig = silhouette(id);
  const bytes = readFileSync(resolve(catalog,sheet.file)); assert.equal(sha(bytes),sheet.sha256);
  const img = await loadImage(resolve(catalog,sheet.file)), cells = Object.fromEntries(sheet.frames.map(f => [f.id.slice(id.length+1),f.source]));
  const ref = {2:'WK01',4:'WK05',6:'WK09'}[rig.legCount];
  if (!samples.has(ref)) samples.set(ref,[capture(ref,1),capture(ref,-1)]);
  const [fore,aft] = samples.get(ref);
  const standing = { bob:0, feet:rig.legs.map(() => ({ dx:0, lift:0, contact:true })) };
  const poses = [...fore.map((s,i)=>['avant-'+String(i+1).padStart(2,'0'),s]), ...aft.map((s,i)=>['recul-'+String(i+1).padStart(2,'0'),s]),
    ...['ancrage','endommage','repare'].map(p=>[p,standing])];
  const painted = createCanvas(width*6,height*5), ctx = painted.getContext('2d');
  const frame = createCanvas(width,height), g = frame.getContext('2d');
  const horizontal = [...rig.hulls.map(p=>p[0]), ...rig.legs.flatMap(l=>[l.foot[0]-l.footW*.8,l.foot[0]+l.footW*.8])];
  if (rig.gun) horizontal.push(rig.gun.x+rig.gun.length*1.12);
  const center = (Math.min(...horizontal)+Math.max(...horizontal))/2;
  const scale = Math.min((width-54)/(span(horizontal)+40),(height-58)/(rig.ground-Math.min(...rig.hulls.map(p=>p[1]))+8), 3);
  const used = new Set(), frames = [], movingHashes = new Set();
  for (const [i,[name,s]] of poses.entries()) {
    g.clearRect(0,0,width,height);
    const {feet,partsUsed}=buildPose(g,img,cells,rig,s,name,scale,center);
    for (const part of partsUsed) used.add(part);
    const pixels=g.getImageData(0,0,width,height).data;
    let opaque=0;
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) if(pixels[(y*width+x)*4+3]>30) {
      assert.ok(x>1 && y>1 && x<width-2 && y<height-2, id+' '+name+' clipped');
      opaque++;
    }
    assert.ok(opaque>1000);
    for (const [x,y] of feet) {
      let soleInk=false;
      for(let j=-3;j<=0;j++) for(let k=-8;k<=8;k++) if(pixels[((Math.round(y)+j)*width+Math.round(x)+k)*4+3]>30) soleInk=true;
      assert.ok(soleInk,id+' '+name+' empty sole');
    }
    if(i<24) {
      assert.equal(s.feet.filter(f=>f.contact).length,rig.legCount/2);
      movingHashes.add(sha(pixels));
    }
    const x=i%6*width, y=Math.floor(i/6)*height;
    ctx.drawImage(frame,x,y);
    frames.push({id:name, rect:[x,y,width,height], contacts:s.feet.map(f=>f.contact), feet,
      ...(i<24 ? {group:s.group,progress:s.progress,time:s.time} : {})});
  }
  assert.equal(movingHashes.size,24,id+' duplicate movement');
  assert.equal(used.size,16,id+' unused paint');
  const file=id.toLowerCase()+'.webp', webp=painted.toBuffer('image/webp',92);
  writeFileSync(resolve(out,file),webp);
  atlases.push({walker:id,name:rig.name,legs:rig.legCount,heightM:rig.heightM,
    geometry:rig.source,motionReference:ref,paint:'../catalogue-peint/'+sheet.file,paintSha256:sheet.sha256,
    file,sha256:sha(webp),frames});
}
assert.equal(atlases.length,13);
const report={schema:1,title:'Marches des châssis de production',frameSize:[width,height],origin,
  grid:[6,5],source:'MI01',seed:1533,stepSeconds:dt,atlases};
writeFileSync(resolve(out,'manifest.json'),JSON.stringify(report,null,2)+'\n');
console.log(atlases.length+' châssis, 312 poses de marche et 39 états peints.');
