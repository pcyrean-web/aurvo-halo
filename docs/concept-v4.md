# AURVO Halo v4 — Deneyim konsepti

> Kurgusal marka. Tüm teknik değerler, fiyatlar ve basın alıntıları **örnektir**.

## Ürün ve ton
- **Ürün:** AURVO Halo — iki kişilik, makas kapılı elektrikli gran turismo (kurgusal). 800 V mimari, 712 km (WLTP, örnek), 10→80 % şarj 18 dk.
- **Kitle:** Tasarıma ve teknolojiye meraklı, sessiz lüks arayan sürücüler.
- **Ton (3 kelime):** sessiz · kesin · sinematik.
- **Görsel dil:** Spatial/Immersive 3D + Premium Minimalism. Tonlu koyu zemin (yeşil-petrol), tek vurgu rengi (İyon yeşili), ince çizgiler, büyük tipografi, düşük köşe yarıçapı.

## Ana fikir: "Tek sahne, tek araç"
Sayfanın arkasında **tek, kalıcı bir WebGL sahnesi** var. Kaydırma bir yönetmen gibi davranır: her bölüm bir **çekim**dir (kamera açısı, araç konumu, ışıklar, kapılar, yol, gece). Bölümler arasında kamera ve araç yumuşakça geçer; araç sayfa boyunca "yolculuk" yapar.

| Alternatif | Artı | Eksi | Karar |
|---|---|---|---|
| A. Bölüm başına ayrı canvas / model-viewer | Basit | Birden çok WebGL bağlamı, modeli birden çok kez yükleme, mobil GPU yükü | ✗ |
| B. Önceden render edilmiş kare dizisi (Apple tarzı) | Her cihazda aynı | 10–40 MB indirme, etkileşim yok, renk değişmez | ✗ |
| **C. Tek kalıcı Three.js sahnesi + kaydırmaya bağlı çekimler** | Tek model yükü, gerçek zamanlı boya, sürekli hikâye, talep üzerine render | Daha karmaşık yönetmen kodu | ✓ |

Araç her bölümde DOM'daki bir **"araç yuvası"na** (`data-car-slot`) oturur: kamera görüş kaydırması (view offset) ve uzaklığı yuvanın ekrandaki konumu/boyutundan hesaplanır. Böylece telefonda da masaüstünde de araç metinle çakışmaz.

## 3D model
- **Kaynak:** Khronos glTF-Sample-Assets **CarConcept** — CC-BY 4.0, Eric Chadwick / Darmstadt Graphics Group GmbH (2024); temeli Unity Fan'ın CC0 "Free Concept Car 004" modeli.
- **Temizlik (`scripts/build-model.mjs`):** Khronos/3D Commerce logoları (plaka, lastik yanağı, jant/fren/emblem emisyonu) kaldırıldı; plaka AURVO'ya özel; malzeme varyantları, iridescence ve transmission (mobilde pahalı ek geçiş) kaldırıldı; cam koyu yarı saydam; geometri meshoptimizer ile sadeleştirildi + **Draco**; dokular **WebP** (≤ 1024 px). 11,8 MB → ~1,2 MB.
- **Yükleme:** İlk boyamadan sonra boşta (idle) dinamik içe aktarma; ilerleme göstergesi; Save-Data / WebGL yok / hata durumunda kendi render'ımızdan üretilmiş **poster görseller**.

## Bölüm planı

