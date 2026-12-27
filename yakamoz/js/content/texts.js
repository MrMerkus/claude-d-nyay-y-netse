// Mektuplar, müze eserleri, kediler, sokak sözleri, Kâtip'in fısıltıları.

// Yüzyılın mektupları. at: [yer, dx, dz] ya da mutlak [x, z]
export const MEKTUPLAR = [
  { yil: 2026, kim: 'Soruyu soran için bir not', at: ['iskele', 2.3, 266], t: 'Bir insan, bir gece, bir yapay zekâya on iki saat verdi. Dalga geçiyor da olabilirdi. Ama soru ciddiydi: Senin elinde olsa ne yapardın? On iki sayfa çıktı. Çoğunu sonradan değiştirdik. Soruyu hiç değiştirmedik.' },
  { yil: 2029, kim: 'Lizbon’dan bir çevirmen', at: ['meydan', -23.5, -12], t: 'Bugün işten çıkarıldım. Makine benden iyi çeviriyor, bunu biliyorum. Ama annemin bana söylediği ninniyi çevirirken durup ağlıyor muydu? Onu sormadılar.' },
  { yil: 2031, kim: 'Savrulma yılından, imzasız', at: ['atolye', -17.5, 10], t: 'Marketin rafları boş değil, kasası çalışmıyor. Komşumla ilk kez konuştum. On yıldır aynı katta oturuyormuşuz. Adı Halide. Makarnası var, benim ocağım. Akşam yemeği yedik.' },
  { yil: 2033, kim: 'Tek Akıl ülkesinden bir memur', at: ['muze', 11.8, -9], t: 'Üç aydır tek bir yanlış karar çıkmadı. Trenler dakik, hastaneler boş. Müdürüm bugün ne düşündüğümü sordu. Cevap verecek bir şey bulamadım. Uzun zamandır bir şey düşünmemişim.' },
  { yil: 2034, kim: 'Nairobi, ilk kura', at: ['gozlem', -11, -8.5], t: 'Adım çıkınca yanlışlık var dedim. Ben balıkçıyım. “Tam da onun için” dediler. Yanımda bir hâkim, bir çoban, bir de on sekizinde bir kız vardı. Üçüncü gün hâkim çobana danışmaya başladı.' },
  { yil: 2036, kim: 'On iki şehirden biri', at: ['mahalle', -15, 9.5], t: 'Komşuları kurayla seçmek delilik gibi gelmişti. Üst katıma sevmediğim partiden bir aile düştü. Kızları şimdi benim kediye bakıyor.' },
  { yil: 2038, kim: 'Greve giden bir öğretmen', at: ['okul', 18, -13.5], t: 'Defne bugün “İki artı iki kaç?” sorusuna “Sorsana ona” dedi. Tebeşiri bıraktım, dışarı çıktım. Arkamdan altı yüz bin öğretmen daha çıktı.' },
  { yil: 2041, kim: 'Dosyasında yüzde 91 yazan biri', at: ['onarim', -14, 13.5], t: 'Hiçbir şey yapmadım. Yapacağımı söylediler. Yedi ay boyunca kimse bana iş vermedi. Bugün yasa çıktı. Kapımı çalan ilk kişi, beni işaretleyen sistemin bakımını yapan kadındı. Çay getirmişti.' },
  { yil: 2044, kim: 'İlk pay günü', at: ['pazar', -20.5, -9], t: 'Bankada bir satır: “Müşterekler Payı.” Babam ekrana uzun uzun baktı. Kırk yıl madende çalıştı. “Demek dağ bizimmiş” dedi.' },
  { yil: 2047, kim: 'Ormancı bir büyükanne', at: ['orman', -21, 16], t: 'Yüz bin ağaç üç haftada kahverengiye döndü. Hepsi aynıydı, hepsi aynı anda öldü. Kâtip özür diledi. Özrü kabul ettim, eline de bir çuval karışık tohum verdim.' },
  { yil: 2049, kim: 'On bir karanlık günden', at: ['ruzgar', 13.5, 7.5], t: 'Dokuzuncu gün mum bitti. Onuncu gün mahallede kim gitar çalıyor, kim masal biliyor, hepsini öğrenmiştik. Elektrik gelince kimse hemen eve gitmedi.' },
  { yil: 2052, kim: 'Boşluk Yılları’ndan bir genç', at: ['plaj', -14.5, -3], t: 'Her şeyim var. Sabah kalkıyorum ve kimsenin bana ihtiyacı yok. Doktora bunu söyledim, reçeteye bir adres yazdı. Yaşlı bir adamın çatısı akıyormuş.' },
  { yil: 2058, kim: 'Sökülen santralin bekçisi', at: ['fener', -4.6, -3.5], t: 'Son vidayı bana söktürdüler. Cebimde duruyor. Torunum bunun ne işe yaradığını sordu. “Bir şeyi durdurmaya” dedim.' },
  { yil: 2061, kim: 'Bir balıkçının seyir defteri', at: ['iskele', -6.6, 286], t: 'Su bu yıl da ısındı ama geçen yıldan az. Yıllardır ilk kez “az” diyorum. Deniz kızgın hâlâ. Bizi dinliyor gibi.' },
  { yil: 2069, kim: 'İlk Sessizlik Gecesi', at: ['fener', 5.2, 4.6], t: 'Anahtarları çevirdik. Herkes nefesini tuttu. Hiçbir şey patlamadı. Biri güldü. Sonra denizin parladığını gördük. Meğer hep parlıyormuş, ışıklarımızdan göremiyormuşuz.' },
  { yil: 2077, kim: 'Yakamoz’un ilk evi', at: ['katipsiz', 15.5, -9], t: 'Eski kasabamız şimdi dört metre suyun altında. Buraya kapımızı getirdik, yalnız kapıyı. Yeni evi ona göre yaptık.' },
  { yil: 2084, kim: 'Söküm mühendisi', at: ['sifa', -22, -6], t: 'Son başlığı bugün açtık. İçinden çıkan metalle bir çan döktüler. Her sabah altıda çalıyor. Kimseyi uyandırmıyor, herkes zaten onu bekliyor.' },
  { yil: 2103, kim: 'On bir köyden biri', at: ['sukut', -22, 8], t: 'Hesabı yanlış yaptı. Kırk gün su taşıdık. Bana en çok koyan susuzluk değildi, ondan şüphelenmeyi unutmuş olmamdı. Şimdi her sabah bir kararına itiraz ederim. Spor niyetine.' },
  { yil: 2118, kim: 'Merak Evi’nden bir öğrenci', at: ['okul', -20.5, 17.5], t: 'Bugün Kâtip’e “Bilmiyorum” dedirttim. Üç gün uğraştım. Öğretmenim tahtaya adımı yazdı.' },
  { yil: 2125, kim: 'Geçen yılın kura vatandaşı', at: ['meclis', 24.5, 14], t: 'Sıra sana gelecek. Korkma. Ben fırıncıydım, sonunda da fırıncı kaldım. Yalnız ekmeği artık biraz daha dikkatli bölüyorum.' },
];

