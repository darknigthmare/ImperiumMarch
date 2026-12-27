/**
 * What the sun does between the scenery and the eye (High and Ultra only):
 *  - SHADOW_CAST and SHADOW_SUM build a shadow map in the sun's own frame. Each texel holds how much matter stands
 *    between it and the sun, summed in seven doubling steps whose footprint widens, so shadows soften with distance;
 *  - SCATTER gives the far scenery its air: Rayleigh and Mie scattering along the view, towards and away from the sun;
 *  - RAYS marches from every point towards the sun through the drawn silhouettes, the painted relief and the live clouds.
 * Presentation only: shadows hide nobody from the simulation.
 */
export const SHADOW_SIZE = Object.freeze([512, 256]);
const TEXEL = 4, STEPS = 7;
/** Sun slope on the picture plane: kept steep so a low sun still throws its shadow under the walker. */
export const sunSlope = ([x]) => { const n = Math.hypot(x * .75, 1); return [x * .75 / n, -1 / n]; };
/** GLSL: from a point of the 1600 × 900 picture to the shadow map, and back. */
export const SHADOW_SPACE = `
uniform vec2 slope;
vec2 toMap(vec2 p){ vec2 q=p-vec2(800,450); return (vec2(dot(q,vec2(-slope.y,slope.x)),-dot(q,slope))/${TEXEL}.+vec2(${SHADOW_SIZE[0] / 2},${SHADOW_SIZE[1] / 2}))/vec2(${SHADOW_SIZE[0]},${SHADOW_SIZE[1]}); }
vec2 fromMap(vec2 m){ vec2 q=(m*vec2(${SHADOW_SIZE[0]},${SHADOW_SIZE[1]})-vec2(${SHADOW_SIZE[0] / 2},${SHADOW_SIZE[1] / 2}))*${TEXEL}.; return vec2(800,450)+vec2(-slope.y,slope.x)*q.x-slope*q.y; }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; out vec4 o;
float rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;
const SHADOW_CAST = `${HEAD}${SHADOW_SPACE}
uniform sampler2D scene,ground;
void main(){ vec2 p=fromMap(gl_FragCoord.xy/vec2(${SHADOW_SIZE[0]},${SHADOW_SIZE[1]})),uv=p/vec2(1600,900); if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){ o=vec4(0); return; }
  float g=texelFetch(ground,ivec2(clamp(p.x/8.,0.,200.),0),0).r; o=vec4(textureLod(scene,uv,.4).a*step(p.y,g-3.),0,0,1); }`;
const SHADOW_SUM = `${HEAD}
uniform sampler2D source; uniform float reach;
void main(){ vec2 size=vec2(${SHADOW_SIZE[0]},${SHADOW_SIZE[1]}),p=gl_FragCoord.xy; float s=texture(source,p/size).r,above=0.,w=reach*.17;
  if(p.y>reach) for(int i=-1;i<=1;i++) above+=texture(source,vec2(p.x+float(i)*w,p.y-reach)/size).r*(i==0?.4:.3);
  o=vec4(s+above,0,0,1); }`;
const VIEW = `uniform sampler2D clouds,mask; uniform vec4 pose; uniform vec2 out2; uniform float panX,horizon,sunlight,useClouds,useMask; uniform vec3 sun,sunC;`;
const SCATTER = `${HEAD}${VIEW}
uniform vec3 skyC,lowC; uniform float haze,strength;
void main(){ vec2 px=vec2(gl_FragCoord.x/out2.x,1.-gl_FragCoord.y/out2.y)*vec2(1600,900); vec3 dir=normalize(vec3((px.x-panX)/1050.,(horizon-px.y)/1050.,1.));
  // Air column along the view: long at the horizon, short overhead, and short again on the near ground.
  float up=max(dir.y,0.), down=max(px.y-horizon,0.)/220., column=exp(-up*4.2)/(1.+down*down*2.5), mu=dot(dir,sun);
  vec3 rayleigh=skyC/max(skyC.r,max(skyC.g,skyC.b))*vec3(.62,.82,1.1), tau=(rayleigh*.3+vec3(.24*haze))*column;
  float pr=.75*(1.+mu*mu), g=.74, pm=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
  // Light that already crossed the thick air near the horizon has lost its blue.
  vec3 light=sunC*sunlight*exp(-rayleigh*.45*column), lit=mix(lowC,skyC,up)*.9+light*(rayleigh*pr*.16+haze*pm*.055*column);
  vec3 k=1.-exp(-tau*strength); float a=dot(k,vec3(.3333)); o=vec4(min(lit*k,vec3(1))+(rnd(gl_FragCoord.xy)-.5)/255.*a,a*.82); }`;
const RAYS = `${HEAD}${VIEW}
uniform sampler2D scene; uniform float frame,strength,dust;
float clear(vec2 px){ vec2 uv=px/vec2(1600,900); if(uv.x<0.||uv.x>1.||uv.y<0.) return .75; if(uv.y>1.) return 0.;
  float v=1.-textureLod(scene,uv,1.).a; vec2 m=(px-pose.xy)/pose.zw; if(useMask>.5) v*=smoothstep(.02,.4,texture(mask,m).r);
  if(useClouds>.5&&uv.y<.82) v*=1.-.88*texture(clouds,vec2(uv.x,px.y/740.)).a; return v; }
