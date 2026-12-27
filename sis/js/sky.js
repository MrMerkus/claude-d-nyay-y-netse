// Gün döngüsü, gök kubbe, bulutlar, yıldızlar, güneş ve ay ışığı.
import * as T from '../vendor/three.min.js';
import { U, shader } from './gfx.js';
import { clamp, lerp, smooth } from './util.js';

// t saat; renkler sRGB
const KEYS = [
  { t: 4.6,  zen: '#161226', hor: '#5a3f52', glow: '#8a3a4c', sun: '#f0908a', i: 1.0, sky: '#625688', gnd: '#3a2f44', amb: 1.32, fog: 0.0026, exp: 1.22, night: 1 },
  { t: 5.7,  zen: '#3a3f78', hor: '#e39a86', glow: '#ff8a62', sun: '#ff9d6c', i: 0.35, sky: '#7f86bd', gnd: '#5a4c55', amb: 1.15, fog: 0.0022, exp: 1.08, night: 0.42 },
  { t: 6.3,  zen: '#3f6bb0', hor: '#f4bd96', glow: '#ffa765', sun: '#ffb27c', i: 2.1,  sky: '#93abd6', gnd: '#7c665a', amb: 1.2, fog: 0.0016, exp: 1.02, night: 0.1 },
  { t: 7.4,  zen: '#4583cb', hor: '#f2d9b8', glow: '#ffcf8f', sun: '#ffd6a4', i: 3.0,  sky: '#a8c4e8', gnd: '#93806a', amb: 1.3, fog: 0.00098, exp: 1.0, night: 0 },
  { t: 9.5,  zen: '#3a83d8', hor: '#cfe4ee', glow: '#fff0d0', sun: '#fff0d6', i: 3.6,  sky: '#b3d2f3', gnd: '#a19274', amb: 1.35, fog: 0.0007, exp: 0.98, night: 0 },
  { t: 12,   zen: '#2f78d4', hor: '#c2dff0', glow: '#fff7e6', sun: '#fffaf0', i: 3.9,  sky: '#b4d5f7', gnd: '#a89a7a', amb: 1.4, fog: 0.00062, exp: 0.95, night: 0 },
  { t: 14.5, zen: '#367ed2', hor: '#d4e3e6', glow: '#ffedc8', sun: '#fff0d2', i: 3.7,  sky: '#b2cfee', gnd: '#a89474', amb: 1.35, fog: 0.0007, exp: 0.97, night: 0 },
  { t: 16.3, zen: '#4a80c6', hor: '#f1dbb8', glow: '#ffcf90', sun: '#ffd8a2', i: 3.3,  sky: '#a9bfe0', gnd: '#a08667', amb: 1.25, fog: 0.00092, exp: 1.0, night: 0 },
  { t: 17.4, zen: '#4c6db2', hor: '#f6b884', glow: '#ff9c56', sun: '#ffac68', i: 2.7,  sky: '#93a2cf', gnd: '#8a6a5c', amb: 1.15, fog: 0.0015, exp: 1.04, night: 0.06 },
  { t: 18.1, zen: '#41508f', hor: '#ef8a68', glow: '#ff7448', sun: '#ff7e4c', i: 1.5,  sky: '#7479ad', gnd: '#69505c', amb: 1.05, fog: 0.0016, exp: 1.1, night: 0.34 },
  { t: 18.8, zen: '#2c2450', hor: '#a85a70', glow: '#c84a5e', sun: '#ff6a50', i: 0.2,  sky: '#5a4f86', gnd: '#40324a', amb: 1.05, fog: 0.0028, exp: 1.2, night: 0.72 },
  { t: 19.6, zen: '#161128', hor: '#5e3a50', glow: '#8e3448', sun: '#f28e88', i: 0.95, sky: '#5f527c', gnd: '#382c40', amb: 1.3, fog: 0.0036, exp: 1.26, night: 0.95 },
  { t: 21,   zen: '#0f0b1c', hor: '#3c2a40', glow: '#74283c', sun: '#ee8682', i: 1.12, sky: '#594d78', gnd: '#33283b', amb: 1.32, fog: 0.0038, exp: 1.3, night: 1 },
  { t: 25,   zen: '#120e22', hor: '#46324a', glow: '#7c3044', sun: '#f08c86', i: 1.1,  sky: '#5e527e', gnd: '#362b3f', amb: 1.32, fog: 0.0032, exp: 1.27, night: 1 },
  { t: 28.6, zen: '#161226', hor: '#5a3f52', glow: '#8a3a4c', sun: '#f0908a', i: 1.0, sky: '#625688', gnd: '#3a2f44', amb: 1.32, fog: 0.0026, exp: 1.22, night: 1 },
].map(k => { const o = { ...k }; for (const c of ['zen', 'hor', 'glow', 'sun', 'sky', 'gnd']) o[c] = new T.Color(k[c]); return o; });

