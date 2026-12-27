// Yakamoz adasının biçimi: yükseklik alanı, yollar, dere, düzlükler, maskeler.
// x doğu, z güney. Deniz seviyesi 0. Alan 1024 m x 1024 m.
import { clamp, lerp, smooth, fbm, noise2, curve } from './util.js';

export const SIZE = 1024, HALF = SIZE / 2;
export const N = 512, CELL = SIZE / N;            // yükseklik ızgarası (2 m)
export const M = 1024, MCELL = SIZE / M;          // maske ızgarası (1 m)

// id: [x, z, yükseklik, düz yarıçap, yumuşak kenar]
export const PLACES = {
  pazar:    { x: -88,  z: 210,  h: 2.6,  r: 23, s: 16, saat: 1,  ad: 'Pazar' },
  mahalle:  { x: 116,  z: 158,  h: 11.5, r: 19, s: 16, saat: 2,  ad: 'Erguvan Mahallesi' },
  okul:     { x: 146,  z: 50,   h: 18,   r: 29, s: 18, saat: 3,  ad: 'Merak Evi' },
  sifa:     { x: -128, z: 92,   h: 11,   r: 28, s: 18, saat: 4,  ad: 'Şifahane' },
  atolye:   { x: -152, z: 222,  h: 2.6,  r: 25, s: 14, saat: 5,  ad: 'Atölyeler' },
  orman:    { x: 200,  z: -108, h: 34,   r: 30, s: 22, saat: 6,  ad: 'Gıda Ormanı' },
  ruzgar:   { x: -200, z: -112, h: 60,   r: 22, s: 16, saat: 7,  ad: 'Rüzgâr Sırtı' },
  onarim:   { x: 90,   z: -38,  h: 27,   r: 22, s: 18, saat: 8,  ad: 'Onarım Evi' },
  muze:     { x: -56,  z: -40,  h: 27,   r: 24, s: 18, saat: 9,  ad: 'Hatalar Müzesi' },
  sukut:    { x: 14,   z: -188, h: 58,   r: 26, s: 20, saat: 10, ad: 'Sessizlik Tepesi' },
  gozlem:   { x: 116,  z: -254, h: 93,   r: 17, s: 14, saat: 11, ad: 'Gözlemevi' },
  meclis:   { x: 0,    z: 58,   h: 14.5, r: 35, s: 16, saat: 12, ad: 'Meclis' },
  meydan:   { x: 0,    z: 163,  h: 5.5,  r: 31, s: 15, ad: 'Saat Meydanı' },
  fener:    { x: -322, z: 70,   h: 10,   r: 11, s: 12, ad: 'Fener' },
  katipsiz: { x: 284,  z: 8,    h: 6.5,  r: 25, s: 16, ad: 'Kâtipsiz Mahalle' },
  plaj:     { x: 178,  z: 290,  h: 1.35,  r: 17, s: 22, ad: 'Kumsal' },
  gol:      { x: -98,  z: -132, h: 38,   r: 16, s: 30, ad: 'Göl' },
  adacik:   { x: 92,   z: 372,  h: 2.6,  r: 4.5, s: 9, ad: 'Martı Kayası' },
};
export const IDS = Object.keys(PLACES);

