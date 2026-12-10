import css from "../../src/styles/tokens.css?raw";
import { describe, expect, it } from "vitest";
import { contrast, oklchToSrgb, parseOklch } from "../../src/lib/color";

/** Tema token'larını CSS dosyasından okuyup Furkan'ın kontrast kurallarını ölçer. */
function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) if (m[1] && m[2]) out[m[1]] = m[2].trim();
  return out;
}
const themes = { dark: block(':root, :root[data-theme="dark"]'), light: block(':root[data-theme="light"]') };

describe("renk dönüşümü", () => {
  it("siyah/beyaz uçları", () => {
    expect(contrast(oklchToSrgb(1, 0, 0), oklchToSrgb(0, 0, 0))).toBeCloseTo(21, 0);
    expect(() => parseOklch("#fff")).toThrow();
  });
});

for (const [name, t] of Object.entries(themes)) {
  describe(name + " tema", () => {
    const c = (a: string, b: string): number => contrast(parseOklch(t[a] ?? ""), parseOklch(t[b] ?? ""));
    const surfaces = ["bg", "surface-1", "surface-2", "surface-3"];
    it("gövde metni tüm yüzeylerde ≥ 7:1", () => { for (const s of surfaces) expect(c("fg", s), s).toBeGreaterThanOrEqual(7); });
    it("ikincil metin ≥ 4.5:1 (fg-2 ve fg-3)", () => { for (const s of surfaces) { expect(c("fg-2", s), s).toBeGreaterThanOrEqual(4.5); expect(c("fg-3", s === "surface-3" ? "surface-2" : s), s).toBeGreaterThanOrEqual(4.5); } });
    it("UI kenarlığı ≥ 3:1", () => { for (const s of ["bg", "surface-1", "surface-2"]) expect(c("border-ui", s), s).toBeGreaterThanOrEqual(3); });
    it("vurgu metni ≥ 4.5:1, vurgu üstü metin ≥ 4.5:1", () => {
      for (const s of ["bg", "surface-1", "surface-2"]) expect(c("accent-text", s), s).toBeGreaterThanOrEqual(4.5);
      expect(c("on-accent", "accent")).toBeGreaterThanOrEqual(4.5);
    });
    it("3 yüzey seviyesi birbirinden ayrışır", () => {
      const L = surfaces.map((s) => Number(/oklch\(\s*([\d.]+)/.exec(t[s] ?? "")?.[1]));
      for (let i = 1; i < L.length; i++) expect(Math.abs((L[i] ?? 0) - (L[i - 1] ?? 0)), surfaces[i]).toBeGreaterThanOrEqual(0.025);
    });
  });
}
