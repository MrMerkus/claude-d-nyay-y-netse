// Evler, sokaklar, sokak eşyası.
import { Kit, K } from './kit.js';
import * as I from './island.js';
import { rng, TAU, lerp, clamp, dist2, curve, noise2 } from './util.js';

export const OCC = [];                       // dolu daireler: ağaç ve ot buraya girmez
export const occupy = (x, z, r) => OCC.push([x, z, r]);
export const blocked = (x, z, pad = 0) => { for (const [ox, oz, or] of OCC) if (dist2(x, z, ox, oz) < (or + pad) ** 2) return true; return false; };

const WALLS = ['#e9b79c', '#f1d58c', '#a7c9c4', '#cfdaa8', '#dc9680', '#bcaccf', '#97b8d2', '#f3e8d3', '#d07c66', '#8fb0a4', '#efc6b4', '#f5efe2'];
const SHUT = ['#2f6f7e', '#3f7f5f', '#7a3c5a', '#33597f', '#8a5a34', '#4b6b46'];
const ROOF = ['#c4694a', '#b85f43', '#cc7a55', '#bd6a4a'];

export function flowerBox(b, x, y, z, w, r) { const s = b.solid; b.solid = false; b.box(x, y, z, w, 0.18, 0.24, { c: '#a8683f', k: K.ahsap }); const C = ['#d6407f', '#f08aa8', '#e8482f', '#f4c542', '#c8408a', '#ffffff']; const n = Math.round(w / 0.16), c1 = r.pick(C), c2 = r.pick(C); for (let i = 0; i < n; i++) { const px = x - w / 2 + (i + 0.5) * w / n; b.ball(px, y + 0.22 + r() * 0.06, z + r.range(-0.05, 0.08), r.range(0.09, 0.13), { c: '#5e8c43', seg: 5, ring: 3 }); b.ball(px + r.range(-0.05, 0.05), y + 0.31 + r() * 0.06, z + r.range(0, 0.1), r.range(0.05, 0.085), { c: r() < 0.6 ? c1 : c2, seg: 5, ring: 3 }); } b.solid = s; }

function door(b, x, y, z, w, h, c, ry = 0) { const s = b.solid; b.solid = false; b.push(x, y, z, ry); b.box(0, 0, 0.02, w + 0.34, h + 0.2, 0.1, { c: '#efe6d3', ao: 0.05 }); b.box(0, 0, 0.09, w, h, 0.06, { c, k: K.ahsap }); b.box(0, h * 0.72, 0.13, w * 0.66, h * 0.18, 0.03, { c: '#fbe7b0', k: K.fener, e: 0.7 }); b.ball(w * 0.34, h * 0.46, 0.16, 0.045, { c: '#d9a441', k: K.metal, seg: 6, ring: 4 }); b.box(0, -0.16, 0.42, w + 0.5, 0.2, 0.8, { c: '#cfc3ad', k: 0 }); b.pop(); b.solid = s; }

