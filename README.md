# AURVO Halo — animasyonlu tanıtım sayfası (UI/animasyon denemesi)

AURVO **kurgusal** bir elektrikli araç markasıdır. Tüm değerler, fiyatlar ve basın alıntıları örnektir. Görseller SVG ve WebGL ile çizilmiştir; harici varlık, font, hesap veya arka uç yoktur. Form ve kayıtlar yalnızca tarayıcıda çalışır, ağ isteği yapılmaz.

## Çalıştırma
```bash
npm ci
npm run dev        # http://127.0.0.1:5173
npm run build && npm run preview   # http://127.0.0.1:4173
```

## Kontroller
```bash
npm run lint && npm run typecheck && npm test   # ESLint (strictTypeChecked), tsc strict, Vitest + kapsam
npm run e2e                                    # Playwright: Chrome (/usr/bin/google-chrome), Firefox, WebKit + axe
node tests/tools/screens.mjs <çıktı-klasörü>   # ekran görüntüleri (önizleme 4173'te çalışmalı)
node tests/tools/perf-video.mjs                # rAF FPS ölçümü + kaydırma videosu
```

## Yapı
- `index.html` — anlamsal işaretleme, SVG araç sembolü (`#car`), tema/hareket ön betiği.
- `src/lib/` — saf, birim testli mantık (fiyat, menzil, URL/localStorage doğrulama, tema, matematik).
- `src/modules/` — DOM modülleri: tema, gezinme, pencere, yapılandırıcı, sayaçlar, WebGL hero, hareket (GSAP+ScrollTrigger+Lenis; yalnızca `prefers-reduced-motion: no-preference` iken dinamik yüklenir).
- `src/styles/` — token'lar (OKLCH, hareket süreleri/eğrileri), temel, bölümler.

## Erişilebilirlik ve hareket
- Hareket azaltıldığında: GSAP/Lenis yüklenmez, hikâye bölümü yapışkan değil, sayaçlar son değerde, WebGL tek kare.
- Döngüsel WebGL arka planı için duraklatma düğmesi (WCAG 2.2.2); ekran dışında/sekme gizliyken durur, yavaş cihazda çözünürlük düşer.
- Ortam değişkeni yoktur.
