// Adanın eski yerleri de görevde: müze, meclis, gözlemevi, fener, okul, atölye, sofra, tepe.
import * as T from '../../vendor/three.min.js';
import * as I from '../island.js';
import { MARKS } from '../kit.js';
import { ESER, NOBET, OYLAMA, YONTEM, ILAN } from '../content/duzen.js';
import { gozYap } from '../saray.js';
import { el } from '../ui.js';

const P = (id, x, y, z) => { const q = I.PLACES[id]; return new T.Vector3(q.x + x, q.h + y, q.z + z); };
export function yerler(G) {
  const { E, S, au, ui, guc } = G, is = (id, p, label, run, o = {}) => G.act({ id: 'yer:' + id, p, h: o.h ?? 1.1, r: 2.1, pri: -0.15, label, run, on: () => !G.finale, ...o }); const az = n => { guc.yuk = Math.max(0, guc.yuk - n); };
  // müze: sekiz Mühürlü Eser
  ESER.forEach(([no, ad, t, not], i) => { const M = MARKS['eser' + i]; if (!M) return; is('eser' + i, M.p.clone().setY(M.p.y + 0.4), `Bak: ${ad}`, async () => { au.sfx('ac'); S.gor['e:' + i] = 1; await ui.mektup({ yil: no, t: `${ad}. ${t}`, kim: not, dug: 'Vitrinde kalsın' }); if (i === 1) guc.yuk = Math.min(90, guc.yuk + 14); if (ESER.every((e, k) => S.gor['e:' + k]) && !S.gor.eserler) { S.gor.eserler = 1; G.fis('Müzeyi bitirdin. Bir hatayı sergilemek, onu bir daha yapmamanın en ucuz yolu.'); } }, { h: M.p.y - I.PLACES.muze.h + 0.4, r: 2.5, dy: 2.6 }); });
  // meclis: üç kâse
  for (const k of ['evet', 'sinirli', 'hayir']) { const M = MARKS['kase_' + k]; if (M) is('oy_' + k, M.p.clone(), () => `Taşını bırak: ${soru(S).ad[k]}`, () => oyVer(G, k), { h: 1, r: 1.8, on: () => !G.finale && !!soru(S) }); }
  // gözlemevi
  is('teleskop', P('gozlem', 0, 1, 3.4), 'Teleskoptan bak', () => teleskop(G), { h: 1, r: 2 });
  if (MARKS.sandalye) is('bos', MARKS.sandalye.p.clone(), 'Boş sandalyeye bak', () => ui.toast('Boş sandalye', 'Daha doğmamış olanın yeri. Bu evrende de ayırdık. Tahttan küçük, tahttan önemli.', 4600), { h: 0.9 });
  // fener
  let n = -1; const F = MARKS.anahtar; if (F) is('nobet', F.p.clone(), 'Nöbet defterini oku', async () => { n = (n + 1) % NOBET.length; au.sfx('ac'); const [yil, t] = NOBET[n]; await ui.mektup({ yil, t, kim: 'Yıldız nöbeti defteri. Yirmi iki yol, tek kule', dug: 'Defteri kapat' }); }, { h: 1.05 });
  // okul: Rol Yapma Yöntemi duvarda asılı
  const O = MARKS.ogretmen; is('yontem', O.p.clone().add(new T.Vector3(-Math.cos(O.ry) * 1.7, 1.2, Math.sin(O.ry) * 1.7)), 'Duvardaki kâğıdı oku', () => { au.sfx('ac'); const p = ui.panel('Rol Yapma Yöntemi', { w: 620 }); el('p', '', 'Kiliseler bunu yüzyıllardır saklıyor. Burada okulun duvarında asılı, köşesinde reçel lekesi var.', p.b); YONTEM.forEach((t, i) => { const m = el('div', 'madde', undefined, p.b); el('b', '', String(i + 1), m); const h = el('h3', '', t, el('div', '', undefined, m)); h.style.fontSize = '24px'; }); const s = el('p', '', 'Altında bir çocuk yazısı: “Ben kurttum. Şimdi Can’ım.”', p.b); s.style.cssText = 'margin-top:16px;font-style:italic'; }, { h: 1.2, r: 1.7 });
  // atölye: ilan panosu
  if (MARKS.meslek) is('ilan', MARKS.meslek.p.clone(), 'İş ilanlarına bak', () => { au.sfx('ac'); const p = ui.panel('İş ilanları', { w: 860 }); el('p', '', 'İksir şart değil. İyi komşu olmak şart.', p.b); const u = el('div', 'uc', undefined, p.b); for (const [a, t] of ILAN) { const q = el('div', '', undefined, u); el('b', '', a, q); q.append(t); } }, { h: 1.6, r: 2.6 });
  // çıpa yerleri: fısıltıyı dağıtan küçük duraklar
  const cipa = (id, p, label, baslik, L, o = {}) => { let i = Math.floor(Math.random() * L.length); is(id, p, label, async () => { au.sfx(o.ses || 'al'); az(100); ui.toast(baslik, L[i = (i + 1) % L.length], 4200); if (o.poz) { const q = E.pl; q.hold = o.poz; q.free = false; await G.wait(2.6); q.hold = null; q.free = !G.busy; } }, o); };
  cipa('sofra', MARKS.sofra.p.clone(), 'Sofradan çorba al', 'Çorba', ['Mercimek. Karşındaki perdeyi soruyor, yanındaki camı. Dava bu.', 'Biri kâseni doldurdu. Eli soğuktu. Teşekkür ettin, sevindi.', 'Tuzu eksik. Söyledin, bütün sofra sana baktı, sonra tuzu uzattılar.'], { h: 0.8, r: 3.4, ses: 'su' });
  cipa('havuz', P('sifa', 0, 0.5, 13.6), 'Havuzun başında nefes al', 'Dört say, tut, bırak', ['Fısıltı suya karıştı.', 'Selim uzaktan el salladı. Yanına gelmedi, sormadı. İyi geldi.', 'Suda ay var, kırmızı değil gibi.'], { h: 0.5, r: 2.4, ses: 'nefes', poz: 'yerde' });
  cipa('oda', MARKS.bosOda.p.clone(), 'Boş odada otur', 'Dua işlemeyen oda', ['Burada hiçbir tanrı duymaz. Bilerek böyle yaptık. İnsan bazen kendi sesini duymak istiyor.', 'Sessizlik. Senin sessizliğin, kimsenin değil.'], { h: 0.1, r: 2.2, ses: 'nefes', poz: 'yerde' });
  if (MARKS.ocak) cipa('ocak', MARKS.ocak.p.clone(), 'Ateşin başına otur', 'Kâtipsiz ateş', ['Kimse ne yazıldığını merak etmiyor. Patates közde.', 'Biri şarkı söylüyor. Sözlerini yanlış biliyor, kimse düzeltmiyor.'], { h: 0.3, r: 2.7, ses: 'cakil', poz: 'yerde' });
  { const M = MARKS.suAynasi; let i = 0; is('ayna', M.p.clone().add(new T.Vector3(0, 0, 4.9)), 'Suya bak', () => { au.sfx('ayna'); guc.yuk = Math.min(92, guc.yuk + 12); guc.son = 0; ui.toast('Su aynası', ['Yüzün. Senden bir saniye geç gülümsedi.', 'Yüzün. Şapkasını düzeltti. Sen düzeltmedin.', 'Yüzün. Bu sefer aynı anda. Rahatladınız, ikiniz de.'][i++ % 3], 4200); }, { h: 0.2, r: 2 }); }
  // Kâtipsiz Mahalle'ye kâğıt kuş girmez
  const eski = G.onregion; G.onregion = w => { eski?.(w); const s = w === 'katipsiz'; if (s === !!G.silent || G.finale) return; if (s) { ui.hush(); G.fq = []; if (!S.gor.sessiz) { S.gor.sessiz = 1; ui.toast('Kâtipsiz Mahalle', 'Kâğıt kuş girişte kaldı. Seni bekliyor.', 4200); } G.silent = true; E.bird.on = false; } else { G.silent = false; E.bird.on = true; E.bird.pos.set(E.pl.pos.x + 1, E.pl.pos.y + 3, E.pl.pos.z); } };
}
const soru = S => OYLAMA[(S.oy ||= []).length];
async function oyVer(G, k) {
  const { S, au, ui, E } = G, q = soru(S), no = S.oy.length; await G.scene(async () => {
    G.frameObj(MARKS['kase_' + k].p.clone(), { s: 0.7 }); if (await G.kat(`Bu gecenin sorusu: ${q.s}`, [`Taşımı bırakıyorum: ${q.ad[k]}`, 'Biraz daha düşüneyim']) === 1) return; au.sfx('cakil'); E.fx.burst(MARKS['kase_' + k].p, 12, ['#ffe2a0', '#fff'], { sp: 1, up: 1.4, size: 0.08 }); S.oy.push(k); G.save(); await G.kat(q.soz[k]);
    const oy = { ...q.oy }; oy[k]++; await new Promise(r => { const p = ui.panel('Sayım', { w: 720, onclose: r }); el('p', '', q.s, p.b); const c = el('div', 'cubuk', undefined, p.b), en = Math.max(...Object.values(oy)); for (const z of ['evet', 'sinirli', 'hayir']) { const d = el('div', '', undefined, c); d.style.setProperty('--r', oy[z] === en ? '#a81c30' : '#8b8198'); const s = el('span', '', undefined, d); el('span', '', q.ad[z] + (z === k ? ' (senin taşın)' : ''), s); el('b', '', String(oy[z]), s); el('i', '', undefined, d).style.width = oy[z] / 80 * 100 + '%'; } const w = el('p', '', undefined, p.b); w.style.marginTop = '18px'; el('b', '', `Kabul edilen: ${q.sonuc[0]}. `, w); w.append(q.sonuc[1]); const b = el('p', '', undefined, p.b); el('b', '', 'Bedeli: ', b); b.append(q.sonuc[2]); const a = el('div', 'ayk', undefined, p.b), t = el('button', 'dug', 'Tutanağa geç', a); t.type = 'button'; t.dataset.oto = 1; t.addEventListener('click', () => ui.pop(true)); });
    const kaz = Object.keys(oy).find(z => oy[z] === Math.max(...Object.values(oy))); await G.kat(kaz === k ? 'Senin tarafın kazandı. Kaybedenler dışarıda çay içiyor, küsmediler. Asıl başarı o.' : 'Kaybettin. Kimse seni dövmedi, adını da yazmadı. Yarın yine sorabilirsin. Düzen dediğim biraz bu.'); if (no === 2) await G.kat('Üç soru bitti. Yüz elli bir taştan biri seninkiydi. Az gibi görünür, bir oyla geçen kararları görsen şaşarsın.');
  });
}
// ay büyür, sonra göz kırpar
async function teleskop(G) {
  const { E, S, au } = G, c = P('gozlem', 0, 7.4, 1.2), d = E.sky.ayDir.clone(), gece = !S.bitti; await G.scene(async () => {
    await G.ui.fade(1, 300); G.ghost = true; const b = c.clone().addScaledVector(d, 60); E.cam.cut({ pos: c.clone().add(new T.Vector3(0, 6, -8)), look: b.clone().add(new T.Vector3(0, 6, -8)), fov: 15, speed: 99 }, true); await G.ui.fade(0, 500); await G.wait(1.4);
    if (!gece) { await G.say('aylin', 'Gündüz bakınca mavi. Gece bakanlar deftere “Sessiz” yazıyor. Üç satır, üçü de aynı.', null, { frame: false }); G.ghost = false; return; }
    if (S.gor.teleskop) { await G.say('aylin', 'Bu sefer kırpmadı. Ya da sen kırptığında o da kırptı. Yazıyorum, soru işaretiyle.', null, { frame: false }); G.ghost = false; return; }
    await G.say('aylin', 'Kızıl ay. Fazla uzun bakma, bakılmayı seviyor.', null, { frame: false }); const g = gozYap(E.scene); g.u.uCloud.value = E.U.uCloud.value; g.position.copy(E.camera.position).addScaledVector(d, 170); g.lookAt(E.camera.position); g.visible = true; au.sfx('fisil', { v: 1.8 }); await G.tween(1.1, t => { g.u.uO.value = t * 0.85; }); await G.wait(0.5); await G.tween(0.28, t => { g.u.uO.value = 0.85 * (1 - t); }); E.scene.remove(g); await G.wait(0.7); await G.say('aylin', '…', null, { frame: false }); await G.say('aylin', 'Gördün mü? Ben de gördüm. Adını bilmiyorum de. Ne olur, bilmiyorum de.', null, { frame: false }); S.gor.teleskop = 1; G.ghost = false;
  }); if (gece) { G.guc.yuk = Math.min(80, G.guc.yuk + 30); G.fis('Yazmadım. Bazı şeyler yazıldıkça oluyor. O işi başka bir kalem yapıyor.'); }
}
