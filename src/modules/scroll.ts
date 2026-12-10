/** Kaydırma servisi: Lenis kayıtlıysa onu, yoksa yerel kaydırmayı kullanır. */
export interface Scroller { scrollTo(target: HTMLElement, opts: { offset: number; onComplete: () => void }): void }
let scroller: Scroller | null = null;
export const setScroller = (s: Scroller): void => { scroller = s; };

export function scrollToElement(el: HTMLElement): void {
  const header = document.querySelector<HTMLElement>("[data-header]")?.offsetHeight ?? 0;
  const done = (): void => { el.focus({ preventScroll: true }); };
  // Lenis, html'deki scroll-padding-top değerini zaten hesaba katar; ek ofset verilmez.
  if (scroller) { scroller.scrollTo(el, { offset: 0, onComplete: done }); return; }
  const top = el.id === "ust" ? 0 : el.getBoundingClientRect().top + window.scrollY - header + 1;
  window.scrollTo({ top, behavior: "auto" });
  done();
}