void main(){ vec2 px=vec2(gl_FragCoord.x/out2.x,1.-gl_FragCoord.y/out2.y)*vec2(1600,900), at=vec2(panX+1050.*sun.x/sun.z,horizon-1050.*sun.y/sun.z), to=at-px; float far=length(to);
  vec2 stride=to/far*min(far,760.)/28.; float sum=0.,w=1.,all=0.,j=rnd(gl_FragCoord.xy+frame*7.);
  for(int i=0;i<28;i++){ sum+=clear(px+stride*(float(i)+j))*w; all+=w; w*=.965; }
  float beam=pow(sum/all,1.6)*exp(-far/900.)*(1.-smoothstep(640.,800.,px.y)); o=vec4(min(sunC*sunlight*beam*(.32+.5*dust)*strength,vec3(1)),0); o.a=max(o.r,max(o.g,o.b)); }`;

export const SUN_SOURCES = Object.freeze({ SHADOW_CAST, SHADOW_SUM, SCATTER, RAYS });

export class Sun {
  constructor(gpu) { this.gpu = gpu; this.maps = [0, 1].map(() => gpu.target(...SHADOW_SIZE)); }
  get map() { return this.maps[0].texture; }
  /** From the silhouettes above the real ground, as uploaded for the light field. */
  cast(climate) {
    const { gpu, maps } = this; gpu.use('SHADOW_CAST'); gpu.set({ scene: gpu.scene, ground: gpu.ground, slope: sunSlope(climate.sun) }); gpu.draw(maps[0]);
    gpu.use('SHADOW_SUM'); for (let i = 0; i < STEPS; i++) { gpu.unit = 0; gpu.set({ source: maps[0].texture, reach: 2 ** i }); gpu.draw(maps[1]); maps.reverse(); }
  }
  view({ climate, sunlight }, pose) {
    const { gpu } = this, n = Math.hypot(...climate.sun), clouds = climate.fade && gpu.clouds;
    return { clouds: clouds ? gpu.clouds.targets[0].texture : gpu.maskTexture, useClouds: clouds ? 1 : 0, mask: gpu.maskTexture, useMask: gpu.maskReady ? 1 : 0, pose: pose ? [pose.x, pose.y, pose.width, pose.height] : [0, 0, 1600, 740],
      panX: pose ? pose.x + pose.width / 2 : 800, horizon: climate.horizon, sunlight, sun: climate.sun.map(v => v / n), sunC: climate.sunColor, out2: [800, 450] };
  }
  scatter(ctx, atmosphere, pose, strength) {
    const { gpu } = this, { climate } = atmosphere; gpu.use('SCATTER');
    gpu.set({ ...this.view(atmosphere, pose), skyC: climate.skyTop, lowC: climate.skyLow, haze: Math.min(1, .25 + atmosphere.fog * .6 + atmosphere.dust * .4), strength }); gpu.draw(null); gpu.blit(ctx, 1600, 900);
  }
  /** Added over the picture by the caller, in screen mode. */
  rays(ctx, atmosphere, pose, { strength, still }) {
    const { gpu } = this; gpu.use('RAYS'); gpu.set({ ...this.view(atmosphere, pose), scene: gpu.scene, frame: still ? 0 : gpu.frame % 64, dust: Math.min(1, atmosphere.fog + atmosphere.dust), strength: strength * (1 - atmosphere.rain * .7) }); gpu.draw(null);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; gpu.blit(ctx, 1600, 900); ctx.restore();
  }
}
