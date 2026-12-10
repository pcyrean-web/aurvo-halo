/** Yapılandırıcı: seçenekler, fiyat ve URL/depolama doğrulaması (DOM ve Three.js'ten bağımsız). */
export interface Option { readonly id: string; readonly name: string; readonly price: number }
export interface PaintOption extends Option { readonly hex: string; /** Doğrusal (linear) PBR temel rengi. */ readonly rgb: readonly [number, number, number] }
export interface FinishOption extends Option { readonly roughness: number; readonly clearcoat: number; readonly clearcoatRoughness: number; readonly metalness: number }
export interface RimOption extends Option { readonly hex: string; readonly rgb: readonly [number, number, number]; readonly roughness: number }
export interface InteriorOption extends Option { readonly hex: string; readonly rgb: readonly [number, number, number] }
export interface BatteryOption extends Option { readonly rangeKm: number; readonly kwh: number }

export const BASE_PRICE = 2_450_000;

export const PAINTS: readonly PaintOption[] = [
  { id: "iyon", name: "İyon Yeşili", hex: "#5d7f24", rgb: [0.11, 0.21, 0.018], price: 42_000 },
  { id: "kutup", name: "Kutup Beyazı", hex: "#e7e6e1", rgb: [0.78, 0.78, 0.75], price: 0 },
  { id: "obsidyen", name: "Obsidyen", hex: "#1d1f22", rgb: [0.012, 0.013, 0.016], price: 0 },
  { id: "kizil", name: "Kızıl Lav", hex: "#a3271c", rgb: [0.42, 0.025, 0.012], price: 42_000 },
  { id: "okyanus", name: "Derin Okyanus", hex: "#1c4f66", rgb: [0.012, 0.075, 0.13], price: 42_000 },
];
export const FINISHES: readonly FinishOption[] = [
  { id: "parlak", name: "Parlak", roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.02, metalness: 0.7, price: 0 },
  { id: "saten", name: "Saten", roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, metalness: 0.45, price: 28_000 },
  { id: "mat", name: "Mat", roughness: 0.72, clearcoat: 0, clearcoatRoughness: 0.6, metalness: 0.3, price: 64_000 },
];
export const RIMS: readonly RimOption[] = [
  { id: "grafit", name: "Grafit", hex: "#3a3d42", rgb: [0.04, 0.042, 0.05], roughness: 0.35, price: 0 },
  { id: "krom", name: "Parlak alaşım", hex: "#d6d8db", rgb: [0.9, 0.9, 0.92], roughness: 0.06, price: 18_000 },
  { id: "bronz", name: "Bronz", hex: "#9a7448", rgb: [0.42, 0.24, 0.1], roughness: 0.25, price: 24_000 },
];
export const INTERIORS: readonly InteriorOption[] = [
  { id: "karmin", name: "Karmin deri", hex: "#7c1d18", rgb: [0.2, 0.012, 0.008], price: 0 },
  { id: "kum", name: "Kum rengi deri", hex: "#c8b293", rgb: [0.56, 0.44, 0.3], price: 22_000 },
  { id: "gece", name: "Gece mavisi", hex: "#1e2a3c", rgb: [0.014, 0.025, 0.05], price: 22_000 },
];
export const BATTERIES: readonly BatteryOption[] = [
  { id: "std", name: "Standart · 82 kWh", kwh: 82, rangeKm: 612, price: 0 },
  { id: "long", name: "Uzun Menzil · 104 kWh", kwh: 104, rangeKm: 712, price: 180_000 },
];

export interface Config { paint: string; finish: string; rim: string; interior: string; battery: string }
export const DEFAULT_CONFIG: Readonly<Config> = { paint: "okyanus", finish: "parlak", rim: "grafit", interior: "karmin", battery: "long" };

export const byId = <T extends Option>(list: readonly T[], id: string): T | undefined => list.find((o) => o.id === id);

const LISTS = { paint: PAINTS, finish: FINISHES, rim: RIMS, interior: INTERIORS, battery: BATTERIES } as const;
export const CONFIG_KEYS = Object.keys(LISTS) as (keyof Config)[];
/** URL parametre adları (Türkçe, paylaşılabilir). */
const PARAM: Record<keyof Config, string> = { paint: "renk", finish: "yuzey", rim: "jant", interior: "ic", battery: "batarya" };

export function isValidConfig(c: Partial<Record<keyof Config, unknown>>): c is Config {
  return CONFIG_KEYS.every((k) => typeof c[k] === "string" && byId<Option>(LISTS[k], c[k]) !== undefined);
}

export function computePrice(c: Config): number {
  if (!isValidConfig(c)) throw new RangeError("Geçersiz yapılandırma");
  return CONFIG_KEYS.reduce((sum, k) => sum + (byId<Option>(LISTS[k], c[k])?.price ?? 0), BASE_PRICE);
}

export function rangeFor(c: Config): number {
  return byId(BATTERIES, c.battery)?.rangeKm ?? 0;
}

export function describeConfig(c: Config): string {
  if (!isValidConfig(c)) throw new RangeError("Geçersiz yapılandırma");
  return CONFIG_KEYS.map((k) => byId<Option>(LISTS[k], c[k])?.name ?? "").join(", ");
}

const TRY = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 });
export const formatTRY = (n: number): string => TRY.format(n);

/** URL sorgusundan yapılandırma okur; eksik alanlar varsayılandan gelir, geçersiz değer reddedilir. */
export function parseConfig(search: string): Config | null {
  const p = new URLSearchParams(search);
  if (!CONFIG_KEYS.some((k) => p.has(PARAM[k]))) return null;
  const c = { ...DEFAULT_CONFIG };
  for (const k of CONFIG_KEYS) { const v = p.get(PARAM[k]); if (v !== null) c[k] = v; }
  return isValidConfig(c) ? c : null;
}

export function serializeConfig(c: Config): string {
  const p = new URLSearchParams();
  for (const k of CONFIG_KEYS) p.set(PARAM[k], c[k]);
  return p.toString();
}

export function parseStoredConfig(raw: string | null): Config | null {
  if (!raw) return null;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const o = v as Record<string, unknown>;
    const c: Partial<Record<keyof Config, unknown>> = {};
    for (const k of CONFIG_KEYS) c[k] = o[k];
    return isValidConfig(c) ? c : null;
  } catch {
    return null;
  }
}
