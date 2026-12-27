// Yirmi iki temsilci, kartları, evlerin önündeki küçük işler.
import * as T from '../../vendor/three.min.js';
import { YOLLAR, YOL, YETER } from '../content/yollar.js';
import { SOHBET, SIFAT, FAL, MEZAR, SABAH } from '../content/sohbet.js';
import { MIRILTI } from '../content/sis.js';
import { CAST } from '../content/cast.js';
import { EV, KAIDE } from '../evler.js';
import { Kit, K, MARKS } from '../kit.js';
import { travel } from '../menus.js';
import { TAU } from '../util.js';

export const YERI = { marika: ['marika'], nermin: ['nermin'], dilek: ['dilek'], aylin: ['aylin'], selim: ['selim'], idil: ['ogretmen'], ishak: ['ishak'], esma: ['esma'], bahar: ['bahar'] };
const ek = (s, a) => s + (/[aeıioöuü]$/i.test(s) ? '’y' : '’') + a;
export const yer = (id, x, y, z) => { const e = EV[id], s = Math.sin(e.ry), c = Math.cos(e.ry); return new T.Vector3(e.x + x * c + z * s, e.y + y, e.z - x * s + z * c); };

export function yollar(G) {
  const { E, S, au, ui } = G; for (const k in SIFAT) CAST[k].rol = SIFAT[k]; Object.assign(CAST.kerem.look, { scale: 1.24 }); Object.assign(CAST.ozan.look, { parts: ['kisa', 'sakal', 'silindir', 'ceket'], top: '#3a2f58', bottom: '#1f1a2c', accent: '#8d7bd6' }); Object.assign(CAST.cevdet.look, { parts: ['kisa', 'biyik', 'silindir', 'ceket'], top: '#2b2833', bottom: '#2b2833', accent: '#6d6a78' }); Object.assign(CAST.deniz.look, { top: '#5a1f3e', bottom: '#2a1626', accent: '#b0487e', parts: ['uzun', 'atki', 'uzunetek'] }); Object.assign(CAST.tarik.look, { parts: ['kisa', 'ceket'], top: '#5a1a22', bottom: '#1f0c12', accent: '#8f2f3f' }); Object.assign(CAST.hasan.look, { top: '#e0a63a' }); Object.assign(CAST.ishak.look, { top: '#2b2f4a', bottom: '#232642', accent: '#33406e' }); Object.assign(CAST.sare.look, { top: '#5f6470', bottom: '#4a4038', accent: '#8a8f96' }); Object.assign(CAST.umay.look, { top: '#33524c', bottom: '#263a36' }); Object.assign(CAST.halime.look, { accent: '#b8273a' }); Object.assign(CAST.aras.look, { top: '#2f5f98', accent: '#7fb4e8' }); Object.assign(CAST.rustem.look, { accent: '#c43a2a' });
  for (const y of YOLLAR) {
    const id = y.kim, k = SOHBET[id], n = G.cast(id, (YERI[id] || [id])[0], undefined, 'dur', {}); n.yol = y.id; n.act = G.act({ id: 'k:' + id, npc: n, r: 2.7, label: () => `Konuş: ${CAST[id].ad}`, on: () => n.p.visible && !n.gone && !G.finale, run: async () => { const al = await G.talk(id, () => konus(G, y, k)); if (al) await G.kartAl(y.id); } });
    const P = KAIDE[y.id]; G.act({ id: 'kart:' + y.id, p: new T.Vector3(P.x, P.y + 1.2, P.z), h: 1.2, r: 2, pri: 0.25, label: () => (S.kart.includes(y.id) ? `Taşı: ${y.ad}` : `Kartı al: ${y.ad}`), on: () => S.el !== y.id && !G.finale, run: () => (S.kart.includes(y.id) ? (au.sfx('kart'), G.tasi(y.id), G.save()) : G.kartAl(y.id)) });
  }
  // yolu olmayan üç komşu
  for (const [id, at, yaw, pose] of [['tomris', 'tomris'], ['leyla', [MARKS.pay.p.x + Math.sin(MARKS.pay.ry) * 0.4 + 1.6, MARKS.pay.p.z + 0.2], MARKS.pay.ry], ['halil', 'halil', undefined, 'otur']]) { const k = SOHBET[id]; G.cast(id, at, yaw, pose || 'dur', { talk: async () => { await sabah(G, id); await G.hub(id, k.giris, k.s, k.bye); }, y: id === 'halil' ? MARKS.halil.p.y - 0.47 : undefined, sit: id === 'halil' ? 0.47 : undefined }); }
  evIsleri(G); seyirciler(G); cark(G); void ui;
}
const sabah = async (G, id) => { const g = G.S.gor; if (G.S.bitti && !g['b:' + id]) { g['b:' + id] = 1; await G.say(id, SABAH[id]); } };
// finalden sonra herkes kendi evine
export function evineDon(G) { for (const y of YOLLAR) { const n = G.npc[y.kim]; n.p.seat = undefined; n.pose = 'dur'; G.place(y.kim, (YERI[y.kim] || [y.kim])[0], undefined, 'dur'); } }
async function konus(G, y, k) {
  const { S } = G, id = y.kim, var_ = S.kart.includes(y.id), sindi = G.isDone(y.id); if (!S.gor['t:' + id]) { S.gor['t:' + id] = 1; for (const t of y.laf) await G.say(id, t); } await sabah(G, id);
  const son = sindi && !S.gor['s:' + id]; if (son) { S.gor['s:' + id] = 1; await G.say(id, k.son); }
  const n = Math.min(y.rol.n, Math.floor(S.rol[y.id] || 0)); const giris = sindi ? k.sor : var_ ? (n ? `Rolün nasıl gidiyor? ${n}, daha ${y.rol.n - n} var.` : `Kart sende. Rolü unutma: ${y.rol.t.replace(' (metre)', '')}.`) : k.sor;
  await G.hub(id, id === 'ishak' ? (sindi ? k.son : '…') : giris, [[`${y.ad} yolu burada ne iş yapar?`, [y.gorev]], ['Kuralınız ne?', [y.kural]], ['Kuralın bedeli ne?', [y.bedel]], ...k.s], var_ ? 'Kolay gelsin' : 'Kartı istiyorum', { again: id === 'ishak' ? '…' : ['Başka?', 'Sor, sor.', 'Başka ne merak ettin?'][y.no % 3], noai: k.noai });
  if (var_) return false; const r = await G.say(id, id === 'ishak' ? 'Taşın üstünde. Al.' : 'Kart şu taşın üstünde. Emanet, unutma. Kuralını okuyup öyle al.', ['Alıyorum', 'Sonra']); return r === 0;
}

