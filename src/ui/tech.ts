import { bus } from "../lib/bus";
import { $$ } from "./dom";

/** ARIA sekmeleri (otomatik etkinleştirme); seçim kamerayı ilgili parçaya uçurur. */
export function initTech(): void {
  const tabs = $$<HTMLButtonElement>("[data-tech]");
  const select = (t: HTMLButtonElement, focus: boolean): void => {
    for (const x of tabs) {
      const on = x === t;
      x.setAttribute("aria-selected", String(on));
      x.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(x.getAttribute("aria-controls") ?? "");
      if (panel) panel.hidden = !on;
    }
    if (focus) t.focus();
    bus.emit("tech", t.dataset.tech ?? "aero");
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { select(t, false); });
    t.addEventListener("keydown", (e) => {
      const n = tabs.length;
      const k = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      const next = tabs[k];
      if (k < 0 || !next) return;
      e.preventDefault();
      select(next, true);
    });
  });
}
