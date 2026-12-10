import * as lucide from "lucide";
import type { Plugin } from "vite";

type IconNode = readonly (readonly [string, Record<string, string>])[];
const icons = lucide as unknown as Record<string, unknown>;

const pascal = (kebab: string): string => kebab.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("");
const attrs = (a: Record<string, string>): string => Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(" ");

/**
 * <i data-lucide="sun" class="x"></i> → satır içi Lucide SVG (derleme zamanında).
 * Yalnızca kullanılan ikonlar HTML'e girer; çalışma zamanında ikon kütüphanesi yüklenmez.
 * Hepsi aynı çizgi stiliyle: 24×24 çizim alanı, stroke-width 1.75, yuvarlak uç/birleşim.
 */
export function lucideInline(): Plugin {
  return {
    name: "aurvo-lucide-inline",
    transformIndexHtml(html) {
      return html.replace(/<i data-lucide="([a-z0-9-]+)"(?: class="([^"]*)")?><\/i>/g, (_m, name: string, cls: string | undefined) => {
        const node = icons[pascal(name)] as IconNode | undefined;
        if (!Array.isArray(node)) throw new Error(`Lucide ikonu bulunamadı: ${name}`);
        const inner = node.map(([tag, a]: IconNode[number]) => `<${tag} ${attrs(a)}/>`).join("");
        return `<svg class="lucide lucide-${name}${cls ? " " + cls : ""}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
      });
    },
  };
}
