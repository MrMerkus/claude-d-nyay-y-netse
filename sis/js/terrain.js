// Arazi ağı, deniz, dere ve göl.
import * as T from '../vendor/three.min.js';
import { U, lambert, shader } from './gfx.js';
import * as I from './island.js';
import { clamp } from './util.js';

export function terrain(scene, tex) {
  // yükseklik ve maske dokuları
  const W = I.N + 1, half = new Uint16Array(W * W);
  for (let i = 0; i < half.length; i++) half[i] = T.DataUtils.toHalfFloat(I.H[i]);
  const ht = new T.DataTexture(half, W, W, T.RedFormat, T.HalfFloatType);
  ht.magFilter = ht.minFilter = T.LinearFilter; ht.needsUpdate = true; U.uHeight.value = ht;
  const mt = new T.DataTexture(I.MASK, I.M, I.M, T.RGBAFormat, T.UnsignedByteType);
  mt.magFilter = T.LinearFilter; mt.minFilter = T.LinearMipmapLinearFilter; mt.generateMipmaps = true; mt.anisotropy = 4; mt.needsUpdate = true; U.uMask.value = mt;

  const mat = lambert({ color: 0xffffff }, {
    uniforms: { uPave: { value: tex.pave } },
    vdecl: 'varying vec3 vW; varying vec3 vWN;',
    vert: { begin_vertex: '#include <begin_vertex>\n vW = position; vWN = normal;' },
    fdecl: /* glsl */`varying vec3 vW; varying vec3 vWN; uniform sampler2D uMask, uDetail, uPave;
      vec3 S(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }`,
    frag: {
      color_fragment: /* glsl */`
      {
        vec3 wn = normalize(vWN); float sl = 1. - wn.y;
        vec4 mk = texture2D(uMask, vW.xz / 1024. + .5);
        vec4 a = texture2D(uDetail, vW.xz * .011), b = texture2D(uDetail, vW.xz * .057 + .3), c = texture2D(uDetail, vW.xz * .31);
        float far = smoothstep(30., 160., length(vFogDir));
        // çayır
        vec3 lush = mix(S(96., 134., 66.), S(146., 166., 88.), a.g * 1.5 - .25);
        vec3 dry = S(196., 182., 116.);
        vec3 g = mix(lush, dry, smoothstep(.52, .78, b.g * .6 + a.r * .5) * .55);
        g = mix(g, S(74., 118., 54.), smoothstep(.3, .9, mk.a) * .75);
        g *= .84 + .34 * c.a * (1. - far * .5) + (b.r - .5) * .22;
        // kaya
        float ru = vW.x + vW.z * .83, ry = vW.y + (a.r - .5) * 9. + (b.r - .5) * 2.4;
        float band = texture2D(uDetail, vec2(ru * .003, ry * .052)).r, fine = texture2D(uDetail, vec2(ru * .016, ry * .31)).a; vec4 blk = texture2D(uPave, vec2(ru * .034, ry * .075));
        float crack = mix(smoothstep(.0, .1, blk.r), 1., far * .6), streak = texture2D(uDetail, vec2(ru * .09, vW.y * .011)).r;
        vec3 rock = mix(S(158., 143., 128.), S(222., 208., 184.), clamp(band * 1.5 - .25 + (blk.g - .5) * .3, 0., 1.)) * (.8 + .34 * fine) * mix(.62, 1., crack) * (.88 + .24 * streak);
        rock = mix(rock, S(196., 158., 122.), smoothstep(.6, .8, band) * .35); rock = mix(rock, g * .8, smoothstep(.62, .74, fine) * smoothstep(.62, .3, sl) * .55);
        float rf = smoothstep(.2, .36, sl + (b.r - .5) * .16); vec3 col = mix(g, rock, rf);
        // toprak yol ve taş döşeme
        float edge = mk.r + (c.r - .5) * .5 * step(.02, mk.r) * (1. - mk.r) + (b.a - .5) * .24 * mk.r * (1. - mk.r) * 4.;
        vec3 dirt = mix(S(196., 160., 116.), S(222., 192., 148.), b.r) * (.86 + .26 * c.r);
        col = mix(col, dirt, smoothstep(.34, .62, edge) * (1. - rf * .6));
        vec4 pv = texture2D(uPave, vW.xz * .115); float joint = smoothstep(.04, .2, pv.r);
        vec3 st = mix(S(196., 184., 166.), S(230., 220., 202.), pv.g) * (.86 + .28 * pv.b); st = mix(st, S(206., 176., 156.), step(.84, pv.g) * .6);
        st = mix(mix(S(140., 134., 104.), S(120., 138., 82.), b.g), st, mix(joint, 1., far * .55));
        col = mix(col, st, smoothstep(.36, .56, mk.g + (c.r - .5) * .2 * (1. - mk.g)));
        // kumsal
        float bz = vW.y + (b.r - .5) * 1.1; vec3 sand = mix(S(238., 219., 172.), S(226., 200., 150.), c.r) * (.93 + .12 * b.a);
        float sn = (1. - smoothstep(1.35, 2.15, bz)) * (1. - smoothstep(.34, .5, sl)); col = mix(col, sand, sn * (1. - smoothstep(.4, .6, mk.g)));
        col *= mix(1., .68, (1. - smoothstep(.12, .5, vW.y)) * smoothstep(-.6, .05, vW.y)); // ıslak kum
        // su altı
        if (vW.y < 0.) { float d = -vW.y; vec2 cu = vW.xz * .16; float ca = texture2D(uDetail, cu + vec2(uTime * .012, uTime * .008)).b * texture2D(uDetail, cu * 1.3 - vec2(uTime * .01, -uTime * .011)).b;
          col = mix(col, S(120., 150., 118.), smoothstep(.45, .7, b.g) * smoothstep(.6, 2.5, d) * .7); col *= 1. + pow(1. - clamp(ca * 2.6, 0., 1.), 4.) * .9 * exp(-d * .35) * (1. - uNight); col *= exp(-d * vec3(.42, .11, .085)); }
        diffuseColor.rgb = col;
      }`,
    },
  });
  // parçalara böl: görüş dışındaki çizilmez, uzaktaki seyrek üçgenlenir. Kenar etekleri çatlakları kapatır.
  const group = new T.Group(); const K = 8, S = I.N / K; group.userData.lod = [];
  const index = step => { const ix = [], W1 = S + 1, base = W1 * W1; for (let j = 0; j < S; j += step) for (let i = 0; i < S; i += step) { const a = j * W1 + i, b = a + step, c = a + step * W1, d = c + step; ix.push(a, c, b, b, c, d); } const edge = (fn, off, flip) => { for (let i = 0; i < S; i += step) { const a = fn(i), b = fn(i + step), c = base + off * W1 + i, d = c + step; if (flip) ix.push(a, b, c, b, d, c); else ix.push(a, c, b, b, c, d); } }; edge(i => i, 0, true); edge(i => S * W1 + i, 1, false); edge(j => j * W1, 2, false); edge(j => j * W1 + S, 3, true); return new T.BufferAttribute(new Uint16Array(ix), 1); };
  const IX = [index(1), index(2), index(4)];
  for (let cj = 0; cj < K; cj++) for (let ci = 0; ci < K; ci++) {
    let mx = -99; const W1 = S + 1, tot = W1 * W1 + 4 * W1, vpos = new Float32Array(tot * 3), vn = new Float32Array(tot * 3); let o = 0;
    const put = (i, j, dy) => { const gi = ci * S + i, gj = cj * S + j, h = I.H[gj * W + gi]; mx = Math.max(mx, h); vpos[o] = gi * I.CELL - I.HALF; vpos[o + 1] = h - dy; vpos[o + 2] = gj * I.CELL - I.HALF; let nx = I.H[gj * W + Math.max(0, gi - 1)] - I.H[gj * W + Math.min(I.N, gi + 1)], nz = I.H[Math.max(0, gj - 1) * W + gi] - I.H[Math.min(I.N, gj + 1) * W + gi]; const st = clamp((Math.hypot(nx, nz) / (2 * I.CELL) - 0.55) * 1.8); if (st > 0) { // dik yamaçta testere dişi olmasın: geniş komşulukla yumuşat
        let ax = 0, az = 0, wt = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const x = Math.min(I.N - 1, Math.max(1, gi + u)), y = Math.min(I.N - 1, Math.max(1, gj + v)), q = Math.exp(-(u * u + v * v) * 0.16); ax += q * (I.H[y * W + x - 1] - I.H[y * W + x + 1]); az += q * (I.H[(y - 1) * W + x] - I.H[(y + 1) * W + x]); wt += q; } nx += (ax / wt - nx) * st; nz += (az / wt - nz) * st; } const l = Math.hypot(nx, 2 * I.CELL, nz); vn[o] = nx / l; vn[o + 1] = 2 * I.CELL / l; vn[o + 2] = nz / l; o += 3; };
    for (let j = 0; j <= S; j++) for (let i = 0; i <= S; i++) put(i, j, 0); for (let i = 0; i <= S; i++) put(i, 0, 3); for (let i = 0; i <= S; i++) put(i, S, 3); for (let j = 0; j <= S; j++) put(0, j, 3); for (let j = 0; j <= S; j++) put(S, j, 3);
    if (mx < -21) continue;
    const pa = new T.BufferAttribute(vpos, 3), na = new T.BufferAttribute(vn, 3), cx = (ci + 0.5) * S * I.CELL - I.HALF, cz = (cj + 0.5) * S * I.CELL - I.HALF;
    const lv = IX.map(ix => { const g = new T.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setIndex(ix); const m = new T.Mesh(g, mat); m.receiveShadow = true; m.castShadow = mx > 18; m.visible = false; group.add(m); return m; }); lv[0].geometry.computeBoundingSphere(); lv[1].geometry.boundingSphere = lv[2].geometry.boundingSphere = lv[0].geometry.boundingSphere; group.userData.lod.push({ cx, cz, lv, sea: mx < 0 });
  }
  group.userData.update = c => { for (const q of group.userData.lod) { const d = Math.max(Math.abs(c.x - q.cx), Math.abs(c.z - q.cz)) - S * I.CELL / 2; const k = q.sea ? 2 : d < 60 ? 0 : d < 200 ? 1 : 2; q.lv.forEach((m, i) => { m.visible = i === k; }); } };
  scene.add(group);
  return group;
}

