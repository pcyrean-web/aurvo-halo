// Üretilen fotogerçekçi araç görsellerinden (assets-src/*.jpg) optimize AVIF/WebP varlıkları üretir.
// Araç görselleri düz macenta (#FF00FF) zeminde üretildi; zemin kenardan başlayarak doldurma ile silinir (şeffaf kesim).
// Kullanım: node scripts/build-images.mjs
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";

const SRC = new URL("../assets-src/", import.meta.url).pathname;
const OUT = new URL("../public/img/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const colors = ["kutup", "obsidyen", "iyon", "kizil", "okyanus"];

async function cutout(id) {
  const { data, info } = await sharp(SRC + "car-" + id + ".jpg").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  // zemin rengi: dört köşe bölgesinin ortalaması
  let bg = [0, 0, 0], n = 0;
  for (const [x0, y0] of [[0, 0], [W - 40, 0], [0, H - 40], [W - 40, H - 40]]) for (let y = y0; y < y0 + 40; y++) for (let x = x0; x < x0 + 40; x++) { const p = px(y * W + x); bg = [bg[0] + p[0], bg[1] + p[1], bg[2] + p[2]]; n++; }
  bg = bg.map((v) => v / n);
  const dist = (p) => Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]);
  const T = 70; // zemin eşiği (gürültü payı)
  const isBg = new Uint8Array(W * H);
  const stack = [];
  const push = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (isBg[i]) return; if (dist(px(i)) < T) { isBg[i] = 1; stack.push(i); } };
  for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
  for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
  while (stack.length) { const i = stack.pop(); const x = i % W, y = (i / W) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  // kenar bandı: zemine 3 px içindeki piksellerde yumuşak alfa + renk sızıntısı (spill) giderme
  const alpha = new Uint8ClampedArray(W * H).fill(255);
  const out = Buffer.alloc(W * H * 4);
  const near = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && isBg[yy * W + xx]) return true; } return false; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; let a = 255; let c = px(i);
    if (isBg[i]) a = 0;
    else if (near(x, y, 3)) {
      const d = dist(c); a = Math.max(0, Math.min(1, (d - 45) / (T + 70 - 45))) * 255;
      const af = a / 255;
      if (af > 0.02) c = c.map((v, k) => Math.max(0, Math.min(255, (v - (1 - af) * bg[k]) / af)));
      // macenta sızıntısı: kırmızı/maviyi yeşile göre sınırla (kenar için)
      const g = c[1]; c = [Math.min(c[0], g + 6), g, Math.min(c[2], g + 6)];
    } else if (Math.min(c[0], c[2]) - c[1] > 22) {
      // Camın içinden görünen macenta zemin yansıması: nötr, koyu mavimsi cama çevir
      const g = c[1]; c = [g * 0.94, g, g * 1.1];
    }
    alpha[i] = a; out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = a;
  }
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (alpha[y * W + x] > 128) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  return { out, W, H, bbox: { minX, minY, maxX, maxY } };
}

const cuts = {};
for (const id of colors) cuts[id] = await cutout(id);
// Tüm renkler için ortak kırpma kutusu: görseller piksel hizalı kalır (çapraz geçiş için)
const u = Object.values(cuts).map((c) => c.bbox).reduce((a, b) => ({ minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) }));
const pad = 6;
const crop = { left: Math.max(0, u.minX - pad), top: Math.max(0, u.minY - pad), width: Math.min(1280, u.maxX + pad) - Math.max(0, u.minX - pad), height: Math.min(720, u.maxY + pad) - Math.max(0, u.minY - pad) };
const meta = { car: { width: crop.width, height: crop.height, widths: [480, 800, crop.width] }, colors };
for (const id of colors) {
  const c = cuts[id];
  const base = sharp(c.out, { raw: { width: c.W, height: c.H, channels: 4 } }).extract(crop);
  for (const w of meta.car.widths) {
    const r = base.clone().resize({ width: w, kernel: "lanczos3" });
    await r.clone().avif({ quality: 62, effort: 6 }).toFile(OUT + "car-" + id + "-" + w + ".avif");
    await r.clone().webp({ quality: 84, alphaQuality: 95, effort: 6 }).toFile(OUT + "car-" + id + "-" + w + ".webp");
  }
}
// Fotoğraf (zeminli) görseller
for (const [name, widths] of [["tunel", [640, 1280]], ["kabin", [576, 1152]]]) {
  const m = await sharp(SRC + "car-" + name + ".jpg").metadata();
  meta[name] = { width: m.width, height: m.height, widths };
  for (const w of widths) {
    const r = sharp(SRC + "car-" + name + ".jpg").resize({ width: w });
    await r.clone().avif({ quality: 55, effort: 6 }).toFile(OUT + name + "-" + w + ".avif");
    await r.clone().webp({ quality: 80, effort: 6 }).toFile(OUT + name + "-" + w + ".webp");
  }
}
writeFileSync(OUT + "meta.json", JSON.stringify(meta, null, 2));
console.log(JSON.stringify(meta));
