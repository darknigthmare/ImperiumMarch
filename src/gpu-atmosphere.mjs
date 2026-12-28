/**
 * WebGL2 presentation passes composited into the existing 2D canvas:
 *  - ray-marched volumetric clouds behind the painted horizon's silhouettes;
 *  - 2D radiance cascades (sky light, soft sun shadows, emissive light, bounces)
 *    traced through the silhouettes that were really drawn this frame;
 *  - height fog and light shafts lit by that same light field;
 *  - shadow map, aerial scattering and sun rays (gpu-sun), instanced weather and spray (gpu-particles).
 * No dependency, no network, no write to the simulation. If WebGL2 or float targets
 * are missing, `available` stays false and the renderer keeps its 2D image.
 */
import { skyMask } from './atmosphere-model.mjs';
import { Material, MATERIAL_SOURCES } from './gpu-material.mjs';
import { Sun, SUN_SOURCES } from './gpu-sun.mjs';
import { Particles, PARTICLE_SOURCES } from './gpu-particles.mjs';

const W = 1600, H = 900, SKY_H = 740;
const OUT = [800, 450];
// Light field: 512 × 288 texels. Five cascades double probe spacing and quadruple directions.
const FIELD = [512, 288], PROBES = [256, 144], CASCADES = 5;
const MASK = [543, 181];

const VERTEX = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; out vec4 o;
float hash1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;

// One tiling 64³ volume: R is billowy Perlin-Worley shape, G is finer erosion.
const NOISE = `${HEAD}
uniform float slice;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float worley(vec3 p,float f){ p*=f; vec3 i=floor(p),q=p-i; float d=1.;
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 g=vec3(x,y,z); vec3 r=g+h3(mod(i+g,f)+f)-q; d=min(d,dot(r,r)); }
  return 1.-sqrt(d); }
float grad(vec3 p,float f){ p*=f; vec3 i=floor(p),q=p-i,u=q*q*q*(q*(q*6.-15.)+10.); float s=0.;
  for(int k=0;k<8;k++){ vec3 g=vec3(k&1,(k>>1)&1,(k>>2)&1); vec3 w=mix(1.-u,u,g); s+=w.x*w.y*w.z*dot(h3(mod(i+g,f)+f*3.)*2.-1.,q-g); } return s; }
void main(){ vec3 p=vec3(gl_FragCoord.xy/64.,slice);
  float per=.5+.9*(grad(p,4.)+.5*grad(p,8.)+.25*grad(p,16.));
  float w=worley(p,4.)*.625+worley(p,8.)*.25+worley(p,16.)*.125;
  float shape=clamp((per-(w-1.)*-.55)/.9+.12,0.,1.);
  o=vec4(clamp(mix(shape,w,.35),0.,1.),clamp(worley(p,8.)*.6+worley(p,16.)*.4,0.,1.),0,1); }`;

