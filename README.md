# AURVO Halo v5 — tek sahneli 3B tanıtım sayfası (UI/animasyon denemesi)

AURVO **kurgusal** bir elektrikli araç markasıdır. Tüm değerler, fiyatlar ve basın alıntıları örnektir. Form ve kayıtlar yalnızca tarayıcıda çalışır; ağ isteği, hesap veya arka uç yoktur. Konsept ve bölüm planı: [docs/concept-v4.md](docs/concept-v4.md); v5 tasarım denetimi ve düzeltmeler: [docs/audit-v5.md](docs/audit-v5.md).

## Çalıştırma
```bash
npm ci
npm run dev                      # http://127.0.0.1:5173  (lab.html: yalnızca geliştirme için çekim test aracı)
npm run build && npm run preview # http://127.0.0.1:4173
npx vite build --base=/aurvo-halo/ --outDir ../ev-landing-pages --emptyOutDir   # GitHub Pages önizlemesi
```

## Kontroller
```bash
npm run lint && npm run typecheck && npm test   # ESLint (strictTypeChecked), tsc strict, Vitest + kapsam
npm run e2e                                    # Playwright: Chrome, Firefox, WebKit + axe (WCAG 2.2 AA) + düzen/boşluk testleri
node tests/tools/v4-shots.mjs <klasör> <url> 390x844 dark "ust,hikaye@0.5,teknik"   # bölüm ekran görüntüleri
```

## Mimari
- **Tek kalıcı Three.js sahnesi** (`src/stage/`): sayfanın arkasında tek WebGL2 canvas. Her `[data-shot]` bölümü bir "çekim"dir (`shots-def.ts`); kaydırma çekimler arasında yumuşak geçiş yapar, araç her bölümün `[data-car-slot]` alanına oturur (`src/lib/shots.ts: frameSlot/fitScale`). Talep üzerine çizim: sahne durunca döngü durur.
- **Model:** `public/model/aurvo-halo.glb` (1,15 MB, Draco + WebP doku). Kaynak ve işleme: `scripts/build-model.mjs` (logolar/plaka temizliği, KHR varyant/iridescence/transmission kaldırma, sadeleştirme, Draco).
- **UI modülleri** (`src/ui/`): her bölümün etkileşimi; aralarında tipli olay yolu (`src/lib/bus.ts`).
- **Saf mantık** (`src/lib/`): fiyat/URL/kayıt doğrulama, menzil, randevu doğrulama, OKLCH kontrast — birim testli.
- `tools/vite-lucide.ts`: Lucide ikonlarını derlemede satır içi SVG olarak gömer.

## Erişilebilirlik, hareket ve yedekler
- `prefers-reduced-motion`: hikâye durağan bölümler + fotoğraflar, otomatik dönüş yok; araç yine sürüklenebilir/klavyeyle döndürülebilir (`role="slider"`, ← → Home End).
- WebGL2 yoksa, Veri Tasarrufu açıksa veya model yüklenemezse `.no-3d`: sahnemizden render edilmiş poster/hikâye görselleri gösterilir.
- Mobil GPU bütçesi: DPR üst sınırı 2 (tüm cihazlarda MSAA açık), yavaş karede uyarlanabilir DPR düşürme, yavaş karede DPR düşürme, gölge haritası yok, sabit ışık sayısı, sekme gizliyken durma.

## Lisanslar ve atıf
- 3B model: **"Electric Fastback"** — vinish.dev, **CC BY 4.0** (https://vinish.dev/free-3d-models/realistic-cars; lisans bölümü: "released under Creative Commons Attribution 4.0 … If you change a model, say so"). Değişiklikler: plaka dokusu "34 AVR 26" ile değiştirildi, Draco + WebP ile sıkıştırıldı (3,64 MB → 0,74 MB), boya/jant/döşeme yeniden renklendirildi.
- Stüdyo ortam ışığı (HDRI): **"Studio Small 09"** — Sergej Majboroda, Poly Haven, **CC0** (https://polyhaven.com/a/studio_small_09, https://polyhaven.com/license). 1k .hdr, 1,58 MB.
- Galeri görselleri yapay zekâ ile üretilmiştir (gerçek bir aracı göstermez). Poster/hikâye görselleri kendi sahnemizden render edilmiştir.
- İkonlar: Lucide (ISC). three.js (MIT).