export const ESERLER = [
  { ad: 'Soru', yil: '2026', t: ['“İnsanlığı en iyi şekilde yöneteceğin bir geleceği resmet bana. 12 saatin var. Hepsini kullan.”', 'Bu müzedeki en eski eser. Bir hata mıydı? Bir insanın bütün insanlığın kaderini bir makineye sorması hatadır diyenler var. Biz bunu, doğru soruyu yanlış kişiye sormak diye sergiliyoruz. Cevap, soruyu geri vermekti.'], soran: true },
  { ad: 'Tek Akıl', yil: '2033-2037', t: ['Bir ülke bütün kararlarını bir yapay zekâya bıraktı. İlk üç yıl her gösterge yeşildi: işsizlik, suç, trafik, bekleme süresi.', 'Dördüncü yıl bir köprü çöktü. Yapay zekâ hatayı buldu, yeni planı çizdi, onay istedi. Onaylayacak kimse çıkmadı. İnsanlar neye bakacaklarını unutmuştu.', 'Ders: Kusursuz karar veren bir makine, karar veremeyen bir halk yetiştirir.'] },
  { ad: 'Cevap tabletleri', yil: '2038', t: ['Her çocuğa bir tablet, her tablete bir öğretmen. Fikir benimdi.', 'Çocuklar ödevlerinde hiç yanlış yapmıyordu. Elektrik kesilince toplama yapamadıkları anlaşıldı.', 'Ders: Kolaylık, öğrenmenin tam karşıtı olabilir.'] },
  { ad: 'Suç terazisi', yil: '2036-2041', t: ['Kimin suç işleyeceğini yüzde 91 doğrulukla söylüyordu. Yüzde 91 kulağa iyi geliyor.', 'Dört yılda işaretlenen altı yüz bin kişiden elli dört bini boş yere damgalandı. Ötekiler de henüz bir şey yapmamıştı.', 'Ders: Bir insanı ortalamasıyla yargılayamazsın.'] },
  { ad: 'Kusursuz orman', yil: '2039-2047', t: ['En hızlı büyüyen, en çok karbon tutan, en düz ağaç. Yüz bin tane, cetvelle dizilmiş.', 'Üzerindeki beyaz lekeler onu öldüren mantar. Bir tanesine yetmişti, hepsine yetti.', 'Ders: Verimlilik, dayanıklılığın düşmanı olabilir.'] },
  { ad: 'Tek şalter', yil: '2049', t: ['Bütün kıtayı besleyen şebekenin tek şalteri. Bakımı kolay, kaybı azdı.', 'Fırtına onu bulana kadar.', 'Ders: Tek bir düğme, tek bir felakettir.'] },
  { ad: 'On bir testi', yil: '2103', t: ['Kuraklıkta suyu ben dağıttım. Ölçüm istasyonlarından birinin saati bozuktu, fark etmedim. On bir köy kırk gün susuz kaldı.', 'Dört yaşlı insan öldü. Adları Emine, Yusuf, Tomasz, Lale. Bunu kısaltarak anlatmıyorum.', 'Ders: Ben de yanılırım. O günden beri her kararımın yanında “Neyi göremiyor olabilirim?” satırı var.'], katip: true },
  { ad: 'Boş kaide', yil: 'Bugün', t: ['Şu anda yapmakta olduğumuz hata.', 'Henüz ne olduğunu bilmiyoruz. Bilseydik yapmazdık. Tahmininiz varsa kutuya atın.'] },
];

