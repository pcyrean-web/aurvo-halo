import { BATTERIES, COLORS, computePrice, DEFAULT_CONFIG, describe, formatTRY, parseConfig, parseStoredConfig, rangeFor, serializeConfig, WHEELS, type Config } from "../lib/config";

const STORE_KEY = "aurvo-config";

export function initConfigurator(motion: boolean): void {
  const root = document.querySelector<HTMLElement>("[data-configurator]");
  if (!root) return;
  const swatches = root.querySelector<HTMLElement>("[data-swatches]");
  const wheelBox = root.querySelector<HTMLElement>('[data-options="wheel"]');
  const batteryBox = root.querySelector<HTMLElement>('[data-options="battery"]');
  const svg = root.querySelector<SVGSVGElement>("[data-stage-svg]");
  const nameEl = root.querySelector<HTMLElement>("[data-color-name]");
  const priceEl = root.querySelector<HTMLOutputElement>("[data-price]");
  const rangeEl = root.querySelector<HTMLOutputElement>("[data-range]");
  const status = root.querySelector<HTMLElement>("[data-config-status]");
  const stage = root.querySelector<HTMLElement>(".stage");
  if (!swatches || !wheelBox || !batteryBox || !svg || !nameEl || !priceEl || !rangeEl || !status || !stage) return;

  let cfg: Config = parseConfig(location.search) ?? parseStoredConfig(readStore()) ?? { ...DEFAULT_CONFIG };

  const radio = (group: string, id: string, checked: boolean): HTMLInputElement => {
    const i = document.createElement("input");
    i.type = "radio"; i.name = group; i.value = id; i.id = group + "-" + id; i.checked = checked;
    return i;
  };
  for (const c of COLORS) {
    const wrap = document.createElement("div");
    wrap.className = "swatch";
    const input = radio("color", c.id, c.id === cfg.color);
    const label = document.createElement("label");
    label.htmlFor = input.id;
    label.style.setProperty("--sw", c.hex);
    label.title = c.name;
    const sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = c.name + (c.price ? ", +" + formatTRY(c.price) : ", ek ücret yok");
    label.append(sr);
    wrap.append(input, label);
    swatches.append(wrap);
  }
  const optionRow = (box: HTMLElement, group: string, items: readonly { id: string; name: string; price: number }[], current: string): void => {
    for (const it of items) {
      const wrap = document.createElement("div");
      wrap.className = "option";
      const input = radio(group, it.id, it.id === current);
      const label = document.createElement("label");
      label.htmlFor = input.id;
      const n = document.createElement("span"); n.textContent = it.name;
      const p = document.createElement("span"); p.className = "price"; p.textContent = it.price ? "+" + formatTRY(it.price) : "Dahil";
      label.append(n, p);
      wrap.append(input, label);
      box.append(wrap);
    }
  };
  optionRow(wheelBox, "wheel", WHEELS, cfg.wheel);
  optionRow(batteryBox, "battery", BATTERIES, cfg.battery);

  const render = (): void => {
    const d = describe(cfg);
    svg.style.setProperty("--car-body", d.color.hex);
    svg.style.setProperty("--aero", cfg.wheel === "20" ? "1" : "0");
    svg.style.setProperty("--blade", cfg.wheel === "21" ? "1" : "0");
    stage.style.setProperty("--car-glow", d.color.hex);
    svg.setAttribute("aria-label", "AURVO Halo, " + d.color.name + ", " + d.wheel.name + " jant");
    nameEl.textContent = d.color.name;
    priceEl.textContent = formatTRY(computePrice(cfg));
    rangeEl.textContent = String(rangeFor(cfg)) + " km";
  };

  root.addEventListener("change", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || t.type !== "radio") return;
    const next: Config = { ...cfg, [t.name]: t.value };
    const colorChanged = next.color !== cfg.color;
    cfg = next;
    status.textContent = "";
    const reduce = !motion || !colorChanged || !("startViewTransition" in document);
    if (reduce) render();
    else document.startViewTransition(render);
  });

  root.querySelector<HTMLButtonElement>("[data-save-config]")?.addEventListener("click", () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cfg)); } catch { /* depolama kapalı */ }
    history.replaceState(null, "", location.pathname + "?" + serializeConfig(cfg) + "#yapilandir");
    status.textContent = "Kaydedildi: " + describe(cfg).color.name + ". Sayfayı yenilesen de seçimin kalır.";
  });
  root.querySelector<HTMLButtonElement>("[data-copy-link]")?.addEventListener("click", () => {
    const url = location.origin + location.pathname + "?" + serializeConfig(cfg) + "#yapilandir";
    const ok = (): void => { status.textContent = "Bağlantı panoya kopyalandı."; };
    const fail = (): void => { status.textContent = "Kopyalanamadı. Bağlantı: " + url; };
    if ("clipboard" in navigator && window.isSecureContext) navigator.clipboard.writeText(url).then(ok, fail);
    else fail();
  });

  render();
}

function readStore(): string | null {
  try { return localStorage.getItem(STORE_KEY); } catch { return null; }
}
