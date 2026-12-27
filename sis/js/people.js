// İnsanlar. Bütün duruşlar tek bir veri dokusunda; her saç, giysi ve gövde türü tek çizim.
import * as T from '../vendor/three.min.js';
import { lambert, patch } from './gfx.js';
import { rng, TAU, clamp, lerp, damp, dampAngle, wrapAngle, noise2 } from './util.js';

const COLS = 12, MAX = 320;
// uzuvlar: 0 gövde 1 baş 2 sol üst kol 3 sol ön kol 4 sağ üst kol 5 sağ ön kol 6 sol uyluk 7 sol baldır 8 sağ uyluk 9 sağ baldır 10 etek
// renkler: 0 ten 1 üst 2 alt 3 vurgu 4 saç 5 kol(uzun/kısa) 6 sabit 7 baldır(paça/ten) 8 göz 9 ağız
let DET = 1;   // geometri ayrıntı çarpanı (uzak kişiler için düşer)
class Rig {
  constructor() { this.p = []; this.n = []; this.g = []; this.t = []; this.i = []; this.c = new T.Color(); }
  v(x, y, z, nx, ny, nz, limb, part, r, g, b) { const l = Math.hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.g.push(limb, part); this.t.push(r, g, b); return this.p.length / 3 - 1; }
  // elips kesitli boru: rows = [x,y,z,rx,rz,(gölge)]
  loft(rows, limb, part, o = {}) {
    const seg = Math.max(4, Math.round((o.seg || 10) * DET)); this.c.set(o.c || '#fff'); const { r, g, b } = this.c, base = this.p.length / 3, N = rows.length;
    rows.forEach((q, k) => { const a = rows[Math.max(0, k - 1)], d = rows[Math.min(N - 1, k + 1)], dy = d[1] - a[1], dr = (d[3] - a[3]), s = q[5] ?? 1; for (let i = 0; i <= seg; i++) { const w = i / seg * TAU, cs = Math.sin(w), sn = Math.cos(w); const up = Math.abs(dy) < 1e-5 ? (k ? 1 : -1) * 4 : -dr / dy * Math.sign(dy) * Math.sign(dy); this.v(q[0] + cs * q[3], q[1], q[2] + sn * q[4], cs / (q[3] + 0.02), up / (Math.max(q[3], q[4]) + 0.02) * 1, sn / (q[4] + 0.02), limb, part, r * s, g * s, b * s); } });
    const W = seg + 1, flip = rows[N - 1][1] < rows[0][1]; for (let k = 0; k < N - 1; k++) for (let i = 0; i < seg; i++) { const a = base + k * W + i, d = a + W; if (flip) this.i.push(a, d, a + 1, a + 1, d, d + 1); else this.i.push(a, a + 1, d, a + 1, d + 1, d); }
    return this;
  }
  ball(x, y, z, rx, ry, rz, limb, part, o = {}) {
    if (DET < 1 && Math.max(rx, ry, rz) < 0.03 && part !== 8) return this; const seg = Math.max(5, Math.round((o.seg || 10) * DET)), ring = Math.max(3, Math.round((o.ring || 7) * DET)); this.c.set(o.c || '#fff'); const { r, g, b } = this.c, base = this.p.length / 3, [lo, hi] = o.cut || [0, 1];
    for (let k = 0; k <= ring; k++) { const a = -Math.PI / 2 + lerp(lo, hi, k / ring) * Math.PI, y1 = Math.sin(a), q = Math.cos(a); for (let i = 0; i <= seg; i++) { const w = i / seg * TAU, cs = Math.sin(w) * q, sn = Math.cos(w) * q; const f = o.f ? o.f(cs, y1, sn) : 1; const s = o.shade ? o.shade(cs, y1, sn) : 1; this.v(x + cs * rx * f, y + y1 * ry * f, z + sn * rz * f, cs / rx, y1 / ry, sn / rz, limb, part, r * s, g * s, b * s); } }
    const W = seg + 1; for (let k = 0; k < ring; k++) for (let i = 0; i < seg; i++) { const a = base + k * W + i, d = a + W; this.i.push(a, a + 1, d, a + 1, d + 1, d); }
    return this;
  }
  build() { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('rig', new T.Float32BufferAttribute(this.g, 2)); g.setAttribute('tint', new T.Float32BufferAttribute(this.t, 3)); g.setIndex(this.i); return g; }
}
const HY = 1.615;   // baş merkezi
const G = {
  govde: () => {
    const b = new Rig(); // gövde
    b.loft([[0, 0.80, 0, 0.10, 0.075, 0.7], [0, 0.835, 0, 0.158, 0.118, 0.8], [0, 0.92, 0, 0.163, 0.122, 0.92], [0, 0.97, 0, 0.157, 0.116, 1]], 0, 2);
    b.loft([[0, 0.945, 0, 0.168, 0.126, 0.72], [0, 0.985, 0, 0.163, 0.121, 0.88], [0, 1.09, 0, 0.158, 0.113, 0.96], [0, 1.22, 0.006, 0.178, 0.122, 1], [0, 1.33, 0.003, 0.188, 0.113, 1], [0, 1.395, 0, 0.15, 0.09, 1], [0, 1.43, 0, 0.082, 0.07, 0.94], [0, 1.44, 0, 0.062, 0.058, 0.8]], 0, 1, { seg: 14 });
    b.loft([[0, 1.41, 0, 0.055, 0.052, 0.86], [0, 1.50, 0.004, 0.05, 0.05, 0.9]], 0, 0);
    // baş: alt yarısı biraz dar
    b.ball(0, HY, 0.004, 0.145, 0.163, 0.15, 1, 0, { seg: 18, ring: 14, f: (x, y, z) => 1 - 0.13 * clamp(-y) * (1 - Math.abs(z) * 0.4) - 0.02 * clamp(-z), shade: (x, y, z) => 0.94 + 0.06 * y + 0.03 * z });
    for (const s of [-1, 1]) b.ball(s * 0.141, HY - 0.012, -0.004, 0.022, 0.036, 0.026, 1, 0, { seg: 6, ring: 5, c: '#f4e4dc' }); b.ball(0, HY - 0.028, 0.15, 0.0165, 0.021, 0.021, 1, 0, { seg: 7, ring: 5, c: '#f6e3da' });
    for (const s of [-1, 1]) { b.ball(s * 0.053, HY + 0.008, 0.1335, 0.0195, 0.029, 0.011, 1, 8, { seg: 10, ring: 8, c: '#1c1a20' }); b.ball(s * 0.053 + 0.006, HY + 0.018, 0.1435, 0.0062, 0.0075, 0.003, 1, 8, { seg: 6, ring: 4, c: '#ffffff' }); b.ball(s * 0.056, HY + 0.056, 0.1295, 0.026, 0.0058, 0.0065, 1, 4, { seg: 7, ring: 4, c: '#b8b0ac' }); b.ball(s * 0.082, HY - 0.04, 0.116, 0.022, 0.0135, 0.006, 1, 0, { seg: 8, ring: 4, c: '#ffc4b4' }); }
    // gülümseyen ağız
    { const base = b.p.length / 3, n = 8, c = new T.Color('#8a3038'); for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, x = t * 0.032, y = HY - 0.078 + t * t * 0.012, z = 0.139 - Math.abs(t) * 0.008; b.v(x, y + 0.0042, z, 0, 0, 1, 1, 9, c.r, c.g, c.b); b.v(x, y - 0.0042 + Math.abs(t) * 0.003, z + 0.001, 0, -1, 1, 1, 9, c.r, c.g, c.b); } for (let i = 0; i < n; i++) { const a = base + i * 2; b.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    for (const s of [-1, 1]) {
      const L = s > 0 ? 2 : 4; b.ball(s * 0.182, 1.335, 0, 0.064, 0.066, 0.066, L, 1, { seg: 9, ring: 7 }); b.loft([[s * 0.196, 1.345, 0, 0.058, 0.058, 1], [s * 0.214, 1.25, 0, 0.056, 0.056, 1], [s * 0.234, 1.10, 0, 0.048, 0.048, 0.95]], L, 1, { seg: 9 }); b.ball(s * 0.235, 1.095, 0, 0.047, 0.047, 0.047, L + 1, 5, { seg: 8, ring: 6 }); b.loft([[s * 0.235, 1.10, 0, 0.0465, 0.0465, 1], [s * 0.249, 0.98, 0, 0.043, 0.043, 1], [s * 0.258, 0.905, 0, 0.041, 0.041, 0.82]], L + 1, 5, { seg: 9 }); b.loft([[s * 0.257, 0.92, 0, 0.028, 0.03, 0.9], [s * 0.261, 0.865, 0.002, 0.029, 0.035, 1]], L + 1, 0, { seg: 8 }); b.ball(s * 0.262, 0.835, 0.004, 0.029, 0.052, 0.04, L + 1, 0, { seg: 8, ring: 6 }); b.ball(s * 0.243, 0.856, 0.034, 0.013, 0.028, 0.014, L + 1, 0, { seg: 6, ring: 4 });
      const J = s > 0 ? 6 : 8; b.loft([[s * 0.083, 0.90, 0, 0.09, 0.1, 0.9], [s * 0.088, 0.78, 0, 0.086, 0.092, 0.96], [s * 0.09, 0.60, 0, 0.071, 0.076, 1], [s * 0.09, 0.475, 0, 0.061, 0.066, 0.96]], J, 2, { seg: 10 }); b.ball(s * 0.09, 0.47, 0, 0.061, 0.06, 0.066, J + 1, 7, { seg: 9, ring: 6 }); b.loft([[s * 0.09, 0.475, 0, 0.061, 0.066, 0.96], [s * 0.09, 0.33, -0.006, 0.058, 0.063, 1], [s * 0.09, 0.14, -0.006, 0.056, 0.058, 0.9], [s * 0.09, 0.085, -0.004, 0.056, 0.06, 0.74]], J + 1, 7, { seg: 10 }); b.ball(s * 0.093, 0.042, 0.038, 0.049, 0.046, 0.108, J + 1, 6, { seg: 10, ring: 6, c: '#5a4032', f: (x, y) => (y < -0.4 ? 0.94 : 1) });
    }
    return b.build();
  },
  etek: () => { const b = new Rig(); b.loft([[0, 0.975, 0, 0.168, 0.126, 0.95], [0, 0.88, 0, 0.196, 0.16, 1], [0, 0.72, 0, 0.23, 0.2, 1], [0, 0.55, 0, 0.262, 0.238, 0.98], [0, 0.4, 0, 0.29, 0.27, 0.9], [0, 0.385, 0, 0.27, 0.25, 0.6]], 10, 2, { seg: 16 }); return b.build(); },
  uzunetek: () => { const b = new Rig(); b.loft([[0, 0.985, 0, 0.17, 0.128, 0.95], [0, 0.88, 0, 0.196, 0.16, 1], [0, 0.66, 0, 0.226, 0.2, 1], [0, 0.42, 0, 0.255, 0.232, 1], [0, 0.18, 0, 0.29, 0.27, 0.92], [0, 0.15, 0, 0.28, 0.26, 0.6]], 10, 2, { seg: 16 }); return b.build(); },
  ceket: () => { const b = new Rig(); b.loft([[0, 1.05, 0, 0.17, 0.126, 1], [0, 0.94, 0, 0.186, 0.144, 1], [0, 0.8, 0, 0.205, 0.17, 0.98], [0, 0.7, 0, 0.215, 0.184, 0.88], [0, 0.69, 0, 0.2, 0.17, 0.6]], 10, 1, { seg: 14 }); b.loft([[0, 1.10, 0.004, 0.0185, 0.121, 1], [0, 0.98, 0.004, 0.0185, 0.131, 1]], 0, 3, { seg: 6 }); return b.build(); },
  onluk: () => { const b = new Rig(); const c = new T.Color('#ffffff'); const P = [[-0.1, 1.3, 0.118], [0.1, 1.3, 0.118], [-0.15, 1.05, 0.118], [0.15, 1.05, 0.118], [-0.185, 0.9, 0.125], [0.185, 0.9, 0.125], [-0.19, 0.58, 0.17], [0.19, 0.58, 0.17]]; const n = 6; for (let k = 0; k < 4; k++) { const [l, y, z] = P[k * 2], r = P[k * 2 + 1][0]; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(l, r, t), zz = z * Math.sqrt(Math.max(0.12, 1 - Math.pow(x / 0.235, 2))) + 0.022; b.v(x, y, zz, x * 4, 0.1, 1, k < 2 ? 0 : 10, 3, c.r, c.g, c.b); } } for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, d = a + n + 1; b.i.push(a, d, a + 1, a + 1, d, d + 1); } return b.build(); },
  atki: () => { const b = new Rig(); b.loft([[0, 1.375, 0, 0.1, 0.092, 0.85], [0, 1.41, 0.004, 0.118, 0.11, 1], [0, 1.45, 0.006, 0.112, 0.106, 1], [0, 1.475, 0.004, 0.084, 0.084, 0.8]], 0, 3, { seg: 14 }); b.loft([[0.05, 1.4, 0.112, 0.032, 0.014, 1], [0.058, 1.28, 0.132, 0.034, 0.012, 1], [0.062, 1.14, 0.134, 0.036, 0.012, 0.92]], 0, 3, { seg: 8 }); return b.build(); },
  canta: () => { const b = new Rig(); b.ball(0, 1.16, -0.175, 0.13, 0.17, 0.075, 0, 3, { seg: 12, ring: 8, f: (x, y, z) => 1 / Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(y), 4) + Math.pow(Math.abs(z), 4), 0.25) * 0.86 }); for (const s of [-1, 1]) b.loft([[s * 0.1, 1.37, 0.02, 0.018, 0.108, 0.9], [s * 0.115, 1.2, 0.03, 0.018, 0.108, 0.9], [s * 0.12, 1.06, 0, 0.018, 0.12, 0.9]], 0, 3, { seg: 8 }); return b.build(); },
  gozluk: () => { const b = new Rig(); for (const s of [-1, 1]) { const n = 14, base = b.p.length / 3, c = new T.Color('#2a2a30'); for (let i = 0; i <= n; i++) { const a = i / n * TAU; for (const q of [0.031, 0.038]) b.v(s * 0.053 + Math.cos(a) * q, HY + 0.006 + Math.sin(a) * q * 0.95, 0.149, 0, 0, 1, 1, 6, c.r, c.g, c.b); } for (let i = 0; i < n; i++) { const a = base + i * 2; b.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } b.ball(s * 0.119, HY + 0.012, 0.072, 0.0035, 0.004, 0.078, 1, 6, { seg: 5, ring: 4, c: '#2a2a30', f: () => 1 }); } b.ball(0, HY + 0.012, 0.152, 0.016, 0.0035, 0.003, 1, 6, { seg: 5, ring: 3, c: '#2a2a30' }); return b.build(); },
  // saçlar
  kisa: () => { const b = new Rig(); b.ball(0, HY + 0.02, -0.012, 0.156, 0.166, 0.16, 1, 4, { seg: 16, ring: 9, cut: [0.44, 1], f: (x, y, z) => (z > 0.35 && y < 0.5 ? 0.93 - 0.12 * clamp((0.5 - y) * 2) : 1) + 0.02 * Math.sin(x * 19) * y, shade: (x, y) => 0.8 + 0.25 * y }); b.ball(0, HY - 0.03, -0.05, 0.143, 0.1, 0.112, 1, 4, { seg: 12, ring: 5, c: '#d9d9d9' }); return b.build(); },
  uzun: () => { const b = new Rig(); b.ball(0, HY + 0.02, -0.014, 0.159, 0.17, 0.163, 1, 4, { seg: 16, ring: 9, cut: [0.45, 1], f: (x, y, z) => (z > 0.35 && y < 0.45 ? 0.91 : 1), shade: (x, y) => 0.8 + 0.25 * y }); b.loft([[0, HY + 0.05, -0.05, 0.156, 0.12, 0.95], [0, HY - 0.08, -0.066, 0.158, 0.098, 0.9], [0, HY - 0.2, -0.078, 0.148, 0.078, 0.84], [0, HY - 0.31, -0.084, 0.118, 0.056, 0.76], [0, HY - 0.35, -0.084, 0.05, 0.03, 0.7]], 1, 4, { seg: 14 }); return b.build(); },
  kut: () => { const b = new Rig(); b.ball(0, HY + 0.018, -0.012, 0.162, 0.172, 0.165, 1, 4, { seg: 16, ring: 9, cut: [0.42, 1], f: (x, y, z) => (z > 0.4 && y < 0.4 ? 0.9 : 1), shade: (x, y) => 0.8 + 0.25 * y }); b.loft([[0, HY + 0.03, -0.03, 0.164, 0.138, 0.95], [0, HY - 0.05, -0.036, 0.172, 0.134, 0.92], [0, HY - 0.12, -0.036, 0.168, 0.124, 0.84], [0, HY - 0.135, -0.036, 0.14, 0.1, 0.7]], 1, 4, { seg: 16 }); return b.build(); },
  topuz: () => { const b = new Rig(); b.ball(0, HY + 0.018, -0.012, 0.155, 0.166, 0.159, 1, 4, { seg: 16, ring: 9, cut: [0.4, 1], f: (x, y, z) => (z > 0.35 && y < 0.45 ? 0.9 : 1), shade: (x, y) => 0.8 + 0.25 * y }); b.ball(0, HY - 0.02, -0.055, 0.138, 0.1, 0.105, 1, 4, { seg: 12, ring: 6, c: '#d5d5d5' }); b.ball(0, HY + 0.13, -0.135, 0.07, 0.066, 0.07, 1, 4, { seg: 10, ring: 7, f: (x, y, z) => 1 + 0.05 * Math.sin(x * 9 + z * 7) }); return b.build(); },
  kivircik: () => { const b = new Rig(), r = rng(5); b.ball(0, HY + 0.035, -0.025, 0.172, 0.175, 0.17, 1, 4, { seg: 14, ring: 8, cut: [0.4, 1], f: (x, y, z) => (z > 0.4 && y < 0.35 ? 0.86 : 1), c: '#c9c9c9' }); for (let i = 0; i < 34; i++) { const a = r() * TAU, y = r.range(-0.35, 1), q = Math.sqrt(1 - y * y); if (Math.sin(a) * q > 0.45 && y < 0.42) continue; b.ball(Math.cos(a) * q * 0.165, HY + 0.035 + y * 0.17, -0.025 + Math.sin(a) * q * 0.163, 0.047, 0.047, 0.047, 1, 4, { seg: 6, ring: 5, c: r() < 0.5 ? '#ffffff' : '#d8d8d8' }); } return b.build(); },
  atkuyruk: () => { const b = new Rig(); b.ball(0, HY + 0.018, -0.012, 0.155, 0.166, 0.159, 1, 4, { seg: 16, ring: 9, cut: [0.4, 1], f: (x, y, z) => (z > 0.35 && y < 0.45 ? 0.9 : 1), shade: (x, y) => 0.8 + 0.25 * y }); b.ball(0, HY - 0.02, -0.055, 0.138, 0.1, 0.105, 1, 4, { seg: 12, ring: 6, c: '#d5d5d5' }); b.loft([[0, HY + 0.09, -0.15, 0.036, 0.036], [0, HY + 0.05, -0.205, 0.05, 0.048], [0, HY - 0.06, -0.225, 0.052, 0.046], [0, HY - 0.18, -0.215, 0.036, 0.032, 0.85], [0, HY - 0.23, -0.21, 0.01, 0.01, 0.8]], 1, 4, { seg: 9 }); b.ball(0, HY + 0.085, -0.155, 0.042, 0.022, 0.042, 1, 3, { seg: 8, ring: 4 }); return b.build(); },
  sakal: () => { const b = new Rig(); b.ball(0, HY - 0.052, 0.012, 0.143, 0.122, 0.142, 1, 4, { seg: 16, ring: 9, cut: [0, 0.56], f: (x, y, z) => (z < -0.25 ? 0.72 : 1) - 0.1 * clamp(-y), shade: (x, y) => 0.95 + 0.1 * y }); for (const s of [-1, 1]) b.ball(s * 0.026, HY - 0.06, 0.143, 0.03, 0.0105, 0.012, 1, 4, { seg: 7, ring: 4 }); return b.build(); },
  biyik: () => { const b = new Rig(); for (const s of [-1, 1]) b.ball(s * 0.026, HY - 0.059, 0.144, 0.033, 0.0125, 0.0135, 1, 4, { seg: 8, ring: 5, f: (x) => 1 - 0.2 * clamp(x * s) }); return b.build(); },
  // başlıklar (vurgu rengi)
  kasket: () => { const b = new Rig(); b.ball(0, HY + 0.075, -0.012, 0.168, 0.1, 0.176, 1, 3, { seg: 16, ring: 7, cut: [0.5, 1] }); b.loft([[0, HY + 0.062, -0.01, 0.162, 0.168, 0.8], [0, HY + 0.085, -0.01, 0.168, 0.176, 0.9]], 1, 3, { seg: 16 }); b.ball(0, HY + 0.07, 0.15, 0.105, 0.014, 0.078, 1, 3, { seg: 12, ring: 4, c: '#c9c9c9' }); return b.build(); },
  silindir: () => { const b = new Rig(), C = '#26222e'; b.loft([[0, HY + 0.085, -0.012, 0.146, 0.151, 0.85], [0, HY + 0.2, -0.014, 0.136, 0.141, 0.95], [0, HY + 0.335, -0.016, 0.146, 0.151, 1], [0, HY + 0.34, -0.016, 0.12, 0.124, 1.1], [0, HY + 0.341, -0.016, 0.004, 0.004, 1.1]], 1, 6, { seg: 16, c: C }); b.loft([[0, HY + 0.09, -0.012, 0.149, 0.154, 1], [0, HY + 0.13, -0.013, 0.145, 0.15, 1]], 1, 3, { seg: 16 }); b.loft([[0, HY + 0.088, -0.012, 0.14, 0.145, 0.9], [0, HY + 0.082, -0.012, 0.21, 0.222, 1], [0, HY + 0.09, -0.012, 0.226, 0.236, 1.1]], 1, 6, { seg: 20, c: C }); b.loft([[0, HY + 0.086, -0.012, 0.226, 0.236, 0.8], [0, HY + 0.076, -0.012, 0.15, 0.155, 0.6]], 1, 6, { seg: 20, c: C }); return b.build(); },
  boynuz: () => { const b = new Rig(); for (const s of [-1, 1]) b.loft([[s * 0.075, HY + 0.1, 0.03, 0.036, 0.036, 0.8], [s * 0.115, HY + 0.18, 0.045, 0.031, 0.031, 0.9], [s * 0.15, HY + 0.26, 0.04, 0.024, 0.024, 1], [s * 0.15, HY + 0.33, 0.02, 0.014, 0.014, 1.1], [s * 0.13, HY + 0.38, 0, 0.002, 0.002, 1.2]], 1, 6, { seg: 9, c: '#3b2028' }); return b.build(); },
  hasir: () => { const b = new Rig(); b.ball(0, HY + 0.09, -0.012, 0.158, 0.115, 0.163, 1, 6, { seg: 16, ring: 7, cut: [0.5, 1], c: '#e6cd93' }); b.loft([[0, HY + 0.088, -0.012, 0.16, 0.165, 1], [0, HY + 0.12, -0.012, 0.156, 0.161, 1]], 1, 3, { seg: 16 }); b.loft([[0, HY + 0.082, -0.012, 0.155, 0.16, 0.92], [0, HY + 0.0815, -0.012, 0.29, 0.295, 1]], 1, 6, { seg: 20, c: '#e2c888' }); b.loft([[0, HY + 0.075, -0.012, 0.29, 0.295, 0.8], [0, HY + 0.0752, -0.012, 0.155, 0.16, 0.66]], 1, 6, { seg: 20, c: '#cfb274' }); return b.build(); },
  yemeni: () => { const b = new Rig(); b.ball(0, HY + 0.016, -0.014, 0.164, 0.176, 0.168, 1, 3, { seg: 18, ring: 10, cut: [0.3, 1], f: (x, y, z) => (z > 0.55 && y < 0.62 ? 0.87 : 1), shade: (x, y) => 0.86 + 0.16 * y }); b.loft([[0, HY - 0.05, -0.03, 0.15, 0.125, 0.9], [0, HY - 0.14, -0.01, 0.125, 0.12, 0.92], [0, HY - 0.215, 0, 0.16, 0.13, 1], [0, HY - 0.27, 0, 0.19, 0.138, 0.94], [0, HY - 0.285, 0, 0.17, 0.12, 0.7]], 1, 3, { seg: 16 }); return b.build(); },
  bere: () => { const b = new Rig(); b.ball(0, HY + 0.05, -0.014, 0.162, 0.15, 0.166, 1, 3, { seg: 16, ring: 8, cut: [0.5, 1] }); b.loft([[0, HY + 0.035, -0.012, 0.166, 0.17, 0.86], [0, HY + 0.075, -0.012, 0.168, 0.172, 0.92]], 1, 3, { seg: 16 }); b.ball(0, HY + 0.205, -0.014, 0.032, 0.032, 0.032, 1, 6, { seg: 7, ring: 5, c: '#ffffff' }); return b.build(); },
};

