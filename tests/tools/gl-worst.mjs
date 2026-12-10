import { readFileSync } from "node:fs";
const j = JSON.parse(readFileSync(new URL("../../reports/contrast-after.json", import.meta.url)));
const hex = (h) => [1,3,5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const cfg = { dark: { gl: [0.5, 0.72, 0.22], k: 0.36, op: 0.85 }, light: { gl: [0.3, 0.5, 0.14], k: 0.4, op: 0.55 } };
for (const t of ["dark", "light"]) {
  const r = j[t].rgb, { gl, k, op } = cfg[t]; const a = k * op; // en kötü kare: alfa üst sınırı
  const bg = hex(r["--bg"]); const w = bg.map((v, i) => v * (1 - a) + gl[i] * 255 * a);
  console.log(t, "en kötü arka plan", w.map(Math.round).join(","), "fg", cr(hex(r["--fg"]), w).toFixed(2), "muted", cr(hex(r["--fg-muted"]), w).toFixed(2), "accent-text", cr(hex(r["--accent-text"]), w).toFixed(2), "(hero-grain/radial eklenmedi: daha kötü varsayım)");
}