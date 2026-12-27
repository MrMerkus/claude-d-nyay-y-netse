// Yazılar: on iki karar taşı, durak levhaları, duvar yazıları. Hepsi iki tuvalde, iki çizimde.
import * as T from '../vendor/three.min.js';
import * as I from './island.js';
import { Kit, K, MARKS } from './kit.js';
import { lambert } from './gfx.js';
import { occupy, blocked } from './city.js';
import { KARARLAR } from './content/codex.js';
import { LEVHA } from './content/kucuk.js';
import { dist2 } from './util.js';

const F = '"El Messiri","Alegreya Sans",serif', A = '"Alegreya Sans",sans-serif', PETROL = '#0f4f59';
export const fonts = () => Promise.race([Promise.all(['700 40px "El Messiri"', '500 40px "El Messiri"', '700 40px "Alegreya Sans"', '500 40px "Alegreya Sans"'].map(f => document.fonts.load(f, 'Yakamoz ğışçöü'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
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

// ---------- karar taşları: meydandan meclise çıkan yolun iki yanında ----------
export const TAS = KARARLAR.map((k, i) => { const s = i % 2 ? 1 : -1, z = 129.4 - (i >> 1) * 6.1, x = s * 6.5; return { k, x, z, ry: -s * 0.92 }; });
export function stelaeKit() {
  const b = new Kit(); for (const t of TAS) { const y = I.heightAt(t.x, t.z); t.y = y; b.push(t.x, y, t.z, t.ry); b.box(0, -0.5, 0, 1.75, 0.66, 0.72, { c: '#c9baa0', k: K.kesme }); b.box(0, 0.16, 0, 1.36, 1.78, 0.3, { c: '#f1ece2', k: K.mermer, b: 0.07 }); b.box(0, 1.94, 0, 1.5, 0.1, 0.4, { c: '#f1ece2', b: 0.03, solid: false }); b.mark('tas' + t.k.no, 0, 1, 0.9); b.pop(); occupy(t.x, t.z, 1); } return b;
}

// ---------- durak levhaları: yolun durağa girdiği yerde ----------
const LEV = [];
function spot(id) { // durağa giren yollarda, meydana en yakın giriş
  const P = I.PLACES[id]; let best = null; const hub = I.PLACES.meydan; for (const w of I.WALK) for (let i = 3; i < w.pts.length - 3; i++) { const [x, z] = w.pts[i], d = Math.hypot(x - P.x, z - P.z); if (Math.abs(d - (P.r + 2.5)) > 1.4) continue; const [ax, az] = w.pts[i - 3], [bx, bz] = w.pts[i + 3]; let tx = bx - ax, tz = bz - az; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (tx * (x - P.x) + tz * (z - P.z) < 0) { tx = -tx; tz = -tz; } for (const s of [1, -1]) { const o = w.w + 1.5, px = x - tz * s * o, pz = z + tx * s * o, h = I.heightAt(px, pz); if (h < 1.4 || I.normalAt(px, pz)[1] < 0.9 || I.maskAt(px, pz, 0) > 0.3 || blocked(px, pz, 0.9) || I.STREAMPTS.some(q => dist2(q[0], q[2], px, pz) < 14)) continue; const sc = dist2(x, z, hub.x, hub.z) + Math.abs(h - P.h) * 40; if (!best || sc < best.sc) best = { sc, x: px, z: pz, y: h, ry: Math.atan2(tx, tz) - s * 0.3 }; } } return best;
}
export function signKit() {
  const b = new Kit(); for (const k of KARARLAR) { const q = spot(k.id); if (!q) continue; LEV.push({ k, ...q }); b.push(q.x, q.y, q.z, q.ry); for (const s of [-1, 1]) b.box(s * 1.02, -0.4, 0, 0.1, 2.75, 0.1, { c: '#8d5c37' }); b.box(0, 1.2, 0, 2.1, 1.06, 0.07, { c: PETROL, ao: 0, solid: false, b: 0.02 }); b.box(0, 2.3, 0, 2.3, 0.08, 0.26, { c: k.renk, ao: 0, solid: false }); b.colBox(0, 0, 0, 2.1, 2.2, 0.16); b.pop(); occupy(q.x, q.z, 1.3); } return b;
}

// ---------- küçük kararlar: yol kenarına dağılmış kırk iki emaye tabela ----------
export const TAB = [];
export function roadside(ax, az) { // verilen noktaya en yakın boş yol kenarı
  let best = null; for (const w of I.WALK) for (let i = 2; i < w.pts.length - 2; i++) { const [x, z] = w.pts[i], d = Math.hypot(x - ax, z - az); if (d > 34 || (best && d > best.d + 1)) continue; const [ux, uz] = w.pts[i - 2], [vx, vz] = w.pts[i + 2], l = Math.hypot(vx - ux, vz - uz) || 1, tx = (vx - ux) / l, tz = (vz - uz) / l; for (const s of [1, -1]) { const o = w.w + 1.05, px = x - tz * s * o, pz = z + tx * s * o, h = I.heightAt(px, pz); if (h < 1.3 || I.normalAt(px, pz)[1] < 0.88 || Math.abs(h - I.heightAt(x, z)) > 0.75 || I.maskAt(px, pz, 0) > 0.3 || blocked(px, pz, 0.7) || I.STREAMPTS.some(q => dist2(q[0], q[2], px, pz) < 20) || TAB.some(q => dist2(q.x, q.z, px, pz) < 100) || I.IDS.some(id => { const p = I.PLACES[id]; return id !== 'gol' && dist2(p.x, p.z, px, pz) < (p.r + 0.5) ** 2; })) continue; const sc = Math.hypot(px - ax, pz - az); if (!best || sc < best.sc) best = { sc, d, x: px, z: pz, y: h, ry: Math.atan2(x - px, z - pz) }; } } return best;
}
export function plaqueKit() {
  const b = new Kit(); LEVHA.forEach((o, i) => { const q = roadside(...o.at); if (!q) { console.warn('tabela yeri yok', o.ad); return; } TAB.push({ o, i, ...q }); b.push(q.x, q.y, q.z, q.ry); b.lathe(0, -0.3, -0.05, [[0.05, 0], [0.045, 2.2], [0.08, 2.23], [0.065, 2.33], [0, 2.37]], { c: '#33474c', k: K.metal, seg: 8 }); b.box(0, 1.08, 0, 1.24, 0.82, 0.05, { c: o.renk, ao: 0, solid: false, b: 0.02 }); b.colBox(0, 0, -0.05, 0.16, 2, 0.16); b.mark('lev' + i, 0, 1, 0.6); b.pop(); occupy(q.x, q.z, 0.8); }); return b;
}

// ---------- hepsini boya ----------
export function paintSigns(E) {
  const S = new Atlas(2048, 2048), M = new Atlas(2048, 1240), V = 0.002;
  for (const q of LEV) { const r = S.cell(508, 256, (g, w, h) => { g.fillStyle = PETROL; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = q.k.renk; g.beginPath(); g.arc(82, 92, 44, 0, 7); g.fill(); fit(g, String(q.k.no), 82, 97, 80, 60, { max: 52 }); fit(g, q.k.id === 'meclis' ? 'Meclis' : q.k.yer, 142, 96, 338, 96, { max: 58, al: 'left', lh: 1 }); fit(g, q.k.slogan, w / 2, 196, w - 70, 72, { max: 31, wt: 500, f: A, c: '#dff0ec', lh: 1.1 }); }); S.quad(r, off(at(q.x, q.y, q.z, q.ry), 0, 1.73, 0.037), 2.06, 1.03); }
  const T_ = (w, h, t, m, W, H, o = {}) => { const r = S.cell(w, h, (g, a, b) => { if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, a, b); } fit(g, t, a / 2, b / 2 + (o.dy || 0), a - 24, b - 14, { max: b * 0.86, ...o }); }); S.quad(r, m, W, H); }; const L = (id, x, y, z, ry = 0, rz = 0) => { const p = I.PLACES[id]; return at(p.x + x, p.h + y, p.z + z, ry, rz); };
  // çeşme: dört yüzünde aynı söz
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; T_(700, 80, ['Hepimizin malı', 'Hepimize eşit', 'Toprağın kirası', 'Denizin payı'][i], L('pazar', Math.sin(a) * 1.862, 3.72, Math.cos(a) * 1.862, a), 2.4, 0.26, { c: '#6b4a1e', light: 'rgba(255,255,255,.7)' }); }
  T_(900, 170, 'Merak Evi', L('okul', 0, 3.86, -16.565), 3.7, 0.7, { c: '#7a6440', light: 'rgba(255,255,255,.55)' });
  // müzenin kapısı ters takıldı, tabelası da
  T_(1100, 170, 'Hatalar Müzesi', L('muze', 0, 5.16, 11.57, 0, Math.PI), 4.4, 0.66, { c: '#fff4e2' });
  { const q = I.PLACES.atolye, m = at(q.x - 10, q.h, q.z - 11, 0.25); T_(1500, 200, 'Atmak diye bir yer yok.', off(m, 0, 2.75, -4.37), 7.6, 1, { c: '#fff3da' }); T_(1000, 90, 'Her şey bir yere gider. Önce buraya getir.', off(m, 0, 2.02, -4.37), 5.4, 0.5, { c: '#ffe2b0', wt: 500, f: A }); }
  for (const n of ['levha1', 'levha2']) { const p = MARKS[n].p, m = at(p.x, p.y - 1.4, p.z, MARKS[n].ry); T_(700, 230, 'Kâtipsiz Mahalle', off(m, 0, 2.16, -0.655), 2.3, 0.62, { c: '#4a2f16' }); T_(700, 74, 'Kâtip giremez. Misafir girer.', off(m, 0, 1.75, -0.655), 2.1, 0.23, { c: '#5a3a1c', wt: 500, f: A }); }
  { const p = MARKS.ilan.p; T_(560, 340, 'Avlu üç aydır boş. Cuma yine konuşuyoruz. Çay var.', at(p.x, p.y + 0.175, p.z, MARKS.ilan.ry).multiply(new T.Matrix4().makeTranslation(0, 0, -0.355)), 1.4, 0.85, { c: '#4a2f16', max: 74 }); }
  const Q = new Atlas(2048, 1572); for (const q of TAB) { const r = Q.cell(336, 220, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.strokeStyle = q.o.renk; g.lineWidth = 7; g.strokeRect(13, 13, w - 26, h - 26); fit(g, q.o.ad, w / 2, 74, w - 48, 72, { max: 62, c: q.o.renk, lh: 1 }); fit(g, q.o.lev, w / 2, 152, w - 44, 88, { max: 42, wt: 700, f: A, c: '#24393f', lh: 0.98 }); }); Q.quad(r, off(at(q.x, q.y, q.z, q.ry), 0, 1.49, 0.027), 1.2, 0.786); }
  for (const X of [S, Q]) E.scene.add(new T.Mesh(X.geometry(), lambert({ map: X.texture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { frag: { aomap_fragment: 'totalEmissiveRadiance += diffuseColor.rgb * uNight * .22 * uLamp;' } })));
  // karar taşları: beyaz çizilir, renk malzemeden gelir; biten durağın taşı altına döner
  for (const t of TAS) { const r = M.cell(334, 440, (g, w, h) => { fit(g, String(t.k.no), w / 2, 92, 200, 130, { max: 118 }); g.fillStyle = '#fff'; g.fillRect(w / 2 - 46, 160, 92, 5); fit(g, t.k.slogan, w / 2, 306, w - 26, 250, { max: 50, lh: 1.16 }); }); M.quad(r, off(at(t.x, t.y, t.z, t.ry), 0, 1.06, 0.153), 1.26, 1.66); }
  const map = M.texture(), geo = M.geometry(), all = [...M.i]; const mk = (col, frag, ids) => { const g = geo.clone(); g.setIndex(ids); const m = new T.Mesh(g, lambert({ map, color: col, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { frag })); m.receiveShadow = false; E.scene.add(m); return m; }; void V; void K;
  const dark = mk('#5a4630', {}, all), gold = mk('#c98a1e', { aomap_fragment: 'totalEmissiveRadiance += vec3(1., .62, .18) * diffuseColor.a * (.1 + uNight * 1.1);' }, []);
  E.stelae = done => { const d = [], g = []; KARARLAR.forEach((k, i) => (done.has(k.no) ? g : d).push(...all.slice(i * 6, i * 6 + 6))); dark.geometry.setIndex(d); gold.geometry.setIndex(g); dark.visible = d.length > 0; gold.visible = g.length > 0; }; E.stelae(new Set());
}
// oyun içinde sonradan yazılan tek levha
export function plate(t, w, h, o = {}) { const c = document.createElement('canvas'); c.width = o.px || 512; c.height = Math.round(c.width * h / w); const g = c.getContext('2d'); fit(g, t, c.width / 2, c.height / 2, c.width - 30, c.height - 20, { max: c.height * 0.7, ...o }); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), lambert({ map: x, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); }
export { fit, LEV };