const RIG_GLSL = /* glsl */`
uniform highp sampler2D uPeople; attribute float iid; attribute vec2 rig; attribute vec3 tint; varying vec3 vTint;
vec4 PT(int c){ return texelFetch(uPeople, ivec2(c, int(iid + .5)), 0); }
mat3 RX(float a){ float s = sin(a), c = cos(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
mat3 RY(float a){ float s = sin(a), c = cos(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
mat3 RZ(float a){ float s = sin(a), c = cos(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
vec3 gP, gN;
void poseIt(vec3 p, vec3 n){
  int L = int(rig.x + .5), Q = int(rig.y + .5); vec4 a0 = PT(0), a1 = PT(1), a2 = PT(2), a3 = PT(3), a4 = PT(4), a5 = PT(5);
  float girth = a5.z; if (L == 0 || L == 10) { p.xz *= mix(1., girth, smoothstep(.8, 1.05, p.y) * (1. - smoothstep(1.3, 1.42, p.y)) + (L == 10 ? .5 : 0.)); p.z += .035 * (girth - 1.) * 4. * exp(-pow((p.y - 1.05) * 7., 2.)); }
  if (Q == 8) { float e = 1. - a2.z * .92; p.y = mix(${(HY + 0.004).toFixed(3)}, p.y, e); }
  if (Q == 9) { float o = a2.w; p.y -= n.y < -.2 ? o * .021 : 0.; p.x *= 1. - o * .16; }
  if (L == 1) { vec3 v = vec3(0., 1.46, 0.); mat3 m = RY(a2.x) * RX(a2.y); p = m * (p - v) + v; n = m * n; }
  else if (L >= 2 && L <= 5) { bool lf = L < 4; float s = lf ? 1. : -1.; float sp = lf ? a3.x : a3.w, sr = lf ? a3.y : a4.x, el = lf ? a3.z : a4.y; if (L == 3 || L == 5) { vec3 v = vec3(s * .235, 1.095, 0.); mat3 m = RX(-el); p = m * (p - v) + v; n = m * n; } vec3 v = vec3(s * .185, 1.335, 0.); mat3 m = RZ(s * sr) * RX(-sp); p = m * (p - v) + v; n = m * n; p.x += s * (girth - 1.) * .1; }
  else if (L >= 6 && L <= 9) { bool lf = L < 8; float s = lf ? 1. : -1.; float hp = lf ? a4.z : a5.x, kn = lf ? a4.w : a5.y; if (L == 7 || L == 9) { vec3 v = vec3(s * .09, .47, 0.); mat3 m = RX(kn); p = m * (p - v) + v; n = m * n; } vec3 v = vec3(s * .085, .88, 0.); mat3 m = RX(-hp) * RZ(s * a5.w); p = m * (p - v) + v; n = m * n; }
  else if (L == 10) { float t = clamp((.98 - p.y) / .8, 0., 1.); float sd = smoothstep(-.12, .12, p.x); float hp = mix(a5.x, a4.z, sd); float mx = max(a4.z, a5.x), mn = min(a4.z, a5.x); float fz = p.z > 0. ? mix(hp, mx, .6) : mix(hp, mn, .6); float sit = smoothstep(.95, 1.35, min(a4.z, a5.x)); vec3 v = vec3(0., .9, 0.); mat3 m = RX(-fz * .75 * smoothstep(0., .3, t)); vec3 q = m * (p - v) + v, qn = m * n;
    if (sit > .01) { float d = max(0., .94 - p.y), k = .43, h = smoothstep(k - .1, k + .1, d); float tz = clamp(p.z * .62, -.1, .13); vec3 s1 = vec3(p.x * .84, .885 + tz * .95 - .01, d * 1.04 + .02), s2 = vec3(p.x * .8, .9 - max(0., d - k) * .92, k + .055 + tz * .5); vec3 sp = d < .02 ? p : mix(s1, s2, h); vec3 sn = normalize(mix(vec3(n.x, n.z, -n.y * .3), vec3(n.x, 0., n.z), h)); q = mix(q, mix(p, sp, smoothstep(0., .1, d)), sit); qn = mix(qn, sn, sit); }
    p = q; n = qn; }
  if (L < 6 || L == 10) { vec3 v = vec3(0., .9, 0.); mat3 m = RZ(a1.z) * RX(a1.y); p = m * (p - v) + v; n = m * n; }
  p.y += a1.w; mat3 y = RY(a0.w); gP = y * (p * a1.x) + a0.xyz; gN = y * n;
  vec3 c; if (Q == 0) c = PT(6).rgb; else if (Q == 1) c = PT(7).rgb; else if (Q == 2) c = PT(8).rgb; else if (Q == 3) c = PT(10).rgb; else if (Q == 4) c = PT(9).rgb; else if (Q == 5) c = PT(6).a > .5 ? PT(6).rgb : PT(7).rgb; else if (Q == 7) c = PT(7).a > .5 ? PT(6).rgb : PT(8).rgb; else c = vec3(1.); vTint = c * tint;
}`;

