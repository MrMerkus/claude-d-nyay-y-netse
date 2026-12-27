// Ağaçlar, çalılar, ot, çiçekler. Her tür tek çizimle, örneklenerek çizilir.
import * as T from '../vendor/three.min.js';
import { U, lambert, patch } from './gfx.js';
import * as I from './island.js';
import { rng, TAU, clamp, lerp, smooth, fbm, noise2, dist2 } from './util.js';

// ---------- yaprak atlası ----------
function leafAtlas() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = rng(7);
  g.clearRect(0, 0, S, S);
  const leaf = (x, y, l, w, a, v, notch) => {
    g.save(); g.translate(x, y); g.rotate(a); const s = Math.round(255 * v); g.fillStyle = `rgb(${s},${s},${s})`;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w, l * 0.35, 0, l); g.quadraticCurveTo(-w, l * 0.35, 0, 0); g.fill();
    if (notch) { g.strokeStyle = `rgba(${s * 0.8 | 0},${s * 0.8 | 0},${s * 0.8 | 0},.8)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l * 0.9); g.stroke(); }
    g.restore();
  };
  const cluster = (ox, oy, n, fn) => { g.save(); g.beginPath(); g.rect(ox + 3, oy + 3, 506, 506); g.clip(); for (let i = 0; i < n; i++) { const rr = Math.sqrt(r()) * 205, a = r() * TAU; fn(ox + 256 + Math.cos(a) * rr, oy + 256 + Math.sin(a) * rr, a, rr / 205, i / n); } g.restore(); };
  cluster(0, 0, 150, (x, y, a, k, q) => leaf(x - Math.cos(a) * 26, y - Math.sin(a) * 26, r.range(48, 74), r.range(17, 26), a - Math.PI / 2 + r.range(-0.7, 0.7), lerp(0.62, 1, q) * r.range(0.9, 1), true));
  cluster(512, 0, 300, (x, y, a, k, q) => leaf(x, y, r.range(40, 60), r.range(6, 10), a - Math.PI / 2 + r.range(-1, 1), lerp(0.62, 1, q) * r.range(0.88, 1)));
  cluster(0, 512, 190, (x, y, a, k, q) => { const v = lerp(0.72, 1, q), n = 5, rr = r.range(12, 20); g.fillStyle = `rgb(${255 * v | 0},${255 * v | 0},${255 * v | 0})`; const t = r() * TAU; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(x + Math.cos(t + i / n * TAU) * rr * 0.62, y + Math.sin(t + i / n * TAU) * rr * 0.62, rr * 0.58, rr * 0.4, t + i / n * TAU, 0, TAU); g.fill(); } g.fillStyle = `rgba(150,150,150,.55)`; g.beginPath(); g.arc(x, y, rr * 0.2, 0, TAU); g.fill(); });
  cluster(512, 512, 330, (x, y, a, k, q) => { const v = Math.round(255 * lerp(0.6, 1, q)); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = r.range(3.2, 5.2); g.lineCap = 'round'; const t = a + r.range(-0.7, 0.7), l = r.range(28, 58); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); });
  // saydam piksellerin rengini açık tut: kenarlarda koyu hale olmasın
  const d = g.getImageData(0, 0, S, S), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = p[i + 1] = p[i + 2] = 205; p[i + 3] = 0; }
  const t = new T.DataTexture(new Uint8Array(p.buffer.slice(0)), S, S, T.RGBAFormat); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const ATLAS = { yaprak: [0, 0], zeytin: [0.5, 0], cicek: [0, 0.5], igne: [0.5, 0.5] };

// ---------- ağaç geometrisi ----------
class TreeGeo {
  constructor(seed) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.r = rng(seed); this.col = new T.Color(); }
  // gövde: noktalar boyunca incelen silindir
  limb(pts, r0, r1, color, seg = 6) {
    const base = this.p.length / 3, up = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(); this.col.set(color); const { r, g, b: bl } = this.col;
    pts.forEach((q, k) => {
      const t = k / (pts.length - 1), rad = lerp(r0, r1, t) * (k === 0 ? 1.35 : 1), nx = pts[Math.min(pts.length - 1, k + 1)], pv = pts[Math.max(0, k - 1)];
      d.set(nx[0] - pv[0], nx[1] - pv[1], nx[2] - pv[2]).normalize(); up.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0); a.crossVectors(d, up).normalize(); b.crossVectors(d, a);
      for (let s = 0; s <= seg; s++) { const w = s / seg * TAU, cs = Math.cos(w), sn = Math.sin(w), nX = a.x * cs + b.x * sn, nY = a.y * cs + b.y * sn, nZ = a.z * cs + b.z * sn; this.p.push(q[0] + nX * rad, q[1] + nY * rad, q[2] + nZ * rad); this.n.push(nX, nY, nZ); this.u.push(-1, -1); const v = 0.72 + 0.34 * t + 0.14 * (s % 2); this.c.push(r * v, g * v, bl * v, 0.02 * q[1]); }
    });
    const w = seg + 1; for (let k = 0; k < pts.length - 1; k++) for (let s = 0; s < seg; s++) { const o = base + k * w + s; this.i.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); }
    return this;
  }
  // yaprak öbeği: küre üzerinde dışa bakan kartlar
  puff(cx, cy, cz, rx, ry, rz, n, size, kind, colors, ctr, amp = 1) {
    const R = this.r, [ou, ov] = ATLAS[kind], z = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), q = new T.Vector3(), cc = new T.Color();
    for (let k = 0; k < n; k++) {
      const h = 1 - 2 * (k + 0.5) / n, ph = k * 2.39996 + R() * 0.6, s = Math.sqrt(1 - h * h); q.set(Math.cos(ph) * s, h, Math.sin(ph) * s);
      const dep = R.range(0.72, 1.02), px = cx + q.x * rx * dep, py = cy + q.y * ry * dep, pz = cz + q.z * rz * dep;
      z.set(q.x + R.range(-0.55, 0.55), q.y + R.range(-0.35, 0.65), q.z + R.range(-0.55, 0.55)).normalize(); x.set(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).cross(z).normalize(); y.crossVectors(z, x);
      const sz = size * R.range(0.78, 1.22) * 0.5, base = this.p.length / 3; const nx = lerp(q.x, (px - ctr[0]) / ctr[3], 0.55), ny = lerp(q.y, (py - ctr[1]) / ctr[3], 0.5) + 0.18, nz = lerp(q.z, (pz - ctr[2]) / ctr[3], 0.55), l = Math.hypot(nx, ny, nz) || 1;
      const nf = clamp((noise2(px * 0.62 + pz * 0.41 + 31, py * 0.7 - pz * 0.33 + 12) - 0.28) * 1.9), ci = nf * (colors.length - 1), c0 = Math.min(colors.length - 2, Math.floor(ci)); cc.set(colors[Math.max(0, c0)]).lerp(this.col.set(colors[Math.min(colors.length - 1, c0 + 1)]), ci - c0); const rv = R.range(0.955, 1.045);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const vx = px + (x.x * a + y.x * b) * sz, vy = py + (x.y * a + y.y * b) * sz, vz = pz + (x.z * a + y.z * b) * sz; const hf = clamp((vy - ctr[1]) / ctr[3] * 0.5 + 0.5), out = clamp(Math.hypot(vx - ctr[0], (vy - ctr[1]) * 0.9, vz - ctr[2]) / ctr[3]), v = (0.5 + 0.56 * hf) * (0.62 + 0.44 * out) * rv; this.p.push(vx, vy, vz); this.n.push(nx / l, ny / l, nz / l); this.u.push(ou + (a * 0.5 + 0.5) * 0.496 + 0.002, ov + (b * 0.5 + 0.5) * 0.496 + 0.002); this.c.push(cc.r * v, cc.g * v, cc.b * v, amp * (0.25 + py * 0.05)); }
      this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }
  // meyve: küçük küre
  dot(x, y, z, rad, color) { const b = this.p.length / 3; this.col.set(color); const { r, g, b: bl } = this.col; const V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const v of V) { this.p.push(x + v[0] * rad, y + v[1] * rad, z + v[2] * rad); this.n.push(...v); this.u.push(-1, -1); this.c.push(r, g, bl, 0.4); } for (const f of [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]) this.i.push(b + f[0], b + f[1], b + f[2]); return this; }
  build() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}

const SPECIES = {
  // her tür: f(q) -> TreeGeo; q ayrıntı 1 (yakın) / 0 (uzak)
  mese: { r: 0.35, f: q => { const t = new TreeGeo(11), R = t.r; t.limb([[0, -0.4, 0], [0.12, 1.3, 0.05], [-0.05, 2.7, 0.1], [0.1, 4.4, 0]], 0.34, 0.16, '#6b5644', q ? 7 : 4); if (q) { t.limb([[0, 2.5, 0.1], [1, 3.6, 0.5], [1.7, 4.3, 0.7]], 0.14, 0.06, '#6b5644', 4); t.limb([[0, 2.7, 0.1], [-1, 3.8, -0.4], [-1.8, 4.6, -0.5]], 0.14, 0.06, '#6b5644', 4); } const C = ['#7fa04a', '#6b9142', '#93ad55', '#5d8440'], c = [0, 4.9, 0, 3.5]; const P = [[0, 5.9, 0, 2.1], [1.7, 4.8, 0.5, 1.7], [-1.6, 5, -0.3, 1.8], [0.3, 4.7, -1.7, 1.7], [-0.3, 4.6, 1.7, 1.6], [0.9, 6.3, -0.8, 1.4], [-0.9, 6.4, 0.7, 1.3]]; for (const [x, y, z, r] of P) t.puff(x, y, z, r, r * 0.82, r, q ? 27 : 7, q ? 1.22 : 2.4, 'yaprak', C, c); return t; } },
  cinar: { r: 0.62, f: q => { const t = new TreeGeo(12); t.limb([[0, -0.5, 0], [0.15, 2, 0.1], [-0.1, 4, 0], [0.1, 6.5, 0.1]], 0.62, 0.3, '#a59a86', q ? 9 : 5); for (const [x, z, y] of [[2.6, 0.8, 6.6], [-2.4, 1.4, 6.9], [0.4, -2.8, 6.8], [-0.8, 2.8, 7.4]]) t.limb([[0, 3.7, 0], [x * 0.5, 5.2, z * 0.5], [x, y, z]], 0.26, 0.1, '#a59a86', q ? 5 : 3); const C = ['#8db25a', '#7aa34d', '#a2bf66', '#6c9546'], c = [0, 8, 0, 5.6]; for (const [x, y, z, r] of [[0, 10, 0, 2.7], [2.9, 8.2, 0.9, 2.5], [-2.8, 8.4, 1.2, 2.5], [0.4, 8, -3.1, 2.5], [-0.9, 8.1, 3.2, 2.4], [2.1, 9.7, -1.7, 2.1], [-2, 9.8, -1.5, 2.1], [1.6, 9.5, 2.2, 2]]) t.puff(x, y, z, r, r * 0.74, r, q ? 40 : 9, q ? 1.4 : 3.1, 'yaprak', C, c); return t; } },
  zeytin: { r: 0.32, f: q => { const t = new TreeGeo(13); t.limb([[0, -0.3, 0], [0.22, 0.7, 0.1], [-0.12, 1.5, 0.12], [0.3, 2.3, -0.1]], 0.36, 0.13, '#7d6f5d', q ? 7 : 4); if (q) t.limb([[0, 1.1, 0.1], [-0.7, 1.9, 0.3], [-1.1, 2.5, 0.4]], 0.16, 0.06, '#7d6f5d', 5); const C = ['#9caf86', '#8a9f75', '#aebd98', '#7c9369'], c = [0, 2.9, 0, 2.3]; for (const [x, y, z, r] of [[0.4, 3.4, -0.1, 1.3], [-1, 3, 0.4, 1.15], [1.2, 2.8, 0.5, 1], [0.1, 2.8, -1.1, 1.05], [-0.3, 3, 1.1, 0.95]]) t.puff(x, y, z, r, r * 0.76, r, q ? 26 : 6, q ? 0.95 : 1.8, 'zeytin', C, c); return t; } },
  servi: { r: 0.24, f: q => { const t = new TreeGeo(14); t.limb([[0, -0.4, 0], [0, 1.4, 0]], 0.2, 0.15, '#6a5442', 5); const C = ['#46683f', '#3c5c39', '#547647'], c = [0, 5.2, 0, 4.6]; t.puff(0, 4.4, 0, 1, 3.7, 1, q ? 74 : 16, q ? 1.02 : 1.9, 'igne', C, [0, 5, 0, 5.2], 0.5); t.puff(0, 7.1, 0, 0.62, 2.6, 0.62, q ? 40 : 9, q ? 0.86 : 1.5, 'igne', C, [0, 5, 0, 5.2], 0.7); t.puff(0, 9.1, 0, 0.26, 1, 0.26, q ? 16 : 4, q ? 0.62 : 1, 'igne', C, [0, 5, 0, 5.2], 0.7); return t; } },
  cam: { r: 0.3, f: q => { const t = new TreeGeo(15); t.limb([[0, -0.4, 0], [0.3, 2.4, 0.1], [0.05, 5, 0.2], [0.35, 7.6, 0]], 0.3, 0.16, '#8f6248', q ? 7 : 4); for (const [x, z] of [[2, 0.5], [-1.7, 0.9], [0.4, -1.9], [-0.3, 2]]) t.limb([[0.2, 6, 0.1], [x * 0.5, 7, z * 0.5], [x, 7.9, z]], 0.12, 0.05, '#8f6248', q ? 4 : 3); const C = ['#5f8443', '#54793e', '#719650'], c = [0.2, 7.2, 0, 4]; for (const [x, y, z, r] of [[0.2, 9, 0, 1.9], [2.1, 8.4, 0.5, 1.6], [-1.8, 8.4, 0.9, 1.6], [0.5, 8.3, -2, 1.6], [-0.3, 8.4, 2, 1.5]]) t.puff(x, y, z, r, r * 0.46, r, q ? 27 : 7, q ? 1.12 : 2.2, 'igne', C, c); return t; } },
  erguvan: { r: 0.2, f: q => { const t = new TreeGeo(16); const br = '#5e4a45'; t.limb([[0, -0.3, 0], [0.15, 1, 0.05], [-0.1, 2, 0.1]], 0.2, 0.13, br, q ? 6 : 4); for (const [x, z, y] of [[1.4, 0.3, 3.6], [-1.3, 0.7, 3.8], [0.3, -1.3, 3.7], [-0.2, 1.2, 4]]) t.limb([[0, 1.7, 0.1], [x * 0.55, 2.8, z * 0.55], [x, y, z]], 0.1, 0.04, br, q ? 4 : 3); const C = ['#c83f86', '#d65a9b', '#b5307a', '#e27db2', '#c84a93'], c = [0, 3.8, 0, 2.7]; for (const [x, y, z, r] of [[0, 4.8, 0, 1.35], [1.4, 3.9, 0.3, 1.15], [-1.3, 4.1, 0.7, 1.2], [0.3, 3.9, -1.3, 1.15], [-0.2, 4, 1.4, 1.1]]) t.puff(x, y, z, r, r * 0.8, r, q ? 30 : 7, q ? 0.92 : 1.8, 'cicek', C, c); return t; } },
  badem: { r: 0.18, f: q => { const t = new TreeGeo(17); const br = '#6b5850'; t.limb([[0, -0.3, 0], [-0.1, 0.9, 0.05], [0.1, 1.8, 0]], 0.18, 0.12, br, q ? 6 : 4); for (const [x, z, y] of [[1.1, 0.4, 3], [-1.1, 0.5, 3.1], [0.2, -1.1, 3.1]]) t.limb([[0, 1.5, 0], [x * 0.5, 2.3, z * 0.5], [x, y, z]], 0.09, 0.04, br, q ? 4 : 3); const C = ['#f3dfe2', '#f7ebea', '#ecc6cf', '#f1d3d8'], c = [0, 3.2, 0, 2.2]; for (const [x, y, z, r] of [[0, 3.9, 0, 1.15], [1.1, 3.2, 0.4, 1], [-1.1, 3.3, 0.5, 1], [0.2, 3.2, -1.1, 1]]) t.puff(x, y, z, r, r * 0.8, r, q ? 27 : 7, q ? 0.82 : 1.6, 'cicek', C, c); return t; } },
  portakal: { r: 0.18, f: q => { const t = new TreeGeo(18); t.limb([[0, -0.3, 0], [0.05, 0.9, 0], [0, 1.7, 0]], 0.17, 0.12, '#6f5a47', q ? 6 : 4); const C = ['#4f8a3d', '#437a37', '#639a48'], c = [0, 2.7, 0, 1.7]; for (const [x, y, z, r] of [[0, 3.1, 0, 1.15], [0.8, 2.5, 0.2, 0.9], [-0.7, 2.5, 0.4, 0.9], [0.1, 2.5, -0.8, 0.9]]) t.puff(x, y, z, r, r * 0.88, r, q ? 24 : 6, q ? 0.8 : 1.5, 'yaprak', C, c); const R = t.r, n = q ? 16 : 5; for (let k = 0; k < n; k++) { const a = R() * TAU, h = R.range(-0.5, 0.8), s = Math.sqrt(1 - h * h); t.dot(Math.cos(a) * s * 1.42, 2.7 + h * 1.15, Math.sin(a) * s * 1.42, q ? 0.115 : 0.16, '#f08a24'); } return t; } },
  sogut: { r: 0.3, f: q => { const t = new TreeGeo(19); t.limb([[0, -0.4, 0], [0.2, 1.6, 0], [0, 3.6, 0.1]], 0.32, 0.2, '#7b6a55', q ? 7 : 4); const C = ['#a5bd62', '#93ae55', '#b5c977'], c = [0, 4, 0, 3]; for (const [x, y, z, r, ry] of [[0, 5, 0, 1.9, 1.3], [1.7, 3.7, 0.4, 0.95, 1.9], [-1.6, 3.8, 0.6, 0.95, 1.9], [0.3, 3.7, -1.7, 0.95, 1.9], [-0.4, 3.6, 1.7, 0.95, 1.9], [1.2, 3.8, 1.3, 0.85, 1.8], [-1.2, 3.8, -1.1, 0.85, 1.8]]) t.puff(x, y, z, r, ry, r, q ? 25 : 6, q ? 1.05 : 2.1, 'zeytin', C, c, 1.8); return t; } },
  cali: { r: 0, f: q => { const t = new TreeGeo(20); const C = ['#6f9447', '#83a453', '#5b8240'], c = [0, 0.35, 0, 1]; for (const [x, y, z, r] of [[0, 0.5, 0, 0.62], [0.55, 0.36, 0.2, 0.46], [-0.45, 0.38, 0.35, 0.46]]) t.puff(x, y, z, r, r * 0.85, r, q ? 12 : 4, q ? 0.62 : 1.1, 'yaprak', C, c, 0.4); return t; } },
  zakkum: { r: 0, f: q => { const t = new TreeGeo(21); const c = [0, 0.8, 0, 1.4]; for (const [x, y, z, r] of [[0, 1, 0, 0.8], [0.6, 0.7, 0.3, 0.6], [-0.6, 0.75, 0.2, 0.6]]) { t.puff(x, y, z, r, r, r, q ? 11 : 4, q ? 0.8 : 1.3, 'zeytin', ['#5f8a4c', '#6f9a55'], c, 0.6); t.puff(x, y + 0.18, z, r * 1.04, r, r * 1.04, q ? 8 : 3, q ? 0.5 : 0.95, 'cicek', ['#ec86ac', '#f5b5cb', '#dd5f90'], c, 0.6); } return t; } },
  begonvil: { r: 0, f: q => { const t = new TreeGeo(22); const c = [0, 1.2, 0, 1.8]; for (const [x, y, z, r, ry] of [[0, 1.9, 0, 0.7, 0.6], [0.6, 1.3, 0, 0.5, 0.8], [-0.6, 1.1, 0, 0.5, 0.9], [0.1, 0.7, 0, 0.45, 0.7]]) t.puff(x, y, z, r, ry, 0.28, q ? 13 : 5, q ? 0.62 : 1.05, 'cicek', ['#c42a7e', '#d9489a', '#a81f70', '#7fa04a'], c, 0.4); return t; } },
  lavanta: { r: 0, f: q => { const t = new TreeGeo(23); const c = [0, 0.1, 0, 0.7]; t.puff(0, 0.2, 0, 0.42, 0.26, 0.42, q ? 9 : 4, 0.55, 'igne', ['#8a9c7c', '#7e9470'], c, 0.3); t.puff(0, 0.44, 0, 0.42, 0.2, 0.42, q ? 11 : 4, q ? 0.36 : 0.6, 'igne', ['#8a6fc0', '#9d84d2', '#7659ad'], c, 0.5); return t; } },
  saz: { r: 0, f: q => { const t = new TreeGeo(24), R = t.r; const c = [0, 0.4, 0, 1.2]; for (let k = 0; k < (q ? 12 : 5); k++) { const a = R() * TAU, l = R.range(0.2, 0.75), h = R.range(1, 1.9); t.limb([[Math.cos(a) * l * 0.5, -0.1, Math.sin(a) * l * 0.5], [Math.cos(a) * l * 0.8, h * 0.6, Math.sin(a) * l * 0.8], [Math.cos(a) * l * 1.35, h, Math.sin(a) * l * 1.35]], 0.03, 0.008, k % 3 ? '#8fa95a' : '#b5b36c', 3); } return t; } },
};

export const TREE_GLSL = {
  vdecl: /* glsl */`uniform sampler2D uDetail_; `,
  sway: /* glsl */`#include <begin_vertex>
  { float am = color.a;
    #ifdef USE_INSTANCING
      vec3 o = instanceMatrix[3].xyz;
    #else
      vec3 o = vec3(0.);
    #endif
    float gst = .55 + .45 * sin(uTime * .37 + dot(o.xz, vec2(.013, .017))); float ph = uTime * 1.25 + dot(o.xz, vec2(.21, .17));
    transformed.x += (sin(ph) * .16 + sin(ph * 2.7 + position.y) * .05) * am * gst; transformed.z += cos(ph * .83) * .11 * am * gst;
    if (uv.x > -.5) transformed += sin(uTime * vec3(3.1, 2.7, 3.7) + position.yzx * 5.) * .022 * am * gst; }`,
};

export class Foliage {
  constructor(scene, quality) {
    this.scene = scene; this.q = quality; this.items = new Map(); this.trunks = []; this.lods = [];
    const map = this.map = leafAtlas();
    const FR = /* glsl */`{ if (vUv2.x < -.5) { diffuseColor.a = 1.; } else { vec4 s = texture2D(uLeaf, vUv2); vec2 dx = dFdx(vUv2 * 1024.), dy = dFdy(vUv2 * 1024.); float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); s.a *= 1. + lod * .32; if (s.a < .46) discard; diffuseColor.rgb *= s.rgb * 1.06; diffuseColor.a = 1.; } }`;
    this.mat = lambert({ side: T.DoubleSide, vertexColors: true }, {
      uniforms: { uLeaf: { value: map } }, defines: { WRAP: '.42', TRANSL: '.55', USE_COLOR_ALPHA: '' },
      vdecl: 'varying vec2 vUv2;', fdecl: 'varying vec2 vUv2; uniform sampler2D uLeaf;',
      vert: { begin_vertex: TREE_GLSL.sway + '\n vUv2 = uv;' },
      frag: { map_fragment: '', color_fragment: 'diffuseColor.rgb *= vColor.rgb;' + FR, normal_fragment_begin: 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' },
    });
    this.depth = patch(new T.MeshDepthMaterial({ side: T.DoubleSide }), {
      uniforms: { uLeaf: { value: map } }, vdecl: 'attribute vec4 color; varying vec2 vUv2;', fdecl: 'varying vec2 vUv2; uniform sampler2D uLeaf;',
      vert: { begin_vertex: TREE_GLSL.sway + '\n vUv2 = uv;' }, frag: { map_fragment: 'if (vUv2.x > -.5 && texture2D(uLeaf, vUv2).a < .4) discard;' },
    });
  }
  add(kind, x, z, s = 1, rot = Math.random() * TAU, tint, y) {
    if (!this.items.has(kind)) this.items.set(kind, []);
    y = y ?? I.heightAt(x, z) - 0.08; this.items.get(kind).push({ x, y, z, s, rot, tint });
    const R = SPECIES[kind].r; if (R) this.trunks.push([x, z, R * s + 0.08, y]);
    return this;
  }
  geo(kind, q) { const k = kind + q; this.cache ??= {}; return this.cache[k] ??= SPECIES[kind].f(q).build(); }
  single(kind) { const g = this.geo(kind, 1); const m = new T.Mesh(g, this.mat); m.customDepthMaterial = this.depth; m.castShadow = true; m.receiveShadow = true; return m; }
  finalize() {
    const CELL = 112, m4 = new T.Matrix4(), q4 = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), sc = new T.Vector3(), col = new T.Color(), r = rng(99);
    for (const [kind, list] of this.items) {
      const cells = new Map(); for (const it of list) { const k = Math.floor((it.x + 512) / CELL) + ',' + Math.floor((it.z + 512) / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(it); }
      const small = SPECIES[kind].r === 0, g1 = this.geo(kind, 1), g0 = this.geo(kind, 0);
      for (const arr of cells.values()) {
        const pair = [g1, g0].map((g, lod) => {
          const im = new T.InstancedMesh(g, this.mat, arr.length); im.customDepthMaterial = this.depth;
          arr.forEach((it, i) => { q4.setFromAxisAngle(up, it.rot); m4.compose(p.set(it.x, it.y, it.z), q4, sc.set(it.s, it.s * (it.sy ?? 1), it.s)); im.setMatrixAt(i, m4); const v = it.tint ? col.set(it.tint) : col.setRGB(1, 1, 1).multiplyScalar(0.92 + 0.16 * noise2(it.x * 0.7, it.z * 0.7)); im.setColorAt(i, v); });
          im.castShadow = !(lod && small) && this.q.treeShadow !== 0; im.receiveShadow = !lod; im.computeBoundingSphere(); this.scene.add(im); return im;
        });
        const c = pair[0].boundingSphere.center; this.lods.push({ c, r: pair[0].boundingSphere.radius, a: pair[0], b: pair[1], small });
      }
    }
    this.items = null;
  }
  update(cam) {
    const near = this.q.lod;
    for (const L of this.lods) { const d = Math.sqrt(dist2(cam.x, cam.z, L.c.x, L.c.z)) - L.r * 0.8; const hi = d < (L.small ? near * 0.55 : near); L.a.visible = hi; L.b.visible = !hi && (!L.small || d < near * 2.4); }
  }
}

// ---------- ot ve çiçek: kamera çevresinde dönen sabit örnek kümesi ----------
export const GRASS_COLOR = /* glsl */`
vec3 SG(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
vec3 grassColor(vec2 xz, float forest){ vec4 a = textureLod(uDetail, xz * .011, 0.), b = textureLod(uDetail, xz * .057 + .3, 0.);
  vec3 lush = mix(SG(96., 134., 66.), SG(146., 166., 88.), a.g * 1.5 - .25); vec3 g = mix(lush, SG(196., 182., 116.), smoothstep(.52, .78, b.g * .6 + a.r * .5) * .55);
  g = mix(g, SG(74., 118., 54.), smoothstep(.3, .9, forest) * .75); return g * (1. + (b.r - .5) * .22); }`;
const FIELD_V = /* glsl */`
attribute vec4 seed; uniform sampler2D uHeight, uMask, uDetail; uniform float uField; varying float vTip; varying vec3 vCol;
${GRASS_COLOR}
float ground(vec2 xz){ return textureLod(uHeight, ((xz / 1024. + .5) * 512. + .5) / 513., 0.).r; }
vec3 gPos; vec3 gNor;`;

export function meadow(scene, quality) {
  const group = new T.Group(); scene.add(group);
  const field = { value: quality.grassField };
  const instanced = (geo, n, seedN) => { const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const r = rng(seedN), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = r(); g.setAttribute('seed', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g; };
  const mesh = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; group.add(o); return o; };
  // ot tutamı
  {
    const p = [], n = [], t = [], ix = [], r = rng(3), B = quality.blades;
    for (let b = 0; b < B; b++) { const a = r() * TAU, rr = Math.sqrt(r()) * 0.34, x = Math.cos(a) * rr, z = Math.sin(a) * rr, f = r() * TAU, w = r.range(0.022, 0.036), h = r.range(0.62, 1.12), ln = r.range(0.1, 0.34), cx = Math.cos(f), cz = Math.sin(f), o = p.length / 3;
      for (const [k, s] of [[0, 1], [0.45, 0.82], [1, 0]]) { const bx = -cz * ln * k * k, bz = cx * ln * k * k; if (s) for (const e of [-1, 1]) { p.push(x + cx * w * s * e + bx, h * k, z + cz * w * s * e + bz); n.push(-cz * 0.35, 1, cx * 0.35); t.push(k); } else { p.push(x + bx, h, z + bz); n.push(-cz * 0.35, 1, cx * 0.35); t.push(1); } }
      ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); geo.setAttribute('tip', new T.Float32BufferAttribute(t, 1)); geo.setIndex(ix);
    const mat = lambert({ side: T.DoubleSide }, {
      uniforms: { uField: field }, defines: { WRAP: '.5', TRANSL: '.35' }, vdecl: 'attribute float tip;' + FIELD_V,
      vert: {
        beginnormal_vertex: /* glsl */`
          vec2 c0 = cameraPosition.xz - vec2(viewMatrix[0][2], viewMatrix[2][2]) * uField * .3 - uField * .5; vec2 bs = c0 + mod(seed.xy * uField - c0, uField); vec4 mk = textureLod(uMask, bs / 1024. + .5, 0.);
          vec2 cd = (bs - c0) / uField * 2. - 1.; float ed = 1. - smoothstep(.72, 1., max(abs(cd.x), abs(cd.y))); float gy = ground(bs);
          float tall = .62 + .75 * textureLod(uDetail, bs * .021, 0.).g; float keep = step(seed.z * .8 + .12, mk.b) * ed; float ht = keep * tall * (.42 + .32 * seed.w) * (1. - mk.a * .3); float rr = seed.w * 6.2832; mat2 rm = mat2(cos(rr), -sin(rr), sin(rr), cos(rr));
          vec3 lp = position; lp.xz = rm * lp.xz * (.8 + .5 * seed.z) * step(.001, ht); lp.y *= ht; float gust = texture2D(uDetail, bs * .012 - uTime * uWind.xz * .022).g; vec2 wd = uWind.xz * (gust * gust * 1.5 + .06 * sin(uTime * 3.4 + bs.x * 1.7 + seed.w * 9.)); vec2 aw = bs + lp.xz - uPlayer.xz; float pr = exp(-dot(aw, aw) * 2.2) * step(abs(gy - uPlayer.y), 1.2);
          float tt = tip * tip; lp.xz += (wd * .42 * ht + normalize(aw + 1e-4) * pr * .34) * tt; lp.y *= 1. - pr * .5 * tt; gPos = vec3(bs.x + lp.x, gy - .03 + lp.y, bs.y + lp.z);
          float e = 2.; vec3 tn = normalize(vec3(ground(bs - vec2(e, 0.)) - ground(bs + vec2(e, 0.)), 2. * e, ground(bs - vec2(0., e)) - ground(bs + vec2(0., e)))); vec3 bn = normal; bn.xz = rm * bn.xz; vec3 objectNormal = normalize(tn * 1.7 + bn * .5);
          vTip = tip; vCol = grassColor(bs, mk.a) * (.66 + .62 * tip) * (.93 + .16 * seed.w) + SG(168., 176., 92.) * tip * tip * .16 * (.5 + gust);`,
        begin_vertex: 'vec3 transformed = gPos;',
      },
      fdecl: 'varying float vTip; varying vec3 vCol;', frag: { color_fragment: 'diffuseColor.rgb = vCol;', normal_fragment_begin: 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' },
    });
    mesh(instanced(geo, quality.grass, 5), mat);
  }
  // gelincik, papatya, hardal, mor çiçek
  if (quality.flowers) {
    const p = [], n = [], t = [], ix = []; const push = (x, y, z, nx, ny, nz, k) => { p.push(x, y, z); n.push(nx, ny, nz); t.push(k); };
    push(-0.012, 0, 0, 0, 1, 0, 0); push(0.012, 0, 0, 0, 1, 0, 0); push(0.03, 1, 0.02, 0, 1, 0, 0); ix.push(0, 1, 2);
    const cx = 0.03, cz = 0.02; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, b = (k + 0.92) / 5 * TAU, o = p.length / 3; push(cx, 1, cz, 0, 1, 0, 0.55); push(cx + Math.cos(a) * 0.12, 1.05, cz + Math.sin(a) * 0.12, Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4, 1); push(cx + Math.cos((a + b) / 2) * 0.155, 1.07, cz + Math.sin((a + b) / 2) * 0.155, Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4, 1); push(cx + Math.cos(b) * 0.12, 1.05, cz + Math.sin(b) * 0.12, Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); geo.setAttribute('tip', new T.Float32BufferAttribute(t, 1)); geo.setIndex(ix);
    const mat = lambert({ side: T.DoubleSide }, {
      uniforms: { uField: field }, defines: { WRAP: '.6', TRANSL: '.6' }, vdecl: 'attribute float tip;' + FIELD_V,
      vert: {
        beginnormal_vertex: /* glsl */`
          vec2 c0 = cameraPosition.xz - vec2(viewMatrix[0][2], viewMatrix[2][2]) * uField * .3 - uField * .5; vec2 bs = c0 + mod(seed.xy * uField - c0, uField); vec4 mk = textureLod(uMask, bs / 1024. + .5, 0.); vec2 cd = (bs - c0) / uField * 2. - 1.; float ed = 1. - smoothstep(.76, 1., max(abs(cd.x), abs(cd.y)));
          float k1 = textureLod(uDetail, bs * .017 + .6, 0.).g, k2 = textureLod(uDetail, bs * .029 + .1, 0.).g; float dn = smoothstep(.5, .72, k1) + smoothstep(.55, .75, k2) * .8 + .06; float ht = step(.55, mk.b) * step(seed.z, dn) * ed * (.3 + .28 * seed.w) * (1. - step(.7, mk.a));
          vec3 lp = position; lp.y *= ht; float hs = step(.001, ht) * (.75 + .6 * seed.z); lp.xz *= hs; float gust = texture2D(uDetail, bs * .012 - uTime * uWind.xz * .022).g; vec2 aw = bs - uPlayer.xz; float pr = exp(-dot(aw, aw) * 2.); lp.xz += (uWind.xz * (gust * gust * .34 + .02 * sin(uTime * 3. + seed.w * 20.)) + normalize(aw + 1e-4) * pr * .2) * position.y; gPos = vec3(bs.x + lp.x, ground(bs) + lp.y, bs.y + lp.z);
          vec3 objectNormal = normalize(vec3(normal.x, 1.4, normal.z)); vTip = tip; vec3 red = SG(222., 44., 30.), white = SG(250., 248., 240.), yel = SG(244., 200., 52.), pur = SG(150., 98., 190.); float w = fract(seed.w * 7.3); vec3 cc = k1 > .6 ? (w < .8 ? red : white) : (w < .4 ? white : (w < .72 ? yel : pur)); vec3 ctr = k1 > .6 && w < .8 ? SG(40., 20., 24.) : SG(236., 186., 50.); vCol = tip < .3 ? SG(108., 146., 64.) : (tip < .8 ? ctr : cc);`,
        begin_vertex: 'vec3 transformed = gPos;',
      },
      fdecl: 'varying float vTip; varying vec3 vCol;', frag: { color_fragment: 'diffuseColor.rgb = vCol;', normal_fragment_begin: 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;' },
    });
    mesh(instanced(geo, quality.flowers, 6), mat);
  }
  return group;
}

// Ormanı ve serpme ağaçları yerleştirir
export function plant(F, quality, blocked) {
  const r = rng(4242), step = 5.4 / Math.sqrt(quality.trees); let n = 0;
  const free = (x, z, pad) => { for (const id of I.IDS) { const p = I.PLACES[id]; if (dist2(x, z, p.x, p.z) < (p.r + pad) ** 2) return false; } return !blocked || !blocked(x, z, pad); };
  for (let z = -350; z < 330; z += step) for (let x = -345; x < 345; x += step) {
    const px = x + r.range(-0.5, 0.5) * step, pz = z + r.range(-0.5, 0.5) * step, f = I.maskAt(px, pz, 3), h = I.heightAt(px, pz); if (h < 2.6) continue;
    const g = I.maskAt(px, pz, 2), path = I.maskAt(px, pz, 0); if (path > 0.05 || I.slopeAt(px, pz) > 0.33) continue;
    const v = r(), wild = px < -60 && pz < 60 || pz < -150;
    if (f > 0.45 && v < f * 0.62 && free(px, pz, 5)) {
      const k = noise2(px * 0.02 + 7, pz * 0.02), kind = k > 0.62 ? 'cam' : k > 0.5 ? 'mese' : k > 0.42 ? (r() < 0.6 ? 'mese' : 'erguvan') : r() < 0.55 ? 'zeytin' : 'mese';
      F.add(kind, px, pz, r.range(0.82, 1.28)); n++;
    } else if (f > 0.08 && f < 0.7 && v < 0.1 && free(px, pz, 3)) F.add(r() < 0.6 ? 'cali' : r() < 0.5 ? 'lavanta' : 'zakkum', px, pz, r.range(0.8, 1.5));
    else if (g > 0.6 && v < 0.016 && free(px, pz, 5)) { F.add(r.pick(['erguvan', 'badem', 'zeytin', 'mese', 'erguvan', 'servi']), px, pz, r.range(0.8, 1.15)); n++; }
    else if (g > 0.4 && v > 0.985 && free(px, pz, 2)) F.add(r.pick(['cali', 'lavanta', 'lavanta']), px, pz, r.range(0.7, 1.3));
  }
  // dere kıyısı: söğüt ve saz
  for (let i = 8; i < I.STREAMPTS.length - 6; i += 3) { const [x, , z] = I.STREAMPTS[i], [x2, , z2] = I.STREAMPTS[i + 2]; const l = Math.hypot(x2 - x, z2 - z) || 1, s = r.sign(), o = r.range(3.4, 4.6), px = x - (z2 - z) / l * o * s, pz = z + (x2 - x) / l * o * s; if (I.maskAt(px, pz, 0) > 0.04) continue; if (r() < 0.13 && free(px, pz, 2)) F.add('sogut', px + s * 1.5, pz, r.range(0.75, 1.05)); else if (r() < 0.75) F.add('saz', px, pz, r.range(0.6, 1.1)); }
  for (let i = 0; i < 26; i++) { const a = r() * TAU; if (Math.abs(a - 4.7) < 0) continue; const R = I.LAKE.r + r.range(0.4, 2.2); F.add('saz', I.LAKE.x + Math.cos(a) * R, I.LAKE.z + Math.sin(a) * R, r.range(0.7, 1.2)); }
  return n;
}
