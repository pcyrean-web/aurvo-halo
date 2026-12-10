import { easeOutCubic, formatStat } from "../lib/math";

export function initCounters(motion: boolean): void {
  const els = Array.from(document.querySelectorAll<HTMLElement>("[data-count]"));
  if (!motion) return; // HTML zaten son değerleri içerir
  const run = (el: HTMLElement): void => {
    const to = Number(el.dataset.count), dec = Number(el.dataset.decimals ?? 0), dur = 1400;
    const t0 = performance.now();
    const tick = (now: number): void => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = formatStat(to * easeOutCubic(p), dec);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { io.unobserve(en.target); run(en.target as HTMLElement); }
  }, { threshold: 0.6 });
  for (const el of els) { el.textContent = formatStat(0, Number(el.dataset.decimals ?? 0)); io.observe(el); }
}