const CLOUDS = `${HEAD}
uniform sampler3D noiseTex; uniform sampler2D history;
uniform vec2 size,shift; uniform float cover,travel,panX,horizon,sunlight,rain,flash,frame,keep; uniform int steps;
uniform vec3 sun,sunC,topC,lowC;
const float LO=1.1,HI=2.9;
float density(vec3 p,float lod){
  float h=(p.y-LO)/(HI-LO); if(h<0.||h>1.) return 0.;
  vec3 q=vec3(p.x-travel,p.y,p.z);
  float weather=textureLod(noiseTex,vec3(q.xz*.045,.37),0.).r;
  // Bending the lattice hides the regular cells of a tiling volume.
  vec2 bend=textureLod(noiseTex,vec3(q.zx*.085,.71),1.).rg-.5; q.xz+=bend*vec2(3.4,2.6);
  float shape=textureLod(noiseTex,q*vec3(.23,.46,.31),lod).r;
  float profile=smoothstep(0.,.14,h)*smoothstep(1.,mix(.35,.75,weather),h);
  float d=shape*profile-(1.-cover*mix(.35+1.25*smoothstep(.3,.75,weather),1.,smoothstep(.55,.85,cover)))*.82;
  if(d<=0.) return 0.;
  // Two erosion scales: billows, then wisps that fade first at a distance.
  vec3 e=q+vec3(0,travel*.4,0);
  d-=(textureLod(noiseTex,e*vec3(1.1,1.7,1.3),lod*.6).g*.17+textureLod(noiseTex,e*vec3(3.1,4.6,3.6),lod*.8).g*.13)*(1.-min(d*1.6,.8));
  return clamp(d*6.5,0.,1.)*mix(.55,1.,weather);
}
void main(){
  vec2 uv=gl_FragCoord.xy/size, px=vec2(uv.x*1600.-panX,uv.y*740.);
  vec3 dir=normalize(vec3(px.x/1050.,(horizon-px.y)/1050.,1.));
  vec4 now=vec4(0);
  if(dir.y>.018){
    float a=LO/dir.y,b=min(HI/dir.y,a+11.), ds=(b-a)/float(steps);
    float t=a+ds*fract(hash1(gl_FragCoord.xy)+frame*.618034);
    float mu=dot(dir,sun);
    // Two lobes: silver lining towards the sun, broad scattering elsewhere.
    float phase=mix(.38*pow(max(.0001,1.-.6*mu),-1.6),.62,.35);
    float T=1.; vec3 L=vec3(0); float depth=0.,mass=0.;
    for(int i=0;i<steps;i++){
      vec3 p=dir*t; float lod=clamp(log2(t*.12),0.,3.), d=density(p,lod);
      if(d>.003){
        float od=0.,s=.11; vec3 q=p;
        for(int k=0;k<4;k++){ q+=sun*s; od+=density(q,lod+.7)*s; s*=1.75; }
        float h=(p.y-LO)/(HI-LO);
        float beer=max(exp(-od*6.5),exp(-od*1.5)*.15), powder=1.-.55*exp(-d*7.);
        vec3 c=sunC*sunlight*beer*powder*phase*1.75+mix(lowC*.46,topC*1.35,h)*(1.-rain*.34)+flash*vec3(.72,.82,1.)*(.35+.65*d);
        float k=1.-exp(-d*ds*6.5); L+=T*k*c; mass+=T*k; depth+=T*k*t; T*=1.-k;
        if(T<.015){ T=0.; break; }
      }
      t+=ds;
    }
    float alpha=1.-T;
    if(mass>0.){ float far=1.-exp(-max(0.,depth/mass-3.)*.085); L=mix(L,lowC*1.12*alpha,far); alpha*=1.-far*.35; L*=1.-far*.35; }
    now=vec4(L,alpha);
  }
  vec2 old=uv-shift; bool inside=all(greaterThan(old,vec2(0)))&&all(lessThan(old,vec2(1)));
  o=inside?mix(now,texture(history,old),keep):now;
}`;

const SKY_OUT = `${HEAD}
uniform sampler2D clouds,mask; uniform vec4 pose; uniform vec2 fade; uniform float useMask;
void main(){ vec2 uv=vec2(gl_FragCoord.x/${OUT[0]}.,1.-gl_FragCoord.y/${OUT[1]}.), px=uv*vec2(1600,740);
  vec2 m=(px-pose.xy)/pose.zw; float a=useMask>.5?smoothstep(.02,.4,texture(mask,m).r):1.;
  a*=1.-smoothstep(fade.x,fade.y,m.y);
  o=texture(clouds,uv)*a; o.rgb*=min(1.,o.a/max(1e-4,max(o.r,max(o.g,o.b)))); }`;

const SKYLIGHT = `
uniform vec3 sunC,topC,groundC; uniform vec2 sun2; uniform float sunlight,flash;
vec3 skyLight(vec2 d){ float up=-d.y; vec3 a=mix(groundC*.35,topC*1.5,smoothstep(-.15,.75,up));
  return a+sunC*sunlight*5.5*exp(26.*(dot(d,sun2)-1.))+flash*vec3(1.1,1.3,1.6)*max(up,0.); }`;