// ---------- evlerin önündeki küçük işler ----------
function evIsleri(G) {
  const { E, S, au, ui } = G, is = (id, ev, x, y, z, label, run, o = {}) => { if (EV[ev]) G.act({ id: 'is:' + id, p: yer(ev, x, y, z), h: y - 0.1, r: 1.9, pri: -0.2, label, run, ...o }); }; const sira = {}; const sec = (k, L) => L[(sira[k] = (sira[k] ?? Math.floor(Math.random() * L.length)) + 1) % L.length];
  is('fal', 'cadir', 0, 1.02, -0.9, 'Küreye bak', () => { au.sfx('buyu', { i: Math.floor(Math.random() * 5) }); E.fx.burst(yer('cadir', 0, 1.1, -0.9), 20, ['#cfd8ff', '#8d7bd6'], { sp: 1, up: 0.8, size: 0.1 }); ui.toast('Küre', sec('fal', FAL), 4200); });
  // duvarsız kapılar: yandakiler birbirine, ortadaki hiç görmediğin bir yere
  const kd = [[-2.5, -1.1], [2.5, -1.1]]; kd.forEach(([x, z], i) => is('kapi' + i, 'kapi', x, 1.2, z + 0.3, 'Kapıdan geç', async () => { const [a, b] = kd[1 - i], p = yer('kapi', a, 0.16, b + 1.1), e = EV.kapi; au.sfx('kapi'); G.guc.parla(0.4, '#8fc4ff'); E.pl.place(p.x, p.y, p.z, e.ry); E.cam.yaw = e.ry + Math.PI; E.fx.burst(p.setY(p.y + 1), 26, ['#8fc4ff', '#fff'], { sp: 1.6, up: 0.6, size: 0.12 }); if (!S.gor.kapiSaka) { S.gor.kapiSaka = 1; G.fis('İki kapı birbirine açılıyor. Aras bununla saatlerce oynar.'); } }));
  is('kapi2', 'kapi', 0, 1.3, -2, 'Ortadaki kapıdan geç', async () => { const L = YOLLAR.filter(y => !S.gor['k:' + y.id]); const y = (L.length ? L : YOLLAR)[Math.floor(Math.random() * (L.length || 22))]; await travel(G, { id: y.id }); S.gor['k:' + y.id] = 1; G.fis(L.length ? 'Ortadaki kapı nereye açılacağını kendi seçer. Bugün burayı seçti.' : 'Kapı seni bildiğin bir yere bıraktı. Bilmediğin yer kalmamış.'); });
  is('oyun', 'sahne', 0, 0.5, 4.1, 'Otur, oyunu izle', () => oyun(G), { r: 2.6, on: () => !G.npc.deniz.gone });
  is('dilekce', 'buro', -0.4, 1.1, 0.6, 'İtiraz yaz', () => dilekce(G));
  is('kuyu', 'kuyu', 0, 1.2, -0.8, 'Kuyuya eğil', () => kuyu(G), { r: 2.4 });
  is('can', 'yangin', -1.7, 1.2, -0.5, 'Çanın ipini çek', () => { au.sfx('can', { v: 0.9 }); E.cam.shake = 0.08; for (const p of G.guc.yakin(22)) p.lookAt = [G.npc.rustem.p.x, G.npc.rustem.p.y + 3, G.npc.rustem.p.z]; G.bub = { p: G.npc.rustem.p, txt: sec('can', ['Yangın mı var? Yok. O zaman simit!', 'Çalma, millet terliğiyle geliyor.', 'Bak, komşu çıktı. Selam ver bari.']), t: 3.4 }; });
  is('kilic', 'safak', 0.3, 1.2, -2.7, 'Kılıcı kaldır', async () => { const p = E.pl; p.hold = 'egil'; p.free = false; au.sfx('cakil'); await G.wait(1.3); p.hold = null; p.free = !G.busy; if (G.guc.ak === 'dev') { E.cam.shake = 0.3; au.sfx('can2'); G.fis('Bir santim oynadı. Kimseye söyleme, sıra beklemeye başlarlar.'); } else G.bub = { p: G.npc.kerem.p, txt: sec('kilic', ['Kalkmaz. Yeri iyi zaten.', 'Belini kır da dedeme gidelim.', 'Dev boyunda dene istersen.']), t: 3.2 }; }, { r: 2.4 });
  is('mezar', 'mezar', -2.3, 0.7, 0.9, 'Mezar taşını oku', () => { au.sfx('cakil'); ui.toast('Mezar taşı', sec('mezar', MEZAR), 4600); }, { r: 1.7 }); is('mezar2', 'mezar', 0.3, 0.7, -1.7, 'Mezar taşını oku', () => { au.sfx('cakil'); ui.toast('Mezar taşı', sec('mezar', MEZAR), 4600); }, { r: 1.7 });
  is('dolunay', 'dolunay', 0, 1.2, 0.7, 'Kapıyı tıklat', () => G.scene(async () => { au.sfx('tokmak'); G.frameObj(yer('dolunay', 0, 1.4, 0.6), { s: 0.9, yaw: EV.dolunay.ry }); await G.wait(0.9); const r = await ui.say({ kim: 'Kapının ardından bir ses', renk: '#4a4038', t: 'Hırr. Pardon. Kim o?', secim: ['Çorba getirdim', 'Yanlış kapı'] }); await ui.say({ kim: 'Kapının ardından bir ses', renk: '#4a4038', t: r ? 'Olur öyle. Bu gece kimse doğru kapıda değil.' : 'Eşiğe bırak, sağ ol. Elim müsait değil. Yani pençem.' }); if (!r) { S.gor.corba = 1; G.guc.yuk = Math.max(0, G.guc.yuk - 40); } }));
  is('cay', 'isik', 2.2, 1.1, 0.4, 'Çay iç', async () => { au.sfx('al'); G.guc.yuk = Math.max(0, G.guc.yuk - 60); ui.toast('Çay', sec('cay', ['Demli. Fısıltı dağıldı.', 'İki şeker. Adını hatırladın.', 'Elin ısındı. Ay biraz soldu.']), 3000); });
  is('sise', 'aybahce', 2.2, 1.1, 0.5, 'Şişelere bak', () => ui.toast('Kırmızı şişe', sec('sise', ['Etiketinde “Vişne suyu. Gerçekten.” yazıyor.', 'Panzehir. Yanındaki de zehir değil, sirke.', 'Üstünde bir not: “Tatma, sor.”']), 4000));
  is('pencere', 'muhtar', 1.1, 1.3, 0.7, 'Pencereden bak', () => ui.toast('Muhtarlık', S.anahtar || S.bitti ? 'Çaydanlık tütüyor. Kim koymuş?' : 'Bir masa, bir çaydanlık, duvarda Türkçe bir takvim. Yaprağı hiç koparılmamış.', 4400));
  // yeter sayıdan sonra paspasın altı
  G.act({ id: 'paspas', mark: 'paspas', h: 0.14, r: 1.9, pri: 0.6, on: () => !S.bitti && !S.anahtar, label: 'Paspası kaldır', run: () => paspas(G) });
}
async function paspas(G) {
  const { S, au } = G; if (S.sindi.length < YETER) { au.sfx('al'); G.ui.toast('Paspasın altı', `Boş. Bir de not: “${YETER} kart sindirmeden gelme. Muhtar.”`, 4200); return; }
  await G.scene(async () => { { const e = EV.muhtar, a = yer('muhtar', 1.5, 1.75, 3.5), b = yer('muhtar', 0.55, 0.55, 0.9); G.shot(a, b, 44, 3); const q = yer('muhtar', -0.75, 0.14, 1.5); G.E.pl.place(q.x, q.y, q.z, e.ry + 2.4); } G.E.pl.hold = 'comel'; await G.wait(1); au.sfx('anahtar'); G.E.pl.hold = null; await G.kat('Yüz yirmi yıldır paspasın altında. Herkes biliyordu, kimse almadı. Buranın kilidi böyle çalışır.'); await G.kat('Bu anahtar odaya ait değil. Meclisin kubbesinin altında bir kapı var. Duvarsız, tek başına duruyor. Oraya ait.'); await G.kat('Yukarıda seni bekliyorlar. Aşağı inmek istersen, ben de beklerim. Acele yok.'); });
  S.anahtar = true; G.gl = null; G.goal(); G.save(); G.ui.toast('Muhtarın anahtarı', 'Meclis kubbesinin altındaki kapıya ait', 4200); G.hedef('sonkapi');
}

