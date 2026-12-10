import { chapterFor } from "../lib/math";
import { bus } from "../lib/bus";
import { $, $$, motionOK } from "./dom";

const BATT = [100, 74, 46, 9];

/** Hikâye metni: kaydırma ilerlemesine göre aktif bölüm ve batarya göstergesi (3B olmadan da çalışır). */
export function initStory(): void {
  const story = $("[data-story]");
  if (!story) return;
  const chapters = $$("[data-chapter]", story);
  const batt = $("[data-story-batt]", story), bar = $("[data-story-bar]", story);
  const steps = $$("[data-step]", story);
  let current = -1;
  const set = (i: number, p: number): void => {
    if (i !== current) {
      current = i;
      chapters.forEach((c, k) => { c.classList.toggle("is-active", k === i); c.classList.toggle("is-past", k < i); });
      steps.forEach((s, k) => s.classList.toggle("is-on", k <= i));
    }
    // Batarya, bölüm başlıklarındaki değerler arasında doğrusal azalır (100 → 74 → 46 → 9).
    const t = Math.min(BATT.length - 1, Math.max(0, p * 1.08 * (BATT.length - 1)));
    const k = Math.floor(t), a = BATT[k] ?? 9, b = BATT[Math.min(BATT.length - 1, k + 1)] ?? 9;
    const pct = Math.round(a + (b - a) * (t - k));
    if (batt) batt.textContent = "%" + pct;
    if (bar) bar.style.transform = "scaleX(" + (pct / 100).toFixed(3) + ")";
  };
  const update = (): void => {
    if (!motionOK()) return;
    const r = story.getBoundingClientRect();
    const len = Math.max(1, r.height - innerHeight);
    const p = Math.min(1, Math.max(0, -r.top / len));
    set(chapterFor(p * 1.08, chapters.length), p);
  };
  let tick = false;
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; update(); }); } }, { passive: true });
  update();
  // 3B yokken sayaç kaydırmadan beslenir.
  bus.on("stage", (s) => {
    if (s !== "fallback") return;
    addEventListener("scroll", () => {
      const r = story.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      bus.emit("odo", p * 262);
    }, { passive: true });
  });
}