const CASCADE = `${HEAD}${SKYLIGHT}
uniform sampler2D scene,emission,upper,previous; uniform sampler3D noiseTex;
uniform int level; uniform float stepsScale,camera,cloudDrift,cover; uniform vec2 previousShift;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); int side=2<<level; ivec2 probes=ivec2(${PROBES[0]}>>level,${PROBES[1]}>>level);
  ivec2 cell=c/probes, pr=c-cell*probes; int d=cell.y*side+cell.x; float n=float(side*side);
  float an=(float(d)+.5)/n*6.2831853; vec2 dir=vec2(cos(an),sin(an));
  float spacing=float(2<<level), four=pow(4.,float(level)), a=2.*(four-1.)/3., len=2.*four;
  vec2 origin=(vec2(pr)+.5)*spacing, field=vec2(${FIELD[0]},${FIELD[1]});
  int count=int(ceil((3.+float(level)*3.)*stepsScale)); float ds=len/float(count), lod=max(0.,log2(ds)-.4);
  vec3 L=vec3(0); float T=1.;
  for(int i=0;i<count;i++){
    vec2 p=(origin+dir*(a+(float(i)+.5)*ds))/field;
    if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) continue;
    vec4 s=textureLod(scene,p,lod); vec3 e=textureLod(emission,p,lod).rgb;
    float k=1.-exp(-s.a*ds*.052);
    vec3 bounced=s.rgb/max(s.a,.05)*texture(previous,p+previousShift).rgb*.8;
    L+=T*(bounced*k+e*e*ds*2.2); T*=1.-k;
  }
  vec3 above=vec3(0);
  if(level<${CASCADES - 1}){
    ivec2 p2=probes/2; vec2 at=clamp((vec2(pr)+.5)*.5,vec2(.5),vec2(p2)-.5);
    for(int k=0;k<4;k++){ int d2=d*4+k; ivec2 c2=ivec2(d2%(side*2),d2/(side*2)); above+=texture(upper,(vec2(c2*p2)+at)/field).rgb; }
    above*=.25;
  } else {
    // Cloud gaps move over the ground with the same drift as the visible clouds.
    float gap=textureLod(noiseTex,vec3((origin.x*3.125+camera)*.00042-cloudDrift*.045,.21,.37),1.).r;
    above=skyLight(dir); above-=sunC*sunlight*5.5*exp(26.*(dot(dir,sun2)-1.))*smoothstep(.42,.62,gap+cover*.12-.04)*.75;
  }
  o=vec4(L+T*above,1);
}`;
const FLUENCE = `${HEAD}
uniform sampler2D upper,previous; uniform vec2 previousShift; uniform float keep;
void main(){ ivec2 c=ivec2(gl_FragCoord.xy),p=ivec2(${PROBES[0]},${PROBES[1]}); vec3 s=vec3(0);
  for(int k=0;k<4;k++) s+=texelFetch(upper,c+ivec2(k&1,k>>1)*p,0).rgb; s*=.25;
  o=vec4(mix(s,texture(previous,(vec2(c)+.5)/vec2(p)+previousShift).rgb,keep),1); }`;

// Shade darkens only drawn silhouettes (source-atop); air is added over the scene (screen).
const SHADE = `${HEAD}
uniform sampler2D fluence; uniform vec3 reference,tint; uniform float strength;
void main(){ vec2 uv=vec2(gl_FragCoord.x/${OUT[0]}.,1.-gl_FragCoord.y/${OUT[1]}.);
  vec3 f=texture(fluence,uv).rgb/reference; float m=dot(f,vec3(.3,.5,.2));
  float dark=(1.-smoothstep(0.,1.15,sqrt(m)*1.12))*strength; o=vec4(tint*dark,dark); }`;
