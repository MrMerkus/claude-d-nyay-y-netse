# Araçlar

Depodaki klasörler:

| Klasör | Nedir | Sayfası |
| --- | --- | --- |
| `yakamoz/` | Yakamoz 2126, ilk ada (oyun) | https://claude.ai/artifact/R8Pw7VTYAqyN1xcFuU4Wxy |
| `vizyon/` | On iki karar, ilk adanın kitabı | https://claude.ai/artifact/Jun8M2cpo5pqevphvM53fr |
| `sis/` | Gri Sisin Adası, Lord of the Mysteries evrenindeki ada (oyun) | https://claude.ai/artifact/QWT8xeXi8fD2ufN8KVPTj3 |
| `kural/` | Yirmi İki Kural, ikinci adanın kitabı | https://claude.ai/artifact/1UTRqux1DrtfMHeQMVH7qG |
| `notlar/` | Dünya tasarımı ve araştırma kaynakları | |
| `lisanslar/` | Kullanılan kütüphane ve fontların lisansları | |

Oyunların derleme adımı yok, klasörü bir sunucudan açmak yeter. `yakamoz/dev.html`, `yakamoz/js/dev.js` ve `sis/deneme.html` yalnız geliştirme içindir, sayfalara yüklenmez.

## Yerelde açmak

```
node araclar/deneme/sunucu.cjs
```

İlk ada http://127.0.0.1:8123, sis adası http://127.0.0.1:8125 adresinde açılır.

## Metni değiştirince

Oyunların metni `yakamoz/js/content/` ve `sis/js/content/` içinde. İki kitap da bu metinlerden kurulur, `index.html` dosyalarını elle düzenleme:

```
node araclar/sayfa/vizyon.mjs
node araclar/sayfa/kural.mjs
node araclar/sayfa/bak.cjs kural      # kırık görsel ve yatay taşma denetimi
```

## Denemeler

Önce sunucuyu aç. Ekran görüntüleri `araclar/deneme/cikti/` içine düşer, depoya girmez. Playwright gerekir.

```
cd araclar/deneme
node sis/sis.cjs < sis/tam.kod              # 22 kart, 22 güç, final, sabah
node sis/kayit.cjs                          # kaydet, kapat, devam et
TOHUM=1 node sis/sis.cjs < sis/maymun.kod   # rastgele oynayan sabırsız oyuncu
node yakamoz/bot2.cjs hepsi evet            # ilk ada: evet, sinirli ya da hayir
node yakamoz/kayit.cjs
```

`sis/sis.cjs` standart girdiden aldığı `.kod` dosyasını oyunun içinde çalıştırır. `EKRAN=390x844`, `Q=dusuk`, `DOKUN=1` gibi ortam değişkenleri alır.

## Kütüphane

`vendor/three.min.js`, `araclar/kitaplik/giris.js` dosyasından paketlenir (three.js 0.187, three-mesh-bvh 0.9.18). Sürüm yükseltmek için `araclar` içinde `npm install`, sonra `npm run kitaplik`.