| Bölüm | Görünen | Kullanıcı ne yapar | Ürün/sahne tepkisi | Duygu | Alternatifler (✗) → seçilen (✓) |
|---|---|---|---|---|---|
| **Menü** | İnce üst çubuk; bölümler bir **rota çizgisi** üzerinde duraklar; sağda canlı **kilometre sayacı** | Kaydırır, durağa tıklar; mobilde tam ekran rota menüsü | Aktif durak dolar, sayaç sahnedeki yol (odo) ile senkron artar | Yolculuk hissi, konum bilgisi | ✗ standart hamburger + stagger · ✗ yan çekmece → ✓ rota-durak menüsü + odometre |
| **Hero** | Stüdyoda Halo (gerçek zamanlı 3D), farlar "uyanır" | Sürükleyerek 360° döndürür; ok tuşlarıyla (slider) döndürür | Araç ataletle döner, farlar açılışta yanar, yavaş platform dönüşü (hareket izinliyse) | "Bu gerçek bir nesne" | ✗ tam ekran video · ✗ fotoğraf + paralaks → ✓ etkileşimli 3D |
| **Hikâye (yapışkan, ~5 ekran)** | "Bir gece, 712 km": 4 bölüm; araç yola girer, kamera etrafında döner, gece olur farlar yolu aydınlatır, varışta makas kapılar açılır | Kaydırır (scrub) | Araç sürer (tekerlekler döner, yol akar), kamera alçak yan → ön ¾ → arka ¾ → kuşbakışı, gece/far/fren lambası, kapı açılır | Sinematik, sessiz güç | ✗ yatay foto storyboard · ✗ patlatılmış parça görünümü → ✓ sürüş hikâyesi |
| **Teknik tur** | 4 sekme: Aerodinamik, Işık imzası, 800 V şasi, Kabin | Sekme seçer (ok tuşları, ARIA tabs) | Kamera ilgili parçaya uçar; farlar yanar / kapılar açılır / alçak alt açı | Mühendislik merakı | ✗ bento kart ızgarası · ✗ yapışkan liste → ✓ kamera odaklı teknik tur |
| **Menzil** | İstanbul merkezli menzil halkası, şehir noktaları | Hız, sıcaklık, klima ayarlar | Halka gerçek zamanlı büyür/küçülür, ulaşılabilir şehirler yanar, sayı canlanır; tablo alternatifi | Kaygıyı gideren şeffaflık | ✗ sayılan rakamlar · ✗ karşılaştırma çubuğu → ✓ etkileşimli menzil hesaplayıcı |
| **Yapılandırıcı** | Aynı 3D araç, ön planda | Boya, yüzey (parlak/saten/mat), jant, iç döşeme, batarya seçer; sürükler | **Gerçek zamanlı PBR malzeme değişimi**; iç döşeme seçilince kamera kabine, jant seçilince tekerleğe yaklaşır; fiyat ve menzil anlık; bağlantı paylaşma | Sahiplenme | ✗ fotoğraf çapraz geçişi · ✗ yalnızca renk örnekleri → ✓ canlı 3D yapılandırıcı |
| **Galeri** | Fotogerçekçi sahneler (aynı araç) | Sürükler/kaydırır; görsele tıklar | Yatay ray momentumla akar; tıklanan görsel **View Transition** ile tam ekrana büyür (yedek: diyalog) | Arzu | ✗ masonry ızgara · ✗ otomatik slayt → ✓ sürüklenen ray + paylaşılan öğe geçişi |
| **Basın** | Tek alıntı odakta, deste halinde | Sürükler/kaydırır, oklar, klavye | Kart yayla destenin arkasına gider; sıradaki öne gelir | Güven | ✗ kayan yazı (marquee) · ✗ 3'lü kart → ✓ alıntı destesi |
| **Test sürüşü (CTA + form)** | Ön ¾ araç, farlar; adımlı form (showroom, tarih, saat) | İmleci/parmağı gezdirir; formu doldurur | İmleç anahtar ışığı gezdirir (boyadaki yansımalar hareket eder); gönderimde araç **farlarını iki kez yakıp söndürür** (selamlama), canlı bölge ile onay | Davet | ✗ tek düğmeli banner · ✗ modal form → ✓ ürünle etkileşen sahne + satır içi form |
| **Footer** | Araç kuşbakışı park eder | "Başa dön"e basar | Sayfa başa kayarken araç geri vitesle hero'ya döner (yönetmen otomatik) | Kapanış | ✗ düz link listesi → ✓ park + geri vites |

## Hareket dili ve erişilebilirlik
- Süreler 160/280/520 ms; easing `cubic-bezier(.2,.7,.2,1)` ve `cubic-bezier(.6,0,.2,1)`; 3D'de üstel sönümleme (rate 5/s).
- **prefers-reduced-motion:** kaydırmaya bağlı kamera hareketi yok; hikâye yapışkan değil, her bölüm hareketsiz bir poster karesiyle; otomatik dönüş yok; sürükleme yine çalışır (kullanıcı başlatır).
- **Klavye:** 3D döndürme `role="slider"` (←/→, Home/End); sekmeler ok tuşları; galeri/deste düğmeleri; odak her zaman görünür.
- **GPU bütçesi:** tek bağlam; DPR mobil ≤ 1,5 / masaüstü ≤ 2; kare süresi > 24 ms ise DPR düşer; sahne durduğunda ve görünmezken render yok; gölge haritası yok (doku tabanlı temas gölgesi), transmission yok, sabit ışık sayısı (shader yeniden derleme yok).

## Tema
- Koyu: zemin oklch(0.17 0.012 165), 3 yüzey seviyesi, gövde ≥ 7:1, ikincil ≥ 4.5:1, kenarlık ≥ 3:1 (birim testle ölçülür).
- Açık: sıcak kırık beyaz zemin, beyaz kartlar, koyu yeşil `--accent-text`.


## Uygulama notu (v4 son durum)
- **GPU'suz cihaz kararı:** WebGL2 bağlamı `failIfMajorPerformanceCaveat` ile açılır; ayrıca çizici adı SwiftShader/llvmpipe/yazılımsal ise 3B sahne açılmaz, sahnemizden render edilmiş poster ve hikâye görselleri gösterilir (pil ve akıcılık için). `?gl=force` yalnızca test/ekran görüntüsü araçları içindir.
- **Mobil yapılandırıcı:** seçenek grupları sekmeli (Boya · Yüzey · Jant · İç · Batarya); araç her seçimde ekranda kalır.
- **Sis kameraya göre ölçeklenir:** dar ekranda kamera uzaklaşsa da araç soluklaşmaz.