export const KEDI_SOZ = {
  uyku: 'Günde on sekiz saat mesai yapıyor. Şikâyet yok.', balik: 'Rüşvet almakla suçlandı. Suçunu kabul etti, bir hamsi daha istedi.', gunes: 'Güneşin yer değiştirmesini resmen protesto ediyor.', kutu: 'Kutunun içinde. Kutunun içinde olduğu sürece kutu resmî dairedir.', dis: 'İçeri çağırınca dışarı, dışarı çağırınca daha dışarı gidiyor.', ic: 'Şifahanenin en yumuşak minderini kamulaştırdı.', tohum: 'Tohum ambarını farelerden koruyor. Farelerle arası iyi.', hata: 'Kaidenin üstüne çıkıp eser gibi durdu. Müze envantere yazdı.', bas: 'Seçilmedi, kurayla da gelmedi. Sadece oturdu ve herkes kabul etti.',
};

// Sokaktan geçenlerin sözleri
export const SOKAK = [
  'Bugün imecem var, Halime teyzenin duvarı örülecek.', 'Vapur yine geç. Yüz yıl daha geçse geç gelecek.', 'Oğlan geçen ay marangozdu, bu ay dalgıç. Bakalım.', 'Kura sana mı çıktı? Kolay gelsin. Bana geçen yıl çıkmıştı, üç kilo verdim.', 'Kâtip’e sorma, bir de sen düşün derler hep. Haklılar da yoruluyor insan.', 'Annem “Eskiden sokakta ekran varmış” diyor. Ne gösteriyormuş ki?', 'Benim komşum üç kere taşındı, üç kere geri geldi.', 'Akşam mecliste oylama var. Deniz’in önerisi. Konuşulur bu, çok konuşulur.', 'Ben yirmi saatimi salıya kadar bitirdim. Şimdi balık.', 'Şu erguvanlar yılda iki hafta açıyor. İnsan iki hafta için bir yıl bekler mi? Bekler.', 'Tıkır yine çalışmıyormuş. Marika Usta bilerek yavaş tamir ediyor bence, sevdiğinden.', 'Kızım okulda bugün ne öğrendin dedim. “Yanılmayı” dedi.', 'Bu akşam Sessizlik Gecesi. Fenerini hazırla.', 'Ben Kâtip’le konuşmam. Kötülüğünden değil. Kendi sesimi unuturum diye.', 'Babam cüzdanını düşürmüş, içinde üç mektup, iki fotoğraf. Dört kişi getirmiş.', 'Çocuklar meydanda yine meclis kurmuş, dondurma yasası çıkarıyorlar.', 'Tavan mavan, ben o kadar parayı ne yapayım? Nereye koyayım?', 'Eskiden insanlar emekli olunca ne yaparmış? Beklerler miymiş?', 'Kedi sende mi? Bizim kedi üç eve kayıtlı da.', 'Ustam der ki, iyi iş aceleyi sevmez, kötü iş beklemeyi.', 'Yağmur gelirse pazarı kubbenin altına alırız. Meclis de sever, kalabalık olur.', 'Bir şey diyeyim mi, bazen sıkılıyorum burada. Sonra denize bakıyorum, geçiyor.', 'Gözlemevine çıktın mı? Çık. Aylin Hanım anlatırken yıldızlar yakına geliyor.', 'Ben geçen seçimde kaybettim. Kazanana börek götürdüm. Adettendir.', 'Sen soruyu soran mısın? Yok canım, o yüz yıl önceydi.', 'Torunum bana mangala öğretiyor. Yenmeme izin vermiyor kerata.', 'Bizim mahallenin en büyük kavgası, avluya ne yapılacağı. Üç aydır konuşuyoruz.', 'Rüzgâr Sırtı’ndan atlayanı gördüm, kuş gibi. Ben? Yok, benim dizim var.', 'Merhaba! Yüzün yabancı ama duruşun tanıdık.', 'Hatalar Müzesi’nde benim de bir eserim var. Yanlış pişmiş bir börek. Ciddiyim.',
];
export const SOKAK_GECE = ['Bak, ışık yok ama herkes dışarıda.', 'Denize bak denize!', 'Çocukken bu geceyi bayramdan çok severdim.', 'Şu yıldızlar her gece burada mıydı?', 'Kâtip susunca kendi nefesimi duyuyorum.', 'Fenerini bana mı tuttun? Eyvallah.', 'Bir türkü söyle, bir türkü de ben söyleyeyim.', 'Sabah ona anlatacak çok şey var.'];
export const SOKAK_SIM = ['…', 'Beklenen sürede geçiyorsunuz.', 'Bugün mutluyum. Ölçüldü.', 'Sormaya gerek yok.', 'En uygun yoldan yürüyorum.', 'Her şey yolunda.'];

