import { bus } from "../lib/bus";
import { BATTERIES, CONFIG_KEYS, DEFAULT_CONFIG, FINISHES, INTERIORS, PAINTS, RIMS, byId, computePrice, describeConfig, formatTRY, parseConfig, parseStoredConfig, rangeFor, serializeConfig, type Config, type Option } from "../lib/config";
import { $, $$ } from "./dom";

const KEY = "aurvo-config-v4";
type View = "ext" | "cabin" | "wheel";
const LISTS: Record<keyof Config, readonly Option[]> = { paint: PAINTS, finish: FINISHES, rim: RIMS, interior: INTERIORS, battery: BATTERIES };
const priceLabel = (p: number): string => (p === 0 ? "Dahil" : "+" + formatTRY(p));
const asView = (v: string | undefined): View => (v === "cabin" || v === "wheel" ? v : "ext");

/**
 * Yapılandırıcı: tek sekme satırı (Boya · Yüzey · Jant · Kabin · Batarya). Kamera seçili sekmeden türetilir,
 * böylece ayrı "görünüm" düğmelerine gerek kalmaz.
 */
export function initConfigurator(): void {
  const form = $<HTMLFormElement>("[data-config]");
  if (!form) return;
  const price = $("[data-price]"), summary = $("[data-summary]"), status = $("[data-share-status]");
  let stored: string | null = null;
  try { stored = localStorage.getItem(KEY); } catch { /* depolama yok */ }
  let cfg: Config = parseConfig(location.search) ?? parseStoredConfig(stored) ?? { ...DEFAULT_CONFIG };

  const write = (): void => {
    for (const k of CONFIG_KEYS) {
      const input = form.querySelector<HTMLInputElement>('input[name="' + k + '"][value="' + cfg[k] + '"]');
      if (input) input.checked = true;
    }
  };
  const render = (): void => {
    if (price) price.textContent = formatTRY(computePrice(cfg));
    if (summary) summary.textContent = describeConfig(cfg) + " · " + String(rangeFor(cfg)) + " km WLTP";
    for (const el of $$("[data-val]", form)) { const k = el.dataset.val as keyof Config; el.textContent = byId(LISTS[k], cfg[k])?.name ?? ""; }
    for (const el of $$("[data-val-price]", form)) { const k = el.dataset.valPrice as keyof Config; const o = byId(LISTS[k], cfg[k]); el.textContent = o ? priceLabel(o.price) : ""; }
    bus.emit("config", { ...cfg });
  };
  write(); render();

  const tabs = $$<HTMLButtonElement>("[role=tab]", form);
  const select = (i: number, focus: boolean): void => {
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute("aria-controls") ?? "");
      if (panel) panel.hidden = !on;
    });
    const t = tabs[i];
    if (!t) return;
    if (focus) t.focus();
    bus.emit("view", asView(t.dataset.viewFor));
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { select(i, false); });
    t.addEventListener("keydown", (e) => {
      const n = tabs.length;
      const k = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (k >= 0) { e.preventDefault(); select(k, true); }
    });
  });

  form.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (!(CONFIG_KEYS as string[]).includes(t.name)) return;
    cfg = { ...cfg, [t.name as keyof Config]: t.value };
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* depolama yok */ }
    history.replaceState(null, "", "?" + serializeConfig(cfg) + location.hash);
    render();
  });

  $("[data-share]")?.addEventListener("click", () => {
    const url = location.origin + location.pathname + "?" + serializeConfig(cfg) + "#yapilandir";
    const done = (ok: boolean): void => { if (status) status.textContent = ok ? "Bağlantı panoya kopyalandı." : "Kopyalanamadı; adres çubuğundaki bağlantıyı kullanın."; };
    navigator.clipboard.writeText(url).then(() => { done(true); }, () => { done(false); });
  });
}
