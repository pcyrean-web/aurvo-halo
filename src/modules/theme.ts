import { nextTheme, resolveTheme, THEME_KEY, type Theme } from "../lib/theme";

const safeGet = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* gizli mod: yok say */ } };

export const currentTheme = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function applyTheme(t: Theme): void {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#0f1a15" : "#efefe6");
  const btn = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  btn?.setAttribute("aria-label", t === "dark" ? "Açık temaya geç" : "Koyu temaya geç");
  window.dispatchEvent(new CustomEvent<Theme>("themechange", { detail: t }));
}

export function initTheme(): void {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  applyTheme(resolveTheme(safeGet(THEME_KEY), mq.matches));
  document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
    const t = nextTheme(currentTheme());
    safeSet(THEME_KEY, t);
    applyTheme(t);
  });
  mq.addEventListener("change", (e) => { if (!safeGet(THEME_KEY)) applyTheme(e.matches ? "dark" : "light"); });
}