// kısa oyun: kötüye üç cümle hakkı
async function oyun(G) {
  const { E, au } = G; await G.scene(async () => {
    const M = MARKS.sahneOrta, e = EV.sahne, s = Math.sin(e.ry), c = Math.cos(e.ry), w = (x, y, z) => new T.Vector3(e.x + x * c + z * s, e.y + y, e.z - x * s + z * c); const p = w(0, 0, 4.1); E.pl.place(p.x, p.y + 0.02, p.z + 0, e.ry + Math.PI); const d = G.npc.deniz, t = G.npc.tarik; G.place('tarik', [w(1.2, 0, -1.8).x, w(1.2, 0, -1.8).z], e.ry - 0.5, 'bel', M.p.y); G.place('deniz', [w(-1.2, 0, -1.8).x, w(-1.2, 0, -1.8).z], e.ry + 0.5, 'dur', M.p.y); G.ghost = true; G.shot(w(0, 2.1, 6.6), w(0, 1.95, -2), 40, 60); const o = { frame: false, still: true }; au.sfx('can', { v: 0.4 }); await G.wait(0.8);
    const yuh = v => { for (const q of G.seyirci) { q.pose = v; q.talk = 1.4; } au.sfx('alkis', { v: 0.6 }); };
    t.p.pose = 'sevin'; await G.say('tarik', 'Ben kötülüğün ta kendisiyim! Bu köyün bütün simitlerini ben yedim!', null, o); yuh('sevin'); d.p.pose = 'bel'; await G.say('deniz', 'Susamlarını da mı?', null, o); t.p.pose = 'arka'; await G.say('tarik', 'Susamlarını da.', null, o); yuh('sevin'); d.p.pose = 'el'; await G.say('deniz', 'O hâlde cezan belli: Yarın sabah dörtte fırındasın.', null, o); t.p.pose = 'yerde'; await G.say('tarik', 'Hayır! Dört mü? Adalet olmaz olsun!', null, o); yuh('alkis'); await G.wait(1.2); await G.kat('Tarihte kötüler uzun konuşur. Burada üç cümle hakları var. Üçü de doldu.');
    G.ghost = false; G.place('deniz', 'deniz'); G.place('tarik', 'tarik'); for (const q of G.seyirci) q.pose = 'otur'; if (!G.S.gor.oyun) { G.S.gor.oyun = 1; G.guc.yuk = 0; }
  });
}
// itiraz: metin saklanır, finalde masaya konur
async function dilekce(G) {
  const { S, ai, au } = G; await G.scene(async () => {
    const r = await G.say('cevdet', S.itiraz?.length ? 'Bir itiraz daha mı? Ne güzel. Hangi kural?' : 'Bu adanın kurallarını bir kâğıt kuş yazdı. Yanıldığı yer çoktur. Sen hangisini beğenmedin?', null, { giris: { yer: 'İtirazını bir iki cümleyle yaz', max: 180, dug: 'Masaya koy' } }); const t = String(r || '').trim(); if (!t) { await G.say('cevdet', 'Boş dilekçe. Bu da bir tavır. Dosyaladım.'); return; }
    (S.itiraz ||= []).push(t); if (S.itiraz.length > 5) S.itiraz.shift(); G.save(); au.sfx('damga'); if (ai?.ok) { G.ui.say({ kim: CAST.cevdet.ad, renk: CAST.cevdet.renk, t: '…', sessiz: true }); const a = await ai.ask(`Bir ada sakini İtiraz Bürosu’na şu dilekçeyi verdi: “${t}”. Bu itirazı ciddiye al: En güçlü yanını söyle, varsa zayıf yanını da söyle, sonra masaya koyacağını belirt. En çok üç cümle.`, 'cevdet'); G.ui.closeSay(); await G.say('cevdet', a); } else await G.say('cevdet', 'Okudum. İki yerinden katılıyorum, bir yerinden rahatsız oldum. Rahatsız eden yer genelde doğru olandır. Masaya koyuyorum.');
    await G.kat('Ben de okudum. Yüz elli kişi okuyana kadar yanına “Haklı olabilir” yazıyorum.');
  });
}
async function kuyu(G) {
  const { au, guc } = G; await G.scene(async () => {
    G.frameObj(MARKS.kuyu.p.clone(), { s: 0.8 }); au.sfx('fisil', { v: 1.6 }); await G.wait(1); const ad = G.S.ad || 'misafir'; const r = await G.ui.say({ kim: 'Kuyu', renk: '#3a1a28', t: `${ad}, ${MIRILTI[Math.floor(Math.random() * MIRILTI.length)]}. Seni tanıyoruz. Bir kere “evet” de, yeter.`, secim: ['Evet?', 'Sus ve geri çekil'], sessiz: true }); if (r === 0) { guc.yuk = 80; guc.son = 0; au.sfx('fisil', { v: 2 }); await G.say('yorgo', 'Cevap verdin. Verdin, değil mi? Herkes bir kere verir. Otur, çorba iç, birine telefon et… yok, telefon yok. Birine sarıl.'); G.S.gor.kuyu = 1; } else { guc.yuk = 0; await G.say('yorgo', 'Aferin. En zor cevap o: Hiçbiri.'); }
  });
}
// sahnenin önündeki dört seyirci
function seyirciler(G) { G.seyirci = [0, 1, 2, 3].map(i => { const M = MARKS['seyirci' + i], p = G.E.ppl.add({ ...G.E.ppl.random(), x: M.p.x, y: M.p.y, z: M.p.z, yaw: M.ry, pose: 'otur' }); return p; }); }

