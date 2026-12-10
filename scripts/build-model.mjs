// Lisanslı kaynak modeli (Khronos CarConcept, CC-BY 4.0) web için hazırlar:
// logo dokularını kaldırır, pahalı uzantıları sadeleştirir, dokuları WebP'ye, geometriyi Draco'ya sıkıştırır.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { dedup, prune, weld, simplify, textureCompress, resample } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import draco3d from "draco3dgltf";
import sharp from "sharp";
import fs from "node:fs";

const [src, out] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "draco3d.decoder": await draco3d.createDecoderModule(),
  "draco3d.encoder": await draco3d.createEncoderModule(),
});
const doc = await io.read(src);
const root = doc.getRoot();

// 1) Malzeme varyantları ve iridescence: yapılandırıcı boyayı çalışma zamanında değiştirir.
for (const ext of root.listExtensionsUsed()) {
  if (["KHR_materials_variants", "KHR_materials_iridescence", "KHR_materials_transmission"].includes(ext.extensionName)) ext.dispose();
}

// 2) Logolar: plaka, jant/fren/ayna/emblem emisyonu ve lastik yanağı dokusu.
const plateSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" fill="#f2f2ee"/><rect x="6" y="6" width="500" height="116" rx="10" fill="none" stroke="#1b1f1d" stroke-width="6"/><text x="256" y="88" font-family="DejaVu Sans Mono, monospace" font-size="64" font-weight="700" letter-spacing="10" text-anchor="middle" fill="#1b1f1d">34 AVR 26</text></svg>';
const plate = await sharp(Buffer.from(plateSvg)).png().toBuffer();
for (const m of root.listMaterials()) {
  const name = m.getName();
  const em = m.getEmissiveTexture();
  if (em && em.getSize()?.[1] === 128 && em.getSize()?.[0] === 512 && name !== "License") { m.setEmissiveTexture(null); m.setEmissiveFactor([0, 0, 0]); }
  if (name === "License") { m.getBaseColorTexture()?.setImage(plate); m.setEmissiveTexture(null); m.setEmissiveFactor([0, 0, 0]); }
  if (name === "Tireside") { m.setBaseColorTexture(null); m.setBaseColorFactor([0.012, 0.012, 0.012, 1]); }
  if (name === "Glass") { m.setAlphaMode("BLEND"); m.setBaseColorFactor([0.015, 0.02, 0.025, 0.55]); m.setRoughnessFactor(0.04); m.setMetallicFactor(0.2); m.setDoubleSided(false); }
}

// 3) Dokular: AO 1024 px, hepsi WebP (en fazla 1024 px).
await doc.transform(
  dedup(), weld(),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.55, error: 0.0004 }),
  resample(), prune(),
  textureCompress({ encoder: sharp, targetFormat: "webp", quality: 82, resize: [1024, 1024] }),
);
doc.createExtension(KHRDracoMeshCompression).setRequired(true).setEncoderOptions({ method: KHRDracoMeshCompression.EncoderMethod.EDGEBREAKER, encodeSpeed: 5, decodeSpeed: 5 });
await io.write(out, doc);
console.log("yazıldı", out, (fs.statSync(out).size / 1024 / 1024).toFixed(2) + " MB");
