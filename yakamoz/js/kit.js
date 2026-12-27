// Yapı seti: köşe renkli geometri biriktirir, tek malzemeyle çizilir. Çarpışma üçgenlerini de tutar.
import * as T from '../vendor/three.min.js';
import { U, lambert, patch } from './gfx.js';
import { clamp, lerp, TAU } from './util.js';

// yüzey türleri
export const K = { duz: 0, siva: 1, kesme: 2, ahsap: 3, kiremit: 4, gunes: 5, cam: 6, metal: 7, kumas: 8, fener: 9, isik: 10, moloz: 11, mermer: 12, altin: 13, cini: 14, saat: 15, su: 16 };

export function kitMaterial(tex) {
  return lambert({ vertexColors: true, side: T.FrontSide }, {
    uniforms: { uPave: { value: tex.pave } },
    vdecl: 'attribute vec2 kind; varying vec2 vK; varying vec2 vU; varying vec3 vW; varying vec3 vWN;',
    vert: { shadowmap_vertex: T.ShaderChunk.shadowmap_vertex.replace('vec4 shadowWorldPosition;', 'if (kind.x > 7.5 && kind.x < 8.5) shadowWorldNormal = uSun * 7.;\n vec4 shadowWorldPosition;'), begin_vertex: /* glsl */`#include <begin_vertex>
      vK = kind; vU = uv; vW = (modelMatrix * vec4(position, 1.)).xyz; vWN = mat3(modelMatrix) * normal;
      if (kind.x > 7.5 && kind.x < 8.5) { float s = mod(kind.y, 10.); transformed += normal * sin(uTime * 2.1 + position.x * 1.3 + position.y * 1.7 + position.z) * .07 * s; transformed.y += sin(uTime * 1.6 + position.x * 2.) * .03 * s; }` },
    fdecl: /* glsl */`varying vec2 vK; varying vec2 vU; varying vec3 vW; varying vec3 vWN; uniform sampler2D uDetail, uPave; vec3 kitGlow; float kitSpec; vec2 kitN;
      float suH(vec2 p){ return texture2D(uDetail, p * .19 + uTime * vec2(.021, .013)).r + texture2D(uDetail, p * .27 - uTime * vec2(.012, .024)).g; }
      float hs(vec2 p){ return hash12(p + 13.7); }`,
    frag: {
      color_fragment: /* glsl */`
      diffuseColor.rgb *= vColor.rgb; kitGlow = vec3(0.); kitSpec = 0.; kitN = vec2(0.);
      {
        vec3 c = diffuseColor.rgb; int k = int(vK.x + .5); vec3 an = abs(vWN); vec2 tp = an.y > .6 ? vW.xz : (an.x > an.z ? vW.zy : vW.xy);
        vec4 n1 = texture2D(uDetail, tp * .23), n2 = texture2D(uDetail, tp * .037 + .4); float ln = dot(vFogDir, vFogDir); float far = smoothstep(400., 14000., ln);
        c *= .93 + .16 * mix(n1.a, .5, far) + (n2.g - .5) * .16;
        if (k == 1) { c *= .95 + .1 * n1.r; c = mix(c, c * vec3(.86, .82, .74), smoothstep(.58, .8, n2.r) * .35); }
        else if (k == 2) { vec2 p = vU * vec2(1.15, 2.3); float rw = floor(p.y); p.x += mod(rw, 2.) * .5 + hs(vec2(rw, 3.)) * .2; vec2 id = vec2(floor(p.x), rw), f = fract(p); float j = smoothstep(0., .05, min(f.x, 1. - f.x)) * smoothstep(0., .09, min(f.y, 1. - f.y)); c *= mix(.7, 1., mix(j, 1., far * .7)) * (.87 + .24 * hs(id)) * (.92 + .14 * n1.r); c = mix(c, c * vec3(1.06, .96, .82), hs(id + 5.) * .5); }
        else if (k == 3) { float x = vU.x / .19; float id = floor(x), f = fract(x); float gr = texture2D(uDetail, vec2(vU.x * 1.7 + id * .37, vU.y * .12 + id * .13)).r; c *= mix(.66, 1., mix(smoothstep(0., .1, min(f, 1. - f)), 1., far * .7)) * (.86 + .22 * hs(vec2(id, 2.))) * (.8 + .38 * gr); }
        else if (k == 4) { vec2 p = vU / vec2(.27, .36); float rw = floor(p.y); vec2 id = vec2(floor(p.x), rw), f = fract(p); float br = sin(f.x * 3.14159); float sh = mix(.6 + .5 * br, .98, far * .75) * mix(mix(.72, 1.06, smoothstep(0., .5, f.y)), .97, far * .75); c *= sh * (.8 + .36 * hs(id)); c = mix(c, vec3(.62, .3, .17), hs(id + 9.) * .3); c = mix(c, c * vec3(.75, .85, .6), smoothstep(.6, .85, n2.r) * .35); }
        else if (k == 5) { vec2 p = vU / vec2(.42, .5); vec2 id = floor(p), f = fract(p); float j = smoothstep(0., .06, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y))); float cell = smoothstep(.0, .05, abs(fract(f.x * 3.) - .5)) ; c = mix(vec3(.16, .2, .28), mix(vec3(.018, .05, .13), vec3(.03, .1, .2), hs(id)) * (.85 + .3 * cell), mix(j, .85, far * .6)); kitSpec = .85 * j; }
        else if (k == 6) { vec2 u = vU; float sd = fract(vK.y * 7.31); vec2 g = vec2(min(u.x, 1. - u.x), min(u.y, 1. - u.y)); float fr = 1. - smoothstep(.055, .075, min(g.x * 1.1, g.y * .8)); fr = max(fr, 1. - smoothstep(.022, .034, abs(u.x - .5))); fr = max(fr, 1. - smoothstep(.016, .026, abs(u.y - .66)));
          float on = step(.3, sd) * smoothstep(sd * .4, sd * .4 + .25, uNight); vec3 warm = mix(vec3(1., .62, .26), vec3(1., .8, .5), fract(sd * 5.)); float cur = smoothstep(.0, .5, abs(u.x - .5)) * .5 + .5;
          vec3 gl = vec3(.035, .06, .085); c = mix(gl, c, fr); kitSpec = (1. - fr) * .95; kitGlow = warm * on * (1. - fr) * (1.15 - u.y * .45) * cur * 1.25 * uLamp; }
        else if (k == 7) { kitSpec = .75; c *= .8; }
        else if (k == 8) { gTransl = .85; }
        else if (k == 9) { kitGlow = c * (1.9 * uLamp * (.9 + .1 * sin(uTime * 3. + vW.x * 4.))) * vK.y; c *= .85; }
        else if (k == 10) { kitGlow = c * vK.y; }
        else if (k == 11) { vec4 pv = texture2D(uPave, tp * .21); float j = smoothstep(.05, .28, pv.r); c *= mix(.62, 1., mix(j, 1., far * .6)) * (.8 + .36 * pv.g) * (.9 + .2 * pv.b); c = mix(c, c * vec3(.8, .9, .66), smoothstep(.55, .8, n2.r) * .4); }
        else if (k == 12) { float v = texture2D(uDetail, tp * .09 + n1.rg * .06).r; c *= .95 + .08 * n1.r; c = mix(c, c * vec3(.8, .8, .84), smoothstep(.47, .5, v) * smoothstep(.54, .5, v) * .55); kitSpec = .16; }
        else if (k == 13) { kitGlow = vec3(1., .6, .16) * (.12 + .5 * uNight) * vK.y; kitSpec = .9; }
        else if (k == 14) { vec2 p = vU / .5; vec2 id = floor(p), f = fract(p) - .5; float r = length(f), a = atan(f.y, f.x); float star = smoothstep(.03, .0, abs(r - .3 - .07 * cos(a * 8.)) - .018); float pet = smoothstep(.02, .0, r - .2 * abs(cos(a * 4.)) - .03); float bd = 1. - smoothstep(.02, .05, .5 - max(abs(f.x), abs(f.y))); vec3 tq = vec3(.02, .3, .36), cb = vec3(.012, .06, .24), wh = vec3(.78, .82, .8), rd = vec3(.62, .06, .05); c = mix(wh, cb, star); c = mix(c, tq, pet); c = mix(c, rd, smoothstep(.02, .0, r - .055)); c = mix(c, tq * .8, bd); kitSpec = .5; }
        else if (k == 16) { vec2 q = vW.xz; float h = suH(q); kitN = vec2(h - suH(q + vec2(.06, 0.)), h - suH(q + vec2(0., .06))) * 2.6; float ca = pow(1. - abs(texture2D(uDetail, q * .33 + kitN * .1 + uTime * .02).r - .5) * 2., 9.); c = vColor.rgb * (.62 + .3 * h) + ca * vec3(.16, .2, .18); kitSpec = 1.15; }
        diffuseColor.rgb = c;
      }`,
      aomap_fragment: /* glsl */`
      { totalEmissiveRadiance += kitGlow;
        if (kitSpec > .01) { vec3 rd = normalize(vFogDir), wn = normalize(vWN + vec3(kitN.x, 0., kitN.y)); vec3 r = reflect(rd, wn); float f = .05 + .95 * pow(1. - max(dot(-rd, wn), 0.), 4.); vec3 e = airColor(vec3(r.x, abs(r.y), r.z)); float s = pow(max(dot(r, uSun), 0.), 48.); totalEmissiveRadiance += (e * f * .85 + uSunCol * s * .55) * kitSpec; } }`,
    },
  });
}