const AIR = `${HEAD}
uniform sampler2D fluence; uniform sampler3D noiseTex; uniform vec3 reference,fogC,sunC; uniform vec2 sun2;
uniform float fog,dust,camera,travel,time,shafts,strength;
void main(){ vec2 uv=vec2(gl_FragCoord.x/${OUT[0]}.,1.-gl_FragCoord.y/${OUT[1]}.), px=uv*vec2(1600,900);
  vec3 f=texture(fluence,uv).rgb; vec3 lit=f/reference;
  float wx=px.x+camera-travel*1.4;
  float n=textureLod(noiseTex,vec3(wx*.00055,px.y*.0016,time*.006),0.).r*.65+textureLod(noiseTex,vec3(wx*.0017-travel*.0006,px.y*.0045,time*.014),0.).g*.35;
  float low=smoothstep(330.,690.,px.y)*(1.-smoothstep(715.,850.,px.y)*.75);
  float bank=smoothstep(.3,.78,n)*low;
  float sheet=dust*smoothstep(.4,.8,n)*(.25+.75*low);
  vec3 c=fogC*(fog*bank*.42+sheet*.2)*clamp(lit,0.,1.35);
  // Shafts are parallel to the shared 2D sun and break up along the drifting canopy/clouds.
  float across=dot(px+vec2(camera,0),vec2(-sun2.y,sun2.x));
  float beam=textureLod(noiseTex,vec3(across*.0011-travel*.00006,.5,time*.004),0.).r*.6+textureLod(noiseTex,vec3(across*.0043,.13,time*.009),0.).r*.4;
  c+=sunC*shafts*smoothstep(.5,.74,beam)*(1.-smoothstep(120.,720.,px.y))*.3*clamp(lit.g,.2,1.2);
  // Radiance above daylight is what lamps, shots and fires contribute.
  c+=max(f-reference*1.12,0.)*.3;
  c=1.-exp(-c*strength); c+=(hash1(gl_FragCoord.xy)-.5)/255.; c=max(c,0.); o=vec4(c,max(c.r,max(c.g,c.b))); }`;

export class GpuAtmosphere {
  constructor(canvas) {
    this.available = false; this.reason = 'WebGL2 indisponible';
    this.frame = 0; this.maskSource = null; this.maskReady = false;
    if (!canvas?.getContext) return;
    this.canvas = canvas; canvas.width = OUT[0]; canvas.height = OUT[1];
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return;
    this.gl = gl;
    canvas.addEventListener?.('webglcontextlost', event => { event.preventDefault(); this.fail('Contexte graphique perdu'); });
    try { this.setup(); this.available = true; this.reason = ''; } catch (error) { this.fail(error.message); }
  }
  fail(reason) { this.available = false; this.reason = reason; }
  status() { return { available: this.available, reason: this.reason, skyMask: this.maskReady }; }

