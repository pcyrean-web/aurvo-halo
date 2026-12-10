export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/** Kaydırma ilerlemesinden (0–1) aktif hikâye bölümünü verir. */
export function chapterFor(progress: number, count: number): number {
  if (count <= 0) return 0;
  return clamp(Math.floor(clamp(progress, 0, 1) * count), 0, count - 1);
}

const fmtCache = new Map<number, Intl.NumberFormat>();
export function formatStat(value: number, decimals: number): string {
  let f = fmtCache.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    fmtCache.set(decimals, f);
  }
  return f.format(value);
}
