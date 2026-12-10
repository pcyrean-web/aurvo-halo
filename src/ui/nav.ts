import { bus } from "../lib/bus";
import { STORY_ODO_MAX } from "../stage/shots-def";
import { $, $$ } from "./dom";

/** Rota menüsü: aktif durak, ilerleme çizgisi, kilometre sayacı ve mobil tam ekran menü. */
export function initNav(): void {
  const stops = $$<HTMLAnchorElement>("[data-stop]");
  const fill = $("[data-route-fill]");
  const odo = $("[data-odo]");
  const targets = stops.map((a) => document.getElementById(a.dataset.stop ?? "")).filter((x): x is HTMLElement => x !== null);
  let ticking = false;
  const update = (): void => {
    ticking = false;
    const mid = innerHeight * 0.45;
    let active = -1;
    targets.forEach((t, i) => { if (t.getBoundingClientRect().top < mid) active = i; });
    stops.forEach((a, i) => {
      a.classList.toggle("is-passed", i <= active);
      if (i === active) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    });
    const max = document.documentElement.scrollHeight - innerHeight;
    if (fill) fill.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(4) + ")";
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();

  // Sayaç: hikâyedeki yolculuk (0–712 km) ile senkron; 3B yoksa kaydırma oranından.
  let shown = -1;
  const setOdo = (km: number): void => { const v = Math.round(km); if (v !== shown && odo) { shown = v; odo.textContent = String(v).padStart(3, "0"); } };
  // Hikâye bittiyse yolculuk tamamlandı: 712 km'de kalır.
  const story = document.querySelector<HTMLElement>("[data-story]");
  const pastStory = (): boolean => !!story && story.getBoundingClientRect().bottom < innerHeight * 0.5;
  bus.on("odo", (m) => { setOdo(pastStory() ? 712 : Math.min(712, (m / STORY_ODO_MAX) * 712)); });
  addEventListener("scroll", () => { if (pastStory()) setOdo(712); }, { passive: true });

  const dlg = $<HTMLDialogElement>("#menu");
  const open = $("[data-menu-open]");
  open?.addEventListener("click", () => { dlg?.showModal(); open.setAttribute("aria-expanded", "true"); });
  $("[data-menu-close]")?.addEventListener("click", () => dlg?.close());
  dlg?.addEventListener("close", () => { open?.setAttribute("aria-expanded", "false"); });
  dlg?.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  for (const a of $$<HTMLAnchorElement>(".menu-list a")) a.addEventListener("click", () => dlg?.close());
}
