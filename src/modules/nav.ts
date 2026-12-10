import { scrollToElement } from "./scroll";

export function initNav(): void {
  const header = document.querySelector<HTMLElement>("[data-header]");
  const nav = document.querySelector<HTMLElement>("[data-nav]");
  const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");

  const setMenu = (open: boolean): void => {
    if (!nav || !toggle) return;
    nav.classList.toggle("is-open", open);
    header?.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    const label = toggle.querySelector(".sr-only");
    if (label) label.textContent = open ? "Menüyü kapat" : "Menüyü aç";
  };
  toggle?.addEventListener("click", () => { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle?.getAttribute("aria-expanded") === "true") { setMenu(false); toggle.focus(); }
  });

  // Sayfa içi bağlantılar: yumuşak kaydırma + odak taşıma (klavye/ekran okuyucu için)
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href")?.slice(1) ?? "";
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    scrollToElement(target);
    history.replaceState(null, "", location.pathname + location.search + "#" + id);
  });

  const onScroll = (): void => { header?.classList.toggle("is-scrolled", window.scrollY > 24); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Aktif bölüm vurgusu
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav] a[href^="#"]'));
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      for (const l of links) {
        if (l.getAttribute("href") === "#" + en.target.id) l.setAttribute("aria-current", "true");
        else l.removeAttribute("aria-current");
      }
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  for (const l of links) {
    const s = document.getElementById(l.getAttribute("href")?.slice(1) ?? "");
    if (s) io.observe(s);
  }
}
