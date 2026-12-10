# AURVO Halo — v5 tasarım denetimi (10 Ara 2026)

Kaynak: Furkan'ın gerçek iPhone ekran görüntüsü (3B açık, 390 px, koyu tema) + `?gl=force` ile 390×844, 430×932, 375×667 ve 1440×900 ekran görüntüleri (`ev-landing-shots/v5-audit/`). Ölçüt: talepkâr bir tasarımcı gözü; otomatik testlerin yakalamadıkları dahil.

Önem: **K** kritik (ucuz görünüm / bozuk yapı) · **Y** yüksek · **O** orta · **D** düşük.

## Genel / 3B görüntü
| # | Önem | Sorun | Karar |
|---|---|---|---|
| G1 | K | Araç düşük detaylı konsept model; boya düz, plastik, neon limon; yansıma yok | Yüksek detaylı, lisanslı yeni model + fiziksel boya (clearcoat, metalik pul) |
| G2 | K | Stüdyo ışığı/HDRI yok (RoomEnvironment), yansımalar sönük | Poly Haven CC0 stüdyo HDRI (PMREM) + ton eşleme |
| G3 | K | Siluet kenarları tırtıklı: mobilde DPR 1,5 sınırı | MSAA + DPR üst sınırı 2 (yavaş karede düşer) |
| G4 | K | Gövde altında siyah "etek" lekesi; zayıf, çirkin zemin gölgesi; araç yolda havada duruyor | Karartma düzlemi kaldırıldı; bulanık temas gölgesi (bir kez hesaplanan, araca bağlı) |
| G5 | Y | Hikâyede açılan kapılar teknik bölüme taşınıyor (kapı yarı açık araç) | Yeni modelde kapı yok; varış anı ışık imzası + kabin aydınlatmasıyla anlatılır |
| G6 | Y | Yapılandırıcıda (masaüstü) araç gece/sis tonunda karanlık | Yapılandırıcı çekimi stüdyo ışığında, gece 0 |
| G7 | O | Üst bilgide 4 öğe (logo, km sayacı, tema, menü) telefonda sıkışık | Sayaç küçültüldü, öğeler 44 px hizasına alındı |

## Bölüm bölüm
| # | Bölüm | Önem | Sorun | Karar |
|---|---|---|---|---|
| H1 | Hero | Y | Telefonda araç küçük; başlık–araç–metin arasında boş alan | Araç yuvası büyütüldü, dikey ritim sıkılaştırıldı |
| H2 | Hero | O | Eyebrow iki satıra kırılıyor ("…ELEKTRİKLİ GRAN / TURİSMO") | Tek satırlık kısa eyebrow |
| H3 | Hero | D | Sürükleme ipucu çok küçük mono yazı | Okunur boyut + ikon |
| S1 | Hikâye | Y | Her bölüm kartında aynı başlık ("Bir gece, 712 kilometre.") tekrar ediyor; kart ekranın %40'ını kaplıyor | Telefonda bölüm başlığı tek satırlık üst etikete indirildi, kart küçüldü |
| S2 | Hikâye | Y | Bölüm geçişinde iki metin üst üste soluk (okunmaz ara kare) | Çıkış–giriş sıralı geçiş (üst üste binme yok) |
| S3 | Hikâye | Y | Kapılar açılınca kırmızı iç döşeme "kırık model" gibi görünüyor | Kapı sahnesi kaldırıldı; ışık imzası "karşılama" animasyonu |
| T1 | Teknik | O | Araç bir önceki bölümün durumunu (açık kapı) taşıyor | Durum her çekimde sıfırlanır |
| R1 | Menzil | O | Şehir etiketleri ~9 px, eksen yazıları soluk | 12 px etiket, eksenlerde ikincil metin rengi |
| C1 | Yapılandırıcı | K | İki ayrı sekme satırı (Dış/Kabin/Jant + Boya/Yüzey/Jant/İç/Batarya) — "Jant" iki kez | **Tek sekme satırı**; kamera seçili sekmeden türetilir (Jant → tekerlek, İç → kabin) |
| C2 | Yapılandırıcı | K | Etkin hap "Dış" etiketini kırpıyor/örtüyor | Görünüm hapları kaldırıldı; sekmeler eşit genişlik, taşma yok |
| C3 | Yapılandırıcı | K | İki sütunlu uzun renk listesi ekranı dolduruyor, araç görünmez oluyor | Kompakt dairesel renk örnekleri tek satır + seçili ad/fiyat satırı; telefonda araç + seçenek + fiyat tek ekranda |
| C4 | Yapılandırıcı | Y | Fiyat özeti ekranın altında kayboluyor | Fiyat ve CTA seçeneklerin hemen altında |
| C5 | Yapılandırıcı | O | Masaüstünde görünüm hapları araç yuvasının altında ekran dışında kalabiliyor | Kaldırıldı (C1) |
| P1 | Basın | O | Kart içinde alıntı ile kaynak arasında büyük boşluk; masaüstünde solda büyük boş alan | Kart yüksekliği içeriğe göre, başlık ve deste üstten hizalı |
| P2 | Basın | D | Arkadaki deste kenarları "bozuk çizgi" gibi | Daha belirgin, düzenli katman ofseti |
| D1 | Test sürüşü | O | Araç bağlamsız havada | Temas gölgesi (G4) ile zemine oturur |
| F1 | Footer | Y | Tepeden görünen araç rastgele süzülüyor; üstte büyük boşluk | Arka 3/4 alçak "park" çekimi, farlar sönük; boşluk azaltıldı |
| F2 | Footer | D | Atıf metni çok küçük | Okunur boyut, yeni model atfı |
| A1 | Galeri / afiş | Y | Galeri, hikâye ve afiş görselleri eski (yeşil, makas kapılı) aracı gösteriyor — tutarsızlık | Afiş + hikâye kareleri yeni sahneden yeniden render; 5 galeri görseli yeni aracın render'ları referans alınarak yeniden üretildi |
| A2 | Metin | Y | Metinde "makas kapı" vaatleri (hero, hikâye, teknik kart, basın alıntısı) yeni modelde yok | Tümü "ışıkla karşılayan kabin" anlatımına çevrildi; alt metinler güncellendi |