// yerel eksen: ön cephe +z
export function house(b, o) {
  const r = o.r, w = o.w, d = o.d, style = o.style, fl = o.floors ?? 2, trim = '#f7f1e4'; const H0 = 3.1, H = 2.95; const wall = o.wall || r.pick(WALLS), shut = o.shut || r.pick(SHUT), roof = o.roof || r.pick(ROOF);
  b.solid = true; b.box(0, -4, 0, w + 0.24, 4.2, d + 0.24, { c: '#c2b49c', k: K.moloz, ao: 0 });
  b.solid = false;
  if (style === 'cumba') {
    const lower = r() < 0.5 ? '#efe4cf' : '#d9cbb2'; b.box(0, 0.2, 0, w, H0 - 0.2, d, { c: lower, k: r() < 0.45 ? K.moloz : K.siva });
    door(b, o.shop ? w * 0.3 : -w * 0.26, 0.2, d / 2, 1.05, 2.15, shut);
    if (o.shop) { const sw = w * 0.5; b.poly([[-w * 0.36, 0.75, d / 2 + 0.03], [-w * 0.36 + sw, 0.75, d / 2 + 0.03], [-w * 0.36 + sw, 2.5, d / 2 + 0.03], [-w * 0.36, 2.5, d / 2 + 0.03]], { c: trim, k: K.cam, e: 0.9, uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); b.box(-w * 0.36 + sw / 2, 0.2, d / 2 + 0.05, sw + 0.2, 0.55, 0.12, { c: shut, k: K.ahsap }); awning(b, -w * 0.36 + sw / 2, 2.75, d / 2 + 0.04, sw + 0.5, 1.5, shut, r); }
    else { b.window(w * 0.2, 1.0, d / 2, 0.95, 1.35, 0, { shut }); if (w > 7) b.window(w * 0.38, 1.0, d / 2, 0.8, 1.35, 0, {}); }
    for (const s of [-1, 1]) for (const t of [-0.25, 0.22]) b.window(s * w / 2, 1.0, t * d, 0.85, 1.3, s * Math.PI / 2, {});
    b.window(w * 0.2, 1, -d / 2, 0.9, 1.3, Math.PI, {}); b.window(-w * 0.2, 1, -d / 2, 0.9, 1.3, Math.PI, {});
    // üst katlar öne taşar
    const pr = o.over ?? r.range(0.55, 0.95); let y = H0; const full = r() < 0.55 || w < 6.4; for (let f = 1; f < fl; f++) {
      const W = w + 0.16, D = d + 0.1; b.box(0, y, 0, W, H, D, { c: wall, k: K.ahsap, ao: 0.05 }); b.box(0, y - 0.1, 0, W + 0.18, 0.2, D + 0.18, { c: trim });
      const cw = full ? W : W * 0.52, cx = 0, fz = D / 2 + pr; b.box(cx, y, D / 2 + pr / 2, cw, H, pr, { c: wall, k: K.ahsap, ao: 0.05 }); b.box(cx, y - 0.12, D / 2 + pr / 2 + 0.04, cw + 0.16, 0.22, pr + 0.12, { c: trim });
      if (f === 1) { const n = Math.max(2, Math.round(cw / 1.9)); for (let i = 0; i < n; i++) { const x = cx - cw / 2 + 0.25 + i * (cw - 0.5) / (n - 1); b.tube([[x, y - 0.95, D / 2 - 0.02], [x, y - 0.6, D / 2 + pr * 0.35], [x, y - 0.12, D / 2 + pr * 0.85]], 0.075, { c: trim, seg: 5 }); } }
      const n = Math.max(2, Math.round(cw / 1.35)), gw = 0.78; for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * (cw / n); b.window(x, y + 0.62, fz, gw, 1.68, 0, { shut: !full && r() < 0.3 ? shut : undefined, frame: trim }); } if (r() < 0.6) flowerBox(b, cx + (cw / n) * (r.int(0, n - 1) - (n - 1) / 2), y + 0.36, fz + 0.16, 0.95, r);
      for (const s of [-1, 1]) { b.window(cx + s * cw / 2, y + 0.62, D / 2 + pr / 2, 0.42, 1.68, s * Math.PI / 2, { sill: false }); if (!full) b.window(s * W * 0.385, y + 0.62, D / 2, 0.72, 1.6, 0, { shut }); for (const t of [-0.28, 0.18]) b.window(s * W / 2, y + 0.62, t * d, 0.76, 1.6, s * Math.PI / 2, { shut: r() < 0.7 ? shut : undefined }); }
      for (const t of [-0.28, 0.02, 0.3]) b.window(t * w, y + 0.62, -D / 2, 0.76, 1.55, Math.PI, {});
      for (const s of [-1, 1]) for (const z of [-D / 2, fz * (full ? 1 : 0) + (full ? 0 : D / 2)]) b.box(s * W / 2, y, z, 0.17, H, 0.17, { c: trim }); y += H;
    }
    const pz = full ? pr : 0, RD = d + pz + 0.1, rh = r.range(1.35, 1.9); b.solid = true; b.colBox(0, 0, pz / 2, w, y, RD); b.solid = false; const solar = r() < 0.62; b.hip(0, y, pz / 2, w + 0.16, RD, rh, { ov: 0.72, c: roof, k: K.kiremit, under: '#e6d3b3' });
    if (solar) sunTiles(b, w, RD, y, rh, pz / 2, r);
    b.box(w * 0.26, y + 0.5, -d * 0.16, 0.55, rh + 0.6, 0.55, { c: '#d9c7ac', k: K.siva }); b.box(w * 0.26, y + rh + 1.05, -d * 0.16, 0.75, 0.14, 0.75, { c: '#c4694a' });
    return y + rh;
  }
  if (style === 'ege') {
    const white = r.pick(['#f7f3e9', '#f5efe0', '#fbf7ee', '#f2e9da']); const h1 = 3.1, w2 = w * r.range(0.52, 0.7), sx = r.sign() * (w - w2) / 2; b.box(0, 0.2, 0, w, h1, d, { c: white, k: K.siva, top: '#e8dcc6' }); for (const [x, z, ww, dd] of [[0, d / 2 - 0.12, w, 0.24], [0, -d / 2 + 0.12, w, 0.24], [w / 2 - 0.12, 0, 0.24, d], [-w / 2 + 0.12, 0, 0.24, d]]) b.box(x, h1 + 0.2, z, ww, 0.55, dd, { c: white, k: K.siva, ao: 0 });
    door(b, -w * 0.22, 0.2, d / 2, 1.05, 2.15, shut); b.window(w * 0.2, 1.05, d / 2, 0.9, 1.3, 0, { shut }); if (r() < 0.7) flowerBox(b, w * 0.2, 0.78, d / 2 + 0.14, 1.05, r); for (const s of [-1, 1]) for (const t of [-0.22, 0.24]) b.window(s * w / 2, 1.05, t * d, 0.75, 1.2, s * Math.PI / 2, { shut: t > 0 ? shut : undefined }); b.window(0, 1.05, -d / 2, 0.85, 1.25, Math.PI, { shut });
    b.box(sx, h1 + 0.2, -d * 0.1, w2, 2.9, d * 0.76, { c: white, k: K.siva, top: '#e8dcc6' }); b.window(sx, h1 + 1.15, d * 0.28, 0.9, 1.45, 0, { shut }); for (const s of [-1, 1]) b.window(sx + s * w2 / 2, h1 + 1.15, -d * 0.12, 0.75, 1.3, s * Math.PI / 2, { shut }); b.window(sx, h1 + 1.15, -d * 0.48, 0.85, 1.3, Math.PI, {});
    if (r() < 0.36) b.dome(sx, h1 + 3.08, -d * 0.1, Math.min(w2, d * 0.76) * 0.42, { c: r() < 0.6 ? '#3f86a8' : white, k: K.siva, seg: 18, sq: 0.82 }); else { b.box(sx, h1 + 3.1, -d * 0.1, w2 + 0.2, 0.18, d * 0.76 + 0.2, { c: white }); panel(b, sx, h1 + 3.28, -d * 0.1, w2 * 0.78, d * 0.5); }
    // çardak
    const px = -Math.sign(sx) * (w - w2) * 0.42 - (w2 / 2 - (w / 2 - Math.abs(sx) - w2 / 2)) * 0, ex = -Math.sign(sx) * (w / 2 - (w - w2) / 2); void px; for (const [ax, az] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) b.box(ex + ax * (w - w2) * 0.4, h1 + 0.2, az * d * 0.38, 0.12, 2.3, 0.12, { c: '#9b6b42', k: K.ahsap }); for (let i = 0; i < 6; i++) b.box(ex, h1 + 2.5, lerp(-d * 0.42, d * 0.42, i / 5), (w - w2) * 0.98, 0.09, 0.1, { c: '#9b6b42', k: K.ahsap }); for (let i = 0; i < 9; i++) b.ball(ex + r.range(-1, 1) * (w - w2) * 0.45, h1 + 2.62 + r() * 0.12, r.range(-0.42, 0.42) * d, r.range(0.26, 0.44), { c: r.pick(['#c93a84', '#d85a9c', '#6f9a4b', '#7fa954']), seg: 7, ring: 4, sq: 0.6 });
    b.solid = true; b.colBox(0, 0, 0, w, h1 + 0.75, d); b.colBox(sx, h1, -d * 0.1, w2, 3.1, d * 0.76); b.solid = false; return h1 + 3.3;
  }
  // taş ev
  const h1 = 2.9, st = r.pick(['#cdbd9f', '#d6c8ad', '#c4b498']); b.box(0, 0.2, 0, w, h1, d, { c: st, k: K.moloz }); door(b, -w * 0.18, 0.2, d / 2, 1.05, 2.05, shut); b.window(w * 0.24, 1.05, d / 2, 0.85, 1.15, 0, { shut }); for (const s of [-1, 1]) b.window(s * w / 2, 1.05, 0, 0.8, 1.1, s * Math.PI / 2, { shut }); b.window(0, 1.05, -d / 2, 0.8, 1.1, Math.PI, {}); b.gable(0, h1 + 0.2, 0, w, d, r.range(1.6, 2.1), { c: roof, wall: st, kw: K.moloz }); b.box(w * 0.3, h1 + 0.6, -d * 0.12, 0.6, 2.1, 0.6, { c: st, k: K.moloz }); b.solid = true; b.colBox(0, 0, 0, w, h1 + 0.4, d); b.solid = false; if (r() < 0.7) flowerBox(b, w * 0.24, 0.78, d / 2 + 0.14, 1, r); return h1 + 2;
}
function sunTiles(b, w, d, y, h, z, r) { // güneye bakan eğime güneş kiremidi bandı
  const X = w / 2 + 0.72, Z = d / 2 + 0.72, k = 0.24, e = 0.035; const f = (a, t) => { const px = lerp(-X, X, a), hh = t; const inset = Math.min(1, hh) * (w >= d ? (X - Math.max(0, (w - d) / 2)) : X); const xx = clamp(px, -X + inset, X - inset); return [xx, y + h * hh + e, z + lerp(Z, w >= d ? 0 : Math.max(0, (d - w) / 2), hh)]; }; const a0 = 0.2, a1 = 0.8, t0 = k * 0.6, t1 = 0.74; const q = [f(a0, t0), f(a1, t0), f(a1, t1), f(a0, t1)]; const n = [0, Z, h]; const l = Math.hypot(...n); b.poly(q, { c: '#223', k: K.gunes, uv: [[0, 0], [q[1][0] - q[0][0], 0], [q[2][0] - q[0][0], 1.6], [q[3][0] - q[0][0], 1.6]], n: [0, (d / 2) / l * 1.4, h / l * 1.1], solid: false }); void r; }
