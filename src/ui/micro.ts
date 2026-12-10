import { $, $$, motionOK } from "./dom";

/** Manyetik düğmeler (yalnızca ince imleçli cihaz + hareket izinli) ve "geri vites" başa dön. */
export function initMicro(): void {
  if (motionOK() && matchMedia("(pointer: fine)").matches) {
    for (const el of $$("[data-magnetic]")) {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18, y = (e.clientY - r.top - r.height / 2) * 0.28;
        el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    }
  }
  $("[data-top]")?.addEventListener("click", () => {
    scrollTo({ top: 0, behavior: motionOK() ? "smooth" : "auto" });
    $(".brand")?.focus({ preventScroll: true });
  });
}
