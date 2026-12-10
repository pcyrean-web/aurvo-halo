import { describe as d, expect, it } from "vitest";
import { BASE_PRICE, computePrice, DEFAULT_CONFIG, describe, formatTRY, isValidConfig, parseConfig, parseStoredConfig, rangeFor, serializeConfig } from "../../src/lib/config";

d("config", () => {
  it("varsayılan yapılandırma geçerli ve fiyatı doğru", () => {
    expect(isValidConfig(DEFAULT_CONFIG)).toBe(true);
    expect(computePrice({ ...DEFAULT_CONFIG })).toBe(BASE_PRICE + 38_000 + 180_000);
  });
  it("temel paket ek ücretsiz", () => {
    expect(computePrice({ color: "kutup", battery: "std" })).toBe(BASE_PRICE);
  });
  it("geçersiz yapılandırmada hata fırlatır", () => {
    expect(() => computePrice({ color: "pembe", battery: "std" })).toThrow(RangeError);
    expect(() => describe({ color: "pembe", battery: "yok" })).toThrow(RangeError);
  });
  it("menzil bataryaya bağlı", () => {
    expect(rangeFor({ color: "kutup", battery: "long" })).toBe(712);
    expect(rangeFor({ color: "kutup", battery: "std" })).toBe(612);
  });
  it("URL gidiş-dönüş ve beyaz liste", () => {
    const c = { color: "kizil", battery: "std" };
    expect(parseConfig("?" + serializeConfig(c))).toEqual(c);
    expect(parseConfig("?renk=<script>&batarya=std")).toBeNull();
    expect(parseConfig("")).toBeNull();
  });
  it("saklanan veriyi güvenli okur", () => {
    expect(parseStoredConfig(null)).toBeNull();
    expect(parseStoredConfig("{bozuk")).toBeNull();
    expect(parseStoredConfig("42")).toBeNull();
    expect(parseStoredConfig(JSON.stringify({ color: "okyanus", battery: "long" }))).toEqual({ color: "okyanus", battery: "long" });
  });
  it("TL biçimi", () => {
    expect(formatTRY(2_450_000).replace(/\s/g, " ")).toMatch(/2\.450\.000/);
  });
});
