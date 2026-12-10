import { $, $$, motionOK } from "./dom";

/** Alıntı destesi: sürükle/fırlat, oklar ve klavye. Öndeki kart dışındakiler ekran okuyucudan gizlenir. */
export function initPress(): void {
  const deck = $("[data-deck]");
  if (!deck) return;
  const cards = $$("[data-card]", deck);
  const count = $("[data-deck-count]");
  let i = 0;
  const layout = (): void => {
    cards.forEach((c, k) => {
      const pos = (k - i + cards.length) % cards.length;
      c.style.setProperty("--pos", String(pos));
      c.classList.toggle("is-front", pos === 0);
      c.setAttribute("aria-hidden", String(pos !== 0));
      c.style.transform = "";
    });
    if (count) count.textContent = (i + 1) + " / " + cards.length;
  };
  const go = (d: number): void => { i = (i + d + cards.length) % cards.length; layout(); };
  $("[data-deck-prev]")?.addEventListener("click", () => { go(-1); });
  $("[data-deck-next]")?.addEventListener("click", () => { go(1); });
  deck.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { go(1); e.preventDefault(); } if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); } });

  let startX = 0, dx = 0, active: HTMLElement | null = null;
  deck.addEventListener("pointerdown", (e) => {
    const front = cards.find((c) => c.classList.contains("is-front"));
    if (!front || !front.contains(e.target as Node)) return;
    active = front; startX = e.clientX; dx = 0; front.setPointerCapture(e.pointerId); front.classList.add("is-dragging");
  });
  deck.addEventListener("pointermove", (e) => {
    if (!active) return;
    dx = e.clientX - startX;
    active.style.transform = "translateX(" + dx + "px) rotate(" + (dx * 0.04).toFixed(2) + "deg)";
  });
  const end = (): void => {
    if (!active) return;
    active.classList.remove("is-dragging");
    const fling = Math.abs(dx) > 70;
    active = null;
    if (fling) go(dx < 0 ? 1 : -1); else layout();
  };
  deck.addEventListener("pointerup", end);
  deck.addEventListener("pointercancel", end);
  if (!motionOK()) deck.classList.add("is-static");
  layout();
}
