import { THEME_KEY, nextTheme, resolveTheme, type Theme } from "../lib/theme";
import { $ } from "./dom";

export function initTheme(): void {
  const root = document.documentElement;
  const btn = $<HTMLButtonElement>("[data-theme-toggle]");
  const read = (): Theme => (root.dataset.theme === "light" ? "light" : "dark");
  const sync = (): void => { btn?.setAttribute("aria-label", read() === "dark" ? "Açık temaya geç" : "Koyu temaya geç"); };
  let stored: string | null = null;
  try { stored = localStorage.getItem(THEME_KEY); } catch { /* yok */ }
  root.dataset.theme = resolveTheme(stored, !matchMedia("(prefers-color-scheme: light)").matches);
  sync();
  btn?.addEventListener("click", () => {
    const t = nextTheme(read());
    const apply = (): void => { root.dataset.theme = t; sync(); };
    if ("startViewTransition" in document && root.classList.contains("motion")) document.startViewTransition(apply); else apply();
    try { localStorage.setItem(THEME_KEY, t); } catch { /* yok */ }
  });
}