// Yollar. w: yarı genişlik, t: 0 toprak, 1 taş
export const PATHS = [
  { w: 4.6, t: 1, p: [[-186, 214], [-152, 222], [-108, 222], [-62, 219], [0, 216], [58, 223], [116, 246], [160, 274], [178, 290]] },
  { w: 4.2, t: 1, p: [[0, 163], [0, 200], [0, 236]] },
  { w: 5.2, t: 1, p: [[0, 163], [0, 128], [0, 92], [0, 58]] },
  { w: 2.6, t: 1, p: [[0, 163], [44, 168], [84, 170], [116, 158]] },
  { w: 2.4, t: 1, p: [[116, 158], [146, 128], [150, 92], [146, 50]] },
  { w: 2.4, t: 1, p: [[146, 50], [96, 62], [40, 60], [0, 58]] },
  { w: 2.4, t: 1, p: [[0, 58], [-42, 66], [-84, 82], [-128, 92]] },
  { w: 2.2, t: 0, p: [[-128, 92], [-164, 126], [-186, 170], [-186, 214]] },
  { w: 2.2, t: 1, p: [[27, 59.4], [33, 38], [44, 12], [60, -18], [70.4, -28], [90, -38]] },
  { w: 2.2, t: 1, p: [[-27, 63], [-33, 40], [-44, 14], [-55, -6], [-56, -22], [-56, -40]] },
  { w: 2.0, t: 0, p: [[90, -38], [112, -49.2], [136, -62], [166, -88], [200, -108]] },
  { w: 2.0, t: 0, p: [[90, -38], [87, -62], [73, -92], [44, -140], [14, -188]] },
  { w: 2.0, t: 0, p: [[-56, -40], [-56, -60], [-48, -94], [-16, -142], [14, -188]] },
  { w: 2.0, t: 0, p: [[-56, -40], [-78, -40], [-110, -56], [-156, -84], [-200, -112]] },
  { w: 1.9, t: 0, yay: 30, p: [[14, -188], [44, -232], [84, -216], [100, -236], [116, -254]] },
  { w: 1.9, t: 0, yay: 44, p: [[200, -108], [198, -166], [168, -206], [140, -232], [116, -254]] },
  { w: 2.0, t: 0, p: [[-128, 92], [-141, 93], [-152, 93.4], [-190, 80], [-248, 62], [-322, 70]] },
  { w: 2.0, t: 0, p: [[200, -108], [244, -76], [272, -36], [284, 8]] },
  { w: 2.0, t: 0, p: [[146, 50], [200, 56], [248, 34], [284, 8]] },
  { w: 2.0, t: 0, p: [[284, 8], [280, 88], [246, 190], [178, 290]] },
];
export const STREAM = [[-98, -132], [-104, -96], [-98, -54], [-88, -8], [-80, 38], [-78, 84], [-70, 132], [-56, 178], [-46, 212], [-42, 246]];

const HILLS = [
  // x, z, yükseklik, sx, sz, açı
  [116, -256, 74, 70, 62, 0.2],
  [-200, -116, 44, 92, 46, 0.55],
  [14, -192, 30, 62, 52, 0],
  [206, -120, 17, 78, 64, 0],
  [150, 90, 7, 60, 70, 0],
  [-60, -60, 9, 90, 60, 0],
  [60, -120, 12, 60, 50, 0],
];

function baseHeight(x, z) {
  const wx = x + (fbm(x * 0.0065 + 3, z * 0.0065) - 0.5) * 74, wz = z + (fbm(x * 0.0065 + 19, z * 0.0065 + 7) - 0.5) * 74;
  const a = Math.atan2(wz, wx), r = Math.hypot(wx, wz * 1.02);
  const bump = (c, w) => { let d = Math.abs(a - c); if (d > Math.PI) d = 2 * Math.PI - d; return Math.exp(-(d / w) * (d / w)); };
  let R = 316 + 24 * Math.sin(a * 2 + 0.6) + 16 * Math.sin(a * 3 - 1.1) + 9 * Math.sin(a * 5 + 2.2);
  R += 30 * bump(1.02, 0.2) + 34 * bump(2.12, 0.24) - 52 * bump(Math.PI, 0.34) - 16 * bump(-2.55, 0.18);
  let e = R - r;
  // Fener burnu
  const ax = -226, az = 58, bx = -334, bz = 72;
  const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
  const cd = Math.hypot(x - lerp(ax, bx, t), z - lerp(az, bz, t)) + (fbm(x * 0.03, z * 0.03) - 0.5) * 16;
  e = Math.max(e, lerp(36, 21, t) - cd);
  // Liman koyu
  const bd = Math.hypot((x + 8) * 0.92, z - 356) - 121 + (fbm(x * 0.02 + 5, z * 0.02) - 0.5) * 12;
  e = Math.min(e, bd);
  if (e < 0) return Math.max(-26, e * 0.21 - 0.35 * (1 - Math.exp(e / 6)));
  // Kuzeybatı kıyısı falez, güneydoğu kumsal
  const cliff = smooth(-0.35, 0.55, (-x * 0.62 - z * 0.78) / (Math.hypot(x, z) + 1)) ;
  const shore = lerp(9 * (1 - Math.exp(-Math.max(0, e - 9) / 58)) + 1.5 * (1 - Math.exp(-e / 7)), 23 * (1 - Math.exp(-e / 15)), cliff);
  let h = shore;
  for (const [hx, hz, hh, sx, sz, ang] of HILLS) {
    const dx = x - hx, dz = z - hz, c = Math.cos(ang), s = Math.sin(ang);
    const u = (dx * c + dz * s) / sx, v = (-dx * s + dz * c) / sz, q = u * u + v * v;
    if (q < 9) h += hh * Math.exp(-q);
  }
  const inland = smooth(0, 60, e);
  h += inland * ((fbm(x * 0.012, z * 0.012, 4) - 0.5) * 13 + (fbm(x * 0.045, z * 0.045, 3) - 0.5) * 3.2);
  return Math.max(h, 0.12 * smooth(0, 4, e));
}