## Durum (v5-quality dalı)
| # | Durum | Not |
|---|---|---|
| G1–G4 | ✅ | vinish.dev "Electric Fastback" (CC BY 4.0), MeshPhysical boya + pul normal haritası + vernik, studio_small_09 HDRI, MSAA + DPR 2, bulanık temas gölgesi; siyah etek yok |
| G5, T1, S3 | ✅ | Kapı yok; "welcome" ışık animasyonu (LED bandı, stop, ekranlar, kabin) |
| G6 | ✅ | Yapılandırıcı çekiminde gece 0, stüdyo ışığı (1440 koyu/açık görüntüleri) |
| G7 | ➖ | İncelendi; 390 px'te 4 öğe 44 px hizasında ve çakışma yok — değişiklik gerekmedi |
| H1–H3 | ✅ | Telefonda yuva 16/10 ve kenardan kenara, araç ~%13 büyük; eyebrow tek satır; ipucu 14 px sans |
| S1–S2 | ✅ | Telefonda tekrar eden h2 görsel olarak gizli (ekran okuyucuda duruyor); sıralı 160 ms çıkış → 260 ms giriş |
| R1 | ✅ | Telefonda SVG etiketleri ekranda ≥12 px; eksenler ikincil metin renginde |
| C1–C5 | ✅ | Tek `role=tablist` (Boya · Yüzey · Jant · Kabin · Batarya), 44 px dairesel örnekler, seçili ad + fiyat satırı, fiyat/CTA hemen altta; kamera sekmeyi izler |
| P1 | ✅ | Kart yüksekliği içeriğe göre; kaynak satırı kart dibinde |
| P2 | ➖ | Deste ofsetleri olduğu gibi bırakıldı (düşük öncelik) |
| D1 | ✅ | Temas gölgesiyle zemine oturuyor |
| F1–F2 | ✅ | Arka 3/4 alçak çekim, farlar kapalı (stoplar parlıyor); atıf 14 px, ikincil renk |
| A1–A2 | ✅ | Bkz. tablo |

## Doğrulama
Düzeltmeler 390×844, 430×932, 375×667, 1440×900, 1920×1080 ve iki temada yeniden çekilen ekran görüntüleriyle (`v5-*`) kontrol edilir; otomatik boşluk/taşma testleri korunur.
