import { $, $$, motionOK } from "./dom";

type VTDoc = Omit<Document, "startViewTransition"> & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };

/** Sürüklenen yatay ray + paylaşılan öğe geçişli (View Transition) büyütme; yedek: düz diyalog. */
export function initGallery(): void {
  const rail = $("[data-rail]");
  const box = $<HTMLDialogElement>("[data-lightbox]");
  const img = $<HTMLImageElement>("[data-lightbox-img]"), cap = $("[data-lightbox-cap]");
  if (!rail || !box || !img) return;

  // Fare ile sürükleme (dokunmatikte yerel kaydırma kullanılır)
  let down = false, startX = 0, startLeft = 0, moved = 0;
  rail.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = 0; startX = e.clientX; startLeft = rail.scrollLeft; rail.classList.add("is-grabbing"); });
  addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - startX; moved = Math.max(moved, Math.abs(dx)); rail.scrollLeft = startLeft - dx; });
  addEventListener("pointerup", () => { down = false; rail.classList.remove("is-grabbing"); });
  rail.addEventListener("click", (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
  rail.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { rail.scrollBy({ left: rail.clientWidth * 0.6, behavior: motionOK() ? "smooth" : "auto" }); e.preventDefault(); }
    if (e.key === "ArrowLeft") { rail.scrollBy({ left: -rail.clientWidth * 0.6, behavior: motionOK() ? "smooth" : "auto" }); e.preventDefault(); }
  });
  $("[data-rail-prev]")?.addEventListener("click", () => { rail.scrollBy({ left: -rail.clientWidth * 0.7, behavior: motionOK() ? "smooth" : "auto" }); });
  $("[data-rail-next]")?.addEventListener("click", () => { rail.scrollBy({ left: rail.clientWidth * 0.7, behavior: motionOK() ? "smooth" : "auto" }); });

  // Raydaki görünür öğeye göre hafif ölçek (kaydırmaya bağlı derinlik)
  const items = $$(".rail-item", rail);
  if (motionOK() && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => { for (const en of es) en.target.classList.toggle("is-in", en.intersectionRatio > 0.6); }, { root: rail, threshold: [0, 0.6, 1] });
    items.forEach((i) => { io.observe(i); });
  } else items.forEach((i) => { i.classList.add("is-in"); });

  let opener: HTMLElement | null = null;
  const vt = document as unknown as VTDoc;
  for (const btn of $$<HTMLButtonElement>("[data-full]", rail)) {
    btn.addEventListener("click", () => {
      const media = btn.querySelector<HTMLElement>(".frame-media");
      const src = btn.querySelector("img");
      if (!src) return;
      opener = btn;
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      if (cap) cap.textContent = btn.closest("li")?.querySelector(".frame-cap")?.textContent ?? "";
      const show = (): void => { box.showModal(); };
      if ("startViewTransition" in document && vt.startViewTransition && motionOK() && media) {
        media.style.viewTransitionName = "gal";
        const t = vt.startViewTransition(() => { media.style.viewTransitionName = ""; img.style.viewTransitionName = "gal"; show(); });
        t.finished.then(() => { img.style.viewTransitionName = ""; }, () => undefined);
      } else show();
    });
  }
  const close = (): void => {
    const media = opener?.querySelector<HTMLElement>(".frame-media");
    if ("startViewTransition" in document && vt.startViewTransition && motionOK() && media) {
      img.style.viewTransitionName = "gal";
      const t = vt.startViewTransition(() => { img.style.viewTransitionName = ""; media.style.viewTransitionName = "gal"; box.close(); });
      t.finished.then(() => { media.style.viewTransitionName = ""; }, () => undefined);
    } else box.close();
  };
  $("[data-lightbox-close]")?.addEventListener("click", close);
  box.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  box.addEventListener("close", () => { opener?.focus(); });
}
