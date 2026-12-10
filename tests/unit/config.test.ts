import { describe, expect, it } from "vitest";
import { BASE_PRICE, DEFAULT_CONFIG, computePrice, describeConfig, formatTRY, isValidConfig, parseConfig, parseStoredConfig, rangeFor, serializeConfig } from "../../src/lib/config";

describe("config", () => {
  it("varsayılan yapılandırma geçerli ve fiyatı doğru", () => {
    expect(isValidConfig(DEFAULT_CONFIG)).toBe(true);
    expect(computePrice({ ...DEFAULT_CONFIG })).toBe(BASE_PRICE + 42_000 + 180_000);
  });
  it("tüm ek seçenekler toplanır", () => {
    expect(computePrice({ paint: "kizil", finish: "mat", rim: "bronz", interior: "kum", battery: "std" })).toBe(BASE_PRICE + 42_000 + 64_000 + 24_000 + 22_000);
  });
  it("geçersiz değer reddedilir", () => {
    expect(isValidConfig({ ...DEFAULT_CONFIG, paint: "pembe" })).toBe(false);
    expect(isValidConfig({ ...DEFAULT_CONFIG, rim: 3 })).toBe(false);
    expect(() => computePrice({ ...DEFAULT_CONFIG, finish: "yok" })).toThrow(RangeError);
    expect(() => describeConfig({ ...DEFAULT_CONFIG, interior: "yok" })).toThrow(RangeError);
  });
  it("menzil bataryaya bağlı", () => {
    expect(rangeFor({ ...DEFAULT_CONFIG, battery: "std" })).toBe(612);
    expect(rangeFor({ ...DEFAULT_CONFIG })).toBe(712);
  });
  it("URL gidiş-dönüş, kısmi parametre ve beyaz liste", () => {
    const c = { paint: "okyanus", finish: "saten", rim: "krom", interior: "gece", battery: "std" };
    expect(parseConfig("?" + serializeConfig(c))).toEqual(c);
    expect(parseConfig("?renk=kutup")).toEqual({ ...DEFAULT_CONFIG, paint: "kutup" });
    expect(parseConfig("?renk=<script>")).toBeNull();
    expect(parseConfig("?utm=x")).toBeNull();
  });
  it("saklanan veriyi güvenli okur", () => {
    expect(parseStoredConfig(null)).toBeNull();
    expect(parseStoredConfig("{bozuk")).toBeNull();
    expect(parseStoredConfig("42")).toBeNull();
    expect(parseStoredConfig(JSON.stringify({ ...DEFAULT_CONFIG, paint: "obsidyen" }))).toEqual({ ...DEFAULT_CONFIG, paint: "obsidyen" });
    expect(parseStoredConfig(JSON.stringify({ paint: "iyon" }))).toBeNull();
  });
  it("özet ve para biçimi", () => {
    expect(describeConfig({ ...DEFAULT_CONFIG })).toContain("Derin Okyanus");
    expect(formatTRY(2_450_000).replace(/\s/g, " ")).toMatch(/2\.450\.000/);
  });
});
