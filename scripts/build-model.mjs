// Lisanslı kaynak modeli web için hazırlar.
// Kaynak: "Electric Fastback" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0.
// Değişiklikler: plaka AURVO plakasıyla değiştirildi, Meshopt → Draco, dokular WebP (en fazla 1024 px).
// Kullanım: node scripts/build-model.mjs <kaynak.glb> public/model/aurvo-halo.glb
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { dedup, prune, textureCompress } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import draco3d from "draco3dgltf";
import sharp from "sharp";
import fs from "node:fs";

const [src, out] = process.argv.slice(2);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "draco3d.encoder": await draco3d.createEncoderModule(),
});
const doc = await io.read(src);
const root = doc.getRoot();
for (const ext of root.listExtensionsUsed()) {
  if (["EXT_meshopt_compression", "KHR_mesh_quantization"].includes(ext.extensionName)) ext.dispose();
}

// Plaka: kaynak plaka dokusu yerine kurgusal AURVO plakası (aynı en-boy oranında).
for (const m of root.listMaterials()) {
  if (!/^Plate/.test(m.getName())) continue;
  const tex = m.getBaseColorTexture();
  // Kaynak doku 2×8 plakalık bir atlas; her hücre aynı kurgusal plakayla doldurulur.
  const [w, h] = tex?.getSize() ?? [512, 512];
  const cw = w / 2, ch = h / 8;
  let cells = "";
  for (let r = 0; r < 8; r++) for (let c = 0; c < 2; c++) {
    const x = c * cw, y = r * ch;
    cells += '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="' + (cw - 8) + '" height="' + (ch - 8) + '" rx="7" fill="#f1f2ee" stroke="#1b1f1d" stroke-width="3"/>' +
      '<text x="' + (x + cw / 2) + '" y="' + (y + ch * 0.72) + '" font-family="DejaVu Sans, sans-serif" font-size="' + ch * 0.56 + '" font-weight="700" letter-spacing="3" text-anchor="middle" fill="#1b1f1d">34 AVR 26</text>';
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><rect width="100%" height="100%" fill="#d9dbd6"/>' + cells + "</svg>";
  if (tex) tex.setImage(await sharp(Buffer.from(svg)).png().toBuffer()).setMimeType("image/png");
}
root.getAsset().copyright = '"Electric Fastback" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0 — modified for AURVO Halo (plate, compression)';

await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: "webp", quality: 85, resize: [1024, 1024] }));
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, encodeSpeed: 5, decodeSpeed: 5, quantizationBits: { POSITION: 14, NORMAL: 10, TEXCOORD: 12, COLOR: 8, GENERIC: 12 } });
await io.write(out, doc);
console.log("yazıldı", out, (fs.statSync(out).size / 1024 / 1024).toFixed(2) + " MB");
