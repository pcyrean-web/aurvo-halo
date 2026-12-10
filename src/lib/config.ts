/** Yapılandırıcı verisi ve saf fiyat/URL fonksiyonları (DOM'a bağımlı değil, birim testli). */
export interface ColorOption { readonly id: string; readonly name: string; readonly hex: string; readonly price: number }
export interface BatteryOption { readonly id: string; readonly name: string; readonly rangeKm: number; readonly price: number }

export const BASE_PRICE = 2_450_000;

export const COLORS: readonly ColorOption[] = [
  { id: "kutup", name: "Kutup Beyazı", hex: "#e6e4df", price: 0 },
  { id: "obsidyen", name: "Obsidyen Siyahı", hex: "#26272a", price: 0 },
  { id: "iyon", name: "İyon Yeşili", hex: "#8fa82f", price: 38_000 },
  { id: "kizil", name: "Kızıl Kum", hex: "#b04430", price: 38_000 },
  { id: "okyanus", name: "Derin Okyanus", hex: "#1f5f72", price: 38_000 },
];
export const BATTERIES: readonly BatteryOption[] = [
  { id: "std", name: "Standart · 82 kWh", rangeKm: 612, price: 0 },
  { id: "long", name: "Uzun Menzil · 104 kWh", rangeKm: 712, price: 180_000 },
];

export interface Config { color: string; battery: string }
export const DEFAULT_CONFIG: Readonly<Config> = { color: "iyon", battery: "long" };

const byId = <T extends { id: string }>(list: readonly T[], id: string): T | undefined => list.find((o) => o.id === id);

export function isValidConfig(c: Partial<Config>): c is Config {
  return (
    typeof c.color === "string" && byId(COLORS, c.color) !== undefined &&
    typeof c.battery === "string" && byId(BATTERIES, c.battery) !== undefined
  );
}

export function computePrice(c: Config): number {
  if (!isValidConfig(c)) throw new RangeError("Geçersiz yapılandırma");
  return BASE_PRICE + (byId(COLORS, c.color)?.price ?? 0) + (byId(BATTERIES, c.battery)?.price ?? 0);
}

export function rangeFor(c: Config): number {
  return byId(BATTERIES, c.battery)?.rangeKm ?? 0;
}

export function describe(c: Config): { color: ColorOption; battery: BatteryOption } {
  const color = byId(COLORS, c.color), battery = byId(BATTERIES, c.battery);
  if (!color || !battery) throw new RangeError("Geçersiz yapılandırma");
  return { color, battery };
}

const TRY = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });
export const formatTRY = (n: number): string => TRY.format(n);

/** URL sorgusundan yapılandırma okur; yalnızca beyaz listedeki değerleri kabul eder. */
export function parseConfig(search: string): Config | null {
  const p = new URLSearchParams(search);
  const c = { color: p.get("renk") ?? "", battery: p.get("batarya") ?? "" };
  return isValidConfig(c) ? c : null;
}

export function serializeConfig(c: Config): string {
  return new URLSearchParams({ renk: c.color, batarya: c.battery }).toString();
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");

export function parseStoredConfig(raw: string | null): Config | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    const c = { color: str(o.color), battery: str(o.battery) };
    return isValidConfig(c) ? c : null;
  } catch {
    return null;
  }
}
