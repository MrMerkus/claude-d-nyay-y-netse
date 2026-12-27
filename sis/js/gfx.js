// Ortak ışık, sis, malzeme ve son işlem altyapısı.
import * as T from '../vendor/three.min.js';

// Bütün malzemelerin paylaştığı değerler. Referansla bağlanır, tek yerden güncellenir.
export const U = {
  uTime: { value: 0 },
  uSun: { value: new T.Vector3(0, 1, 0) },      // görünen güneş (ya da ay) yönü
  uSunCol: { value: new T.Color(1, 1, 1) },
  uZen: { value: new T.Color(0.1, 0.3, 0.7) },
  uHor: { value: new T.Color(0.7, 0.85, 0.95) },
  uGlow: { value: new T.Color(1, 0.9, 0.7) },
  uFog: { value: new T.Vector4(0.0011, 0.012, 0, 0.93) },
  uSis: { value: 0 },                           // alçaktan gri sis: sindirilen her kartla incelir
  uNight: { value: 0 },
  uLamp: { value: 0 },                          // şehir ışıkları (fener gecesinde söner)
  uSea: { value: 0 },                           // yakamoz
  uWind: { value: new T.Vector3(1, 0, 0.35) },
  uPlayer: { value: new T.Vector3() },
  uGrey: { value: 0 },                          // "Kusursuz Şehir"
  uDetail: { value: null },
  uCloud: { value: null },
  uHeight: { value: null },
  uMask: { value: null },
};

export const GLSL_COMMON = /* glsl */`
uniform float uTime, uNight, uLamp, uSea, uGrey;
uniform vec3 uSun, uSunCol, uZen, uHor, uGlow, uWind, uPlayer;
uniform vec4 uFog; uniform float uSis;
float hash12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gTransl = 0.;
vec2 hash22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 airColor(vec3 rd){
  float s = max(dot(rd, uSun), 0.);
  float up = clamp(rd.y, 0., 1.);
  vec3 c = mix(uHor, uZen, 1. - pow(1. - up, 2.6));
  float low = exp(-up * 5.);
  c += uGlow * (pow(s, 3.) * .16 * low + pow(s, 14.) * .22 * (low * .7 + .3) + pow(s, 90.) * .35);
  return c;
}`;

const C = T.ShaderChunk;
C.fog_pars_vertex = /* glsl */`
#ifdef USE_FOG
  varying vec3 vFogDir;
#endif`;
C.fog_vertex = /* glsl */`
#ifdef USE_FOG
  vFogDir = transpose(mat3(viewMatrix)) * mvPosition.xyz;
#endif`;
C.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
  varying vec3 vFogDir;
#endif`;
C.fog_fragment = /* glsl */`
#ifdef USE_FOG
{
  float fd = length(vFogDir); vec3 frd = vFogDir / fd;
  float b = uFog.y, ry = abs(frd.y) < 1e-4 ? 1e-4 : frd.y;
  float k = uFog.x * exp(-b * max(cameraPosition.y, 0.)) * (1. - exp(-fd * ry * b)) / (ry * b);
  float f = min(1. - exp(-max(k, 0.)), uFog.w);
  vec3 hava = airColor(vec3(frd.x, max(frd.y, 0.), frd.z)); gl_FragColor.rgb = mix(gl_FragColor.rgb, hava, f);
  if (uSis > .0001) { float ks = uSis * exp(-.15 * max(cameraPosition.y, 0.)) * (1. - exp(-fd * ry * .15)) / (ry * .15); vec3 ws = cameraPosition + frd * fd; float dal = .72 + .28 * sin(ws.x * .043 + uTime * .11 + sin(ws.z * .031 - uTime * .07) * 1.7); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(hava, vec3(.115, .1, .135), .55), min(1. - exp(-max(ks, 0.) * dal), .82)); }
}
#endif`;
// Hafif sarmalı Lambert: gölge sınırı yumuşak, yapraklarda ışık geçirgenliği
C.lights_lambert_pars_fragment = /* glsl */`
varying vec3 vViewPosition;
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
#ifndef WRAP
  #define WRAP .14
#endif
#ifndef TRANSL
  #define TRANSL gTransl
#endif
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  float ndl = dot( geometryNormal, directLight.direction );
  float dotNL = saturate( (ndl + WRAP) / (1. + WRAP) );
  vec3 irradiance = dotNL * directLight.color;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  float tr = TRANSL;
  if (tr > 0.) {
    float bk = pow(saturate(dot(geometryViewDir, -directLight.direction)), 3.) * .8 + (gTransl > 0. ? .95 : .25) * saturate(-ndl);
    reflectedLight.directDiffuse += directLight.color * bk * tr * BRDF_Lambert( material.diffuseColor * (gTransl > 0. ? vec3(1.) : vec3(1.15, 1.12, .55)) );
  }
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`;