// kura çarkı: sıradaki yolu seçer
function cark(G) {
  const { E, S, au } = G, M = MARKS.cark, b = new Kit(); b.solid = false; const R = 1.95; YOLLAR.forEach((y, i) => { const a = i / 22 * TAU, c = (i + 1) / 22 * TAU, P = (t, r, z) => [Math.sin(t) * r, Math.cos(t) * r, z], on = S.sindi.includes(y.id); const q = [P(a, 0.3, 0.04), P(c, 0.3, 0.04), P(c, R, 0.04), P(a, R, 0.04)]; b.poly(q, { c: y.renk }); b.poly(q.map(v => [v[0], v[1], -0.04]).reverse(), { c: '#4a3529' }); b.ball(Math.sin(a) * (R + 0.02), Math.cos(a) * (R + 0.02), 0.05, 0.05, { c: '#d8a94a', k: K.altin, seg: 6, ring: 5 }); void on; }); for (const r of [R, 0.32]) { const p = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r, 0.05]); } b.tube(p, 0.05, { c: '#d8a94a', k: K.altin, seg: 6, close: true }); } b.ball(0, 0, 0.08, 0.17, { c: '#d8a94a', k: K.altin, seg: 12, ring: 9 }); const m = b.mesh(E.kmat), g = new T.Group(); g.add(m); g.position.copy(M.p); g.rotation.y = M.ry; E.scene.add(g); let aci = 0;
  const don = async (hedef, sure = 3.4) => { const son = hedef === undefined ? Math.random() * TAU : (hedef + 0.5) / 22 * TAU, a0 = aci % TAU, a1 = son + TAU * 4; let onceki = 0; await G.tween(sure, t => { aci = a0 + (a1 - a0) * t; m.rotation.z = aci; const k = Math.floor(aci / TAU * 22); if (k !== onceki) { onceki = k; if (dyakin()) au.sfx('tik'); } }, t => 1 - (1 - t) ** 3); }; const dyakin = () => Math.hypot(E.pl.pos.x - M.p.x, E.pl.pos.z - M.p.z) < 30; G.carkDon = () => { if (!G.carkT) { G.carkT = 1; don(undefined, 2.2).then(() => { G.carkT = 0; }); } };
  G.act({ id: 'cark', p: M.p.clone().add(new T.Vector3(Math.sin(M.ry), 0, Math.cos(M.ry)).multiplyScalar(0.7)), h: 2.6, r: 2.4, pri: -0.1, on: () => !G.carkT, label: 'Çarkı çevir', run: async () => { const L = YOLLAR.filter(y => !S.sindi.includes(y.id) && !S.kart.includes(y.id)), y = (L.length ? L : YOLLAR)[Math.floor(Math.random() * (L.length || 22))]; G.carkT = 1; await don(y.no); G.carkT = 0; au.sfx('dogru'); if (!L.length) { G.fis(`${y.ad} çıktı. Zaten bütün kartlar sende, çark da biliyor.`); return; } G.fis(`Çark ${y.ad} dedi. ${ek(y.yer, /[aıou][^aeıioöuü]*$/i.test(y.yer) ? 'a' : 'e')} yürü, işaretledim.`); G.hedef(y.id); } });
}
void YOL;