export function panel(b, x, y, z, w, d) { const s = b.solid; b.solid = false; b.poly([[x - w / 2, y + 0.12, z + d / 2], [x + w / 2, y + 0.12, z + d / 2], [x + w / 2, y + 0.75, z - d / 2], [x - w / 2, y + 0.75, z - d / 2]], { c: '#223', k: K.gunes }); b.box(x, y, z - d / 2 + 0.05, w * 0.9, 0.7, 0.06, { c: '#8a8f96' }); b.solid = s; }
export function awning(b, x, y, z, w, d, c, r) { const n = Math.max(4, Math.round(w / 0.42)); for (let i = 0; i < n; i++) { const a = x - w / 2 + i * w / n, e = a + w / n, cc = i % 2 ? '#f7efe0' : c; b.poly([[a, y - 0.55, z + d], [e, y - 0.55, z + d], [e, y, z], [a, y, z]], { c: cc, k: K.kumas, e: 0.25, solid: false }); b.poly([[a, y - 0.02, z], [e, y - 0.02, z], [e, y - 0.57, z + d], [a, y - 0.57, z + d]], { c: cc, k: K.kumas, e: 0.25, solid: false }); b.poly([[a, y - 0.8, z + d], [e, y - 0.8, z + d], [e, y - 0.55, z + d], [a, y - 0.55, z + d]], { c: cc, k: K.kumas, e: 0.25, solid: false }); } void r; }