export const SKIN = ['#f3cdb0', '#e8b48f', '#d79a72', '#b97c55', '#935c3c', '#6b4129', '#f6d7bf', '#c98d63'];
export const HAIR = ['#2a211d', '#3f2d22', '#5e4028', '#8a5a30', '#1d1a1c', '#b98548', '#c9c4bd', '#ece8e0', '#7a3426'];
const TOP = ['#3f3444', '#5a2a34', '#2f3f52', '#5f4e40', '#7a2a38', '#2f4642', '#d9cfc4', '#4a3d5c', '#24303c', '#8a5a3a', '#6a6474', '#b9ab9c'];
const BOT = ['#2b2833', '#4a4038', '#39323f', '#2f3b3f', '#5f5348', '#3f4a55', '#4a2a34', '#6b5f58', '#33402f'];

export class Person {
  constructor(P, o) {
    this.P = P; this.id = P.free.length ? P.free.pop() : P.nid++; this.o = o; this.x = o.x || 0; this.y = o.y || 0; this.z = o.z || 0; this.yaw = o.yaw || 0; this.scale = o.scale || 1; this.gait = 0; this.phase = Math.random() * TAU; this.pose = o.pose || 'dur'; this.t = Math.random() * 100; this.talk = 0; this.lookYaw = 0; this.lookPitch = 0; this.a = new Float32Array(16); this.first = true; this.visible = true; this.blinkT = Math.random() * 4; this.name = o.name; this.ty = undefined; this.girth = o.girth || 1; this.seat = o.seat;
  }
  set look(o) { Object.assign(this.o, o); this.P.paint(this); }
}

