import { bus } from "../lib/bus";
import { CONFIG_KEYS, DEFAULT_CONFIG, FINISHES, INTERIORS, PAINTS, RIMS, byId, computePrice, describeConfig, formatTRY, parseConfig, parseStoredConfig, rangeFor, serializeConfig, type Config } from "../lib/config";
import { $, $$ } from "./dom";

const KEY = "aurvo-config-v4";

export function initConfigurator(): void {
  const form = $<HTMLFormElement>("[data-config]");
  if (!form) return;
  const price = $("[data-price]"), summary = $("[data-summary]"), status = $("[data-share-status]");
  let stored: string | null = null;
  try { stored = localStorage.getItem(KEY); } catch { /* yok */ }
  let cfg: Config = parseConfig(location.search) ?? parseStoredConfig(stored) ?? { ...DEFAULT_CONFIG };

  const write = (): void => {
    for (const k of CONFIG_KEYS) {
      const input = form.querySelector<HTMLInputElement>('input[name="' + k + '"][value="' + cfg[k] + '"]');
      if (input) input.checked = true;
    }
  };
  const render = (): void => {
    if (price) price.textContent = formatTRY(computePrice(cfg));
    if (summary) summary.textContent = describeConfig(cfg) + " · " + rangeFor(cfg) + " km WLTP";
    const names: Record<string, string | undefined> = { paint: byId(PAINTS, cfg.paint)?.name, rim: byId(RIMS, cfg.rim)?.name, interior: byId(INTERIORS, cfg.interior)?.name, finish: byId(FINISHES, cfg.finish)?.name };
    for (const el of $$("[data-val]", form)) el.textContent = names[el.dataset.val ?? ""] ?? "";
    bus.emit("config", { ...cfg });
  };
  write(); render();

  form.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (!(CONFIG_KEYS as string[]).includes(t.name)) return;
    cfg = { ...cfg, [t.name as keyof Config]: t.value };
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* yok */ }
    history.replaceState(null, "", "?" + serializeConfig(cfg) + location.hash);
    // Seçime göre kamera: iç döşeme → kabin, jant → tekerlek, boya/yüzey → dış
    setView(t.name === "interior" ? "cabin" : t.name === "rim" ? "wheel" : "ext");
    render();
  });

  // Mobilde seçenek grupları sekmeyle tek tek gösterilir: araç ekranda kalır.
  const cats = $$<HTMLButtonElement>("[data-cat]", form);
  const groups = $$<HTMLFieldSetElement>(":scope > fieldset", form);
  groups.forEach((g, i) => { g.dataset.group = String(i); });
  const selectCat = (i: number, focus: boolean): void => {
    cats.forEach((c, k) => { c.setAttribute("aria-selected", String(k === i)); c.tabIndex = k === i ? 0 : -1; });
    groups.forEach((g, k) => { g.classList.toggle("is-cat", k === i); });
    if (focus) cats[i]?.focus();
  };
  cats.forEach((c, i) => {
    c.addEventListener("click", () => { selectCat(i, false); });
    c.addEventListener("keydown", (e) => {
      const n = cats.length;
      const k = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : -1;
      if (k >= 0) { e.preventDefault(); selectCat(k, true); }
    });
  });
  selectCat(0, false);

  const views = $$<HTMLButtonElement>("[data-view]");
  const setView = (v: "ext" | "cabin" | "wheel"): void => {
    for (const b of views) b.setAttribute("aria-pressed", String(b.dataset.view === v));
    bus.emit("view", v);
  };
  for (const b of views) b.addEventListener("click", () => { setView((b.dataset.view as "ext" | "cabin" | "wheel" | undefined) ?? "ext"); });

  $("[data-share]")?.addEventListener("click", () => {
    const url = location.origin + location.pathname + "?" + serializeConfig(cfg) + "#yapilandir";
    const done = (ok: boolean): void => { if (status) status.textContent = ok ? "Bağlantı panoya kopyalandı." : "Kopyalanamadı; adres çubuğundaki bağlantıyı kullanın."; };
    navigator.clipboard.writeText(url).then(() => { done(true); }, () => { done(false); });
  });
}
