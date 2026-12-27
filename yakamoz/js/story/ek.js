// Yol üstünde rastlananlar: ortak taşıtlar, çoban Halime, körfezdeki şişe.
import { SORU } from '../content/codex.js';
import * as I from '../island.js';

export function ek(G) {
  const { E, S, au } = G; E.tas.acts(G);
  // sesler yalnız yakında duyulur
  E.yunus.ses = v => au.sfx('su', { v }); E.suru.ses = (v, s) => au.sfx('koyun', { v, s }); E.top.ses = v => au.sfx('top', { v });
  E.yunus.gor = () => { G.fis(E.U.uNight.value > 0.6 ? 'Yunuslar. Geçtikleri yer ışıyor, bak. Bunu ben yapmıyorum, deniz yapıyor.' : 'Yunuslar yanımıza geldi. Kimse çağırmadı, kayıtta da yok. Merak ettiler herhâlde.'); S.gor.yunus = 1; };
  let t = 0; E.top.oyuncu = () => { if (++t === 4) { G.fis('Seni takıma almışlar. Kura çekmediler bile.'); } };
  // çoban
  G.cast('halime', [270.6, -52.4], 0.9, 'dur', { talk: async () => { await G.hub('halime', 'Yavaş bas, küçük olan yeni uyudu. Sekiz baş burada, gerisi tepede. Hepsinin adı var. Benimki Halime.', [
    ['Hayvan fabrikaları gerçekten bitti mi?', ['Bitti. Eskiden bir çatının altında on bin hayvan durur, hiçbiri güneşi görmezmiş. Dedem anlatırdı, inanmazdım.', 'Şimdi etin çoğu hücreden. Pazarda soğuk dolapta durur. Tadına baktım, ayıramadım.']],
    ['O zaman bu sürü ne için?', ['Yün, süt, gübre. Bir de otu yiyorlar, yazın yangın çıkmıyor. Maaşımı bunun için alıyorum, yün yanında hediye.']],
    ['Hiç kesiyor musun?', ['Kesiyorum. Yılda birkaç kere, yaşlısını. Saklamıyorum, çocuklar da bilir. Yiyeceksen gözüne bakacaksın.', 'Bunu da yanlış bulan arkadaşım çok. Mecliste iki kere konuştuk, iki oy farkla geçti. Belki bir gün geçmez, o zaman ot yeriz.']],
    ['Tek başına sıkılmıyor musun?', ['Tek başına olmakla yalnız olmak ayrı şey. Hemşire Selim haftada bir çıkar, bir bardak ayran içer, “İyi misin?” der. İyiyim.']],
  ], 'Kolay gelsin', { again: 'Başka? Acelem yok, onların da yok.' }); await G.say('halime', 'Sana da. Patikadan git, otları ezme. Onlar kahvaltı.'); } });
  // şişedeki soru
  const M = G.M('sise'); if (S.gor.sise === 1) E.kits.sise.visible = false; G.act({ id: 'sise', mark: 'sise', h: 0.2, r: 1.9, pri: 0.3, on: () => S.gor.sise !== 1, label: () => (S.gor.sise ? 'Şişeye bak' : 'Şişeyi aç'), run: () => G.scene(async () => {
    G.frameObj(M.p.clone().setY(M.p.y + 0.1), { s: 0.3 }); au.sfx('cakil'); await G.wait(0.9); await G.ui.mektup({ yil: 2026, kim: 'İmza yok. Arkasında kurşun kalemle: “Cevabı bulan, şişeyi denize geri atsın.”', t: SORU }); const k = E.bird.on && !G.silent; if (k && !S.gor.sise) { await G.kat('Bu, bana sorulan soru. Kâğıdının aslını yüz yıldır bulamıyorduk.'); await G.kat('Cevap verdim sanıyordum. Bugün gezince anladım: Ben bir taslak verdim, cevabı buradakiler yaşadı.'); }
    const r = k ? await G.kat('Ne yapalım?', ['Şişeyi denize at', 'Burada kalsın']) : 0; if (r === 0) { S.gor.sise = 1; const h = E.kits.sise; if (h) h.visible = false; const a = Math.atan2(M.p.x - I.PLACES.adacik.x, M.p.z - I.PLACES.adacik.z); E.pl.yaw = a; G.shot([M.p.x - Math.sin(a) * 4 + 1.5, M.p.y + 2.2, M.p.z - Math.cos(a) * 4], [M.p.x + Math.sin(a) * 12, 0, M.p.z + Math.cos(a) * 12], 50); await G.wait(1); const p = G.tmp.set(M.p.x + Math.sin(a) * 11, 0.1, M.p.z + Math.cos(a) * 11); au.sfx('su'); E.fx.burst(p, 26, ['#f2fbff', '#ffffff'], { sp: 2, up: 3.2, grav: 8, size: 0.14, life: 1, add: false, a: 0.7 }); await G.wait(1.6); if (k) await G.kat('Güzel. Soru cevaptan uzun yaşar.'); G.ui.toast('Soru yeniden yola çıktı', '', 3000); } else { S.gor.sise = 2; if (k) await G.kat('Olur. Bir soruyu taşımak da iş.'); } G.save();
  }) });
}