let patchId = 0;
// Yerleşik malzemeye ortak değerleri ve ek kodu bağlar.
export function patch(m, { vdecl = '', fdecl = '', vert = {}, frag = {}, uniforms = {}, defines } = {}) {
  const id = 'p' + (++patchId);
  if (defines) m.defines = { ...(m.defines || {}), ...defines };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, uniforms);
    let v = sh.vertexShader, f = sh.fragmentShader;
    for (const k in vert) v = v.replace(`#include <${k}>`, vert[k]);
    for (const k in frag) f = f.replace(`#include <${k}>`, frag[k]);
    sh.vertexShader = v.replace('void main() {', GLSL_COMMON + vdecl + '\nvoid main() {');
    sh.fragmentShader = f.replace('void main() {', fdecl + '\nvoid main() {').replace('#include <common>', '#include <common>\n' + GLSL_COMMON);
  };
  m.customProgramCacheKey = () => id;
  return m;
}
export const lambert = (params = {}, p = {}) => patch(new T.MeshLambertMaterial(params), p);

export function shader({ vs, fs, uniforms = {}, ...rest }) {
  return new T.ShaderMaterial({
    uniforms: { ...U, ...uniforms },
    vertexShader: GLSL_COMMON + vs, fragmentShader: GLSL_COMMON + fs, ...rest,
  });
}

// ---------- Tam ekran geçişi ----------
const quadGeo = new T.BufferGeometry();
quadGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
quadGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new T.Scene(), quad = new T.Mesh(quadGeo);
quad.frustumCulled = false; quadScene.add(quad);
export function fullscreen(renderer, material, target) {
  quad.material = material;
  const old = renderer.getRenderTarget(), sh = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.setRenderTarget(target || null); renderer.render(quadScene, quadCam);
  renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = sh;
}
const QVS = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

// ---------- Üretilen dokular ----------
const TILE = /* glsl */`
varying vec2 vUv;
vec2 h2(vec2 p, float n){ p = mod(p, n); vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float gn(vec2 p, float n){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.);
  #define G(o) dot(h2(i+o,n)*2.-1., f-o)
  return mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y)*.7+.5; }
float fb(vec2 u, float n, int o){ float s=0.,a=.5,t=0.; for(int i=0;i<8;i++){ if(i>=o) break; s+=a*gn(u*n+float(i)*7.3,n); t+=a; a*=.5; n*=2.; } return s/t; }
vec2 wo(vec2 p, float n){ vec2 i=floor(p), f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 r=g+h2(i+g,n)-f; float d=dot(r,r); if(d<a){b=a;a=d;} else if(d<b) b=d; } return sqrt(vec2(a,b)); }
float bil(vec2 u, float n, int o){ float s=0.,a=.5,t=0.; for(int i=0;i<6;i++){ if(i>=o) break; s+=a*(1.-wo(u*n,n).x); t+=a; a*=.5; n*=2.; } return s/t; }
`;
function bake(renderer, size, fs, opts = {}) {
  const rt = new T.WebGLRenderTarget(size, size, {
    wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter,
    generateMipmaps: true, depthBuffer: false, anisotropy: opts.aniso || 4,
  });
  const m = new T.ShaderMaterial({ vertexShader: QVS, fragmentShader: TILE + fs, depthTest: false, depthWrite: false });
  fullscreen(renderer, m, rt); m.dispose();
  return rt.texture;
}
export function bakeTextures(renderer) {
  // R ince boya damarı, G geniş lekeler, B hücre, A fırça
  U.uDetail.value = bake(renderer, 512, /* glsl */`void main(){
    float r = fb(vUv, 24., 4), g = fb(vUv + .3, 5., 5), b = wo(vUv * 18., 18.).x;
    float a = fb(vec2(vUv.x, vUv.y), 8., 3); a = fb(vUv + vec2(a * .04, 0.), 40., 2);
    gl_FragColor = vec4(r, g, b, a); }`, { aniso: 8 });
  // Bulut: R yumuşak fbm, G iri karnabahar, B ince karnabahar, A tel tel
  U.uCloud.value = bake(renderer, 512, /* glsl */`void main(){
    float r = fb(vUv, 4., 6), g = bil(vUv, 5., 4), b = bil(vUv + .2, 14., 3);
    float a = fb(vec2(vUv.x * 1., vUv.y + fb(vUv, 3., 3) * .3), 6., 5);
    gl_FragColor = vec4(r, g, b, a); }`);
  const waterN = bake(renderer, 512, /* glsl */`
    float hw(vec2 u){ return fb(u, 6., 5) * .7 + (1. - abs(fb(u + .4, 9., 4) * 2. - 1.)) * .3; }
    void main(){ float e = 1. / 512.; float h = hw(vUv);
      vec2 d = vec2(h - hw(vUv + vec2(e, 0.)), h - hw(vUv + vec2(0., e))) / e * .055;
      gl_FragColor = vec4(d * .5 + .5, h, wo(vUv * 26., 26.).x); }`, { aniso: 8 });
  // Taş döşeme: R derz uzaklığı, G taş rengi, B yıpranma
  const pave = bake(renderer, 512, /* glsl */`void main(){
    vec2 p = vUv * 9.; vec2 i = floor(p), f = fract(p); vec2 mr, mg; float md = 8.; vec2 id;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec2 r = g + h2(i+g,9.)*.72+.14 - f; float d = dot(r,r); if(d<md){ md=d; mr=r; mg=g; id=mod(i+g,9.); } }
    md = 8.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 g = mg + vec2(x,y); vec2 r = g + h2(i+g,9.)*.72+.14 - f; if(dot(mr-r,mr-r)>1e-5) md = min(md, dot(.5*(mr+r), normalize(r-mr))); }
    gl_FragColor = vec4(clamp(md * 5., 0., 1.), h2(id + 3., 9.).x, fb(vUv, 16., 4), 1.); }`, { aniso: 8 });
  return { waterN, pave };
}