export class Sky {
  constructor(scene, quality) {
    this.t = 6.4; this.exposure = 1; this.cover = 0.46;
    this.sunDir = new T.Vector3(); this.moonDir = new T.Vector3(-0.2, 0.62, -0.76).normalize(); this.ayDir = new T.Vector3(-0.245, 0.272, -0.93).normalize();
    this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1);
    scene.add(this.hemi);
    const L = this.light = quality.csm ? new T.SunLight(0xffffff, 3) : new T.DirectionalLight(0xffffff, 3);
    if (!quality.csm) { scene.add(L.target); const s = 46, c = L.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 1; c.far = 320; }
    L.castShadow = quality.shadow > 0;
    if (L.castShadow) { L.shadow.mapSize.setScalar(quality.shadow); L.shadow.bias = -0.0004; L.shadow.normalBias = quality.csm ? 0.09 : 0.07; L.shadow.radius = 1.8; if (quality.csm) L.shadow.camera.far = quality.shadowFar; }
    scene.add(L);

    this.uni = { uCover: { value: this.cover }, uMoon: { value: this.ayDir }, uDisc: { value: 1 }, uStars: { value: 0 }, uRealSun: { value: this.sunDir } };
    this.mat = shader({
      side: T.BackSide, depthWrite: false, depthTest: true, uniforms: this.uni,
      vs: /* glsl */`varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
      fs: /* glsl */`
      varying vec3 vD; uniform sampler2D uCloud; uniform float uCover, uDisc, uStars; uniform vec3 uMoon, uRealSun;
      float dens(vec2 p, float cov){ vec4 a = texture2D(uCloud, p), b = texture2D(uCloud, p * 3.1 + .17); float n = a.r * .62 + a.g * .34 + (b.b - .5) * .26 + (b.r - .5) * .12; return smoothstep(1. - cov, 1. - cov + .26, n + .03); }
      float cum(vec2 q, out float body){ // ufuktaki kümülüsler: q.x açı, q.y yükseklik
        vec4 a = textureLod(uCloud, q * vec2(1., 1.35), 0.), b = textureLod(uCloud, q * vec2(3.33333333, 4.4) + .31, 0.); // q.x 3 turda kapanır: çarpanlar dikişsiz
        float mass = textureLod(uCloud, vec2(q.x * .33333333 + .1, .37), 0.).r; float top = smoothstep(.43, .7, mass) * .36;
        body = top - q.y + (a.g - .5) * .2 + (b.b - .5) * .07 + (a.b - .5) * .05; return smoothstep(-.004, .022, body) * smoothstep(-.01, .05, q.y + .03); }
      void main(){
        vec3 rd = normalize(vD); vec3 c = airColor(vec3(rd.x, max(rd.y, 0.), rd.z));
        float s = max(dot(rd, uRealSun), 0.);
        // yıldızlar ve samanyolu
        if (uStars > .01 && rd.y > -.02) {
          vec3 r2 = rd; float a = uTime * .0015; r2.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * r2.xz;
          vec3 ar = abs(r2); vec2 uv; float face; if (ar.x > ar.y && ar.x > ar.z) { uv = r2.yz / ar.x; face = 1. + step(0., r2.x); } else if (ar.y > ar.z) { uv = r2.xz / ar.y; face = 3. + step(0., r2.y); } else { uv = r2.xy / ar.z; face = 5. + step(0., r2.z); }
          vec3 st = vec3(0.); for (int k = 0; k < 2; k++) { float sc = k == 0 ? 46. : 105.; vec2 g = uv * sc + face * 19.7, id = floor(g), f = fract(g) - .5; vec2 h = hash22(id + float(k) * 71.); float br = pow(hash12(id * 1.7 + 5.), k == 0 ? 11. : 17.) * 1.25; vec2 o = (h - .5) * .7; float d = length(f - o); float tw = .72 + .28 * sin(uTime * (1.4 + h.x * 3.) + h.y * 40.); st += mix(vec3(1., .8, .62), vec3(.72, .85, 1.), smoothstep(.1, .55, h.x)) * br * tw * smoothstep((k == 0 ? .075 : .12) + br * .05, 0., d) * (k == 0 ? 3. : 1.4); }
          float band = exp(-pow(dot(r2, normalize(vec3(.45, .38, -.8))) * 3.4, 2.)); vec2 mp = vec2(atan(r2.z, r2.x) * .31830989, r2.y * .7); float mw = textureLod(uCloud, mp, 0.).r * .7 + textureLod(uCloud, mp * vec2(3., 2.7), 0.).g * .4; float dust = smoothstep(.45, .7, textureLod(uCloud, mp * vec2(1.5, 1.6) + .4, 0.).r);
          vec3 milky = mix(vec3(.26, .3, .5), vec3(.52, .42, .5), mw) * band * smoothstep(.35, .95, mw) * (1. - dust * .72) * .34;
          float hz = smoothstep(-.02, .22, rd.y); c += (st + milky) * uStars * hz; }
        // güneş ve ay
        float disc = smoothstep(.99955, .99975, s) * uDisc; c += uGlow * disc * 16.;
        float m = dot(rd, uMoon); if (m > .98 && uNight > .02) { vec3 mx = normalize(cross(uMoon, vec3(0, 1, 0))), my = cross(mx, uMoon); vec2 mp = vec2(dot(rd, mx), dot(rd, my)) / .078; float mr = length(mp); float tex = .34 + .86 * smoothstep(.34, .66, texture2D(uCloud, mp * .17 + .3).r) + .22 * texture2D(uCloud, mp * .55 + .1).g; float kure = sqrt(max(0., 1. - mr * mr)); c = mix(c, vec3(.92, .055, .07) * tex * (.45 + .7 * kure), smoothstep(1., .965, mr) * uNight); }
        c += vec3(.7, .07, .12) * (pow(max(m, 0.), 60.) * .22 + pow(max(m, 0.), 420.) * .34) * uNight * (1. - .7 * smoothstep(.99665, .99705, m));
        // yüksek bulut tabakası
        vec3 sunc = (uSunCol * .26 + uGlow * .3) * mix(vec3(1.), vec3(.62, .44, .5), uNight), shade = mix(uHor, uZen, .55) * .86 + .02;
        if (rd.y > .015) {
          vec2 p = rd.xz / (rd.y + .14) * .055 + vec2(uTime * .00042, uTime * .00016); float d = dens(p, uCover);
          if (d > .003) { vec2 l = uSun.xz / (abs(uSun.y) + .35) * .012; float d2 = dens(p + l, uCover); float li = exp(-d2 * 1.5) * .9 + .1; float silver = pow(max(dot(rd, uSun), 0.), 10.) * (1. - d) * 1.1;
            vec3 cc = shade * (.95 - d * .16) + sunc * (li * .95 + silver); float fade = smoothstep(.015, .2, rd.y); c = mix(c, cc, d * fade * .93); }
          vec2 w = rd.xz / (rd.y + .1) * vec2(.02, .05) + uTime * .0002; float ci = smoothstep(.5, .82, texture2D(uCloud, w).a) * .3 * smoothstep(.05, .4, rd.y); c = mix(c, shade * .5 + sunc * .85, ci); }
        // ufuk kümülüsleri
        if (rd.y < .42) { vec2 q = vec2(atan(rd.z, rd.x) / 6.2831853 * 3. + uTime * .00005, rd.y); float body; float d = cum(q, body);
          if (d > .002) { vec2 sq = vec2(atan(uSun.z, uSun.x) / 6.2831853 * 3., uSun.y); vec2 dir = normalize(vec2(sin((sq.x - q.x) * 2.0943951) * .5, max(uSun.y, .1) + .18)); float b2; cum(q + dir * .03, b2); float b3; cum(q + dir * .012, b3);
            float li = clamp((body - b2) * 11. + .46, 0., 1.) * .7 + clamp((body - b3) * 22. + .42, 0., 1.) * .3; float base = smoothstep(.0, .13, q.y);
            vec3 cc = mix(shade * vec3(.84, .88, .98), sunc * 1.12 + shade * .34, li * (.35 + .65 * base)); cc = mix(cc, uHor * .96 + uGlow * pow(s, 4.) * .12, .4 * exp(-q.y * 11.)); float rim = (1. - smoothstep(0., .045, body)) * pow(max(dot(rd, uSun), 0.), 5.); cc += uGlow * rim * .9; c = mix(c, cc, d * .96); } }
        gl_FragColor = vec4(c, 1.); }`,
    });
    this.dome = new T.Mesh(new T.SphereGeometry(1, 48, 32), this.mat);
    this.dome.frustumCulled = false; this.dome.renderOrder = 100; this.dome.scale.setScalar(1);
    scene.add(this.dome);
    this.a = {}; this.set(6.4);
  }
  // t: 0-24 saat (gece yarısını aşabilir)
  set(t) {
    this.t = t; let k = t < KEYS[0].t ? t + 24 : t;
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].t <= k) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = clamp((k - a.t) / (b.t - a.t)), e = f * f * (3 - 2 * f);
    U.uZen.value.lerpColors(a.zen, b.zen, e); U.uHor.value.lerpColors(a.hor, b.hor, e); U.uGlow.value.lerpColors(a.glow, b.glow, e);
    const night = lerp(a.night, b.night, e); U.uNight.value = night;
    U.uFog.value.x = lerp(a.fog, b.fog, e);
    this.exposure = lerp(a.exp, b.exp, e);
    // güneş yolu: doğudan (x+) güney üstünden (z+) batıya (x-)
    const p = (t - 5.72) / 12.75, ang = p * Math.PI, el = Math.sin(ang) * 1.06;
    this.sunDir.set(Math.cos(ang), Math.max(-0.4, Math.sin(ang)) * 1.55, 0.62 * Math.max(0, Math.sin(ang)) + 0.2).normalize();
    const up = this.sunDir.y > 0.012;
    U.uSun.value.copy(up ? this.sunDir : this.moonDir);
    const sun = this.light, I = lerp(a.i, b.i, e);
    sun.color.lerpColors(a.sun, b.sun, e); sun.intensity = I * Math.PI * 0.33;
    if (up !== this.wasUp) this.wasUp = up;
    U.uSunCol.value.copy(sun.color).multiplyScalar(I);
    sun.position.copy(U.uSun.value).multiplyScalar(150);
    this.hemi.color.lerpColors(a.sky, b.sky, e); this.hemi.groundColor.lerpColors(a.gnd, b.gnd, e); this.hemi.intensity = lerp(a.amb, b.amb, e) * 1.35;
    this.uni.uStars.value = smooth(0.45, 1, night); this.uni.uDisc.value = smooth(-0.03, 0.02, this.sunDir.y);
    U.uLamp.value = smooth(0.12, 0.6, night) * (this.lampScale ?? 1);
  }
  follow(p) {
    if (this.light.target) { this.light.target.position.copy(p); this.light.position.copy(U.uSun.value).multiplyScalar(150).add(p); this.light.target.updateMatrixWorld(); }
  }
}
