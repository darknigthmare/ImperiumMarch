/**
 * Surface and film passes on the image that was really drawn this frame (High and Ultra only):
 *  - MATERIAL separates the paint's own colour (albedo) from the light painted into it, reads relief out of
 *    the same pixels (normals, cavities, edges) and lights it with the climate's sun, its shadow map and
 *    the light field of the shots, lamps and fires;
 *  - WATER mirrors the painted horizon and the live clouds in Nacre's basin;
 *  - FILM adds the glow of what is really bright, then an ACES curve that leaves unlit paint alone.
 * Presentation only. The PNG files are untouched: every map is derived on the graphics card.
 */
import { SHADOW_SPACE, sunSlope } from './gpu-sun.mjs';

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler3D; out vec4 o;
const vec3 Y=vec3(.2126,.7152,.0722);
vec3 lin(vec3 c){ return c*(c*(c*.305306+.682171)+.012523); }
vec3 srgb(vec3 c){ return max(1.055*pow(max(c,0.),vec3(.4166667))-.055,0.); }
// ACES filmic curve (Narkowicz fit) and its exact inverse: paint goes in and comes out unchanged unless light was added.
vec3 aces(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 open(vec3 y){ y=min(y,vec3(.985)); vec3 a=2.51-2.43*y,b=.03-.59*y; return (sqrt(max(b*b+4.*a*.14*y,0.))-b)/(2.*a); }
float rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;
/** Two sheets of moving cells whose thin borders gather light, as under shallow water. */
const CAUSTIC = `
float cells(vec2 p,float t){ vec2 i=floor(p),f=p-i; float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),h=vec2(rnd(i+g),rnd(i+g+71.3)); vec2 r=g+.5+.42*sin(t+6.2831*h)-f; float d=dot(r,r); if(d<a){b=a;a=d;}else b=min(b,d); }
  return sqrt(b)-sqrt(a); }
float caustic(vec2 p,float t){ float a=cells(p,t),b=cells(p*1.37+5.2,-t*.8); return pow(1.-clamp(min(a,b)*1.7,0.,1.),5.); }`;

const MATERIAL = `${HEAD}${CAUSTIC}${SHADOW_SPACE}
uniform sampler2D layer,fluence,ground,shadowMap; uniform sampler3D noiseTex;
uniform vec2 size; uniform vec3 reference,sunC,topC,groundC,sun; uniform float sunlight,camera,wet,time,strength,water,still;
float lum(vec2 p,float l){ vec4 c=textureLod(layer,p,l); return dot(c.rgb,Y)+(1.-c.a)*.35; }
float opaque(vec2 p,float l){ return textureLod(layer,p,l).a; }
void main(){
  vec2 uv=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y), px=uv*vec2(1600,900), u=1./vec2(1600,900);
  vec4 s=textureLod(layer,uv,0.); if(s.a<.004){ o=vec4(0); return; }
  vec3 paint=s.rgb/s.a, c=open(lin(paint));
  float gx=px.x/8., gy=mix(texelFetch(ground,ivec2(int(gx),0),0).r,texelFetch(ground,ivec2(min(int(gx)+1,200),0),0).r,fract(gx)), under=px.y-gy;
  bool soil=under>1.;
  // Height is read from the paint: fine strokes, then forms, then the rounded edge of the silhouette.
  float k=size.x/1600.; vec2 e1=u*1.25,e2=u*5.,e3=u*9.; float l2=1.6+log2(k),l3=2.8+log2(k);
  vec2 fine=vec2(lum(uv+vec2(e1.x,0),0.)-lum(uv-vec2(e1.x,0),0.),lum(uv+vec2(0,e1.y),0.)-lum(uv-vec2(0,e1.y),0.));
  vec2 form=vec2(lum(uv+vec2(e2.x,0),l2)-lum(uv-vec2(e2.x,0),l2),lum(uv+vec2(0,e2.y),l2)-lum(uv-vec2(0,e2.y),l2));
  vec2 edge=vec2(opaque(uv+vec2(e3.x,0),l3)-opaque(uv-vec2(e3.x,0),l3),opaque(uv+vec2(0,e3.y),l3)-opaque(uv-vec2(0,e3.y),l3));
  vec2 g=fine*1.5+form*1.7+edge*(soil?.4:.62);
  // Albedo: broad light and shade painted into a form are divided out, so the sun of the scene is not applied twice.
  vec4 near=textureLod(layer,uv,3.6+log2(k)),wide=textureLod(layer,uv,6.4+log2(k));
  float baked=(dot(near.rgb,Y)/max(near.a,.05)+.07)/(dot(wide.rgb,Y)/max(wide.a,.05)+.07); c*=mix(1.,clamp(pow(baked,-1.1),.72,1.45),.42*strength);
  vec2 world=vec2(px.x+camera,px.y);
  if(soil){ // Grain fixed to the world: the ground keeps its texture close to the camera.
    vec3 q=vec3(world*.021,.31),d=vec3(.013,0,0);
    float a=textureLod(noiseTex,q,0.).g,b=textureLod(noiseTex,q*3.1,0.).g;
    vec2 n=vec2(textureLod(noiseTex,q+d.xyy,0.).g-a,textureLod(noiseTex,q+d.yxy,0.).g-a)*1.1+vec2(textureLod(noiseTex,q*3.1+d.xyy*2.,0.).g-b,textureLod(noiseTex,q*3.1+d.yxy*2.,0.).g-b)*.6;
    g+=n; c*=1.+(b-.5)*.16*strength;
  }
  vec3 n=normalize(vec3(-g*1.45,1.)), L=normalize(vec3(sun.x,-sun.y,.55)); // Sun in front of the picture plane, so forms keep a lit side.
  // Cavities: darker than their surroundings at two scales.
  float here=lum(uv,.6),cave=clamp(lum(uv,3.2+log2(k))-here,0.,.3)*1.5+clamp(lum(uv,4.6+log2(k))-here,0.,.3)*.8;
  float ao=1.-min(.5,cave)*.7*strength;
  // The silhouettes above the ground throw a shadow that softens with distance.
  // On matter the map is read a little towards the sun, or every plate would shade itself.
  float behind=texture(shadowMap,toMap(soil?vec2(px.x,gy-3.)+slope*5.:px+slope*46.)).r, dim=1.-exp(-behind*(soil?.17:.075));
  float shade=dim*(soil?(1.-smoothstep(6.,46.,under))*.62:.26)*sunlight*strength;
  float flatLight=L.z, d=max(dot(n,L),0.);
  vec3 light=vec3(1.)+(sunC*sunlight*1.05*(d-flatLight)+topC*.45*(-n.y)-groundC*.25*max(n.y,0.))*strength;
  c*=max(light,.25)*ao;
  // Local light: its direction is the slope of the light field itself.
  vec3 f=textureLod(fluence,uv,0.).rgb, extra=max(f-reference*1.05,0.); vec2 r=u*14.;
  vec2 slope=vec2(dot(textureLod(fluence,uv+vec2(r.x,0),0.).rgb-textureLod(fluence,uv-vec2(r.x,0),0.).rgb,Y),dot(textureLod(fluence,uv+vec2(0,r.y),0.).rgb-textureLod(fluence,uv-vec2(0,r.y),0.).rgb,Y));
  vec3 lamp=normalize(vec3(slope/(length(slope)+.02),.45));
  c+=c*extra*(max(dot(n,lamp),0.)*.9-.03)*strength+extra*pow(max(dot(n,normalize(lamp+vec3(0,0,1))),0.),22.)*.08*strength;
  // Grazing edges catch the sky and the sun behind them.
  float rim=pow(1.-n.z,1.6)*smoothstep(.25,.75,length(edge));
  c+=(topC*max(-n.y,0.)*.75+sunC*sunlight*pow(max(dot(normalize(n.xy+1e-4),normalize(vec2(sun.x,-sun.y))),0.),2.)*1.15)*rim*(soil?.2:.34)*strength;
  // Metal and wet stone answer with a highlight; matter that lets light through glows on its thin parts.
  float hi=max(paint.r,max(paint.g,paint.b)),lo=min(paint.r,min(paint.g,paint.b)),grey=1.-(hi-lo)/max(hi,.05);
  float gloss=(soil?wet*(1.-smoothstep(0.,60.,under)):grey*.35+wet*.45);
  c+=(sunC*sunlight+topC*.4)*pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),34.)*gloss*.2*strength;
  float leaf=smoothstep(.02,.14,paint.g-max(paint.r*.96,paint.b)),ice=smoothstep(.04,.2,min(paint.g,paint.b)-paint.r)*smoothstep(.3,.55,lo+.1);
  // Inside leaves and ice the shadow's edge keeps the colours that travel furthest through them.
  c*=mix(vec3(1.-shade),pow(vec3(1.-shade),leaf>ice?vec3(.75,.45,1.3):vec3(1.3,.75,.45)),clamp(max(leaf,ice),0.,1.));
  float thin=1.-smoothstep(.35,.95,opaque(uv,4.4+log2(k)));
  c+=c*sunC*(leaf*vec3(.95,1.1,.4)+ice*vec3(.45,.85,1.1))*(.25+thin*1.5)*sunlight*(1.-shade)*strength*(soil?.3:.8);
  if(water>0.){ float depth=smoothstep(2.,22.,under)*(1.-smoothstep(40.,150.,under)); if(depth>0.) c+=c*caustic(world*vec2(.012,.026),still>.5?1.7:time*.9)*depth*water*(sunC*sunlight+.2)*1.5*strength; }
  o=vec4(srgb(aces(max(c,0.)))*s.a,s.a);
}`;

const WATER = `${HEAD}${CAUSTIC}
uniform sampler2D panorama,clouds; uniform sampler3D noiseTex; uniform vec4 pose; uniform vec2 out2; uniform vec3 sunC,skyC; uniform vec2 line; uniform float sunlight,time,strength,wind;
void main(){
  vec2 px=vec2(gl_FragCoord.x/out2.x,1.-gl_FragCoord.y/out2.y)*vec2(1600,900), m=(px-pose.xy)/pose.zw;
  float depth=(m.y-line.x)/(1.-line.x); if(depth<=0.||px.y>740.){ o=vec4(0); return; }
  // Perspective: far waves are small and slow to the eye, near ones long.
  float z=1./(depth+.06); vec2 w=vec2((px.x-800.)*z*.0035-pose.x*.0024,z*1.6);
  vec2 a=textureLod(noiseTex,vec3(w*vec2(.5,1.3)+vec2(time*wind,time*.035),time*.021),0.).rg-.5, b=textureLod(noiseTex,vec3(w*vec2(1.3,3.1)-vec2(time*wind*.6,time*.05),time*.034),0.).rg-.5;
  vec2 n=a*.7+b*.5; float far=1.-depth;
  // Planar mirror about the painted water line, stretched by the waves.
  float up=line.x-(m.y-line.x)*mix(1.,1.5,depth)-n.y*.05*(.3+depth); vec2 q=vec2(m.x+n.x*.012*(.4+depth),up);
  vec3 mirror=textureLod(panorama,q,1.+depth*2.).rgb; vec2 sky=vec2((q.x*pose.z+pose.x)/1600.,(q.y*pose.w+pose.y)/740.);
  if(q.y<line.y){ vec4 cl=texture(clouds,sky); mirror=mirror*(1.-cl.a)+min(cl.rgb,vec3(cl.a)); }
  float fresnel=.12+.6*pow(far,2.2)+n.y*.35;
  float crest=smoothstep(.2,.42,n.y+n.x*.35), sparkle=crest*(.25+.75*sunlight);
  float foam=smoothstep(.33,.46,b.x+a.y*.5)*depth*.35;
  vec3 c=mirror*.95+sunC*sparkle*.22+skyC*foam*.5;
  c+=sunC*caustic(w*vec2(1.6,2.8)+n*1.4,time*.7)*depth*.16*sunlight;
  float k=clamp(fresnel+sparkle*.25+foam,0.,.82)*smoothstep(0.,.02,depth)*strength; o=vec4(min(c,1.)*k,k);
}`;

/** What exceeds paper white, warm lamps and simulated light sources. The horizon only glows where it is painted as fire. */
const BRIGHT = `${HEAD}
uniform sampler2D screen,emission; uniform vec2 size;
void main(){ vec2 uv=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y); vec3 p=textureLod(screen,uv,1.5).rgb,c=open(lin(p)),e=textureLod(emission,uv,0.).rgb;
  float hi=max(p.r,max(p.g,p.b)),sat=(hi-min(p.r,min(p.g,p.b)))/max(hi,.02);
  float lamp=smoothstep(.62,.95,hi)*smoothstep(.38,.72,sat); o=vec4(min(c,vec3(3.))*lamp*.8+e*e*.7,1); }`;
const BLUR = `${HEAD}
uniform sampler2D source,finer; uniform vec2 size; uniform float mixed;
void main(){ vec2 uv=gl_FragCoord.xy/size,d=(mixed>.5?.75:.5)/size; vec3 s=texture(source,uv).rgb*4.;
  s+=texture(source,uv+d).rgb+texture(source,uv-d).rgb+texture(source,uv+vec2(d.x,-d.y)).rgb+texture(source,uv-vec2(d.x,-d.y)).rgb; s/=8.;
  o=vec4(mixed>.5?s*.8+texture(finer,uv).rgb*.55:s,1); }`;
const FILM = `${HEAD}
uniform sampler2D screen,bloom; uniform vec2 size; uniform vec3 shadow,sunC; uniform float glow,strength;
void main(){ vec2 uv=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y); vec3 c=open(lin(textureLod(screen,uv,0.).rgb));
  c+=texture(bloom,vec2(uv.x,1.-uv.y)).rgb*glow;
  // A little split toning per climate: cool shadow, sunlit highlight. The middle stays where it was painted.
  float y=dot(c,Y); c*=mix(vec3(1.),mix(shadow,vec3(1.)+(sunC-dot(sunC,Y))*.16,smoothstep(.05,.9,y)),strength);
  c=mix(c,c*c/(c+.055)*1.12,.16*strength*(1.-smoothstep(.0,.5,y)));
  vec3 q=srgb(aces(c)); o=vec4(q+(rnd(gl_FragCoord.xy)-.5)/255.,1); }`;

export const MATERIAL_SOURCES = Object.freeze({ MATERIAL, WATER, BRIGHT, BLUR, FILM });
/** Painted water line and top of its horizon, as fractions of the panorama's height. Measured on nacre.png. */
export const BASINS = Object.freeze({ PL02: { line: [.757, .62], wall: .55 } });
const BLOOM = [[400, 225], [200, 112], [100, 56], [50, 28], [25, 14]];
const LONGEST = 2560;

export class Material {
  constructor(gpu) {
    this.gpu = gpu;
    this.layer = gpu.texture(); this.screen = gpu.texture(); this.panorama = null; this.panoramaOf = null;
    this.down = BLOOM.map(size => gpu.target(...size)); this.up = BLOOM.slice(0, -1).map(size => gpu.target(...size));
  }
  upload(texture, source) {
    const { gl } = this.gpu; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  /** The shared canvas grows to the picture's own size, so relighting never softens it. */
  full({ width, height }) { const k = Math.min(1, LONGEST / width), size = { width: Math.round(width * k), height: Math.round(height * k) }; this.gpu.grow(size.width, size.height); return size; }
  shared(atmosphere) { const { climate, sunlight } = atmosphere; return { sunC: climate.sunColor, topC: climate.skyTop, groundC: climate.ground, sun: unit(climate.sun), sunlight, time: atmosphere.time % 3600 }; }

  /** Relights the drawn silhouettes in place. */
  relight(canvas, atmosphere, { camera, strength, still }) {
    const { gpu } = this, size = this.full(canvas);
    gpu.sun.cast(atmosphere.climate);
    this.upload(this.layer, canvas); gpu.use('MATERIAL');
    gpu.set({ ...this.shared(atmosphere), layer: this.layer, fluence: gpu.fluence[0].texture, ground: gpu.ground, shadowMap: gpu.sun.map, slope: sunSlope(atmosphere.climate.sun), noiseTex: gpu.noise, size: [size.width, size.height], reference: gpu.reference,
      camera, wet: atmosphere.wet, strength, water: BASINS[atmosphere.planetId]?.wall || 0, still: still ? 1 : 0 });
    gpu.draw({ screen: true, ...size });
    const c = canvas.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; gpu.blit(c, canvas.width, canvas.height, size); c.restore();
  }
  drawWater(ctx, atmosphere, image, pose, strength) {
    const basin = BASINS[atmosphere.planetId], { gpu } = this; if (!basin || !image || !gpu.clouds) return;
    if (this.panoramaOf !== image) { this.panorama ||= gpu.texture(); this.upload(this.panorama, image); this.panoramaOf = image; }
    gpu.use('WATER');
    gpu.set({ ...this.shared(atmosphere), panorama: this.panorama, clouds: gpu.clouds.targets[0].texture, noiseTex: gpu.noise, pose: [pose.x, pose.y, pose.width, pose.height],
      out2: [800, 450], skyC: atmosphere.climate.skyLow, line: basin.line, wind: atmosphere.wind * -.0005, strength });
    gpu.draw(null); gpu.blit(ctx, 1600, 900);
  }
  finish(ctx, canvas, atmosphere, { strength, glow }) {
    const { gpu } = this, size = this.full(canvas), { down, up } = this; this.upload(this.screen, canvas);
    gpu.use('BRIGHT'); gpu.set({ screen: this.screen, emission: gpu.emission, size: BLOOM[0] }); gpu.draw(down[0]);
    gpu.use('BLUR');
    for (let i = 1; i < down.length; i++) { gpu.unit = 0; gpu.set({ source: down[i - 1].texture, finer: down[i - 1].texture, size: BLOOM[i], mixed: 0 }); gpu.draw(down[i]); }
    for (let i = up.length - 1; i >= 0; i--) { gpu.unit = 0; gpu.set({ source: (up[i + 1] || down[i + 1]).texture, finer: down[i].texture, size: BLOOM[i], mixed: 1 }); gpu.draw(up[i]); }
    gpu.use('FILM'); const { skyTop } = atmosphere.climate, mean = (skyTop[0] + skyTop[1] + skyTop[2]) / 3;
    gpu.set({ ...this.shared(atmosphere), screen: this.screen, bloom: up[0].texture, size: [size.width, size.height], shadow: skyTop.map(v => 1 + (v / mean - 1) * .22), glow, strength });
    gpu.draw({ screen: true, ...size });
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'copy'; gpu.blit(ctx, canvas.width, canvas.height, size); ctx.restore();
  }
}
const unit = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