// ---------- Son işlem: ışıma + ton eşleme + renk ----------
export class Post {
  constructor(renderer) {
    this.r = renderer; this.level = 5; this.mips = [];
    this.bloom = true;
    this.down = new T.ShaderMaterial({
      uniforms: { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } }, vertexShader: QVS, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */`uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
        vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.)); if(first > .5){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.82, 1.9, l); } return c; }
        void main(){ vec3 c = s(vec2(0.)) * 4.; c += s(vec2(-1.,-1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,1.)) + s(vec2(1.,1.)); gl_FragColor = vec4(c / 8., 1.); }`,
    });
    this.up = new T.ShaderMaterial({
      uniforms: { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, vertexShader: QVS, depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending,
      fragmentShader: /* glsl */`uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv;
        void main(){ vec3 c = texture2D(t, vUv + vec2(-2.,0.)*px).rgb + texture2D(t, vUv + vec2(2.,0.)*px).rgb + texture2D(t, vUv + vec2(0.,2.)*px).rgb + texture2D(t, vUv + vec2(0.,-2.)*px).rgb;
          c += 2. * (texture2D(t, vUv + vec2(-1.,1.)*px).rgb + texture2D(t, vUv + vec2(1.,1.)*px).rgb + texture2D(t, vUv + vec2(1.,-1.)*px).rgb + texture2D(t, vUv + vec2(-1.,-1.)*px).rgb);
          gl_FragColor = vec4(c / 12. * k, 1.); }`,
    });
    this.final = new T.ShaderMaterial({
      uniforms: {
        t: { value: null }, b: { value: null }, uBloom: { value: 0.5 }, uExp: { value: 1 }, uVig: { value: 0.22 }, uGrey: U.uGrey, uTime: U.uTime,
        uSat: { value: 1.08 }, uTint: { value: new T.Color(1, 1, 1) }, uFade: { value: 0 }, uFadeCol: { value: new T.Color(0, 0, 0) }, uPx: { value: new T.Vector2() }, uFxaa: { value: 1 }, uFocus: { value: 0 },
      },
      vertexShader: QVS, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */`uniform sampler2D t, b; uniform float uBloom, uExp, uVig, uGrey, uTime, uSat, uFade, uFxaa, uFocus; uniform vec3 uTint, uFadeCol; uniform vec2 uPx; varying vec2 vUv;
        vec3 tone(vec3 x){ // Uchimura: renk doygunluğunu korur
          const float P=1.,a=1.,m=.22,l=.4,c=1.28,bb=0.; float l0=((P-m)*l)/a; float S0=m+l0, S1=m+a*l0; float C2=(a*P)/(P-S1); float CP=-C2/P;
          vec3 w0=1.-smoothstep(0.,m,x), w2=step(m+l0,x), w1=1.-w0-w2;
          vec3 T_=m*pow(x/m,vec3(c))+bb, S=P-(P-S1)*exp(CP*(x-S0)), L=m+a*(x-m); return T_*w0+L*w1+S*w2; }
        vec3 enc(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(0.)), vec3(1./2.4))-.055, step(.0031308, c)); }
        float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
        vec3 grab(vec2 u){ return texture2D(t, u).rgb; }
        vec3 fxaa(vec2 u){ vec3 M=grab(u); vec3 nw=grab(u+vec2(-1.,-1.)*uPx), ne=grab(u+vec2(1.,-1.)*uPx), sw=grab(u+vec2(-1.,1.)*uPx), se=grab(u+vec2(1.,1.)*uPx);
          float lm=lum(M)/(1.+lum(M)), a=lum(nw)/(1.+lum(nw)), bq=lum(ne)/(1.+lum(ne)), c=lum(sw)/(1.+lum(sw)), d=lum(se)/(1.+lum(se));
          float mn=min(lm,min(min(a,bq),min(c,d))), mx=max(lm,max(max(a,bq),max(c,d))); if(mx-mn<max(.02,mx*.1)) return M;
          vec2 dir=vec2(-((a+bq)-(c+d)), (a+c)-(bq+d)); float rd=max((a+bq+c+d)*.03125, .0078); float rm=1./(min(abs(dir.x),abs(dir.y))+rd); dir=clamp(dir*rm,-6.,6.)*uPx;
          vec3 A=.5*(grab(u+dir*(1./3.-.5))+grab(u+dir*(2./3.-.5))); vec3 B=A*.5+.25*(grab(u-dir*.5)+grab(u+dir*.5)); float lb=lum(B)/(1.+lum(B)); return (lb<mn||lb>mx)?A:B; }
        void main(){
          vec3 c = uFxaa > .5 ? fxaa(vUv) : grab(vUv);
          c += texture2D(b, vUv).rgb * uBloom;
          c *= uExp * uTint;
          float g0 = lum(c); c = mix(vec3(g0), c, uSat * (1. - uGrey * .93)); c = mix(c, c * vec3(.86, .97, 1.1), uGrey);
          c = tone(max(c, 0.));
          vec2 q = vUv - .5; c *= 1. - uVig * smoothstep(.25, .95, length(q * vec2(1.15, 1.)) * 1.25);
          c = enc(c);
          c += (fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 60., vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
          c = mix(c, uFadeCol, uFade);
          gl_FragColor = vec4(c, 1.); }`,
    });
  }
  resize(w, h, samples) {
    this.w = w; this.h = h;
    this.rt?.dispose(); this.mips.forEach(m => m.dispose()); this.mips = [];
    this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    let a = w >> 1, b = h >> 1;
    for (let i = 0; i < this.level && a > 4 && b > 4; i++) {
      this.mips.push(new T.WebGLRenderTarget(a, b, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }));
      a >>= 1; b >>= 1;
    }
    this.final.uniforms.uPx.value.set(1 / w, 1 / h);
    this.final.uniforms.uFxaa.value = samples ? 0 : 1;
  }
  render(scene, camera) {
    const r = this.r;
    r.setRenderTarget(this.rt); r.render(scene, camera);
    if (this.bloom && this.mips.length) {
      let src = this.rt;
      this.mips.forEach((m, i) => {
        this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.first.value = i ? 0 : 1;
        fullscreen(r, this.down, m); src = m;
      });
      const ac = r.autoClear; r.autoClear = false;
      for (let i = this.mips.length - 1; i > 0; i--) {
        const s = this.mips[i]; this.up.uniforms.t.value = s.texture; this.up.uniforms.px.value.set(1 / s.width, 1 / s.height); this.up.uniforms.k.value = 0.9;
        fullscreen(r, this.up, this.mips[i - 1]);
      }
      r.autoClear = ac;
      this.final.uniforms.b.value = this.mips[0].texture;
    }
    this.final.uniforms.uBloom.value = this.bloom ? 0.16 : 0;
    this.final.uniforms.t.value = this.rt.texture;
    fullscreen(r, this.final, null);
  }
}