export class People {
  constructor(scene) {
    this.free = []; this.nid = 0; this.list = []; this.data = new Float32Array(COLS * MAX * 4); this.tex = new T.DataTexture(this.data, COLS, MAX, T.RGBAFormat, T.FloatType); this.tex.magFilter = this.tex.minFilter = T.NearestFilter; this.tex.needsUpdate = true; this.scene = scene; this.meshes = {};
    const uni = { uPeople: { value: this.tex } };
    this.mat = lambert({ side: T.DoubleSide, shadowSide: T.BackSide }, { uniforms: uni, defines: { WRAP: '.38' }, vdecl: RIG_GLSL, vert: { beginnormal_vertex: 'poseIt(position, normal); vec3 objectNormal = gN;', begin_vertex: 'vec3 transformed = gP;' }, fdecl: 'varying vec3 vTint;', frag: { color_fragment: 'diffuseColor.rgb = vTint;', aomap_fragment: '{ vec3 vv = normalize(vViewPosition); float rim = pow(1. - max(dot(vv, normal), 0.), 3.); reflectedLight.indirectDiffuse += diffuseColor.rgb * rim * mix(uHor, uZen, .4) * .3; }' } });
    this.depth = patch(new T.MeshDepthMaterial({ side: T.DoubleSide }), { uniforms: uni, vdecl: RIG_GLSL, vert: { begin_vertex: 'poseIt(position, vec3(0., 1., 0.)); vec3 transformed = gP;' } });
    this.time = 0; this.col = new T.Color(); this.r = rng(909);
  }
  // üç küme: yakın (ayrıntılı, gölgeli), orta (sade, gölgeli), uzak (sade, gölgesiz)
  _part(kind, lv) {
    const key = kind + lv; if (this.meshes[key]) return this.meshes[key]; DET = lv ? 0.52 : 1; const src = (this.geos ??= {})[kind + (lv ? 1 : 0)] ??= G[kind](); DET = 1; const g = new T.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) if (k !== 'iid') g.setAttribute(k, src.attributes[k]);
    g.setAttribute('iid', new T.InstancedBufferAttribute(new Float32Array(MAX), 1).setUsage(T.DynamicDrawUsage)); g.instanceCount = 0; const m = new T.Mesh(g, this.mat); m.customDepthMaterial = this.depth; m.frustumCulled = false; m.castShadow = lv < 2 && !this.golgesiz; m.receiveShadow = lv < 2; m.visible = false; this.scene.add(m); return this.meshes[key] = m;
  }
  // o: {skin,hair,top,bottom,accent, parts:[...], short, bare, scale, girth, x,y,z,yaw,pose}
  add(o) {
    const p = new Person(this, o); this.list.push(p); this.paint(p); this.refresh(); return p;
  }
  random(o = {}) {
    const r = this.r, fem = r() < 0.5, kid = o.kid, old = !kid && r() < 0.2; const parts = []; const hairF = ['uzun', 'kut', 'topuz', 'kivircik', 'atkuyruk'], hairM = ['kisa', 'kisa', 'kisa', 'kivircik', 'kut']; const h = r(); if (!kid && fem && h < 0.18) parts.push('yemeni'); else { parts.push(r.pick(fem ? hairF : hairM)); if (h > 0.42 && !kid) parts.push(r.pick(fem ? ['bere', 'silindir', 'kasket'] : ['silindir', 'silindir', 'silindir', 'kasket', 'bere'])); else if (h > 0.8) parts.push('kasket'); if (parts.length > 1 && ['kivircik', 'topuz'].includes(parts[0])) parts[0] = 'kut'; } if (!fem && !kid) { const q = r(); if (q < 0.26) parts.push('sakal'); else if (q < 0.42) parts.push('biyik'); } const s = r(); let bare = false; if (fem) { if (s < 0.3) { parts.push('etek'); bare = true; } else if (s < 0.55) parts.push('uzunetek'); else if (s < 0.7) parts.push('ceket'); } else if (s < 0.3) parts.push('ceket'); if (r() < 0.16) parts.push('atki'); if (r() < 0.14) parts.push('canta'); if (r() < 0.16 || (old && r() < 0.4)) parts.push('gozluk');
    return { skin: r.pick(SKIN), hair: old ? r.pick(['#c9c4bd', '#ece8e0', '#a8a29b']) : r.pick(HAIR.slice(0, 6)), top: r.pick(TOP), bottom: r.pick(BOT), accent: r.pick(TOP), parts, short: r() < 0.4, bare, scale: kid ? r.range(0.62, 0.78) : r.range(0.93, 1.06), girth: kid ? 1 : r.range(0.94, 1.22), ...o };
  }
  paint(p) { const o = p.o, d = this.data, b = p.id * COLS * 4, C = (c, i, a) => { this.col.set(c); d[b + i * 4] = this.col.r; d[b + i * 4 + 1] = this.col.g; d[b + i * 4 + 2] = this.col.b; d[b + i * 4 + 3] = a; }; C(o.skin || SKIN[1], 6, o.short ? 1 : 0); C(o.top || TOP[0], 7, o.bare ? 1 : 0); C(o.bottom || BOT[0], 8, 0); C(o.hair || HAIR[1], 9, 0); C(o.accent || TOP[2], 10, 0); }
  refresh() { this.dirty = true; }
  _refresh(cam) {
    this.dirty = false; const want = {}; for (const p of this.list) { if (!p.visible) continue; const d = cam ? Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z) : 0; if (d > (this.far || 170)) continue; const lv = d < 15 || p.hi ? 0 : d < 46 ? 1 : 2; (want['govde' + lv] ??= ['govde', lv]).push(p.id); for (const k of p.o.parts || []) if (lv < 2 || !['gozluk', 'atki', 'biyik'].includes(k)) (want[k + lv] ??= [k, lv]).push(p.id); }
    for (const k in this.meshes) if (!want[k]) { this.meshes[k].visible = false; this.meshes[k].geometry.instanceCount = 0; }
    for (const k in want) { const [kind, lv, ...ids] = want[k], m = this._part(kind, lv), a = m.geometry.attributes.iid; a.array.set(ids); a.needsUpdate = true; m.geometry.instanceCount = ids.length; m.visible = true; }
  }
  show(p, v) { if (p.visible !== v) { p.visible = v; this.dirty = true; } }
  remove(p) { const i = this.list.indexOf(p); if (i >= 0) { this.list.splice(i, 1); this.free.push(p.id); } this.dirty = true; }
  update(dt, cam) {
    this.time += dt; this.lodT = (this.lodT || 0) - dt; if (this.dirty || this.lodT < 0) { this._refresh(cam); this.lodT = 0.25; } const d = this.data;
    for (const p of this.list) { if (!p.visible) continue; if (cam) { const q = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2; if (q > 14400 && !p.first && ((p.id + (this.frame | 0)) % 4)) { p.skip = (p.skip || 0) + dt; continue; } } this.animate(p, dt + (p.skip || 0)); p.skip = 0; const b = p.id * COLS * 4, a = p.a; d[b] = p.x; d[b + 1] = p.y; d[b + 2] = p.z; d[b + 3] = p.yaw; d[b + 4] = p.scale; d[b + 5] = a[0]; d[b + 6] = a[1]; d[b + 7] = a[2]; d[b + 8] = a[3]; d[b + 9] = a[4]; d[b + 10] = p.blink || 0; d[b + 11] = p.mouth || 0; for (let i = 0; i < 6; i++) d[b + 12 + i] = a[5 + i]; for (let i = 0; i < 4; i++) d[b + 18 + i] = a[11 + i]; d[b + 22] = p.girth; d[b + 23] = a[15]; }
    this.frame = (this.frame | 0) + 1; this.tex.needsUpdate = true;
  }
  // a: [eğilme, yana, y, başYaw, başPitch, solOmuz, solAçılma, solDirsek, sağOmuz, sağAçılma, sağDirsek, solKalça, solDiz, sağKalça, sağDiz, bacakAçıklığı]
  animate(p, dt) {
    p.t += dt; const t = p.t, g = clamp(p.gait, 0, 2), T_ = [0, 0, 0, 0, 0, 0.04, 0.1, 0.16, 0.04, 0.1, 0.16, 0, 0.02, 0, 0.02, 0.02]; const br = Math.sin(t * 1.5) * 0.5 + 0.5; let k = 11;
    const pose = g > 0.04 && !['sur', 'yuz', 'dus', 'zipla', 'tasi', 'kurek', 'bisiklet'].includes(p.pose) ? 'yuru' : p.pose;
    if (pose === 'yuru' || pose === 'tasi') { p.phase += dt * (3.6 + g * 5.2) * (p.o.step || 1) / Math.sqrt(p.scale); const s = Math.sin(p.phase), c = Math.cos(p.phase), A = 0.3 + 0.38 * Math.min(1.4, g), K = 0.55 + 0.75 * g; T_[11] = A * s; T_[13] = -A * s; T_[12] = 0.1 + K * Math.max(0, c); T_[14] = 0.1 + K * Math.max(0, -c); T_[5] = -A * 0.8 * s; T_[8] = A * 0.8 * s; T_[7] = 0.2 + 0.62 * Math.min(1.3, g); T_[10] = T_[7]; T_[0] = 0.02 + 0.1 * g; T_[1] = 0.025 * s; T_[2] = -0.012 + 0.028 * Math.abs(c) * (0.4 + g); T_[6] = T_[9] = 0.12; if (pose === 'tasi') { T_[5] = T_[8] = 0.75; T_[7] = T_[10] = 0.95; T_[6] = T_[9] = 0.05; if (g < 0.04) { T_[11] = T_[13] = 0; T_[12] = T_[14] = 0.03; T_[2] = 0; T_[1] = 0; } } k = 16; }
    else if (pose === 'dur') { T_[1] = Math.sin(t * 0.45 + p.id) * 0.022; T_[2] = -0.004 * br; T_[5] = 0.03 + br * 0.03; T_[8] = 0.03 + br * 0.03; T_[4] = Math.sin(t * 0.3 + p.id * 2) * 0.05; T_[3] = Math.sin(t * 0.23 + p.id) * 0.25; }
    else if (pose === 'otur') { T_[11] = T_[13] = 1.5; T_[12] = T_[14] = 1.5; T_[2] = -0.39; T_[15] = 0.1; T_[5] = 0.62 + br * 0.02; T_[8] = 0.62 + br * 0.02; T_[7] = T_[10] = 0.75; T_[6] = T_[9] = 0.02; T_[0] = 0.03 + br * 0.01; T_[4] = Math.sin(t * 0.3 + p.id) * 0.06; T_[3] = Math.sin(t * 0.21 + p.id) * 0.35; }
    else if (pose === 'yerde') { T_[11] = 1.65; T_[13] = 1.65; T_[12] = 2.3; T_[14] = 2.3; T_[2] = -0.79; T_[15] = 0.62; T_[5] = 0.55; T_[8] = 0.55; T_[7] = T_[10] = 0.7; T_[3] = Math.sin(t * 0.5 + p.id) * 0.4; }
    else if (pose === 'el') { T_[8] = 2.7; T_[9] = 0.35; T_[10] = 0.35 + Math.sin(t * 9) * 0.32; T_[4] = -0.06; }
    else if (pose === 'konus') { const n1 = noise2(t * 0.9, p.id * 3.1) - 0.5, n2 = noise2(t * 0.8 + 40, p.id * 1.7) - 0.5; T_[5] = 0.42 + n1 * 0.9; T_[7] = 1.05 + n2 * 0.9; T_[8] = 0.42 + n2 * 0.9; T_[10] = 1.05 - n1 * 0.9; T_[6] = T_[9] = 0.14 + Math.abs(n1) * 0.2; T_[0] = 0.02 + n1 * 0.05; T_[4] = n2 * 0.18; }
    else if (pose === 'kavusuk') { T_[5] = T_[8] = 0.62; T_[7] = T_[10] = 1.95; T_[6] = T_[9] = -0.42; T_[1] = Math.sin(t * 0.4) * 0.02; }
    else if (pose === 'bel') { T_[5] = T_[8] = -0.18; T_[6] = T_[9] = 0.62; T_[7] = T_[10] = 1.35; }
    else if (pose === 'arka') { T_[5] = T_[8] = -0.42; T_[6] = T_[9] = -0.02; T_[7] = T_[10] = 0.5; T_[3] = Math.sin(t * 0.3) * 0.4; }
    else if (pose === 'egil') { T_[0] = 0.72; T_[11] = T_[13] = 0.75; T_[12] = T_[14] = 1.05; T_[2] = -0.13; T_[5] = 1.0 + Math.sin(t * 3) * 0.24; T_[8] = 1.0 - Math.sin(t * 3) * 0.24; T_[7] = T_[10] = 0.4; T_[4] = -0.3; }
    else if (pose === 'coq' || pose === 'comel') { T_[0] = 0.35; T_[11] = 1.95; T_[13] = 1.2; T_[12] = 2.35; T_[14] = 2.2; T_[2] = -0.5; T_[5] = 0.95 + Math.sin(t * 2.6) * 0.2; T_[8] = 0.95 - Math.sin(t * 2.6) * 0.2; T_[7] = T_[10] = 0.5; }
    else if (pose === 'sevin') { const s = Math.abs(Math.sin(t * 6 + p.id)); T_[5] = T_[8] = 2.75; T_[6] = T_[9] = 0.3 + s * 0.2; T_[7] = T_[10] = 0.2 + s * 0.4; T_[2] = s * 0.12; T_[11] = T_[13] = 0.1; T_[12] = T_[14] = 0.2 + (1 - s) * 0.2; }
    else if (pose === 'alkis') { const s = Math.abs(Math.sin(t * 8 + p.id)); T_[5] = T_[8] = 0.95; T_[7] = T_[10] = 1.2; T_[6] = T_[9] = -0.38 + s * 0.28; }
    else if (pose === 'saz') { T_[5] = 0.9; T_[6] = 0.32; T_[7] = 1.35 + Math.sin(t * 2) * 0.1; T_[8] = 0.5; T_[9] = -0.1; T_[10] = 1.5 + Math.sin(t * 11) * 0.09; T_[11] = T_[13] = 1.5; T_[12] = T_[14] = 1.5; T_[2] = -0.39; T_[4] = 0.14; T_[1] = Math.sin(t * 2) * 0.05; }
    else if (pose === 'tut') { T_[8] = 1.35; T_[9] = 0.05; T_[10] = 0.25; T_[4] = 0.05; }
    else if (pose === 'zipla') { T_[5] = 0.5; T_[8] = 0.5; T_[6] = T_[9] = 0.75; T_[7] = T_[10] = 0.5; T_[11] = 0.7; T_[12] = 1.05; T_[13] = 0.1; T_[14] = 0.65; k = 18; }
    else if (pose === 'dus') { T_[6] = T_[9] = 1.05 + Math.sin(t * 9) * 0.15; T_[5] = T_[8] = 0.3; T_[7] = T_[10] = 0.4; T_[11] = 0.35; T_[12] = 0.7; T_[13] = -0.1; T_[14] = 0.5; T_[0] = 0.1; }
    else if (pose === 'sur') { T_[0] = 1.12; T_[5] = T_[8] = 2.35; T_[6] = T_[9] = 0.42; T_[7] = T_[10] = 0.35; T_[11] = T_[13] = -0.16 + Math.sin(t * 2) * 0.05; T_[12] = T_[14] = 0.25; T_[4] = -0.62; T_[1] = p.bank || 0; k = 7; }
    else if (pose === 'yuz') { const m = g; p.phase += dt * (2.4 + m * 3); const s = Math.sin(p.phase); T_[0] = 0.42 + m * 0.62; T_[2] = -0.1 + m * 0.24; T_[5] = 1.5 + s * 1.2 * m + Math.sin(t * 2) * 0.2; T_[8] = 1.5 - s * 1.2 * m - Math.sin(t * 2) * 0.2; T_[6] = T_[9] = 0.5; T_[7] = T_[10] = 0.4; T_[11] = -0.2 + Math.sin(p.phase * 2) * 0.32; T_[13] = -0.2 - Math.sin(p.phase * 2) * 0.32; T_[12] = T_[14] = 0.35; T_[4] = -0.3 - m * 0.45; }
    else if (pose === 'kurek') { const c = p.kurek || 0, m = (c + 1) / 2; T_[11] = T_[13] = 1.3; T_[12] = T_[14] = 0.92; T_[2] = -0.39; T_[15] = 0.1; T_[0] = 0.06 + c * 0.36; T_[5] = T_[8] = lerp(0.42, 1.36, m); T_[7] = T_[10] = lerp(1.65, 0.1, m); T_[6] = T_[9] = lerp(0.34, 0.1, m); T_[4] = -T_[0] * 0.55; k = 15; }
    else if (pose === 'bisiklet') { const b = p.krank || 0, L1 = 0.42, L2 = 0.47, leg = s => { const y = 0.94 - (0.32 + 0.165 * Math.cos(b) * s), z = 0.21 + 0.165 * Math.sin(b) * s, D = Math.min(L1 + L2 - 0.005, Math.hypot(y, z)); return [Math.atan2(z, y) + Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1))]; }; [T_[11], T_[12]] = leg(1); [T_[13], T_[14]] = leg(-1); T_[2] = 0.04; T_[0] = 0.3; T_[1] = p.bank || 0; T_[5] = T_[8] = 0.66; T_[7] = T_[10] = 0.32; T_[6] = T_[9] = 0.2; T_[4] = -0.2; k = 30; }
    if (p.seat !== undefined && (pose === 'otur' || pose === 'saz')) T_[2] = (p.seat - 0.49 * p.scale) / p.scale;
    if (p.lookAt) { const [lx, ly, lz] = p.lookAt, dy = wrapAngle(Math.atan2(lx - p.x, lz - p.z) - p.yaw); T_[3] = clamp(dy, -1.1, 1.1); T_[4] = clamp(-Math.atan2(ly - (p.y + 1.6 * p.scale), Math.hypot(lx - p.x, lz - p.z)), -0.6, 0.6); }
    const f = p.first ? 1 : 1 - Math.exp(-k * dt); p.first = false; for (let i = 0; i < 16; i++) p.a[i] += (T_[i] - p.a[i]) * (i === 11 || i === 13 || i === 12 || i === 14 ? Math.min(1, f * 1.5) : f);
    p.blinkT -= dt; if (p.blinkT < 0) p.blinkT = 2 + Math.random() * 4; p.blink = p.sleep ? 1 : p.blinkT < 0.12 ? 1 : 0; p.talk = Math.max(0, p.talk - dt); p.mouth = damp(p.mouth || 0, p.talk > 0 ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13) * Math.sin(t * 7.3)) : pose === 'sevin' ? 0.8 : 0, 20, dt);
  }
}
export { lerp, dampAngle };