const WATER_FS = /* glsl */`
uniform sampler2D uHeight, uWaterN, uDetail; uniform float uFlow; varying vec3 vP; varying vec2 vF; varying float vFall;
float bed(vec2 xz){ vec2 u = xz / 1024. + .5; vec2 o = step(vec2(0.), u) * step(u, vec2(1.)); return mix(-26., texture2D(uHeight, (u * 512. + .5) / 513.).r, o.x * o.y); }
void main(){
  vec3 toC = cameraPosition - vP; float dist = length(toC); vec3 V = toC / dist;
  float fade = 1. / (1. + dist * .012);
  vec2 p = vP.xz; vec2 n; float depth, foamN;
  if (uFlow < .5) {
    vec4 a = texture2D(uWaterN, p * .021 + uTime * vec2(.0075, .004)), b = texture2D(uWaterN, p * .057 + uTime * vec2(-.009, .012)), c = texture2D(uWaterN, p * .17 + uTime * vec2(.021, -.013));
    n = ((a.xy - .5) * 1.1 + (b.xy - .5) * .8 + (c.xy - .5) * .5 * fade) * (.35 + .65 * fade); depth = max(0., vP.y - bed(p)); foamN = b.z * .6 + c.z * .5;
  } else {
    vec4 a = texture2D(uWaterN, vF * vec2(.22, .1) + vec2(0., -uTime * (.16 + vFall * .5))), b = texture2D(uWaterN, vF * vec2(.5, .21) + vec2(.3, -uTime * (.26 + vFall * .8)));
    n = ((a.xy - .5) + (b.xy - .5) * .8) * (.9 + vFall); depth = .7; foamN = a.z * .55 + b.z * .55;
  }
  vec3 N = normalize(vec3(-n.x, 1., -n.y));
  float nv = max(dot(N, V), 0.), F = .02 + .98 * pow(1. - nv, 5.); F *= mix(.62, 1., fade);
  vec3 R = reflect(-V, N); R.y = abs(R.y) + .02; R = normalize(R);
  vec3 refl = airColor(R);
  float day = 1. - uNight * .93;
  vec3 amb = mix(uHor, uZen, .5) * .75 + uSunCol * max(uSun.y, .05) * .25;
  vec3 deep = vec3(.004, .058, .105), mid = vec3(.012, .2, .235), sh = vec3(.09, .47, .44);
  vec3 body = mix(mix(sh, mid, 1. - exp(-depth * .3)), deep, 1. - exp(-depth * .085)) * amb * 1.25;
  body += vec3(.02, .2, .17) * pow(max(dot(V, -uSun), 0.), 3.) * uSunCol * .1 + vec3(.0, .06, .05) * max(n.x * uSun.x + n.y * uSun.z, 0.) * uSunCol;
  vec3 col = mix(body, refl, clamp(F, 0., 1.));
  // güneş yolu: uzaklaştıkça pürüz artar
  vec3 H = normalize(V + uSun); vec3 Ng = normalize(vec3(-n.x * 1.6, 1., -n.y * 1.6)); float nh = max(dot(Ng, H), 0.); float g = pow(nh, 420.) * 9. + pow(nh, 70.) * .5; col += uSunCol * g * mix(.55, 1., uNight * .3) * smoothstep(-.02, .08, uSun.y);
  float al, fo = 0.;
  if (uFlow < .5) {
    float wv = sin(uTime * .62 - depth * 3.1 + foamN * 5.) * .5 + .5; float lace = smoothstep(.38, .62, foamN + .22 * wv);
    fo = smoothstep(.42 + wv * .32, .0, depth + (foamN - .5) * .5) + lace * smoothstep(1.7, .15, depth) * .62 * wv; fo = clamp(fo, 0., 1.);
    float cap = smoothstep(.66, .8, foamN) * smoothstep(3., 12., depth) * .16 * fade; fo = max(fo, cap);
    al = mix(.18, .985, 1. - exp(-depth * .62)); al = max(al, F);
    // yakamoz: kıyıda, dalga sırtında ve hareket edenin çevresinde
    float spk = 0.; if (uNight > .3) { vec2 q = p * 2.6, q2 = p * 8.5; vec2 id = floor(q), id2 = floor(q2); vec2 h = hash22(id), h2 = hash22(id2 + 7.); float nr = smoothstep(26., 7., dist);
      spk = pow(max(0., sin(uTime * (.7 + h.x * 1.6) + h.y * 44.)), 9.) * smoothstep(.34, .0, length(fract(q) - .5 - (h - .5) * .5)) * (1. - nr) + pow(max(0., sin(uTime * (.9 + h2.x * 2.2) + h2.y * 44.)), 14.) * smoothstep(.26, .0, length(fract(q2) - .5 - (h2 - .5) * .5)) * nr * 1.5;
      float pat = smoothstep(.42, .72, texture2D(uDetail, p * .007 + uTime * .0012).g + .2 * texture2D(uDetail, p * .031 - uTime * .002).r); float pd = length(p - uPlayer.xz), me = exp(-pd * pd * .06) * smoothstep(1.4, .2, uPlayer.y); float crest = smoothstep(.55, .85, foamN), ring = .5 + .5 * sin(pd * 4.6 - uTime * 5. + foamN * 5.);
      vec3 blue = vec3(.05, .62, 1.); col += blue * (spk * (.35 + 2.6 * uSea) * (.25 + pat + me * 3.) + uSea * (pat * (.07 + crest * .72) * exp(-dist * .004) + me * (.1 + crest * 1.1 + ring * ring * .42) + fo * 1.1)) * smoothstep(.3, .9, uNight); }
  } else { fo = smoothstep(.55, .8, foamN + vFall * .42) * (.35 + vFall); fo = clamp(fo, 0., 1.); al = .72; }
  vec3 foamC = vec3(.9, .96, .97) * (amb * .95 + uSunCol * .2 * max(uSun.y, .1)); col = mix(col, foamC, fo * .9); al = max(al, fo * .92);
  gl_FragColor = vec4(col, al);
  #include <fog_fragment>
}`;
const WATER_VS = /* glsl */`
varying vec3 vP; varying vec2 vF; varying float vFall; varying vec3 vFogDir; attribute float fall;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vF = uv; vFall = fall; vec4 mvPosition = viewMatrix * w; vFogDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * mvPosition; }`;

