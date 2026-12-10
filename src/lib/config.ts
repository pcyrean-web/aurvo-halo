/** Yapılandırıcı verisi ve saf fiyat/URL fonksiyonları (DOM'a bağımlı değil, birim testli). */
export interface ColorOption { readonly id: string; readonly name: string; readonly hex: string; readonly price: number }
export interface WheelOption { readonly id: string; readonly name: string; readonly price: number }
export interface BatteryOption { readonly id: string; readonly name: string; readonly rangeKm: number; readonly price: number }

export const BASE_PRICE = 2_450_000;

export const COLORS: readonly ColorOption[] = [
  { id: "kutup", name: "Kutup Beyazı", hex: "#e6e8e3", price: 0 },
  { id: "obsidyen", name: "Obsidyen Siyahı", hex: "#1d2022", price: 0 },
  { id: "iyon", name: "İyon Yeşili", hex: "#a9d63f", price: 38_000 },
  { id: "kizil", name: "Kızıl Kum", hex: "#b4553a", price: 38_000 },
  { id: "okyanus", name: "Derin Okyanus", hex: "#1f5263", price: 38_000 },
];
export const WHEELS: readonly WheelOption[] = [
  { id: "20", name: "20\" Aero", price: 0 },
  { id: "21", name: "21\" Bıçak", price: 45_000 },
];
export const BATTERIES: readonly BatteryOption[] = [
  { id: "std", name: "Standart · 82 kWh", rangeKm: 612, price: 0 },
  { id: "long", name: "Uzun Menzil · 104 kWh", rangeKm: 712, price: 180_000 },
];

export interface Config { color: string; wheel: string; battery: string }
export const DEFAULT_CONFIG: Readonly<Config> = { color: "iyon", wheel: "20", battery: "long" };

const byId = <T extends { id: string }>(list: readonly T[], id: string): T | undefined => list.find((o) => o.id === id);

export function isValidConfig(c: Partial<Config>): c is Config {
  return (
    typeof c.color === "string" && byId(COLORS, c.color) !== undefined &&
    typeof c.wheel === "string" && byId(WHEELS, c.wheel) !== undefined &&
    typeof c.battery === "string" && byId(BATTERIES, c.battery) !== undefined
  );
}

export function computePrice(c: Config): number {
  if (!isValidConfig(c)) throw new RangeError("Geçersiz yapılandırma");
  return BASE_PRICE + (byId(COLORS, c.color)?.price ?? 0) + (byId(WHEELS, c.wheel)?.price ?? 0) + (byId(BATTERIES, c.battery)?.price ?? 0);
}

export function rangeFor(c: Config): number {
  const base = byId(BATTERIES, c.battery)?.rangeKm ?? 0;
  // Büyük jant aerodinamik/yuvarlanma direnci nedeniyle menzili yaklaşık %3 düşürür (örnek model).
  return c.wheel === "21" ? Math.round(base * 0.97) : base;
}

export function describe(c: Config): { color: ColorOption; wheel: WheelOption; battery: BatteryOption } {
  const color = byId(COLORS, c.color), wheel = byId(WHEELS, c.wheel), battery = byId(BATTERIES, c.battery);
  if (!color || !wheel || !battery) throw new RangeError("Geçersiz yapılandırma");
  return { color, wheel, battery };
}

const TRY = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });
export const formatTRY = (n: number): string => TRY.format(n);

/** URL sorgusundan yapılandırma okur; yalnızca beyaz listedeki değerleri kabul eder. */
export function parseConfig(search: string): Config | null {
  const p = new URLSearchParams(search);
  const c = { color: p.get("renk") ?? "", wheel: p.get("jant") ?? "", battery: p.get("batarya") ?? "" };
  return isValidConfig(c) ? c : null;
}

export function serializeConfig(c: Config): string {
  return new URLSearchParams({ renk: c.color, jant: c.wheel, batarya: c.battery }).toString();
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");

export function parseStoredConfig(raw: string | null): Config | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    const c = { color: str(o.color), wheel: str(o.wheel), battery: str(o.battery) };
    return isValidConfig(c) ? c : null;
  } catch {
    return null;
  }
}
