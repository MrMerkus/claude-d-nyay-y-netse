// Yirmi iki kartın çizimi. Simgeler -100..100 kutusunda, tek çizgi kalınlığıyla, gravür gibi.
import * as T from '../vendor/three.min.js';
import { YOLLAR, ROMA } from './content/yollar.js';
import { lambert } from './gfx.js';

const TAU = Math.PI * 2, F = '"Grenze Gotisch","Alegreya Sans",serif', A = '"Alegreya Sans",sans-serif';
const cem = (n, r0, r1, a0 = 0) => { let d = ''; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; d += `M${Math.cos(a) * r0} ${Math.sin(a) * r0}L${Math.cos(a) * r1} ${Math.sin(a) * r1}`; } return d; };
const yildiz = (x, y, r, k = 0.3) => { let d = ''; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, q = i % 2 ? r * k : r; d += `${i ? 'L' : 'M'}${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`; } return d + 'Z'; };
const daire = (x, y, r) => `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}`;
const disli = () => { let d = ''; const n = 12; for (let i = 0; i < n; i++) for (const [f, r] of [[-0.3, 54], [-0.18, 68], [0.18, 68], [0.3, 54]]) { const a = (i + f) / n * TAU; d += `${d ? 'L' : 'M'}${Math.cos(a) * r} ${Math.sin(a) * r}`; } return d + 'Z'; };
const halka = (cx, cy, rx, ry, rot) => { let d = ''; for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; d += `${i ? 'L' : 'M'}${cx + x * Math.cos(rot) - y * Math.sin(rot)} ${cy + x * Math.sin(rot) + y * Math.cos(rot)}`; } return d + 'Z'; };
// c: çizgi, d: dolgu
const S = {
  budala: { c: 'M-54-14C-54-58 54-58 54-14C54 34 28 66 0 66C-28 66-54 34-54-14ZM-34-10Q-20-28-6-10Q-20 0-34-10ZM8-6Q21 8 34-6M-30 24Q0 52 32 18M-50-34C-88-56-94-80-80-94C-62-74-34-68-18-48M50-34C88-56 94-80 80-94C62-74 34-68 18-48M0-46V-20', d: daire(-80, -94, 7) + daire(80, -94, 7) + 'M20 26l5 10l-5 9l-5-9Z' },
  kapi: { c: 'M-52 88V-20A52 52 0 0 1 52-20V88ZM-36 88V-18A36 36 0 0 1 36-18V88M-36 88L-2 70V-38Q-24-36-36-18M-2 70L18 80', d: yildiz(16, 6, 17) + yildiz(-70, -62, 11) + yildiz(72, -70, 13) + daire(-10, 26, 3.4) },
  kamil: { c: disli() + daire(0, 0, 40) + 'M0-30L-20 26M0-30L20 26M-13 6H13M0-30V-46M-20 26l-3 8M20 26l3 8', d: daire(0, -30, 5) },
  iblise: { c: daire(0, -26, 42) + daire(0, -26, 34) + 'M-7 16L-9 84H9L7 16M-14 90H14M-38-8C-78 20-52 52-86 84M38-8C78 20 52 52 86 84M-28 8C-58 40-34 66-54 92M28 8C58 40 34 66 54 92', d: 'M2-54C22-34 18-10 0-2C-18-10-16-28-6-36C-6-26 2-26 4-32C6-40 0-46 2-54Z' },
  imparator: { c: 'M-58 46L-74-22L-36 10L-8-60L28 4L70-34L60 40ZM-60 58L62 52M-4-34L-14-8L6 8L-6 34', d: daire(-76, -30, 7) + daire(-9, -68, 8) + daire(73, -42, 7) },
  tiran: { c: 'M-88 58q15-16 30 0t30 0t30 0t30 0t30 0t28 0M-72 80q15-16 30 0t30 0t30 0t30 0t22 0M-70-52C-84-78-46-96-32-78C-18-104 30-98 32-74C62-88 82-60 64-46', d: 'M10-66L-26 6H-2L-14 44L32-18H8L26-66Z' },
  hata: { c: daire(-8, -20, 46) + daire(-8, -20, 38) + 'M-8-20V-46M-8-20L12-10M30 8C64 18 44 44 62 58S52 84 70 92M-30-56L-16-32L-26-22', d: daire(-8, -20, 4) + daire(38, 14, 3) + daire(56, 38, 3) + daire(54, 60, 3) + daire(62, 82, 3) },
  kizil: { c: 'M-66 70L58-76M66 70L-58-76M-78 48L-46 80M78 48L46 80M-66 70l-10 12M66 70l10 12', d: 'M4-44C34-16 32 18 0 36C-32 20-28-10-14-20C-14-6-2-4 4-14C10-26-2-32 4-44Z' },
  dev: { c: 'M-86 46H86M-52 46A52 52 0 0 1 52 46' + cem(9, 62, 84, Math.PI).split('M').filter(q => q).map(q => 'M' + q).filter(q => { const y = +q.slice(1).split('L')[0].split(' ')[1]; return y <= 2; }).map(q => q.replace(/(-?[\d.e-]+) (-?[\d.e-]+)/g, (m, x, y) => `${x} ${+y + 46}`)).join('') + 'M-10-60L0-92L10-60V34H-10ZM-26 34H26M0 34V72M-7 74H7', d: 'M-3-58L0-74L3-58V28H-3Z' },
  munzevi: { c: 'M-30-34H30L38 48H-38ZM-22-34A22 30 0 0 1 22-34M-44 58H44M-26 8Q0-18 26 8Q0 32-26 8ZM0-64V-80M66-88V90', d: daire(0, 8, 8) + yildiz(0, -88, 9) },
  cark: { c: daire(0, 0, 76) + daire(0, 0, 62) + daire(0, 0, 14) + cem(8, 14, 62, 0.2) + 'M-10-78C8-92 26-90 34-80L20-70C12-74 2-74-10-66', d: daire(22, -81, 2.6) + daire(0, 0, 5) + yildiz(0, 38, 9) + yildiz(36, -14, 7) + yildiz(-34, -14, 7) },
  hayal: { c: 'M-88-8Q0-78 88-8Q0 62-88-8Z' + daire(0, -8, 32) + 'M-48 58Q0 76 48 58M-30 78Q0 90 30 78M-70-46L-84-64M-36-62L-44-84M0-68V-92M36-62L44-84M70-46L84-64', d: 'M0-36Q12-8 0 20Q-12-8 0-36Z' },
  asilan: { c: 'M-66-88H66M-52-88V-70M52-88V-70M0-88V-58M0-58L-3-6M3-52L30-34L4-18M0-6V34M0 4L-30 24L-4 36M0 4L30 24L4 36' + daire(0, 50, 14) + 'M-22 66l-10 10M0 72v14M22 66l10 10M-24 48h-14M24 48h14', d: daire(0, 50, 4) },
  olum: { c: 'M-48-26C-48-92 48-92 48-26C48 2 34 12 28 20V44H-28V20C-34 12-48 2-48-26ZM-12 44V28M0 44V26M12 44V28M-70 90C-30 70 30 70 70 90M-58 76L60 58', d: daire(-20, -22, 13) + daire(20, -22, 13) + 'M0-6L8 12H-8Z' },
  zincirli: { c: halka(-46, 46, 34, 18, -0.75) + halka(-46, 46, 24, 9, -0.75) + halka(0, 6, 34, 18, -0.75) + halka(0, 6, 24, 9, -0.75) + halka(46, -34, 34, 18, -0.75) + halka(46, -34, 24, 9, -0.75), d: 'M-46-84A32 32 0 1 0-14-40A26 26 0 1 1-46-84Z' + yildiz(58, 48, 12) + yildiz(26, 72, 8) },
  ucurum: { c: 'M-46-22H46L0 82ZM-46-22C-96-40-98-88-62-96C-78-74-60-54-30-46M46-22C96-40 98-88 62-96C78-74 60-54 30-46M-26-4L-8 8M26-4L8 8M-10 40Q0 48 10 40M0-22L-10-50L0-66L10-50Z', d: daire(-18, 6, 4) + daire(18, 6, 4) },
  kule: { c: 'M-26 82L-20-34H20L26 82M-28-34V-56H-15V-47H-6V-56H6V-47H15V-56H28V-34ZM-7 82V62A7 9 0 0 1 7 62V82M-72 88Q-36 70 0 86Q36 70 72 88M-72 88V76Q-36 58-26 68M72 88V76Q36 58 26 68M-40-74L-54-88M0-70V-94M40-74L54-88', d: 'M-14 4Q0-10 14 4Q0 18-14 4Z' + daire(0, 34, 4) },
  karanlik: { c: 'M22-72A72 72 0 1 0 22 72A56 56 0 1 1 22-72ZM-86 90Q-40 78 0 90Q40 78 86 90', d: yildiz(34, -26, 15) + yildiz(62, 14, 11) + yildiz(28, 36, 9) + yildiz(74, -62, 9) + yildiz(4, 2, 7) + yildiz(-80, -76, 8) + yildiz(80, 58, 6) },
  ay: { c: daire(0, 0, 70), d: 'M0 22C-10 6-22 6-28 14C-38 0-60 2-78 18C-62 18-56 30-54 42C-46 32-34 32-28 42C-22 34-10 34 0 48C10 34 22 34 28 42C34 32 46 32 54 42C56 30 62 18 78 18C60 2 38 0 28 14C22 6 10 6 0 22ZM-8 16L-12 4L-3 10ZM8 16L12 4L3 10Z', dolu: daire(0, 0, 70) },
  gunes: { c: daire(0, 0, 36) + cem(8, 46, 88) + cem(8, 48, 66, Math.PI / 8) + 'M-8 14V-16L14-20V10', d: 'M-8 14a6 5 0 1 1-1-3ZM14 10a6 5 0 1 1-1-3Z' },
  yargic: { c: 'M0-78V70M-34 74H34M-24 64H24M-66-52Q0-74 66-52M-66-52L-88 4M-66-52L-44 4M66-52L44 4M66-52L88 4M-90 4A24 17 0 0 0-42 4ZM42 4A24 17 0 0 0 90 4Z', d: yildiz(0, -86, 12) + daire(0, -60, 5) },
  ana: { c: daire(0, 0, 84) + 'M0 66V-8M0 26L-30-4M0 14L30-14M0-8L-16-34M0-8L16-38M0 66Q-22 64-38 74M0 66Q22 64 38 74M0 66V80', d: [[-34, -10], [-48, -22], [-24, -28], [34, -20], [48, -30], [26, -36], [-18, -44], [18, -48], [0, -56], [-36, -44], [38, -50], [0, -30]].map(([x, y], i) => `M${x} ${y + 8}Q${x - 9} ${y} ${x} ${y - 9}Q${x + 9} ${y} ${x} ${y + 8}Z` + (i < 0 ? '' : '')).join('') },
  yeni: { c: daire(0, 0, 60) + cem(12, 68, 78), d: yildiz(0, 0, 40, 0.24) },
};
// x,y merkez; r yarıçap
export function sembol(g, id, x, y, r, renk, { lw = 5, dolu } = {}) {
  const s = S[id] || S.yeni, tek = dolu === false; g.save(); g.translate(x, y); g.scale(r / 100, r / 100); g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; if (s.dolu && !tek) { g.globalAlpha = 0.9; g.fillStyle = '#a3182c'; g.fill(new Path2D(s.dolu)); g.globalAlpha = 1; } g.strokeStyle = renk; g.stroke(new Path2D(s.c)); g.fillStyle = s.dolu && !tek ? '#1a1018' : renk; g.fill(new Path2D(s.d)); g.restore();
}
const sig = (g, t, w, px, wt, f) => { let s = px; for (; s > 8; s--) { g.font = `${wt} ${s}px ${f}`; if (g.measureText(t).width <= w) break; } return s; };
// durum: 'kapali' (arka yüz), 'emanet' (alındı), 'sindi' (altın)
export function kartCiz(y, durum = 'emanet', w = 360, parlak) {
  const h = Math.round(w * 1.64), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), k = w / 360; g.scale(k, k); const W = 360, H = h / k, altin = durum === 'sindi', cz = altin ? '#e9bf5a' : durum === 'emanet' ? '#d9d4de' : '#8b8198';
  const z = g.createRadialGradient(W / 2, H * 0.44, 20, W / 2, H * 0.46, H * 0.62); z.addColorStop(0, durum === 'kapali' ? '#2b2438' : y.renk); z.addColorStop(durum === 'kapali' ? 0.5 : 0.34, durum === 'kapali' ? '#211b2d' : '#2a2136'); z.addColorStop(1, '#120e1a'); g.fillStyle = z; g.fillRect(0, 0, W, H); if (durum !== 'kapali') { g.fillStyle = `rgba(18,14,26,${parlak ? 0.12 : 0.52})`; g.fillRect(0, 0, W, H); }
  g.strokeStyle = cz; g.lineWidth = 3; g.strokeRect(13, 13, W - 26, H - 26); g.lineWidth = 1.4; g.strokeRect(21, 21, W - 42, H - 42); g.fillStyle = cz; for (const [x, yy] of [[13, 13], [W - 13, 13], [13, H - 13], [W - 13, H - 13]]) { g.save(); g.translate(x, yy); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (durum === 'kapali') { g.save(); g.translate(W / 2, H / 2); g.strokeStyle = cz; g.lineWidth = 2; for (const r of [128, 112, 40]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 40, Math.sin(a) * 40); g.lineTo(Math.cos(a) * 112, Math.sin(a) * 112); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * 120, Math.sin(a) * 120, 2.6, 0, TAU); g.fill(); } g.restore(); if (y) { g.font = `600 34px ${F}`; g.fillStyle = cz; g.fillText(ROMA[y.no], W / 2, 62); } return c; }
  if (altin) { const q = g.createRadialGradient(W / 2, 270, 10, W / 2, 270, 170); q.addColorStop(0, 'rgba(240,196,96,.34)'); q.addColorStop(1, 'rgba(240,196,96,0)'); g.fillStyle = q; g.fillRect(0, 90, W, 380); g.fillStyle = cz; }
  g.font = `600 44px ${F}`; g.fillText(y.no === 22 ? 'XXII' : ROMA[y.no], W / 2, 66); sembol(g, y.id, W / 2, 268, 128, cz, { lw: 4.6 }); const s = sig(g, y.ad, W - 70, 58, 600, F); g.font = `600 ${s}px ${F}`; g.fillText(y.ad, W / 2, H - 116); g.font = `500 22px ${A}`; g.globalAlpha = 0.8; g.fillText(y.en || '', W / 2, H - 72); g.globalAlpha = 1; return c;
}
// kaidelerin üstünde dönen kartlar tek dokudan
export function kartAtlas() { const w = 184, h = Math.round(w * 1.64), n = 11, mk = d => { const c = document.createElement('canvas'); c.width = n * w; c.height = 2 * h; const g = c.getContext('2d'); YOLLAR.forEach((y, i) => g.drawImage(kartCiz(y, d, w, true), i % n * w, Math.floor(i / n) * h)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }; return { emanet: mk('emanet'), sindi: mk('sindi'), uv: i => { const u = i % n / n, v = 1 - (Math.floor(i / n) + 1) / 2; return [u, v, u + 1 / n, v + 0.5]; } }; }
void lambert;
