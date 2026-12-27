// Yazılar: yirmi iki yol taşı, yol levhaları, uyarı levhaları, duvar yazıları. Üç tuvalde toplanır.
import * as T from '../vendor/three.min.js';
import * as I from './island.js';
import { Kit, K, MARKS } from './kit.js';
import { lambert } from './gfx.js';
import { occupy, blocked } from './city.js';
import { YOLLAR, ROMA } from './content/yollar.js';
import { LEVHA, LEVHA_YER } from './content/sis.js';
import { sembol } from './kart.js';
import { EV } from './evler.js';
import { dist2 } from './util.js';

const F = '"Grenze Gotisch","Alegreya Sans",serif', A = '"Alegreya Sans",sans-serif', PETROL = '#0f4f59';
export const fonts = () => Promise.race([Promise.all(['700 40px "Grenze Gotisch"', '500 40px "Grenze Gotisch"', '700 40px "Alegreya Sans"', '500 40px "Alegreya Sans"'].map(f => document.fonts.load(f, 'Yakamoz ğışçöü'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
const wrap = (g, t, w) => { const L = []; let l = ''; for (const q of t.split(' ')) { const n = l ? l + ' ' + q : q; if (g.measureText(n).width > w && l) { L.push(l); l = q; } else l = n; } L.push(l); return L; };
// verilen kutuya sığan en büyük puntoyu bulur
function fit(g, t, x, y, w, h, { max = 90, min = 18, wt = 700, f = F, c = '#fff', al = 'center', lh = 1.14, light } = {}) {
  let s = max, L; for (; s > min; s -= 2) { g.font = `${wt} ${s}px ${f}`; L = wrap(g, t, w); if (L.length * s * lh <= h && L.every(q => g.measureText(q).width <= w)) break; } g.textAlign = al; g.textBaseline = 'middle'; L.forEach((q, i) => { const yy = y + (i - (L.length - 1) / 2) * s * lh; if (light) { g.fillStyle = light; g.fillText(q, x, yy + 2.5); } g.fillStyle = c; g.fillText(q, x, yy); }); return s;
}

class Atlas { // kareleri raf raf dizer, dörtgenleri tek geometriye toplar
  constructor(w, h) { this.c = document.createElement('canvas'); this.c.width = this.W = w; this.c.height = this.H = h; this.g = this.c.getContext('2d'); this.x = this.y = this.row = 0; this.p = []; this.n = []; this.u = []; this.i = []; }
  cell(w, h, draw) { if (this.x + w > this.W) { this.x = 0; this.y += this.row + 4; this.row = 0; } const r = [this.x, this.y, w, h]; this.x += w + 4; this.row = Math.max(this.row, h); const g = this.g; g.save(); g.beginPath(); g.rect(...r); g.clip(); g.translate(r[0], r[1]); draw(g, w, h); g.restore(); return r; }
  // m: yerleşim matrisi, dörtgen xy düzleminde, +z bakar
  quad(r, m, w, h) { const b = this.p.length / 3, v = new T.Vector3(), n = new T.Vector3(0, 0, 1).transformDirection(m), [x, y, cw, ch] = r, u0 = x / this.W, u1 = (x + cw) / this.W, v1 = 1 - y / this.H, v0 = 1 - (y + ch) / this.H; for (const [sx, sy, u, t] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { v.set(sx * w / 2, sy * h / 2, 0).applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.u.push(u, t); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); return this.i.length / 6 - 1; }
  geometry() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  texture() { const t = new T.CanvasTexture(this.c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
}
const at = (x, y, z, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, rz, 'YXZ')), new T.Vector3(1, 1, 1));
const off = (m, x, y, z) => m.clone().multiply(new T.Matrix4().makeTranslation(x, y, z));

// ---------- yol taşları: meydandan meclise çıkan yolun iki yanında ----------
export const TAS = YOLLAR.map((k, i) => { const s = i % 2 ? 1 : -1, z = 130.2 - (i >> 1) * 3.25, x = s * 6.35; return { k, x, z, ry: -s * 0.98 }; });
export function stelaeKit() {
  const b = new Kit(); for (const t of TAS) { const y = I.heightAt(t.x, t.z); t.y = y; b.push(t.x, y, t.z, t.ry); b.box(0, -0.5, 0, 1.16, 0.62, 0.56, { c: '#8f8784', k: K.kesme }); b.box(0, 0.12, 0, 0.9, 1.42, 0.24, { c: '#c9c2c0', k: K.kesme, b: 0.06 }); b.lathe(0, 1.54, 0, [[0.2, 0], [0.1, 0.16], [0, 0.2]], { c: '#8f8784', seg: 4, solid: false }); b.mark('tas' + t.k.no, 0, 1, 0.8); b.pop(); occupy(t.x, t.z, 0.8); } return b;
}
// ---------- yol levhaları: var olan yapıların girişinde ----------
const YER = { kamil: 'atolye', hata: 'muze', munzevi: 'gozlem', hayal: 'sifa', kule: 'okul', karanlik: 'sukut', yargic: 'onarim', ana: 'orman' }, LEV = [];
function spot(id) {
  const P = I.PLACES[id]; let best = null; const hub = I.PLACES.meydan; for (const w of I.WALK) for (let i = 3; i < w.pts.length - 3; i++) { const [x, z] = w.pts[i], d = Math.hypot(x - P.x, z - P.z); if (Math.abs(d - (P.r + 2.5)) > 1.4) continue; const [ax, az] = w.pts[i - 3], [bx, bz] = w.pts[i + 3]; let tx = bx - ax, tz = bz - az; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (tx * (x - P.x) + tz * (z - P.z) < 0) { tx = -tx; tz = -tz; } for (const s of [1, -1]) { const o = w.w + 1.5, px = x - tz * s * o, pz = z + tx * s * o, h = I.heightAt(px, pz); if (h < 1.4 || I.normalAt(px, pz)[1] < 0.9 || I.maskAt(px, pz, 0) > 0.3 || blocked(px, pz, 0.9) || I.STREAMPTS.some(q => dist2(q[0], q[2], px, pz) < 14)) continue; const sc = dist2(x, z, hub.x, hub.z) + Math.abs(h - P.h) * 40; if (!best || sc < best.sc) best = { sc, x: px, z: pz, y: h, ry: Math.atan2(tx, tz) - s * 0.3 }; } } return best;
}
export function signKit() {
  const b = new Kit(); for (const k of YOLLAR) { const q = YER[k.id] && spot(YER[k.id]); if (!q) continue; LEV.push({ k, ...q }); b.push(q.x, q.y, q.z, q.ry); for (const s of [-1, 1]) b.box(s * 1.02, -0.4, 0, 0.1, 2.75, 0.1, { c: '#4a3529' }); b.box(0, 1.2, 0, 2.1, 1.06, 0.07, { c: '#1d1926', ao: 0, solid: false, b: 0.02 }); b.box(0, 2.3, 0, 2.3, 0.08, 0.26, { c: k.renk, ao: 0, solid: false }); b.colBox(0, 0, 0, 2.1, 2.2, 0.16); b.pop(); occupy(q.x, q.z, 1.3); } return b;
}
// ---------- uyarı levhaları ----------
export const TAB = [];
export function roadside(ax, az) { // verilen noktaya en yakın boş yol kenarı
  let best = null; for (const w of I.WALK) for (let i = 2; i < w.pts.length - 2; i++) { const [x, z] = w.pts[i], d = Math.hypot(x - ax, z - az); if (d > 34 || (best && d > best.d + 1)) continue; const [ux, uz] = w.pts[i - 2], [vx, vz] = w.pts[i + 2], l = Math.hypot(vx - ux, vz - uz) || 1, tx = (vx - ux) / l, tz = (vz - uz) / l; for (const s of [1, -1]) { const o = w.w + 1.05, px = x - tz * s * o, pz = z + tx * s * o, h = I.heightAt(px, pz); if (h < 1.3 || I.normalAt(px, pz)[1] < 0.88 || Math.abs(h - I.heightAt(x, z)) > 0.75 || I.maskAt(px, pz, 0) > 0.3 || blocked(px, pz, 0.7) || I.STREAMPTS.some(q => dist2(q[0], q[2], px, pz) < 20) || TAB.some(q => dist2(q.x, q.z, px, pz) < 100) || I.IDS.some(id => { const p = I.PLACES[id]; return id !== 'gol' && dist2(p.x, p.z, px, pz) < (p.r + 0.5) ** 2; })) continue; const sc = Math.hypot(px - ax, pz - az); if (!best || sc < best.sc) best = { sc, d, x: px, z: pz, y: h, ry: Math.atan2(x - px, z - pz) }; } } return best;
}
export function plaqueKit() {
  const b = new Kit(); LEVHA.forEach(([ad, lev], i) => { const q = roadside(...LEVHA_YER[i]); if (!q) { console.warn('levha yeri yok', ad); return; } TAB.push({ ad, lev, i, ...q }); b.push(q.x, q.y, q.z, q.ry); b.lathe(0, -0.3, -0.05, [[0.05, 0], [0.045, 2.2], [0.08, 2.23], [0.065, 2.33], [0, 2.37]], { c: '#2b2a33', k: K.metal, seg: 8 }); b.box(0, 1.08, 0, 1.24, 0.82, 0.05, { c: '#6b1524', ao: 0, solid: false, b: 0.02 }); b.colBox(0, 0, -0.05, 0.16, 2, 0.16); b.mark('lev' + i, 0, 1, 0.6); b.pop(); occupy(q.x, q.z, 0.8); }); return b;
}

// ---------- hepsini boya ----------
export function paintSigns(E) {
  const S = new Atlas(2048, 2048), M = new Atlas(2048, 660), Q = new Atlas(2048, 900);
  for (const q of LEV) { const r = S.cell(508, 256, (g, w, h) => { g.fillStyle = '#1d1926'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8a94a'; g.lineWidth = 4; g.strokeRect(11, 11, w - 22, h - 22); sembol(g, q.k.id, 104, 128, 76, '#e7dfe6', { lw: 5.4 }); fit(g, ROMA[q.k.no], 340, 54, 200, 40, { max: 36, c: '#d8a94a' }); fit(g, q.k.ad, 344, 116, 290, 76, { max: 60, lh: 1 }); fit(g, q.k.yer, 344, 192, 280, 50, { max: 34, wt: 500, f: A, c: '#cfc6d2' }); }); S.quad(r, off(at(q.x, q.y, q.z, q.ry), 0, 1.73, 0.037), 2.06, 1.03); }
  for (const q of TAB) { const r = Q.cell(336, 220, (g, w, h) => { g.fillStyle = '#efe9e2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a1426'; g.lineWidth = 7; g.strokeRect(13, 13, w - 26, h - 26); fit(g, q.ad, w / 2, 74, w - 48, 72, { max: 62, c: '#8a1426', lh: 1 }); fit(g, q.lev, w / 2, 152, w - 44, 88, { max: 42, wt: 700, f: A, c: '#2b2430', lh: 0.98 }); }); Q.quad(r, off(at(q.x, q.y, q.z, q.ry), 0, 1.49, 0.027), 1.2, 0.786); }
  const T_ = (w, h, t, m, W, H, o = {}) => { const r = S.cell(w, h, (g, a, b) => { if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, a, b); } fit(g, t, a / 2, b / 2 + (o.dy || 0), a - 24, b - 14, { max: b * 0.86, ...o }); }); S.quad(r, m, W, H); }; const L = (id, x, y, z, ry = 0, rz = 0) => { const p = I.PLACES[id]; return at(p.x + x, p.h + y, p.z + z, ry, rz); };
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; T_(700, 80, ['Haftada bir sterlin', 'Herkese eşit', 'Toprağın kirası', 'Meleğe de aynı'][i], L('pazar', Math.sin(a) * 1.862, 3.72, Math.cos(a) * 1.862, a), 2.4, 0.26, { c: '#5a3a1a', light: 'rgba(255,255,255,.6)' }); }
  T_(900, 170, 'Merak Evi', L('okul', 0, 3.86, -16.565), 3.7, 0.7, { c: '#5a4636', light: 'rgba(255,255,255,.5)' });
  T_(1100, 170, 'Hatalar Müzesi', L('muze', 0, 5.16, 11.57, 0, Math.PI), 4.4, 0.66, { c: '#fff4e2' }); // kapı ters takıldı, tabela da
  { const q = I.PLACES.atolye, m = at(q.x - 10, q.h, q.z - 11, 0.25); T_(1500, 200, 'Ölç, bir daha ölç, sonra kes.', off(m, 0, 2.75, -4.37), 7.6, 1, { c: '#fff3da' }); T_(1000, 90, 'Bacasız çalışır. Duanın yerini tutmaz.', off(m, 0, 2.02, -4.37), 5.4, 0.5, { c: '#ffe2b0', wt: 500, f: A }); }
  for (const n of ['levha1', 'levha2']) { const p = MARKS[n].p, m = at(p.x, p.y - 1.4, p.z, MARKS[n].ry); T_(700, 230, 'Kâtipsiz Mahalle', off(m, 0, 2.16, -0.655), 2.3, 0.62, { c: '#4a2f16' }); T_(700, 74, 'Kâğıt kuş giremez. Misafir girer.', off(m, 0, 1.75, -0.655), 2.1, 0.23, { c: '#5a3a1c', wt: 500, f: A }); }
  { const p = MARKS.ilan.p; T_(560, 340, 'Vampir ile kurt adamın davası cuma günü. Çorba var.', at(p.x, p.y + 0.175, p.z, MARKS.ilan.ry).multiply(new T.Matrix4().makeTranslation(0, 0, -0.355)), 1.4, 0.85, { c: '#4a2f16', max: 74 }); }
  if (MARKS.muhtarTabela) { const m = MARKS.muhtarTabela; T_(520, 96, 'Muhtarlık', at(m.p.x, m.p.y, m.p.z, m.ry), 1.7, 0.31, { c: '#f3ead2' }); } if (MARKS.buroTabela) { const m = MARKS.buroTabela; T_(820, 130, 'Girmek yasaktır', at(m.p.x, m.p.y, m.p.z, m.ry), 2.9, 0.46, { c: '#f3ead2' }); } void EV;
  for (const X of [S, Q]) E.scene.add(new T.Mesh(X.geometry(), lambert({ map: X.texture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { frag: { aomap_fragment: 'totalEmissiveRadiance += diffuseColor.rgb * uNight * .34 * uLamp;' } })));
  // yol taşları: beyaz çizilir, renk malzemeden gelir; sindirilen yolun taşı altına döner
  for (const t of TAS) { const r = M.cell(182, 290, (g, w) => { fit(g, ROMA[t.k.no], w / 2, 34, 150, 44, { max: 40 }); sembol(g, t.k.id, w / 2, 138, 74, '#fff', { lw: 6.4, dolu: false }); fit(g, t.k.ad, w / 2, 246, w - 10, 66, { max: 36, lh: 0.98 }); }); M.quad(r, off(at(t.x, t.y, t.z, t.ry), 0, 0.84, 0.123), 0.8, 1.275); }
  const map = M.texture(), geo = M.geometry(), all = [...M.i]; const mk = (col, frag, ids) => { const g = geo.clone(); g.setIndex(ids); const m = new T.Mesh(g, lambert({ map, color: col, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { frag })); m.receiveShadow = false; E.scene.add(m); return m; };
  const dark = mk('#3a3038', {}, all), gold = mk('#c98a1e', { aomap_fragment: 'totalEmissiveRadiance += vec3(1., .62, .18) * diffuseColor.a * (.1 + uNight * 1.1);' }, []);
  E.stelae = done => { const d = [], g = []; YOLLAR.forEach((k, i) => (done.has(k.no) ? g : d).push(...all.slice(i * 6, i * 6 + 6))); dark.geometry.setIndex(d); gold.geometry.setIndex(g); dark.visible = d.length > 0; gold.visible = g.length > 0; }; E.stelae(new Set());
}
export { fit, LEV };