export function water(scene, tex) {
  const make = flow => shader({ vs: WATER_VS, fs: 'varying vec3 vFogDir;\n' + WATER_FS, uniforms: { uWaterN: { value: tex.waterN }, uFlow: { value: flow } }, transparent: true, depthWrite: false, defines: { USE_FOG: '' } });
  const seaMat = make(0), flowMat = make(1);
  // deniz: merkezde sık, ufka uzanan halka
  const rings = [0, 200, 420, 800, 1600, 3200, 6000], seg = 48, pos = [], idx = [];
  pos.push(0, 0, 0);
  for (let r = 1; r < rings.length; r++) for (let s = 0; s < seg; s++) { const a = s / seg * Math.PI * 2; pos.push(Math.cos(a) * rings[r], 0, Math.sin(a) * rings[r]); }
  for (let s = 0; s < seg; s++) idx.push(0, 1 + (s + 1) % seg, 1 + s);
  for (let r = 1; r < rings.length - 1; r++) for (let s = 0; s < seg; s++) { const a = 1 + (r - 1) * seg + s, b = 1 + (r - 1) * seg + (s + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setAttribute('fall', new T.Float32BufferAttribute(new Float32Array(pos.length / 3), 1)); g.setIndex(idx);
  const sea = new T.Mesh(g, seaMat); sea.frustumCulled = false; sea.renderOrder = 110; scene.add(sea);

  // dere şeridi
  {
    const P = I.STREAMPTS, p = [], uv = [], fall = [], ix = []; let L = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, w = i < 5 ? 5 - i * 0.4 : 3.1 + Math.sin(i * 0.31) * 0.35;
      const st = clamp((a[1] - b[1]) / l * 1.6 - 0.12); if (i) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
      for (const s of [-1, 0, 1]) { p.push(P[i][0] - dz / l * w * s, P[i][1] - Math.abs(s) * 0.04, P[i][2] + dx / l * w * s); uv.push(s * w, L); fall.push(st); }
      if (i) { const o = (i - 1) * 3; for (const k of [0, 1]) ix.push(o + k, o + k + 1, o + k + 3, o + k + 1, o + k + 4, o + k + 3); }
    }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); sg.setAttribute('fall', new T.Float32BufferAttribute(fall, 1)); sg.setIndex(ix);
    const s = new T.Mesh(sg, flowMat); s.renderOrder = 109; s.material.side = T.DoubleSide; scene.add(s);
  }
  // göl
  {
    const lg = new T.CircleGeometry(I.LAKE.r + 2, 36).rotateX(-Math.PI / 2); lg.setAttribute('fall', new T.Float32BufferAttribute(new Float32Array(lg.attributes.position.count), 1));
    const l = new T.Mesh(lg, seaMat); l.position.set(I.LAKE.x, I.LAKE.y, I.LAKE.z); l.renderOrder = 108; scene.add(l);
  }
  return sea;
}
