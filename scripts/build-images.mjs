// Görsel hattı: assets-src → public/img (AVIF + WebP, birden çok genişlik). Kullanım: node scripts/build-images.mjs
import sharp from "sharp";
import fs from "node:fs";
const SRC = "assets-src", OUT = "public/img";
fs.mkdirSync(OUT, { recursive: true });
const jobs = [
  { src: "renders/poster-hero.png", name: "poster-hero", widths: [640, 960, 1440], ratio: null, alpha: true },
  ...[1, 2, 3, 4].map((i) => ({ src: "renders/story-" + i + ".png", name: "story-" + i, widths: [640, 1280], ratio: 16 / 9 })),
  ...["g-sahil", "g-kapadokya", "g-tunel", "g-sarj", "g-studyo"].map((n) => ({ src: "gallery/" + n + ".jpg", name: n, widths: [640, 1280], ratio: 3 / 2 })),
];
const meta = {};
for (const j of jobs) {
  const input = sharp(SRC + "/" + j.src);
  const m = await input.metadata();
  for (const w of j.widths) {
    const h = j.ratio ? Math.round(w / j.ratio) : Math.round((w * m.height) / m.width);
    const base = sharp(SRC + "/" + j.src).resize(w, h, { fit: "cover", position: "centre" });
    await base.clone().avif({ quality: j.alpha ? 60 : 52, effort: 6 }).toFile(OUT + "/" + j.name + "-" + w + ".avif");
    await base.clone().webp({ quality: j.alpha ? 82 : 78, alphaQuality: 90, effort: 5 }).toFile(OUT + "/" + j.name + "-" + w + ".webp");
    meta[j.name + "-" + w] = [w, h];
  }
}
fs.writeFileSync(OUT + "/meta.json", JSON.stringify(meta, null, 1));
let total = 0;
for (const f of fs.readdirSync(OUT)) total += fs.statSync(OUT + "/" + f).size;
console.log("%d boyut · %s KB toplam", Object.keys(meta).length, (total / 1024).toFixed(0));