export function lampPost(b, x, y, z, ry = 0) { b.push(x, y, z, ry); const s = b.solid; b.solid = false; b.cyl(0, 0, 0, 0.13, 0.09, 0.35, { c: '#3b4a4c', seg: 7, k: K.metal }); b.cyl(0, 0.3, 0, 0.05, 0.045, 2.75, { c: '#3b4a4c', seg: 6 }); b.tube([[0, 3, 0], [0.1, 3.28, 0], [0.38, 3.34, 0], [0.58, 3.16, 0]], 0.03, { c: '#3b4a4c', seg: 5 }); b.cyl(0.58, 2.6, 0, 0.13, 0.19, 0.42, { c: '#ffe2ae', k: K.fener, e: 1, seg: 8 }); b.cyl(0.58, 3.02, 0, 0.23, 0.05, 0.16, { c: '#3b4a4c', seg: 8 }); b.lamp(0.58, 2.8, 0, 1); b.solid = true; b.colBox(0, 0, 0, 0.24, 3, 0.24); b.solid = s; b.pop(); }
export function bench(b, x, y, z, ry = 0) { b.push(x, y, z, ry); const s = b.solid; b.solid = false; for (const e of [-0.75, 0.75]) b.box(e, 0, 0, 0.12, 0.45, 0.46, { c: '#cbbfa8', b: 0.03 }); for (const i of [-1, 0, 1]) b.box(0, 0.45, i * 0.15, 1.9, 0.06, 0.13, { c: '#b07a48', k: K.duz }); b.tilt(-0.18, 0); for (const i of [0, 1]) b.box(0, 0.66 + i * 0.18, -0.26, 1.9, 0.13, 0.05, { c: '#b07a48' }); b.pop(); b.solid = true; b.colBox(0, 0, 0, 1.9, 0.5, 0.5); b.solid = s; b.pop(); }
export function planter(b, x, y, z, r, s = 1) { const o = b.solid; b.solid = false; const c = r.pick(['#c46f4a', '#4f8794', '#d9cbb2', '#b7603f']); b.lathe(x, y, z, [[0.2 * s, 0], [0.33 * s, 0.24 * s], [0.36 * s, 0.5 * s], [0.4 * s, 0.56 * s], [0.34 * s, 0.56 * s]], { c, seg: 10, ao: 0.2 }); const f = r.pick(['#d6407f', '#f4c542', '#ffffff', '#e8482f', '#8a6fc0']); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.ball(x + Math.cos(a) * 0.17 * s, y + 0.68 * s, z + Math.sin(a) * 0.17 * s, 0.2 * s, { c: i % 2 ? '#5e8c43' : '#76a552', seg: 6, ring: 4 }); b.ball(x + Math.cos(a + 0.4) * 0.22 * s, y + 0.84 * s, z + Math.sin(a + 0.4) * 0.22 * s, 0.07 * s, { c: f, seg: 5, ring: 3 }); } b.solid = true; b.colBox(x, y, z, 0.6 * s, 0.6 * s, 0.6 * s); b.solid = o; }