export const H = new Float32Array((N + 1) * (N + 1));
export const MASK = new Uint8Array(M * M * 4);       // R yol, G taş, B ot, A orman
export const WALK = [];                              // yol örnekleri: {pts:[[x,z,y]...], w, t}
export const STREAMPTS = [];
export const LAKE = { x: PLACES.gol.x, z: PLACES.gol.z, y: 37, r: 13 };

export function heightAt(x, z) {
  const gx = clamp((x + HALF) / CELL, 0, N - 0.001), gz = clamp((z + HALF) / CELL, 0, N - 0.001);
  const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, o = j * (N + 1) + i;
  // üçgenleme ile aynı düzlem: ağ örgüsüyle birebir otursun
  const a = H[o], b = H[o + 1], c = H[o + N + 1], d = H[o + N + 2];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export function normalAt(x, z, out = [0, 1, 0]) {
  const e = 1.2, dx = heightAt(x - e, z) - heightAt(x + e, z), dz = heightAt(x, z - e) - heightAt(x, z + e);
  const l = Math.hypot(dx, 2 * e, dz); out[0] = dx / l; out[1] = 2 * e / l; out[2] = dz / l; return out;
}
export const slopeAt = (x, z) => 1 - normalAt(x, z)[1];
export function maskAt(x, z, ch) {
  const i = clamp(Math.floor((x + HALF) / MCELL), 0, M - 1), j = clamp(Math.floor((z + HALF) / MCELL), 0, M - 1);
  return MASK[(j * M + i) * 4 + ch] / 255;
}

export function build() {
  const W = N + 1;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) H[j * W + i] = baseHeight(i * CELL - HALF, j * CELL - HALF);

  const flat = (x, z, h, r, s, k = 1) => {
    const R = r + s, i0 = Math.max(0, Math.floor((x - R + HALF) / CELL)), i1 = Math.min(N, Math.ceil((x + R + HALF) / CELL));
    const j0 = Math.max(0, Math.floor((z - R + HALF) / CELL)), j1 = Math.min(N, Math.ceil((z + R + HALF) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z), w = (1 - smooth(r, R, d)) * k, o = j * W + i;
      if (w > 0) H[o] = lerp(H[o], h, w);
    }
  };
  for (const [id, p] of Object.entries(PLACES)) if (!['fener', 'gol', 'gozlem', 'adacik'].includes(id)) flat(p.x, p.z, p.h, p.r * 0.4, p.r + 46, 0.62);
  for (const p of Object.values(PLACES)) flat(p.x, p.z, p.h, p.r, p.s);
  flat(0, 235, 1.5, 5, 8);
  { const p = PLACES.adacik; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, d = Math.hypot(x - p.x, z - p.z); if (d < 20) { const q = d + (noise2(x * 0.19 + 5, z * 0.19) - 0.5) * 9; H[j * W + i] = Math.max(H[j * W + i], lerp(p.h, -7, smooth(4, 16, q))); } } } // körfezdeki kaya
  // Yollar: boyuna yumuşatılmış yükseklik, enine düz
  const D = new Float32Array(W * W);
  const keep = new Uint8Array(W * W); for (const p of Object.values(PLACES)) for (let j = 0; j < W; j++) { const z = j * CELL - HALF - p.z; if (Math.abs(z) > p.r + 3) continue; for (let i = 0; i < W; i++) if (Math.hypot(i * CELL - HALF - p.x, z) < p.r + 3) keep[j * W + i] = 1; }
  const T = new Float32Array(W * W);
  for (const path of PATHS) {
    const c = curve(path.p, 1.5);
    let y = c.map(([x, z]) => heightAt(x, z));
    const pin = c.map(([x, z]) => { for (const p of Object.values(PLACES)) if (p !== PLACES.gol && Math.hypot(x - p.x, z - p.z) < p.r + 1.5) return p.h; if (Math.hypot(x, z - 235) < 4) return 1.5; return null; });
    for (let i = 0; i < y.length; i++) if (pin[i] !== null) y[i] = pin[i];
    for (let k = 0; k < 700; k++) {
      const n = y.slice();
      for (let i = 1; i < y.length - 1; i++) if (pin[i] === null) n[i] = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4;
      y = n;
    }
    y = y.map(v => Math.max(v, 1.3));
    const lim = 0.46 * 1.5;
    for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i], y[i - 1] - lim);
    for (let i = y.length - 2; i >= 0; i--) y[i] = Math.max(y[i], y[i + 1] - lim);
    D.fill(1e9);
    const w = path.w, fall = path.yay || (path.w > 3 ? 12 : 10); // yay: dik yamaçta giden yolun şevi geniş
    for (let k = 0; k < c.length; k++) {
      const [x, z] = c[k], R = w + fall;
      const i0 = Math.max(0, Math.floor((x - R + HALF) / CELL)), i1 = Math.min(N, Math.ceil((x + R + HALF) / CELL));
      const j0 = Math.max(0, Math.floor((z - R + HALF) / CELL)), j1 = Math.min(N, Math.ceil((z + R + HALF) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const o = j * W + i, d = Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z);
        if (d < D[o]) { D[o] = d; T[o] = y[k]; }
      }
    }
    for (let o = 0; o < W * W; o++) if (D[o] < w + fall && !(path.yay && D[o] > w + 9 && keep[o])) { H[o] = lerp(H[o], T[o], 1 - smooth(w + 0.6, w + fall, D[o])); if (D[o] < w + 3) keep[o] = 1; }
    WALK.push({ pts: c.map(([x, z]) => [x, z]), w: path.w, t: path.t });
  }

  // çok dik yamaçlar ızgaraya sığmaz, testere dişi olur: yayarak yumuşat (düzlükler ve yollar sabit kalır)
  { const Q = new Float32Array(W * W); for (let k = 0; k < 8; k++) { Q.set(H); for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const o = j * W + i; if (keep[o]) continue; const gx = (Q[o + 1] - Q[o - 1]) / (2 * CELL), gz = (Q[o + W] - Q[o - W]) / (2 * CELL), g = gx * gx + gz * gz; if (g < 0.8) continue; const u = smooth(0.8, 2.2, g) * 0.8; H[o] = lerp(Q[o], (Q[o - 1] + Q[o + 1] + Q[o - W] + Q[o + W]) * 0.17 + (Q[o - W - 1] + Q[o - W + 1] + Q[o + W - 1] + Q[o + W + 1]) * 0.08, u); } } }

  // Göl çanağı ve dere yatağı
  const L = PLACES.gol;
  {
    const R = 26, i0 = Math.floor((L.x - R + HALF) / CELL), i1 = Math.ceil((L.x + R + HALF) / CELL), j0 = Math.floor((L.z - R + HALF) / CELL), j1 = Math.ceil((L.z + R + HALF) / CELL);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, d = Math.hypot(x - L.x, z - L.z) + (noise2(x * 0.15, z * 0.15) - 0.5) * 5;
      const o = j * W + i;
      H[o] = d < 13 ? Math.min(H[o], 34.6 + 3.1 * smooth(4, 13, d)) : lerp(H[o], Math.max(H[o], 38), 1 - smooth(15, 26, d));
    }
  }
  const sc = curve(STREAM, 1.5);
  let sy = sc.map(([x, z]) => heightAt(x, z));
  sy[0] = 37.1;
  for (let i = 1; i < sy.length; i++) sy[i] = Math.min(sy[i], sy[i - 1] - 0.012);
  for (let k = 0; k < 14; k++) { const n = sy.slice(); for (let i = 1; i < sy.length - 1; i++) n[i] = (sy[i - 1] + 2 * sy[i] + sy[i + 1]) / 4; sy = n; }
  D.fill(1e9);
  for (let k = 3; k < sc.length; k++) {
    const [x, z] = sc[k], R = 8;
    const i0 = Math.max(0, Math.floor((x - R + HALF) / CELL)), i1 = Math.min(N, Math.ceil((x + R + HALF) / CELL)), j0 = Math.max(0, Math.floor((z - R + HALF) / CELL)), j1 = Math.min(N, Math.ceil((z + R + HALF) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = j * W + i, d = Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z);
      if (d < D[o]) { D[o] = d; T[o] = sy[k]; }
    }
  }
  for (let o = 0; o < W * W; o++) if (D[o] < 8) {
    const bed = T[o] - 1.35, k = 1 - smooth(1.6, 6.5, D[o]);
    H[o] = lerp(H[o], Math.min(H[o], bed), k);
  }
  for (let i = 0; i < sc.length; i++) STREAMPTS.push([sc[i][0], sy[i] - 0.45, sc[i][1]]);

  buildMasks();
}