// adlandırılmış noktalar: kişilerin ve etkileşimlerin yeri
export const MARKS = {};
let DEPTH;                               // gölge geçişi: e < 0 olan ince ipler ve e > 9 olan küçük bayraklar gölge düşürmez
const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color();
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.k = []; this.i = []; this.col = []; this.m = new T.Matrix4(); this.stack = []; this.nm = new T.Matrix3(); this.lamps = []; this.solid = true; }
  _upd() { this.nm.getNormalMatrix(this.m); }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.stack.push(this.m.clone()); const a = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s)); this.m.multiply(a); this._upd(); return this; }
  tilt(rx = 0, rz = 0) { this.stack.push(this.m.clone()); this.m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz))); this._upd(); return this; }
  pop() { this.m = this.stack.pop(); this._upd(); return this; }
  at(x, y, z, ry, fn) { this.push(x, y, z, ry); fn(this); return this.pop(); }
  world(x, y, z) { return new T.Vector3(x, y, z).applyMatrix4(this.m); }
  vert(x, y, z, nx, ny, nz, r, g, b, u, v, k, e) {
    _v.set(x, y, z).applyMatrix4(this.m); _n.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
    this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(r, g, b); this.u.push(u, v); this.k.push(k, e); return this.p.length / 3 - 1;
  }
  // köşeler saat yönünün tersine; uvs verilmezse metre
  poly(pts, o = {}) {
    const { c = '#ffffff', k = 0, e = 1, uv, n: nn, solid = this.solid, shade } = o; _c.set(c); const { r, g, b } = _c;
    let nx, ny, nz; if (nn) [nx, ny, nz] = nn; else { const [a, q, d] = pts, ux = q[0] - a[0], uy = q[1] - a[1], uz = q[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
    const ids = pts.map((q, i) => { const s = shade ? shade[i] : 1; let u, v; if (uv) [u, v] = uv[i]; else if (Math.abs(ny) > 0.75) { u = q[0]; v = q[2]; } else { const t = Math.hypot(nx, nz) || 1; u = (q[0] * nz - q[2] * nx) / t; v = q[1] / Math.max(0.3, Math.sqrt(1 - ny * ny)); } return this.vert(q[0], q[1], q[2], nx, ny, nz, r * s, g * s, b * s, u, v, k, e); });
    for (let i = 1; i < ids.length - 1; i++) this.i.push(ids[0], ids[i], ids[i + 1]);
    if (solid) for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1]);
    return this;
  }
  tri(a, b, c) { for (const q of [a, b, c]) { _v.set(q[0], q[1], q[2]).applyMatrix4(this.m); this.col.push(_v.x, _v.y, _v.z); } }
  // x,z merkez; y taban
  box(x, y, z, w, h, d, o = {}) {
    const { c = '#ffffff', k = 0, e = 1, b = 0, ao = 0.14, solid = this.solid, top, kt, faces = 63 } = o; const X = w / 2, Z = d / 2;
    const lo = 1 - ao; const f = (pts, n, bot, face) => { if (faces & face) this.poly(pts, { c: n[1] > 0.5 && top ? top : c, k: n[1] > 0.5 && kt !== undefined ? kt : k, e, n, solid: false, shade: pts.map(q => (q[1] <= y + 1e-6 ? lo : 1)) }); };
    if (!b) {
      f([[x - X, y, z + Z], [x + X, y, z + Z], [x + X, y + h, z + Z], [x - X, y + h, z + Z]], [0, 0, 1], 0, 1);
      f([[x + X, y, z - Z], [x - X, y, z - Z], [x - X, y + h, z - Z], [x + X, y + h, z - Z]], [0, 0, -1], 0, 2);
      f([[x + X, y, z + Z], [x + X, y, z - Z], [x + X, y + h, z - Z], [x + X, y + h, z + Z]], [1, 0, 0], 0, 4);
      f([[x - X, y, z - Z], [x - X, y, z + Z], [x - X, y + h, z + Z], [x - X, y + h, z - Z]], [-1, 0, 0], 0, 8);
      f([[x - X, y + h, z + Z], [x + X, y + h, z + Z], [x + X, y + h, z - Z], [x - X, y + h, z - Z]], [0, 1, 0], 0, 16);
      f([[x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z]], [0, -1, 0], 0, 32);
    } else {
      // pahlı kutu: köşeleri yumuşak görünür
      const q = Math.min(b, w / 2.01, h / 2.01, d / 2.01), P = (sx, sy, sz, ax) => { const p = [x + sx * X, sy > 0 ? y + h : y, z + sz * Z]; if (ax !== 0) p[0] -= sx * q; if (ax !== 1) p[1] -= sy * q; if (ax !== 2) p[2] -= sz * q; return p; };
      _c.set(c); const base = [_c.r, _c.g, _c.b]; _c.set(top || c); const tp = [_c.r, _c.g, _c.b]; const id = {};
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (const ax of [0, 1, 2]) { const p = P(sx, sy, sz, ax), nx = ax === 0 ? sx : sx * 0.32, ny = ax === 1 ? sy : sy * 0.32, nz = ax === 2 ? sz : sz * 0.32, s = sy < 0 ? lo : 1, cc = sy > 0 && ax === 1 ? tp : base; const u = ax === 0 ? p[2] : p[0], v = ax === 1 ? p[2] : p[1]; id[[sx, sy, sz, ax]] = this.vert(p[0], p[1], p[2], nx, ny, nz, cc[0] * s, cc[1] * s, cc[2] * s, u, v, sy > 0 && ax === 1 && kt !== undefined ? kt : k, e); }
      const I = (...a) => id[a]; const Q = (a, b2, c2, d2) => this.i.push(a, b2, c2, a, c2, d2);
      for (const s of [-1, 1]) { const F = (a, b2, c2, d2) => (s > 0 ? Q(a, b2, c2, d2) : Q(d2, c2, b2, a)); F(I(s, -1, 1, 0), I(s, -1, -1, 0), I(s, 1, -1, 0), I(s, 1, 1, 0)); F(I(-1, s, 1, 1), I(1, s, 1, 1), I(1, s, -1, 1), I(-1, s, -1, 1)); F(I(-1, -1, s, 2), I(1, -1, s, 2), I(1, 1, s, 2), I(-1, 1, s, 2)); }
      const E = (a, b2, c2, d2, fl) => (fl ? Q(a, b2, c2, d2) : Q(d2, c2, b2, a));
      for (const a of [-1, 1]) for (const b2 of [-1, 1]) { const fl = a * b2 > 0; E(I(a, b2, -1, 0), I(a, b2, -1, 1), I(a, b2, 1, 1), I(a, b2, 1, 0), !fl ? true : false); E(I(a, -1, b2, 2), I(a, -1, b2, 0), I(a, 1, b2, 0), I(a, 1, b2, 2), fl); E(I(-1, a, b2, 1), I(-1, a, b2, 2), I(1, a, b2, 2), I(1, a, b2, 1), !fl); }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const t = [I(sx, sy, sz, 0), I(sx, sy, sz, 1), I(sx, sy, sz, 2)]; if (sx * sy * sz > 0) this.i.push(t[0], t[1], t[2]); else this.i.push(t[2], t[1], t[0]); }
    }
    if (solid) this.colBox(x, y, z, w, h, d);
    return this;
  }
  colBox(x, y, z, w, h, d) { const X = w / 2, Z = d / 2, v = [[x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], [x - X, y + h, z - Z], [x + X, y + h, z - Z], [x + X, y + h, z + Z], [x - X, y + h, z + Z]]; for (const [a, b, c, e] of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]]) { this.tri(v[a], v[c], v[b]); this.tri(v[a], v[e], v[c]); } return this; }
  // döndürülmüş profil: [[r,y],...]
  lathe(x, y, z, prof, o = {}) {
    const { c = '#fff', k = 0, e = 1, seg = 16, a0 = 0, a1 = TAU, solid = false, flat = false, ao = 0, colors } = o; _c.set(c); const C = [_c.r, _c.g, _c.b]; const cs = colors ? colors.map(q => { _c.set(q); return [_c.r, _c.g, _c.b]; }) : null; let L = 0; const Y0 = Math.min(...prof.map(q => q[1])), Y1 = Math.max(...prof.map(q => q[1]));
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], dl = Math.hypot(r1 - r0, y1 - y0) || 1e-6, nr = (y1 - y0) / dl, ny = -(r1 - r0) / dl; const base = this.p.length / 3; const cc = cs ? cs[Math.min(i, cs.length - 1)] : C;
      let nA = [nr, ny], nB = [nr, ny]; if (!flat) { if (i > 0) { const [q, w] = prof[i - 1], l = Math.hypot(r0 - q, y0 - w) || 1, a = (y0 - w) / l, b = -(r0 - q) / l; if (a * nr + b * ny > 0.5) nA = [nr + a, ny + b]; } if (i < prof.length - 2) { const [q, w] = prof[i + 2], l = Math.hypot(q - r1, w - y1) || 1, a = (w - y1) / l, b = -(q - r1) / l; if (a * nr + b * ny > 0.5) nB = [nr + a, ny + b]; } }
      for (let s = 0; s <= seg; s++) { const t = a0 + (a1 - a0) * s / seg, ct = Math.cos(t), st = Math.sin(t); const s0 = 1 - ao * (1 - (y0 - Y0) / (Y1 - Y0 || 1)), s1 = 1 - ao * (1 - (y1 - Y0) / (Y1 - Y0 || 1)); this.vert(x + ct * r0, y + y0, z + st * r0, ct * nA[0], nA[1], st * nA[0], cc[0] * s0, cc[1] * s0, cc[2] * s0, t * Math.max(r0, r1), L, k, e); this.vert(x + ct * r1, y + y1, z + st * r1, ct * nB[0], nB[1], st * nB[0], cc[0] * s1, cc[1] * s1, cc[2] * s1, t * Math.max(r0, r1), L + dl, k, e); }
      for (let s = 0; s < seg; s++) { const q = base + s * 2; if (r0 > 1e-4) this.i.push(q, q + 1, q + 2); if (r1 > 1e-4) this.i.push(q + 2, q + 1, q + 3); }
      if (solid) { const cg = Math.min(seg, typeof solid === 'number' ? solid : 10); for (let s = 0; s < cg; s++) { const t0 = a0 + (a1 - a0) * s / cg, t1 = a0 + (a1 - a0) * (s + 1) / cg, A = [x + Math.cos(t0) * r0, y + y0, z + Math.sin(t0) * r0], B = [x + Math.cos(t0) * r1, y + y1, z + Math.sin(t0) * r1], D = [x + Math.cos(t1) * r0, y + y0, z + Math.sin(t1) * r0], E = [x + Math.cos(t1) * r1, y + y1, z + Math.sin(t1) * r1]; if (r0 > 1e-3) this.tri(A, B, D); if (r1 > 1e-3) this.tri(D, B, E); } }
      L += dl;
    }
    return this;
  }
  cyl(x, y, z, r0, r1, h, o = {}) { const cap = o.cap ?? true, pr = [[r0, 0], [r1, h]]; this.lathe(x, y, z, pr, { ao: 0.14, solid: this.solid, ...o }); if (cap && r1 > 0.001) this.lathe(x, y, z, [[r1, h], [0, h]], { ...o, ao: 0, solid: o.solid ?? this.solid, c: o.top || o.c, k: o.kt ?? o.k }); return this; }
  dome(x, y, z, r, o = {}) { const n = o.ring || 7, sq = o.sq || 1, pr = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; pr.push([Math.cos(a) * r + (i === n ? 0 : 0), Math.sin(a) * r * sq]); } pr[n][0] = 0; return this.lathe(x, y, z, pr, o); }
  ball(x, y, z, r, o = {}) { const n = o.ring || 6, pr = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; pr.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * (o.sq || 1)]); } pr[0][0] = pr[n][0] = 0; return this.lathe(x, y, z, pr, { seg: 10, solid: false, ...o }); }
  // noktalar boyunca boru
  tube(pts, r, o = {}) {
    const { c = '#fff', k = 0, e = 1, seg = 6, r1 = r, solid = false, close = false } = o; _c.set(c); const C = [_c.r, _c.g, _c.b]; const base = this.p.length / 3, d = new T.Vector3(), up = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(); let L = 0; const N = pts.length;
    let prevA = null;
    for (let i = 0; i < N; i++) { const q = pts[i], nx = pts[close ? (i + 1) % N : Math.min(N - 1, i + 1)], pv = pts[close ? (i - 1 + N) % N : Math.max(0, i - 1)]; d.set(nx[0] - pv[0], nx[1] - pv[1], nx[2] - pv[2]).normalize(); if (prevA) { a.copy(prevA).addScaledVector(d, -prevA.dot(d)).normalize(); } else { up.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0); a.crossVectors(d, up).normalize(); } prevA = a.clone(); b.crossVectors(d, a); if (i) L += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]); const R = lerp(r, r1, i / (N - 1)); for (let s = 0; s <= seg; s++) { const w = s / seg * TAU, cs = Math.cos(w), sn = Math.sin(w), X = a.x * cs + b.x * sn, Y = a.y * cs + b.y * sn, Z = a.z * cs + b.z * sn; this.vert(q[0] + X * R, q[1] + Y * R, q[2] + Z * R, X, Y, Z, ...C, w * R, L, k, e); } }
    const W = seg + 1, M = close ? N : N - 1; for (let i = 0; i < M; i++) for (let s = 0; s < seg; s++) { const p = base + i * W + s, q = base + ((i + 1) % N) * W + s; this.i.push(p, p + 1, q, p + 1, q + 1, q); }
    if (solid) for (let i = 0; i < N - 1; i++) { const p = pts[i], q = pts[i + 1]; const mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2; this.tri([p[0] - r, p[1], p[2]], [q[0] - r, q[1], q[2]], [q[0] + r, q[1], q[2] + 0.001]); this.tri([p[0] - r, p[1], p[2]], [q[0] + r, q[1], q[2] + 0.001], [p[0] + r, p[1], p[2] + 0.001]); void mx; void mz; }
    return this;
  }
  // dört yana eğimli çatı; ov saçak taşması
  hip(x, y, z, w, d, h, o = {}) {
    const { ov = 0.5, c = '#c06a42', k = K.kiremit, under = '#e9dcc6', ridge = Math.max(0, Math.abs(w - d)) } = o; const X = w / 2 + ov, Z = d / 2 + ov, rx = w >= d ? ridge / 2 : 0, rz = w < d ? ridge / 2 : 0; const A = [x - X, y, z + Z], B = [x + X, y, z + Z], C = [x + X, y, z - Z], D = [x - X, y, z - Z], R1 = [x - rx, y + h, z + rz], R2 = [x + rx, y + h, z - rz];
    const sl = (a, b, cc, dd) => { const pts = dd ? [a, b, cc, dd] : [a, b, cc]; const L = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L; const uv = pts.map(q => { const u = (q[0] - a[0]) * ux + (q[2] - a[2]) * uz, px = q[0] - a[0] - ux * u, pz = q[2] - a[2] - uz * u; return [u, Math.hypot(px, q[1] - a[1], pz)]; }); this.poly(pts, { c, k, uv }); };
    if (w >= d) { sl(A, B, R2, R1); sl(C, D, R1, R2); sl(B, C, R2); sl(D, A, R1); } else { sl(B, C, R2, R1); sl(D, A, R1, R2); sl(A, B, R1); sl(C, D, R2); }
    const t = 0.13; this.poly([D, C, B, A].map(q => [q[0], q[1] - t, q[2]]), { c: under, k: 0, solid: false }); for (const [a, b] of [[A, B], [B, C], [C, D], [D, A]]) this.poly([[a[0], a[1] - t, a[2]], [b[0], b[1] - t, b[2]], b, a], { c: under, k: 0, solid: false });
    return this;
  }
  gable(x, y, z, w, d, h, o = {}) { // mahya x boyunca
    const { ov = 0.4, c = '#c06a42', k = K.kiremit, wall = '#eee', kw = 1, under = '#e9dcc6' } = o; const X = w / 2 + ov, Z = d / 2 + ov, s = Math.hypot(Z, h);
    this.poly([[x - X, y, z + Z], [x + X, y, z + Z], [x + X, y + h, z], [x - X, y + h, z]], { c, k, uv: [[0, 0], [2 * X, 0], [2 * X, s], [0, s]] }); this.poly([[x + X, y, z - Z], [x - X, y, z - Z], [x - X, y + h, z], [x + X, y + h, z]], { c, k, uv: [[0, 0], [2 * X, 0], [2 * X, s], [0, s]] });
    const t = 0.1; this.poly([[x - X, y + h - t, z], [x + X, y + h - t, z], [x + X, y - t, z + Z], [x - X, y - t, z + Z]], { c: under, solid: false }); this.poly([[x + X, y + h - t, z], [x - X, y + h - t, z], [x - X, y - t, z - Z], [x + X, y - t, z - Z]], { c: under, solid: false });
    for (const e of [-1, 1]) { const q = [[x + e * w / 2, y, z + d / 2], [x + e * w / 2, y, z - d / 2], [x + e * w / 2, y + h * (d / 2) / Z + 0.05, z]]; this.poly(e > 0 ? q : [q[1], q[0], q[2]], { c: wall, k: kw, solid: false }); }
    for (const e of [-1, 1]) { this.poly([[x - X, y - t, z + e * Z], [x + X, y - t, z + e * Z], [x + X, y, z + e * Z], [x - X, y, z + e * Z]], { c: under, solid: false, n: [0, 0, e] }); }
    return this;
  }
  // kemerli duvar: genişlik w, yükseklik h, açıklık aw x ah (üstü yarım daire/sivri)
  archWall(x, y, z, w, h, d, aw, ah, o = {}) {
    const { c = '#eadfca', k = K.kesme, seg = 10, point = 0, trim, solid = this.solid } = o; const R = aw / 2, Y = ah - R * (1 + point * 0.35), pts = []; for (let i = 0; i <= seg; i++) { const a = Math.PI - i / seg * Math.PI; let px = Math.cos(a) * R, py = Math.sin(a) * R; if (point) { const t = 1 - Math.abs(px) / R; py = R * (1 + point * 0.35) * Math.pow(Math.sin(a), 0.8) * (0.86 + 0.14 * t) + point * R * 0.12 * t; } pts.push([px, Y + py]); }
    const W = w / 2, F = (z1, s) => { const q = (a, b, cc, dd) => this.poly(s > 0 ? [a, b, cc, dd] : [dd, cc, b, a], { c, k, solid: false, n: [0, 0, s] }); q([x - W, y, z1], [x - R, y, z1], [x - R, y + Y, z1], [x - W, y + Y, z1]); q([x + R, y, z1], [x + W, y, z1], [x + W, y + Y, z1], [x + R, y + Y, z1]); for (let i = 0; i < seg; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], sx = x + lerp(-W, W, i / seg), ex = x + lerp(-W, W, (i + 1) / seg); q([x + ax, y + ay, z1], [x + bx, y + by, z1], [ex, y + h, z1], [sx, y + h, z1]); } q([x - W, y + Y, z1], [x - R, y + Y, z1], [x - W, y + h, z1], [x - W, y + h, z1]); q([x + R, y + Y, z1], [x + W, y + Y, z1], [x + W, y + h, z1], [x + W, y + h, z1]); };
    F(z + d / 2, 1); F(z - d / 2, -1);
    const dk = '#c9bb9f'; const all = [[-R, 0], ...pts, [R, 0]]; for (let i = 0; i < all.length - 1; i++) { const [ax, ay] = all[i], [bx, by] = all[i + 1]; this.poly([[x + ax, y + ay, z - d / 2], [x + bx, y + by, z - d / 2], [x + bx, y + by, z + d / 2], [x + ax, y + ay, z + d / 2]], { c: trim || dk, k: 0, solid: false }); }
    this.poly([[x - W, y + h, z + d / 2], [x + W, y + h, z + d / 2], [x + W, y + h, z - d / 2], [x - W, y + h, z - d / 2]], { c, k: 0, solid: false }); for (const s of [-1, 1]) { const q = [[x + s * W, y, z + d / 2], [x + s * W, y, z - d / 2], [x + s * W, y + h, z - d / 2], [x + s * W, y + h, z + d / 2]]; this.poly(s > 0 ? q : q.reverse(), { c, k, solid: false }); }
    if (trim) for (const s of [-1, 1]) for (let i = 0; i < all.length - 1; i++) { const [ax, ay] = all[i], [bx, by] = all[i + 1]; const f = (px, py) => { const l = Math.hypot(px, Math.max(0, py - Y)) || 1; return py <= Y ? [px + Math.sign(px) * 0.16, py] : [px * (1 + 0.16 / l), Y + (py - Y) * (1 + 0.16 / l)]; }; const [cx, cy] = f(ax, ay), [dx, dy] = f(bx, by), zz = z + s * (d / 2 + 0.03), q = [[x + ax, y + ay, zz], [x + bx, y + by, zz], [x + dx, y + dy, zz], [x + cx, y + cy, zz]]; this.poly(s > 0 ? q : q.reverse(), { c: trim, k: 0, solid: false, n: [0, 0, s] }); }
    if (solid) { const sw = (w - aw) / 2; this.colBox(x - W + sw / 2, y, z, sw, h, d); this.colBox(x + W - sw / 2, y, z, sw, h, d); this.colBox(x, y + ah, z, aw, h - ah, d); }
    return this;
  }
  // basamaklar görünür, çarpışma rampadır; z yönünde yükselir (-z yukarı)
  stairs(x, y, z, w, n, rise, run, o = {}) {
    const { c = '#ddd2be', k = K.kesme, side = '#cdbfa6' } = o; for (let i = 0; i < n; i++) { const zz = z - i * run; this.poly([[x - w / 2, y + i * rise, zz], [x + w / 2, y + i * rise, zz], [x + w / 2, y + (i + 1) * rise, zz], [x - w / 2, y + (i + 1) * rise, zz]], { c: side, k: 0, solid: false }); this.poly([[x - w / 2, y + (i + 1) * rise, zz], [x + w / 2, y + (i + 1) * rise, zz], [x + w / 2, y + (i + 1) * rise, zz - run], [x - w / 2, y + (i + 1) * rise, zz - run]], { c, k: 0, solid: false }); for (const s of [-1, 1]) { const q = [[x + s * w / 2, y - 0.6, zz], [x + s * w / 2, y - 0.6, zz - run], [x + s * w / 2, y + (i + 1) * rise, zz - run], [x + s * w / 2, y + (i + 1) * rise, zz]]; this.poly(s > 0 ? q : q.reverse(), { c: side, k, solid: false }); } }
    const L = n * run, H = n * rise; this.tri([x - w / 2, y, z + run * 0.5], [x + w / 2, y, z + run * 0.5], [x + w / 2, y + H, z - L + run * 0.5]); this.tri([x - w / 2, y, z + run * 0.5], [x + w / 2, y + H, z - L + run * 0.5], [x - w / 2, y + H, z - L + run * 0.5]); this.tri([x - w / 2, y + H, z - L + run * 0.5], [x + w / 2, y + H, z - L + run * 0.5], [x + w / 2, y + H, z - L - 0.05]); this.tri([x - w / 2, y + H, z - L + run * 0.5], [x + w / 2, y + H, z - L - 0.05], [x - w / 2, y + H, z - L - 0.05]); return this;
  }
  // çokgen levha (yatay), kalınlık h
  slab(pts, y, h, o = {}) {
    const { c = '#ddd', k = 0, side = c, ks = 0, solid = this.solid } = o; const tris = T.ShapeUtils.triangulateShape(pts.map(q => new T.Vector2(q[0], -q[1])), []); const cw = T.ShapeUtils.area(pts.map(q => new T.Vector2(q[0], -q[1]))) < 0;
    for (const t of tris) { const q = t.map(i => [pts[i][0], y + h, pts[i][1]]); const [a, b, d] = q; const cr = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]); this.poly(cr < 0 ? q : [q[0], q[2], q[1]], { c, k, solid, n: [0, 1, 0] }); }
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], q = [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]]; this.poly(cw ? [q[1], q[0], q[3], q[2]] : q, { c: side, k: ks, solid }); }
    return this;
  }
  // pencere: duvar yüzeyine hafif gömülü cam, çerçeve, pervaz, isteğe bağlı kepenk
  window(x, y, z, w, h, ry = 0, o = {}) {
    const { shut, frame = '#f6f1e6', sill = true, seed = Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + this.p.length)) } = o; const old = this.solid; this.solid = false; this.push(x, y, z, ry);
    this.poly([[-w / 2, 0, 0.03], [w / 2, 0, 0.03], [w / 2, h, 0.03], [-w / 2, h, 0.03]], { c: frame, k: K.cam, e: seed, uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
    if (sill) { this.box(0, -0.09, 0.07, w + 0.22, 0.09, 0.2, { c: frame, ao: 0 }); this.box(0, h, 0.05, w + 0.2, 0.11, 0.14, { c: frame, ao: 0 }); }
    if (shut) for (const s of [-1, 1]) this.box(s * (w / 2 + w * 0.26), 0, 0.05, w * 0.46, h, 0.06, { c: shut, k: K.ahsap, ao: 0.08 });
    this.pop(); this.solid = old; return this;
  }
  mark(name, x, y, z, ry = 0) { const e = this.m.elements; MARKS[name] = { p: this.world(x, y, z), ry: Math.atan2(e[8], e[0]) + ry }; return this; }
  lamp(x, y, z, s = 1) { this.lamps.push([...this.world(x, y, z).toArray(), s]); return this; }
  geometry() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('kind', new T.Float32BufferAttribute(this.k, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  mesh(mat, shadow = true) { const m = new T.Mesh(this.geometry(), mat); m.castShadow = shadow; m.receiveShadow = true; m.customDepthMaterial = DEPTH ||= patch(new T.MeshDepthMaterial(), { vdecl: 'attribute vec2 kind;', vert: { begin_vertex: '#include <begin_vertex>\n if (kind.y < -.5 || kind.y > 9.) transformed = vec3(0., -400., 0.);' } }); return m; }
}