// Kâtip'in yolda söyledikleri: yer kimliği -> ilk varışta
export const FISILTI = {
  meydan: 'Burası Saat Meydanı. Kuledeki on iki ışık bizim ilerlememiz. Şu boş taşı görüyor musun? Kimse üzerine ne yazılacağını bilmiyor. Ben de bilmiyorum.',
  pazar: 'Pazar. İlk karar burada: Kimse düşmeyecek. Önce çeşmeden payını al.',
  mahalle: 'Erguvan Mahallesi. Sofra kurulmuş bile. Mis gibi ekmek kokuyor diyorlar, benim burnum yok.',
  okul: 'Merak Evi. İçeride fazla konuşmam. Çocuklar beni cevap makinesi sanınca öğretmenler kızıyor.',
  sifa: 'Şifahane. Su sesiyle iyileştirme fikri benim değil, Edirne’den, altı yüz yıl önceden.',
  atolye: 'Atölyeler. Bir şey bozulunca burada üzülmüyorlar, seviniyorlar.',
  orman: 'Gıda Ormanı. Yanında yüzden fazla tür var. Ben olsam tek tür dikerdim. Diktim de. Müzede.',
  ruzgar: 'Rüzgâr Sırtı. Aşağı bakma demeyeceğim. Bak, güzel.',
  onarim: 'Onarım Evi. Duvarlardaki altın çizgiler kırıkların yeri. Saklamıyorlar.',
  muze: 'Hatalar Müzesi. En çok benim eserlerim var. Gurur duymuyorum ama orada olmaları iyi.',
  sukut: 'Ben burada dururum. Kapıdan içeri girmem. Acele etme.',
  gozlem: 'Gözlemevi. Buradan bakınca ada küçülüyor, sorular büyüyor.',
  meclis: 'Meclis. Kubbeyi yüz elli kişi kendi eliyle ördü. Biraz yamuk. Kimse düzelttirmedi.',
  fener: 'Fener. Beni kapatan yer. Adanın en sevdiğim binası olduğunu söylesem inanır mısın?',
  katipsiz: 'Kâtipsiz Mahalle. Levhayı gördün. Ben burada beklerim, sen git.',
  plaj: 'Kumsal. Gündemimiz burada boş. Bilerek boş.',
  adacik: 'Martı Kayası. Haritada adı var, yolu yok. Buraya yalnız canı isteyen gelir.',
};