  setup() {
    const gl = this.gl;
    this.vertices = gl.createVertexArray(); gl.bindVertexArray(this.vertices); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    this.programs = Object.fromEntries(Object.entries({ NOISE, CLOUDS, SKY_OUT, CASCADE, FLUENCE, SHADE, AIR, ...MATERIAL_SOURCES, ...SUN_SOURCES, ...PARTICLE_SOURCES }).map(([name, source]) => [name, this.program(name, source)]));
    this.framebuffer = gl.createFramebuffer();
    this.noise = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, this.noise);
    gl.texStorage3D(gl.TEXTURE_3D, 5, gl.RGBA8, 64, 64, 64);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, wrap, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.use('NOISE'); gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer); gl.viewport(0, 0, 64, 64);
    // The volume being written must not be bound for sampling.
    gl.bindTexture(gl.TEXTURE_3D, null);
    for (let z = 0; z < 64; z++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.noise, 0, z);
      if (z === 0 && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Volume de bruit non pris en charge');
      this.set({ slice: (z + .5) / 64 }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindTexture(gl.TEXTURE_3D, this.noise); gl.generateMipmap(gl.TEXTURE_3D);
    this.cascades = [0, 1].map(() => this.target(...FIELD)); this.fluence = [0, 1].map(() => this.target(...PROBES));
    this.scene = this.upload(); this.emission = this.upload(); this.maskTexture = this.upload();
    this.clouds = null; this.lightCamera = null;
    this.ground = this.texture(); this.heights = new Float32Array(201);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
    this.material = new Material(this); this.sun = new Sun(this); this.particles = new Particles(this);
  }
  program(name, source) {
    const gl = this.gl, program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, source.vertex || VERTEX], [gl.FRAGMENT_SHADER, source.fragment || source]]) {
      const shader = gl.createShader(type); gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Shader ${name} : ${gl.getShaderInfoLog(shader)}`);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Programme ${name} : ${gl.getProgramInfoLog(program)}`);
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(program, i); uniforms[info.name] = { type: info.type, at: gl.getUniformLocation(program, info.name) };
    }
    return { program, uniforms };
  }
  use(name) { this.current = this.programs[name]; this.unit = 0; this.gl.useProgram(this.current.program); }
  /** Uniforms are typed by the shader itself; a texture takes the next free unit. */
  set(values) {
    const gl = this.gl;
    for (const [name, value] of Object.entries(values)) {
      const uniform = this.current.uniforms[name];
      if (!uniform) continue;
      const { type, at } = uniform;
      if (type === gl.SAMPLER_2D || type === gl.SAMPLER_3D) {
        gl.activeTexture(gl.TEXTURE0 + this.unit); gl.bindTexture(type === gl.SAMPLER_3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, value); gl.uniform1i(at, this.unit++);
      } else if (type === gl.INT) gl.uniform1i(at, value);
      else if (type === gl.FLOAT) gl.uniform1f(at, value);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, value);
    }
  }
  texture() {
    const gl = this.gl, texture = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return texture;
  }
  target(width, height) {
    const gl = this.gl, texture = this.texture(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height);
    this.draw({ texture, width, height }, () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); });
    return { texture, width, height };
  }
  upload() { return this.texture(); }
  draw(target, paint) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.texture ? this.framebuffer : null);
    if (target?.texture) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
    gl.viewport(0, 0, target?.width || OUT[0], target?.height || OUT[1]);
    if (paint) paint(); else gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Every pass that reaches the 2D canvas is drawn in the lower left corner of this one, which only grows or follows the picture. */
  grow(width, height) { const w = Math.max(OUT[0], width), h = Math.max(OUT[1], height); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  blit(ctx, width, height, size = { width: OUT[0], height: OUT[1] }) { ctx.drawImage(this.canvas, 0, this.canvas.height - size.height, size.width, size.height, 0, 0, width, height); }

  /** The real ground on screen, every eight units: drops stop on it and shadows fall on it. */
  setGround(heightAt) {
    const { gl } = this; for (let i = 0; i < 201; i++) this.heights[i] = heightAt(i * 8);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ground); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 201, 1, 0, gl.RED, gl.FLOAT, this.heights);
  }

  /** The painted sky is segmented once per decoded panorama, at reduced resolution. */
  setPanorama(image, climate, makeCanvas) {
    if (this.maskSource === image) return;
    this.maskSource = image; this.maskReady = false;
    if (!image || !climate.sky) return;
    try {
      const surface = makeCanvas(...MASK), paint = surface.getContext('2d', { willReadFrequently: true });
      paint.drawImage(image, 0, 0, ...MASK);
      const mask = skyMask(paint.getImageData(0, 0, ...MASK).data, ...MASK, climate.sky), gl = this.gl;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, ...MASK, 0, gl.RED, gl.UNSIGNED_BYTE, mask);
      this.maskReady = true;
    } catch { /* A tainted or invalid image keeps its painted sky, without clouds over reliefs. */ }
  }

  /** pose: panorama rectangle on screen, shared with the painted horizon. */
  drawSky(ctx, atmosphere, tier, pose) {
    const { climate } = atmosphere;
    if (!climate.fade || (this.maskSource && !this.maskReady)) return;
    const [width, height] = tier.clouds, sky = `${atmosphere.missionId}:${width}`;
    if (this.clouds?.key !== sky) {
      this.clouds?.targets.forEach(item => this.gl.deleteTexture(item.texture));
      this.clouds = { key: sky, targets: [this.target(width, height), this.target(width, height)], age: 0, panX: pose.x };
    }
    const clouds = this.clouds, panX = pose.x + pose.width / 2;
    if (clouds.age < 8 || this.frame % tier.cloudEvery === 0 || atmosphere.lightning > .02) {
      this.use('CLOUDS');
      this.set({ noiseTex: this.noise, history: clouds.targets[0].texture, size: [width, height], shift: [clouds.age ? (panX - clouds.panX) / W : 0, 0],
        cover: atmosphere.cover, travel: atmosphere.drift * .0011, panX, horizon: climate.horizon, sunlight: atmosphere.sunlight, rain: atmosphere.rain,
        flash: atmosphere.lightning, frame: clouds.age % 1024, keep: atmosphere.lightning > .02 ? .35 : clouds.age / (clouds.age + 1) * .92,
        steps: tier.cloudSteps, sun: normalize(climate.sun), sunC: climate.sunColor, topC: climate.skyTop, lowC: climate.skyLow });
      this.draw(clouds.targets[1]); clouds.targets.reverse(); clouds.age++; clouds.panX = panX;
    }
    this.use('SKY_OUT');
    this.set({ clouds: clouds.targets[0].texture, mask: this.maskTexture, useMask: this.maskReady ? 1 : 0, pose: [pose.x, pose.y, pose.width, pose.height], fade: climate.fade });
    this.draw(null); this.blit(ctx, W, SKY_H);
  }

  /** scene: this frame's drawn silhouettes. emission: light sources on black. Both FIELD-sized. */
  updateLight(scene, emission, atmosphere, tier, camera) {
    const gl = this.gl, { climate } = atmosphere;
    if (this.lightCamera !== null && this.frame % tier.lightEvery) return;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [texture, source] of [[this.scene, scene], [this.emission, emission]]) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    const jump = this.lightCamera === null || Math.abs(camera - this.lightCamera) > 400;
    const previousShift = [jump ? 0 : (camera - this.lightCamera) / W, 0], light = this.light(atmosphere);
    this.use('CASCADE');
    for (let level = CASCADES - 1; level >= 0; level--) {
      this.unit = 0;
      this.set({ ...light, scene: this.scene, emission: this.emission, upper: this.cascades[0].texture, previous: this.fluence[0].texture, noiseTex: this.noise,
        level, stepsScale: tier.lightSteps, camera, cloudDrift: atmosphere.drift * .0011, cover: atmosphere.cover, previousShift });
      this.draw(this.cascades[1]); this.cascades.reverse();
    }
    this.use('FLUENCE'); this.set({ upper: this.cascades[0].texture, previous: this.fluence[0].texture, previousShift, keep: jump ? 0 : .35 });
    this.draw(this.fluence[1]); this.fluence.reverse(); this.lightCamera = camera;
    this.reference = skyReference(light, climate);
  }
  light({ climate, sunlight, lightning }) {
    const [x, y] = climate.sun, length = Math.hypot(x, y);
    return { sunC: climate.sunColor, topC: climate.skyTop, groundC: climate.ground, sun2: [x / length, -y / length], sunlight, flash: lightning };
  }
  drawShade(ctx, atmosphere, strength) {
    this.use('SHADE');
    this.set({ fluence: this.fluence[0].texture, reference: this.reference, tint: atmosphere.climate.skyTop.map(v => v * .16), strength });
    this.draw(null); this.blit(ctx, W, H);
  }
  /** Leaves the air image in the shared canvas so the caller can place it behind and before the actors. */
  renderAir(atmosphere, camera, strength) {
    const { climate } = atmosphere, light = this.light(atmosphere);
    this.use('AIR');
    this.set({ fluence: this.fluence[0].texture, noiseTex: this.noise, reference: this.reference, fogC: climate.fog, sunC: climate.sunColor, sun2: light.sun2,
      fog: atmosphere.fog, dust: atmosphere.dust, camera, travel: atmosphere.drift, time: atmosphere.time,
      shafts: atmosphere.planetId === 'PL03' ? 1 : (1 - atmosphere.rain) * .35, strength });
    this.draw(null);
  }
}
const normalize = v => { const n = Math.hypot(...v); return v.map(x => x / n); };

/** Mean radiance on open, level ground. Dividing by it keeps lit art at its painted value.
 * Lightning is excluded on purpose: a flash must read brighter than daylight. */
export function skyReference({ sunC, topC, groundC, sun2, sunlight }) {
  const sum = [0, 0, 0], count = 256;
  for (let i = 0; i < count; i++) {
    const a = (i + .5) / count * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), k = Math.max(0, Math.min(1, (-y + .15) / .9)), up = k * k * (3 - 2 * k);
    const sun = sunlight * 5.5 * Math.exp(26 * (x * sun2[0] + y * sun2[1] - 1));
    for (let j = 0; j < 3; j++) sum[j] += (groundC[j] * .35 * (1 - up) + topC[j] * 1.5 * up + sunC[j] * sun) / count;
  }
  return sum;
}