function buildMasks() {
  const DP = new Float32Array(M * M).fill(1e9), DT = new Uint8Array(M * M), DS = new Float32Array(M * M).fill(1e9);
  const stamp = (arr, x, z, R, w, t) => {
    const i0 = Math.max(0, Math.floor((x - R + HALF) / MCELL)), i1 = Math.min(M - 1, Math.ceil((x + R + HALF) / MCELL));
    const j0 = Math.max(0, Math.floor((z - R + HALF) / MCELL)), j1 = Math.min(M - 1, Math.ceil((z + R + HALF) / MCELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = j * M + i, d = Math.hypot((i + 0.5) * MCELL - HALF - x, (j + 0.5) * MCELL - HALF - z) - w;
      if (d < arr[o]) { arr[o] = d; if (t !== undefined) DT[o] = t; }
    }
  };
  for (const p of WALK) for (const [x, z] of p.pts) stamp(DP, x, z, p.w + 7, p.w, p.t);
  for (const [x, , z] of STREAMPTS) stamp(DS, x, z, 9, 1.8);
  const paved = [['meydan', 29], ['meclis', 33], ['pazar', 20], ['atolye', 22], ['okul', 17], ['mahalle', 15], ['muze', 19], ['onarim', 9], ['gozlem', 15], ['fener', 7], ['sifa', 10]];
  const gravel = [['katipsiz', 12], ['sukut', 8], ['ruzgar', 8]];
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = (i + 0.5) * MCELL - HALF, z = (j + 0.5) * MCELL - HALF, o = j * M + i;
    if (Math.abs(x) > 420 || Math.abs(z) > 420) continue;
    const h = heightAt(x, z);
    if (h < -2) continue;
    let path = 1 - smooth(-0.6, 0.9, DP[o]), stone = DT[o] ? path : 0;
    for (const [id, r] of paved) { const p = PLACES[id], d = Math.hypot(x - p.x, z - p.z) - r; if (d < 1.5) { const k = 1 - smooth(-0.6, 0.9, d); path = Math.max(path, k); stone = Math.max(stone, k); } }
    for (const [id, r] of gravel) { const p = PLACES[id], d = Math.hypot(x - p.x, z - p.z) - r; if (d < 1.5) path = Math.max(path, 1 - smooth(-0.6, 0.9, d)); }
    const sl = slopeAt(x, z);
    const beach = 1 - smooth(1.2, 2.4, h + (noise2(x * 0.08, z * 0.08) - 0.5) * 1.2);
    let grass = (1 - path) * (1 - beach) * (1 - smooth(0.16, 0.34, sl)) * smooth(-0.6, 1.4, DP[o]) * smooth(0.2, 2.2, DS[o]);
    let near = 0;
    for (const id of IDS) { const p = PLACES[id]; const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 8) near = Math.max(near, 1 - smooth(p.r - 4, p.r + 8, d)); }
    let forest = smooth(0.44, 0.6, fbm(x * 0.013 + 40, z * 0.013 + 11, 3)) * (1 - near) * smooth(1.5, 5, DP[o]) * smooth(1, 5, DS[o]) * (1 - smooth(0.2, 0.42, sl)) * smooth(3.2, 6, h);
    MASK[o * 4] = path * 255; MASK[o * 4 + 1] = stone * 255; MASK[o * 4 + 2] = grass * 255; MASK[o * 4 + 3] = forest * 255;
  }
}

