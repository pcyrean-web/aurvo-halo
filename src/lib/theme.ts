export type Theme = "light" | "dark";
export const THEME_KEY = "aurvo-theme";

export function resolveTheme(stored: string | null, systemPrefersDark: boolean): Theme {
  if (stored === "light" || stored === "dark") return stored;
  return systemPrefersDark ? "dark" : "light";
}

export const nextTheme = (t: Theme): Theme => (t === "dark" ? "light" : "dark");