// ---------- yerleşim ----------
export function layout() {
  const r = rng(77), out = [];
  const tryPlace = (x, z, ry, o) => { const R = Math.hypot(o.w, o.d) / 2 * 0.86; if (blocked(x, z, R - 0.4)) return false; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1.12]]) { const px = x + Math.cos(ry) * a * o.w / 2 + Math.sin(ry) * c * o.d / 2, pz = z - Math.sin(ry) * a * o.w / 2 + Math.cos(ry) * c * o.d / 2; if (I.maskAt(px, pz, 0) > 0.35 || I.heightAt(px, pz) < 1.2) return false; } let y = -1e9, lo = 1e9; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const h = I.heightAt(x + Math.cos(ry) * a * o.w / 2 + Math.sin(ry) * c * o.d / 2, z - Math.sin(ry) * a * o.w / 2 + Math.cos(ry) * c * o.d / 2); y = Math.max(y, h); lo = Math.min(lo, h); } if (y - lo > 3.9) return false; const fh = I.heightAt(x + Math.sin(ry) * o.d / 2, z + Math.cos(ry) * o.d / 2); y = Math.max(fh + 0.05, y - 1.1); occupy(x, z, R); out.push({ x, y, z, ry, ...o }); return true; };
  const along = (pts, t0, t1, side, off, gap, mk) => { const c = curve(pts, 0.5), n = c.length; let i = Math.floor(n * t0); const e = Math.floor(n * t1); while (i < e) { const o = mk(r), m = Math.min(n - 2, i + Math.round(o.w)), a = c[m], q = c[m + 1], dx = q[0] - a[0], dz = q[1] - a[1], l = Math.hypot(dx, dz); const nx = -dz / l * side, nz = dx / l * side, D = off + o.d / 2, x = a[0] + nx * D, z = a[1] + nz * D, ry = Math.atan2(-nx, -nz); if (tryPlace(x, z, ry, o)) i += Math.round((o.w + gap + r() * 1.6) * 2); else i += 4; } };
  const cumba = (sh = 0.2) => q => ({ style: 'cumba', w: q.range(5.6, 8.2), d: q.range(6.4, 8), floors: q() < 0.68 ? 2 : 3, shop: q() < sh });
  const mix = q => (q() < 0.62 ? cumba(0.12)(q) : { style: 'ege', w: q.range(6.4, 9), d: q.range(6, 7.6) });
  const P = I.PATHS.map(p => p.p);
  // meydan çevresi
  const M = I.PLACES.meydan; for (const a of [18, 34, 50, 127, 144, 161, 178, 196, 213, 230, 311, 327, 343]) { const t = a / 180 * Math.PI, o = cumba(0.75)(r); o.floors = r() < 0.5 ? 3 : 2; const R = 34 + o.d / 2; tryPlace(M.x + Math.cos(t) * R, M.z + Math.sin(t) * R, Math.atan2(-Math.cos(t), -Math.sin(t)), o); }
  along(P[3], 0.3, 0.86, 1, 3.6, 0.5, cumba(0.35)); along(P[3], 0.3, 0.84, -1, 3.6, 0.5, cumba(0.35));
  along(P[4], 0.16, 0.8, 1, 3.4, 0.7, mix); along(P[4], 0.16, 0.8, -1, 3.4, 0.7, mix);
  along(P[0], 0.52, 0.86, -1, 6, 0.8, mix); along(P[0], 0.36, 0.48, -1, 6, 0.8, cumba(0.4));
  along(P[5], 0.22, 0.72, 1, 3.4, 1.4, mix); along(P[5], 0.22, 0.72, -1, 3.4, 1.4, mix);
  along(P[6], 0.28, 0.44, 1, 3.4, 1, mix); along(P[6], 0.62, 0.78, -1, 3.4, 1, mix); along(P[6], 0.62, 0.78, 1, 3.4, 1, mix);
  // mahalle avlusunun çevresi
  const A = I.PLACES.mahalle; for (const a of [20, 52, 250, 282, 318, 350, 90, 118]) { const t = a / 180 * Math.PI, o = cumba(0.05)(r), R = 20 + o.d / 2; tryPlace(A.x + Math.cos(t) * R, A.z + Math.sin(t) * R, Math.atan2(-Math.cos(t), -Math.sin(t)), o); }
  // Kâtipsiz Mahalle
  const Q = I.PLACES.katipsiz; for (const a of [15, 62, 100, 205, 245, 300, 335]) { const t = a / 180 * Math.PI, o = { style: 'tas', w: r.range(5.4, 7.4), d: r.range(5, 6.2) }, R = 17 + r.range(0, 4); tryPlace(Q.x + Math.cos(t) * R, Q.z + Math.sin(t) * R, Math.atan2(-Math.cos(t), -Math.sin(t)), o); }
  // yapı ayak izleri ve havuzlar: ot bitmesin
  for (const h of out) { const n = Math.ceil(h.w / 1.6), m = Math.ceil(h.d / 1.6), c = Math.cos(h.ry), s = Math.sin(h.ry); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - 0.5) * h.w, b = (j / m - 0.5) * h.d; I.clearGrass(h.x + c * a + s * b, h.z - s * a + c * b, 1.25); } }
  const g = (id, dx, dz, R) => I.clearGrass(I.PLACES[id].x + dx, I.PLACES[id].z + dz, R);
  g('sifa', 0, 6, 8); g('sifa', 0, -13, 10.6); g('orman', 6, 8, 8.2); g('orman', -12, -13, 7.6); g('ruzgar', 10, -10, 3.6); g('ruzgar', -20, 3, 5); g('ruzgar', -27, 3, 5); g('sukut', 0, 0, 5); g('gozlem', 0, 0, 15.6); g('fener', 0, 0, 7.4); g('fener', 2.5, -11.2, 3.8); g('katipsiz', 12, 15, 3.4); g('katipsiz', 5, 4.5, 2.6); g('okul', 0, -19, 4); for (let i = -14; i <= 14; i += 3) g('okul', i, -19.5, 3.4); for (let i = -13; i <= 4; i += 3) { g('okul', -17.5, i, 3); g('okul', 17.5, i, 3); } g('okul', 0, 2, 9); g('okul', 16, -20.5, 4); for (let i = -14; i <= 14; i += 4) for (let j = -12; j <= 12; j += 4) g('muze', i, j, 3.4); g('mahalle', 5.5, 8.5, 6.4); g('meclis', 0, 0, 34); g('onarim', 0, 0, 3.4);
  for (let i = 0; i < 5; i++) { const a = Math.PI * 1.02 + i / 4 * Math.PI * 0.96; g('sukut', Math.cos(a) * 19, Math.sin(a) * 19, 4.4); }
  return out;
}
export function buildHouses(list, seed = 5) {
  const cells = new Map(), r = rng(seed); for (const h of list) { const k = Math.floor((h.x + 512) / 90) + ',' + Math.floor((h.z + 512) / 90); if (!cells.has(k)) cells.set(k, new Kit()); const b = cells.get(k); b.push(h.x, h.y, h.z, h.ry); h.top = house(b, { ...h, r }); if (r() < 0.5) planter(b, h.w * 0.36, 0, h.d / 2 + 0.75, r, 0.8); b.pop(); }
  return [...cells.values()];
}
export function streetFurniture() {
  const b = new Kit(), r = rng(31); I.PATHS.forEach((p, pi) => { if (!p.t) { return; } const c = curve(p.p, 1), step = pi === 0 ? 17 : 15; for (let i = 9; i < c.length - 6; i += step) { const a = c[i], q = c[i + 1], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, s = (i / step | 0) % 2 ? 1 : -1, nx = -(q[1] - a[1]) / l * s, nz = (q[0] - a[0]) / l * s, x = a[0] + nx * (p.w + 0.45), z = a[1] + nz * (p.w + 0.45); let bad = false; for (const id of I.IDS) { const P = I.PLACES[id]; if (dist2(x, z, P.x, P.z) < (P.r - 2) ** 2) bad = true; } for (const [sx, , sz] of I.STREAMPTS) if (dist2(x, z, sx, sz) < 16) bad = true; if (bad || blocked(x, z, 0.2)) continue; lampPost(b, x, I.heightAt(x, z) - 0.05, z, Math.atan2(nz, -nx)); } });
  // toprak yollarda seyrek fener
  I.PATHS.forEach(p => { if (p.t) return; const c = curve(p.p, 1); for (let i = 14; i < c.length - 10; i += 26) { const a = c[i], q = c[i + 1], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, x = a[0] - (q[1] - a[1]) / l * (p.w + 0.5), z = a[1] + (q[0] - a[0]) / l * (p.w + 0.5); let bad = blocked(x, z, 0.2); for (const [sx, , sz] of I.STREAMPTS) if (dist2(x, z, sx, sz) < 16) bad = true; for (const id of I.IDS) { const P = I.PLACES[id]; if (dist2(x, z, P.x, P.z) < (P.r - 3) ** 2) bad = true; } if (bad) continue; const y = I.heightAt(x, z); b.solid = false; b.box(x, y - 0.1, z, 0.26, 0.95, 0.26, { c: '#cdbfa6', b: 0.04, k: K.duz }); b.cyl(x, y + 0.85, z, 0.12, 0.12, 0.26, { c: '#ffe2ae', k: K.fener, e: 1, seg: 7 }); b.box(x, y + 1.1, z, 0.34, 0.07, 0.34, { c: '#8a7a62' }); b.lamp(x, y + 1, z, 0.7); b.solid = true; } });
  void r; void noise2; return b;
}
