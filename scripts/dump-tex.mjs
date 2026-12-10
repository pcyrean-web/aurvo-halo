import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import fs from "node:fs";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
fs.mkdirSync(process.argv[3], { recursive: true });
doc.getRoot().listTextures().forEach((t, i) => {
  const users = t.listParents().filter(p => p.propertyType === "Material").map(m => { const slots = []; for (const k of ["BaseColor","Normal","MetallicRoughness","Occlusion","Emissive"]) if (m["get" + k + "Texture"]?.() === t) slots.push(k); return m.getName() + ":" + slots.join("+"); });
  fs.writeFileSync(process.argv[3] + "/t" + i + ".png", t.getImage());
  console.log(i, t.getSize().join("x"), users.join(" | ") || t.listParents().map(p=>p.propertyType).join(","));
});