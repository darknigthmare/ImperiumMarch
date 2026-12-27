/**
 * Weather and spray drawn as GPU instances: one small quad per drop, flake, ash or grain, thousands in one call.
 * Every position is a formula of the simulated clock, so nothing is stored per particle, a pause freezes them and a
 * replayed second looks the same. Lamps and shots light them through the scene's light field.
 * Presentation only. Spray answers steps and explosions that really happened; it never announces anything.
 */
const QUAD = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D ground,fluence; uniform vec3 reference; uniform float time,camera,drift,wind,amount,plane; uniform int kind;
const float TAU=6.2831853;
float h1(float n){ n=fract(n*.1031); n*=n+33.33; n*=n+n; return fract(n); }
float floorAt(float x){ float g=clamp(x/8.,0.,199.99); int i=int(g); return mix(texelFetch(ground,ivec2(i,0),0).r,texelFetch(ground,ivec2(i+1,0),0).r,fract(g)); }
vec3 lampAt(vec2 p){ return max(texture(fluence,clamp(p/vec2(1600,900),0.,1.)).rgb-reference*1.05,0.); }
vec2 corner(){ return vec2(float(gl_VertexID&1)*2.-1.,float(gl_VertexID>>1)*2.-1.); }
void place(vec2 p){ gl_Position=vec4(p.x/800.-1.,1.-p.y/450.,0,1); }
void hide(){ gl_Position=vec4(3,3,0,1); }
`;
/** kind 0 rain, 1 splash of the rain, 2 snow, 3 ash. */
const FALL_VERTEX = `${QUAD}
uniform vec3 matter; uniform float embers; out vec2 q; out vec4 tone; flat out int shape;
void main(){
  float i=float(gl_InstanceID)+plane*4096.+float(kind)*911., r=h1(i+.5); vec2 k=corner(); q=k; shape=kind; tone=vec4(0);
  // Depth is continuous: far drops are thin, slow and pale, near ones long and quick.
  float depth=plane>.5?mix(.66,1.4,r*r):mix(.22,.6,r);
  if(kind==0){
    float speed=780.+720.*depth, slant=wind*1.9/speed, len=(18.+34.*depth)*(.8+.4*h1(i*1.7)), cycle=time*speed/1020.+h1(i*3.1), row=floor(cycle);
    float y=(cycle-row)*1020.-60., x=mod(h1(i+row*17.3)*2000.-camera*depth,2000.)-200.+slant*y;
    if(y>floorAt(x)+24.*plane){ hide(); return; }
    vec2 fall=normalize(vec2(slant,1)), side=vec2(fall.y,-fall.x); float w=.55+depth*.5;
    place(vec2(x,y)-fall*len*(k.y*.5+.5)+side*w*k.x); tone=vec4(.77,.85,.87,.13+depth*.17); tone.rgb+=lampAt(vec2(x,y))*1.4;
  } else if(kind==1){
    // Six droplets jump from each point the rain is hitting now.
    float slot=floor(camera/12.)+floor(float(gl_InstanceID)/6.), c=time*2.3+h1(slot)*9., row=floor(c), age=(c-row)/.42, j=float(gl_InstanceID%6);
    if(age>1.||h1(slot*7.+row)>amount*.8){ hide(); return; }
    float x=slot*12.+h1(slot+row*5.)*12.-camera, a=(j+h1(slot+j+row))/6.*3.14159, v=22.+26.*h1(slot*3.+j);
    float y=floorAt(x); vec2 p=vec2(x+cos(a)*v*age*.42+wind*.02*age,y-1.-sin(a)*v*age*.62+age*age*16.);
    place(p+k*(1.3-age*.5)); tone=vec4(.84,.92,.93,.6*(1.-age)); tone.rgb+=lampAt(p);
  } else {
    bool snow=kind==2; float fall=snow?(50.+70.*depth)*(.7+h1(i*1.3)*.6):(26.+34.*h1(i))*(.6+depth), sway=snow?13.:16.;
    float y=mod(h1(i*3.)*900.+time*fall,940.)-20., x=mod(h1(i*5.)*1860.+drift*(.4+depth*.8)+sin(time*(snow?1.3:.9)+i)*sway-camera*depth,1860.)-130.;
    if(plane>.5&&y>floorAt(x)+20.){ hide(); return; }
    float size=snow?(1.+h1(i*9.)*1.9)*(.5+depth*.8):(1.+h1(i*9.)*1.8)*(.6+depth*.5), a=time*(.4+h1(i))+i; bool ember=!snow&&embers>.5&&h1(i*11.)>.88;
    // Ash tumbles: its flat side turns away and comes back.
    vec2 s=snow?vec2(size*1.35):vec2(size*1.3,size*(.25+.75*abs(sin(a*1.7)))); vec2 o=k*s; float ca=cos(a),sa=sin(a); place(vec2(x,y)+vec2(o.x*ca-o.y*sa,o.x*sa+o.y*ca));
    tone=ember?vec4(1.6,.72,.28,.5+.4*sin(time*5.+i)):snow?vec4(.94,.97,.99,.34+depth*.36):vec4(matter,.4); tone.rgb+=lampAt(vec2(x,y));
  }
}`;
const FALL_FRAGMENT = `#version 300 es
precision highp float; precision highp int; in vec2 q; in vec4 tone; flat in int shape; out vec4 o;
void main(){ float a=shape==0?(1.-q.x*q.x)*smoothstep(1.,-.6,q.y)*1.5:shape==3?1.-smoothstep(.7,1.,length(q)):exp(-dot(q,q)*2.4)-.09; a=clamp(a*tone.a,0.,1.); o=vec4(min(tone.rgb,vec3(1.))*a,a); }`;

/** One emitter per step or blast; the divisor repeats it for all of its grains. */
const SPRAY_VERTEX = `${QUAD}
layout(location=0) in vec4 source; layout(location=1) in vec4 nature; uniform vec3 matter,sunC; out vec2 q; out vec4 tone; out float soft;
void main(){
  float i=float(gl_InstanceID%${48}), n=source.w*61.+i, a=h1(n), b=h1(n*1.7+3.), c=h1(n*2.3+9.), age=source.z-.09*h1(n*3.1+5.), power=nature.x; vec2 k=corner(); q=k; tone=vec4(0); soft=0.; if(age<0.){ hide(); return; } // Grains leave over a tenth of a second, not all at once.
  bool liquid=kind==0, puff=!liquid&&i>=${26}.; float life=puff?.7+.7*c:.32+.42*c; float t=age/life; if(t>1.){ hide(); return; }
  float x0=source.x-camera; if(x0<-200.||x0>1800.){ hide(); return; }
  vec2 p; float size;
  if(puff){ float reach=(16.+44.*b)*power; p=vec2(x0+(a*2.-1.)*(14.+reach)*(1.-exp(-3.*t))+wind*.12*age,source.y-4.-(6.+24.*c)*t*power); size=(5.+15.*c)*(.5+t)*sqrt(power); soft=1.; tone=vec4(matter,.17*(1.-t)*(kind==1?1.25:1.)); }
  else {
    // A crown: droplets leave low and wide, some straight up; weight brings them back to the same ground.
    float angle=mix(.3,2.84,a), v=(35.+230.*b*b)*sqrt(power); vec2 speed=vec2(cos(angle)*v*1.1,-sin(angle)*v);
    p=vec2(x0+cos(angle)*26.*min(power,1.6),source.y-1.)+speed*age+vec2(wind*.05*age,430.*age*age); float g=floorAt(p.x)+2.; if(p.y>g&&age>.05){ hide(); return; }
    vec2 now=speed+vec2(0,860.*age); size=(liquid?.45+.6*c:.9+1.3*c); vec2 dir=normalize(now),side=vec2(dir.y,-dir.x); float len=liquid?size*(1.+length(now)*.008):size;
    vec3 body=liquid?matter*(.72+.3*c)+sunC*.12*c:matter*(.6+.5*c); tone=vec4(body+lampAt(p),(liquid?.5:.8)*(1.-t*t)); place(p+dir*len*k.y+side*size*k.x); return;
  }
  tone.rgb+=lampAt(p)*.6; place(p+k*size);
}`;
const SPRAY_FRAGMENT = `#version 300 es
precision highp float; in vec2 q; in vec4 tone; in float soft; out vec4 o;
void main(){ float r=dot(q,q),a=clamp((soft>.5?exp(-r*2.6)-.074:1.-smoothstep(.4,1.,r))*tone.a,0.,1.); o=vec4(min(tone.rgb,vec3(1.))*a,a); }`;

export const PARTICLE_SOURCES = Object.freeze({ FALL: { vertex: FALL_VERTEX, fragment: FALL_FRAGMENT }, SPRAY: { vertex: SPRAY_VERTEX, fragment: SPRAY_FRAGMENT } });
/** Most instances asked for in one plane at strength 1, before the setting's share. */
export const FALL_COUNTS = Object.freeze({ rain: [900, 420], splash: [0, 810], snow: [700, 320], ash: [260, 150] });
const GRAINS = 48, EMITTERS = 40, SPRAY_LIFE = 1.4, WIDEST = 1600;
/** What a foot throws up on each world when the ground is dry; colour as displayed. */
export const SPRAY_MATTER = Object.freeze({ PL01: [.72, .54, .4], PL02: [.6, .66, .64], PL03: [.4, .38, .27], PL04: [.55, .5, .48], PL05: [.92, .96, .98], PL06: [.78, .66, .72], PL07: [.82, .7, .47], PL08: [.7, .62, .54] });

const memory = new WeakMap();
/** Emitters born from the simulation's own step and explosion events. Kept outside the save. */
export function observeSpray(s) {
  let m = memory.get(s); if (!m) memory.set(s, m = { last: s.eventId, list: [], serial: 0 });
  for (const e of s.events) {
    if (e.id <= m.last || e.x === undefined) continue;
    const power = e.type === 'step' ? (s.walker.legs === 6 ? .75 : s.walker.legs === 4 ? .95 : 1.1) : e.type === 'explosion' ? 2.6 : 0;
    if (power) m.list.push({ x: e.x, y: e.y, at: e.time ?? s.elapsed, power, seed: ++m.serial % 997 });
  }
  m.last = s.eventId; m.list = m.list.filter(p => s.elapsed >= p.at && s.elapsed - p.at < SPRAY_LIFE).slice(-EMITTERS);
  return m.list;
}

export class Particles {
  constructor(gpu) {
    this.gpu = gpu; const { gl } = gpu;
    this.plain = gl.createVertexArray(); this.array = gl.createVertexArray(); this.buffer = gl.createBuffer(); this.data = new Float32Array(EMITTERS * 8); this.drawn = 0;
    gl.bindVertexArray(this.array); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const at of [0, 1]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, at * 16); gl.vertexAttribDivisor(at, GRAINS); }
    gl.bindVertexArray(gpu.vertices);
  }
  get ready() { return Boolean(this.gpu.reference); }
  size(canvas) { const k = Math.min(1, WIDEST / canvas.width); return { width: Math.round(canvas.width * k), height: Math.round(canvas.height * k) }; }
  shared(atmosphere, camera) { const { gpu } = this; return { ground: gpu.ground, fluence: gpu.fluence[0].texture, reference: gpu.reference, time: atmosphere.time % 3600, camera, drift: atmosphere.drift, wind: atmosphere.wind }; }
  /** Draws on a cleared canvas, then places the picture. Returns the number of instances. */
  paint(ctx, canvas, body) {
    const { gpu } = this, { gl } = gpu, size = this.size(canvas); gpu.grow(size.width, size.height); let count = 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, size.width, size.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); body(n => { gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); count += n; }); gl.disable(gl.BLEND); gl.bindVertexArray(gpu.vertices);
    if (count) gpu.blit(ctx, 1600, 900, size); this.drawn += count; return count;
  }
  /** plane 0 falls behind the actors, plane 1 before them. */
  fall(ctx, canvas, atmosphere, { plane, camera, share }) {
    const { gpu } = this, { rain, snow, ash } = atmosphere, wanted = [[0, 'rain', rain], [1, 'splash', rain], [2, 'snow', snow], [3, 'ash', ash]].map(([kind, name, k]) => [kind, k, Math.round(FALL_COUNTS[name][plane] * (k > .02 ? kind === 1 ? 1 : k : 0) * Math.min(1.4, share))]).filter(item => item[2] > 0);
    if (!wanted.length) return 0;
    return this.paint(ctx, canvas, draw => { gpu.gl.bindVertexArray(this.plain); for (const [kind, amount, count] of wanted) { gpu.use('FALL'); gpu.set({ ...this.shared(atmosphere, camera), kind, amount, plane, matter: atmosphere.planetId === 'PL04' ? [.66, .63, .62] : [.84, .75, .63], embers: atmosphere.planetId === 'PL04' ? 1 : 0 }); draw(count); } });
  }
  spray(ctx, canvas, atmosphere, emitters, { camera, time }) {
    if (!emitters.length) return 0;
    const { gpu } = this, { gl } = gpu, wet = atmosphere.wet > .3 && atmosphere.rain > .02;
    emitters.forEach((p, i) => this.data.set([p.x, p.y, time - p.at, p.seed, p.power, 0, 0, 0], i * 8));
    return this.paint(ctx, canvas, draw => {
      gl.bindVertexArray(this.array); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data); gpu.use('SPRAY');
      gpu.set({ ...this.shared(atmosphere, camera), kind: wet ? 0 : atmosphere.snow > .02 ? 1 : 2, matter: wet ? [.74, .84, .86] : SPRAY_MATTER[atmosphere.planetId], sunC: atmosphere.climate.sunColor }); draw(emitters.length * GRAINS);
    });
  }
}
