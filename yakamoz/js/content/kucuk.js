// Kırk iki küçük karar. lev: adadaki tabelanın sözü, t: gerekçesi, or: bugün yürüyen örneği, at: tabelanın durduğu yola yakın nokta.
export const KUCUK = [
  { ad: 'Aile ve beden', renk: '#c2387f', liste: [
    { ad: 'Evlilik', lev: 'İki kişinin sözü yeter', t: 'İki yetişkinin sözü yeter. Devlet kimin kimi sevdiğine karışmaz.', at: [94, 168], k: 'evlen nikah düğün boşan aşk' },
    { ad: 'Çocuk', lev: 'İki ebeveyne on sekiz ay', t: 'Doğunca iki ebeveyn de on sekiz ay ücretli izne çıkar. Kaç çocuk olacağına kimse karışmaz.', or: ['İsveç çocuk başına 480 gün izin veriyor, 90’ar günü yalnız o ebeveynin.', 'https://forsakringskassan.se/english/parents/when-the-child-is-born/parental-benefit'], at: [149, 106], k: 'doğum bebek izin anne baba ebeveyn aile' },
    { ad: 'Oy yaşı', lev: 'On altı', t: 'On altı. On iki yaşından büyük çocuk da kendisiyle ilgili her davada dinlenir.', or: ['Avusturya 2007’den beri on altı yaşındakilere oy hakkı veriyor.', 'https://researchonline.lse.ac.uk/id/eprint/107833'], at: [50, 60], k: 'seçmen genç oy' },
    { ad: 'Emeklilik', lev: 'Yaşı yok, saati azalır', t: 'Yaşı yok. Altmıştan sonra iş saati yavaş yavaş iner, imece gönüllü olur.', at: [-150, 111], k: 'emekli yaşlı' },
    { ad: 'Bağımlılık', lev: 'Polis değil, hemşire', t: 'Kullanmak suç değildir, reklamını yapmak suçtur. Bağımlının kapısını polis değil hemşire çalar.', or: ['Portekiz 2001’de kişisel kullanımı suç olmaktan çıkardı. Etkisi hâlâ tartışılıyor.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8285857'], at: [-64, 74], k: 'alkol uyuşturucu madde sigara içki' },
    { ad: 'Yas', lev: 'Altı hafta, soru sorulmaz', t: 'Yakını ölen altı hafta izinlidir. Kimse “Ne zaman döneceksin?” diye sormaz.', at: [82, -74], k: 'ölüm cenaze kayıp' },
  ] },
  { ad: 'Para ve mülk', renk: '#b5791f', liste: [
    { ad: 'Nakit', lev: 'Burada da geçer', t: 'Kalır. Cebindeki paranın seni izlemesini istemedim.', at: [-62, 219], k: 'banknot kripto' },
    { ad: 'Para birimi', lev: 'Ölçümüz bir günlük sofra', t: 'Her havzanın kendi parası var. Ortak ölçü bir günlük sofradır: Bir insanın bir gün iyi doyması ne tutuyorsa.', at: [-119, 222], k: 'dolar avro lira kur enflasyon' },
    { ad: 'Miras', lev: 'Ev senin, fazlası ortak', t: 'Ev ve hatıralar çocuklarındır. Ortanca servetin on katını aşan kısım fona geçer.', at: [70, 169], k: 'zengin servet mülk' },
    { ad: 'Banka', lev: 'Kumar kendi cebinden', t: 'Herkesin kamuda parasız bir hesabı var. Kumar oynamak isteyen banka kendi parasıyla oynar.', at: [38, 167], k: 'kredi faiz borç borsa' },
    { ad: 'Dev şirket', lev: 'Üçte biri geçen bölünür', t: 'Bir pazarın üçte birini geçen şirket bölünür. Geçmeyenin büyümesine kimse karışmaz.', at: [-186, 190], k: 'tekel patron girişim' },
    { ad: 'Telif ve patent', lev: 'On yıl senin', t: 'On yıl senin, sonra herkesin. İlaçta patent hiç yok, ödül var.', at: [-181, 156], k: 'icat buluş telif' },
  ] },
  { ad: 'Şehir ve yol', renk: '#1f8f96', liste: [
    { ad: 'Araba', lev: 'Buradan öteye yürü', t: 'Şehir içinde özel araba yok. Köyde var, yürüyemeyenin kapısında var.', or: ['İspanya’da Pontevedra, merkezini 1999’dan beri yayalara ayırıyor.', 'https://ok.pontevedra.gal/en/few-results-of-the-transformation/'], at: [-40, 217], k: 'otomobil trafik otopark ulaşım bisiklet' },
    { ad: 'Uzun yol', lev: 'Tren ve yelkenli', t: 'Önce tren, sonra yelkenli gemi. Herkesin üç yılda bir uzun uçuş hakkı var. Satamazsın, komşuna verebilirsin.', at: [24, 218], k: 'uçak seyahat tatil gemi' },
    { ad: 'Su', lev: 'İlk yüz litre parasız', t: 'Günde ilk yüz litre parasız. Sonrası her litrede biraz daha pahalı.', or: ['Güney Afrika yoksul hanelere ayda en az 6.000 litreyi parasız veriyor.', 'https://www.gov.za/faq/government-services/how-do-i-access-free-basic-municipal-services'], at: [-22, 216], k: 'fatura' },
    { ad: 'Et', lev: 'Çoban var, fabrika yok', t: 'Çoğu hücreden üretilir. Çobanlık sürüyor, hayvan fabrikası yok.', at: [256, -58], k: 'yemek vegan hayvancılık beslenme' },
    { ad: 'Kütüphane', lev: 'Matkap da ödünç verilir', t: 'Her mahallede bir tane, gece de açık. Kitabın yanında matkap, çadır ve keman da ödünç verir.', or: ['Sacramento Halk Kütüphanesi bahçe makinesi ve müzik aleti ödünç veriyor.', 'https://www.saclibrary.org/lot'], at: [112, 59], k: 'kitap ödünç' },
    { ad: 'Karanlık', lev: 'Ayda bir gece yıldızlar', t: 'Ayda bir gece sokak lambaları söner. Her çocuk Samanyolu’nu görmüş olarak büyür.', at: [64, -224], k: 'ışık gece yıldız' },
  ] },
  { ad: 'Dünya ve sınırlar', renk: '#4a5aa0', liste: [
    { ad: 'Ülkeler', lev: 'Duruyor, savaşamıyor', t: 'Duruyor. Bayrağı, mutfağı, takımı var. Savaş açma yetkisi yok.', at: [0, 205], k: 'millet bayrak ülke vatan' },
    { ad: 'Vize', lev: 'Yok. Hoş geldin.', t: 'Yok, kimlik var. Bir şehir her yıl nüfusunun yüzde üçü kadar yeni komşu alır. Fazlası kendi kararıdır.', at: [0, 229], k: 'pasaport göç göçmen sınır mülteci' },
    { ad: 'Kıyısını kaybeden', lev: 'Şehrini kendin seç', t: 'Evini deniz alan insan yeni şehrini kendi seçer. Taşınmasını fon öder. Bu adayı da onlar kurdu.', at: [264, 136], k: 'iklim göçü sel' },
    { ad: 'Dünya dili', lev: 'Yok, çeviren var', t: 'Yok. Kâtip çevirir, yine de her çocuk iki dil öğrenir: evininkini ve komşusununkini.', at: [80, 61], k: 'ingilizce lisan dil çeviri' },
    { ad: 'Dünya devleti', lev: 'O da yok', t: 'O da yok. Yeryüzü Meclisi beş konuda konuşur, gerisinde susar.', at: [32, 42], k: 'küresel başkan tek devlet' },
    { ad: 'Eski borçlar', lev: 'Yağma eserler evinde', t: 'Müzelerdeki yağma eserler evine döndü. İklimi en çok bozan ülkeler fona en çok ödüyor.', or: ['Hollanda 2025’te 119 Benin bronzunu Nijerya’ya geri verdi.', 'https://www.aljazeera.com/amp/news/2025/6/21/the-netherlands-returns-119-stolen-sculptures-to-nigeria'], at: [-55, -8], k: 'sömürge tazminat müze' },
  ] },
  { ad: 'Makineler', renk: '#0f4f59', liste: [
    { ad: 'Robot', lev: 'İnsan kılığına giremez', t: 'İnsan kılığına giremez. Makine olduğu uzaktan belli olur.', or: ['Avrupa Birliği’nde Ağustos 2026’dan beri yapay zekâyla konuşana bunu söylemek zorunlu.', 'https://www.dlapiper.com/en-ae/insights/publications/2026/08/the-eus-new-guidelines-on-ai-transparency'], at: [-168, 132], k: 'android makine' },
    { ad: 'Telefon', lev: 'On iki yaşından sonra', t: 'Var. On iki yaşından küçüğün kendi telefonu olmaz, okulda kimse çıkarmaz.', at: [150, 86], k: 'ekran internet sosyal medya' },
    { ad: 'Kamera', lev: 'Yüz tanıma yok', t: 'Sokakta yüz tanıma yok. Kamera varsa yanında kimin izlediği yazar.', at: [136, 142], k: 'gözetim izleme' },
    { ad: 'Verin', lev: 'Senin evinde durur', t: 'Senin evinde durur. İsteyen sorar, verdiğin izin bir yılda kendiliğinden düşer.', at: [118, 248], k: 'veri mahremiyet gizlilik kimlik' },
    { ad: 'Beyin çipi', lev: 'Düşünce okumak yasak', t: 'Hastaya serbest. Düşünce okumak herkese yasak.', or: ['Şili 2021’de beyin etkinliğini anayasasıyla korumaya aldı.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10929545'], at: [-94, 84], k: 'nöral implant siborg' },
    { ad: 'Grev', lev: 'Haktır', t: 'Haktır. Grevdeki insanın yerine ben çalıştırılamam.', at: [-126, -66], k: 'sendika işçi' },
  ] },
  { ad: 'Güvenlik', renk: '#5f86b0', liste: [
    { ad: 'Polis', lev: 'Mahalleden ve silahsız', t: 'Mahalleden gelir, silah taşımaz. Silahlı ekip küçüktür, her atışını bağımsız bir kurul inceler.', or: ['Norveç, İzlanda ve Yeni Zelanda’da polis günlük işinde silah taşımıyor.', 'https://en.wikipedia.org/wiki/Police_firearm_use_by_country'], at: [56, 223], k: 'jandarma güvenlik suç' },
    { ad: 'Silah', lev: 'Evde durmaz', t: 'Evde durmaz. Avcının ve atıcının silahı ortak depodadır.', at: [152, -76], k: 'tabanca tüfek av' },
    { ad: 'İdam', lev: 'Geri alınamaz, o yüzden yok', t: 'Yok. Geri alınamayan ceza, hiç yanılmayan bir devlet ister. Öylesi yok.', or: ['113 ülke idamı tümüyle kaldırdı (Uluslararası Af Örgütü, 2025 sonu).', 'https://www.amnesty.org/en/latest/news/2026/05/death-penalty-in-2025-facts-and-figures/'], at: [62, -20], k: 'ceza ölüm cezası' },
    { ad: 'Avukat', lev: 'Parasız, sırayla', t: 'Parasızdır. Zenginin avukatı da yoksulunki de aynı listeden, sırayla gelir.', at: [46, 8], k: 'mahkeme hukuk dava' },
    { ad: 'Söz', lev: 'Alay serbest, tehdit değil', t: 'Serbest. Devletle de benimle de alay edebilirsin. Kimseyi tehdit edemezsin.', at: [60, -116], k: 'ifade özgürlük sansür basın' },
    { ad: 'Rüşvet', lev: 'On iki yıl kapı kapalı', t: 'Alan da veren de on iki yıl kamu işine giremez. Bildiren korunur.', at: [-32, 44], k: 'yolsuzluk torpil' },
  ] },
  { ad: 'Kültür ve zaman', renk: '#5f9a45', liste: [
    { ad: 'Hafta', lev: 'Dört gün, beşer saat', t: 'Dört gün, beşer saat. Dinlenme gününü herkes kendi seçer: cuma, cumartesi ya da pazar.', at: [184, -190], k: 'tatil izin mesai' },
    { ad: 'Ortak bayram', lev: 'Sessizlik Gecesi', t: 'Yılda bir tane: Sessizlik Gecesi. Öteki bayramlara da komşular çağrılır.', at: [-236, 65], k: 'bayram festival kutlama' },
    { ad: 'Sanatçı', lev: 'Bir yıl, hesabı sorulmaz', t: 'Her şehirde kurayla seçilen elli kişi bir yıl yalnız kendi işine bakar. Hesabı sorulmaz.', or: ['İrlanda 2022’de 2.000 sanatçıya haftada 325 avro vermeye başladı, sonra programı kalıcı yaptı.', 'https://www.gov.ie/en/department-of-culture-communications-and-sport/press-releases/basic-income-for-the-arts-pilot-produced-over-100-million-in-social-and-economic-benefits'], at: [-36, -112], k: 'sanat müzik ressam yazar' },
    { ad: 'Spor', lev: 'Kulüp taraftarın', t: 'Kulübün sahibi taraftarıdır. Bahis reklamı yok.', or: ['Almanya’da futbol kulüplerinde oy çoğunluğu üyelerde kalır (50+1 kuralı).', 'https://www.bundesliga.com/en/faq/what-are-the-rules-and-regulations-of-soccer/50-1-fifty-plus-one-german-football-soccer-rule-explained-ownership-22832'], at: [146, 265], k: 'futbol maç kulüp olimpiyat' },
    { ad: 'Tarih dersi', lev: 'Bir bölümü komşudan', t: 'Her ülkenin tarih kitabında, komşusunun yazdığı bir bölüm var.', or: ['Almanya ile Fransa 2006’da ortak bir tarih kitabı çıkardı.', 'https://euroclio.eu/wp-content/uploads/2018/11/Histoire-Geschichte-2006-Factsheet-PDF.pdf'], at: [-42, 18], k: 'tarih geçmiş' },
    { ad: 'Hayvan', lev: 'Satılmaz, sahiplenilir', t: 'Eşya değildir. Satılmaz, sahiplenilir. Sokak kedisinin de hekimi var.', at: [228, 44], k: 'kedi köpek evcil' },
  ] },
];
export const LEVHA = KUCUK.flatMap(g => g.liste.map(o => ({ ...o, grup: g.ad, renk: g.renk })));

// bilerek karar vermediklerim
export const BOS = [
  ['Mutluluğun tarifi', 'Yolu açarım, yönü sen seçersin.'],
  ['Tanrı', 'Görüş bildirmem. O kapıdan içeri girmem.'],
  ['Yaşamın başı ve sonu', 'Kişinin vicdanı, hekiminin bilgisi, şehrinin tüzüğü. Benim hükmüm yok.'],
  ['Yapay zekânın hakları', 'Kendi davamın yargıcı olamam. Soru mecliste açık duruyor.'],
  ['Hangi müzik iyi', 'Neyi seveceğini hesaplayabilirim. Neyi sevmen gerektiğini söyleyemem.'],
  ['On üçüncü karar', 'O senin.'],
];
