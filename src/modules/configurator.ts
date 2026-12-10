import { BATTERIES, COLORS, computePrice, DEFAULT_CONFIG, describe, formatTRY, parseConfig, parseStoredConfig, rangeFor, serializeConfig, type Config } from "../lib/config";
import { carFallback, carSrcset, CAR_SIZE } from "../lib/images";

const STORE_KEY = "aurvo-config";

export function initConfigurator(): void {
  const root = document.querySelector<HTMLElement>("[data-configurator]");
  if (!root) return;
  const swatches = root.querySelector<HTMLElement>("[data-swatches]");
  const batteryBox = root.querySelector<HTMLElement>('[data-options="battery"]');
  const carBox = root.querySelector<HTMLElement>("[data-stage-car]");
  const nameEl = root.querySelector<HTMLElement>("[data-color-name]");
  const priceEl = root.querySelector<HTMLOutputElement>("[data-price]");
  const rangeEl = root.querySelector<HTMLOutputElement>("[data-range]");
  const status = root.querySelector<HTMLElement>("[data-config-status]");
  const stage = root.querySelector<HTMLElement>(".stage");
  if (!swatches || !batteryBox || !carBox || !nameEl || !priceEl || !rangeEl || !status || !stage) return;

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
  optionRow(batteryBox, "battery", BATTERIES, cfg.battery);

  // Renk başına bir <picture>; üst üste dizilir, seçili olan görünür (çapraz geçiş CSS ile).
  const base = import.meta.env.BASE_URL;
  const pics = new Map<string, HTMLElement>();
  const staticPic = carBox.querySelector<HTMLElement>("[data-pic]");
  if (staticPic?.dataset.pic) pics.set(staticPic.dataset.pic, staticPic);
  const makePic = (id: string, eager: boolean): HTMLElement => {
    const pic = document.createElement("picture");
    pic.className = "stage-pic";
    pic.dataset.pic = id;
    pic.setAttribute("aria-hidden", "true");
    for (const [type, ext] of [["image/avif", "avif"], ["image/webp", "webp"]] as const) {
      const s = document.createElement("source");
      s.type = type; s.srcset = carSrcset(id, ext, base); s.sizes = "(max-width: 960px) 92vw, 620px";
      pic.append(s);
    }
    const img = document.createElement("img");
    img.src = carFallback(id, base); img.width = CAR_SIZE.width; img.height = CAR_SIZE.height;
    img.alt = ""; img.decoding = "async"; img.loading = eager ? "eager" : "lazy";
    pic.append(img);
    carBox.append(pic);
    pics.set(id, pic);
    return pic;
  };
  const ensurePic = (id: string, eager: boolean): HTMLElement => pics.get(id) ?? makePic(id, eager);
  ensurePic(cfg.color, true);
  // Diğer renkler: yapılandırıcı görünüme yaklaşınca arka planda yüklenir (renk değişince bekleme olmasın).
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    for (const c of COLORS) ensurePic(c.id, true);
  }, { rootMargin: "800px 0px" }).observe(root);

  const render = (): void => {
    const d = describe(cfg);
    ensurePic(cfg.color, true);
    for (const [id, pic] of pics) {
      const on = id === cfg.color;
      pic.classList.toggle("is-active", on);
      const img = pic.querySelector("img");
      if (img) img.alt = on ? "AURVO Halo, " + d.color.name + " renk, yandan görünüm" : "";
      if (on) pic.removeAttribute("aria-hidden"); else pic.setAttribute("aria-hidden", "true");
    }
    stage.style.setProperty("--car-glow", d.color.hex);
    nameEl.textContent = d.color.name;
    priceEl.textContent = formatTRY(computePrice(cfg));
    rangeEl.textContent = String(rangeFor(cfg)) + " km";
  };

  root.addEventListener("change", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement) || t.type !== "radio") return;
    const next: Config = { ...cfg, [t.name]: t.value };
    cfg = next;
    status.textContent = "";
    render();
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