// sonradan konan evler için küçük düzlük: yola dokunmaz, kenarı yumuşak iner
export function duzle(x, z, h, r, s) {
  const W = N + 1, R = r + s, i0 = Math.max(0, Math.floor((x - R + HALF) / CELL)), i1 = Math.min(N, Math.ceil((x + R + HALF) / CELL)), j0 = Math.max(0, Math.floor((z - R + HALF) / CELL)), j1 = Math.min(N, Math.ceil((z + R + HALF) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = i * CELL - HALF, Z = j * CELL - HALF, d = Math.hypot(X - x, Z - z), yol = maskAt(X, Z, 0); if (d > R || yol > 0.3) continue; const o = j * W + i; H[o] = lerp(H[o], h, 1 - smooth(r, R, d)); }
}

// Yapıların ve havuzların altındaki otu siler (maske dokusu yüklenmeden önce çağrılmalı)
export function clearGrass(x, z, r) {
  const i0 = Math.max(0, Math.floor(x - r + HALF)), i1 = Math.min(M - 1, Math.ceil(x + r + HALF)), j0 = Math.max(0, Math.floor(z - r + HALF)), j1 = Math.min(M - 1, Math.ceil(z + r + HALF));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(i + 0.5 - HALF - x, j + 0.5 - HALF - z) < r) MASK[(j * M + i) * 4 + 2] = 0;
}
