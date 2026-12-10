import { describe as d, expect, it } from "vitest";
import { BASE_PRICE, computePrice, DEFAULT_CONFIG, describe, formatTRY, isValidConfig, parseConfig, parseStoredConfig, rangeFor, serializeConfig } from "../../src/lib/config";

d("config", () => {
  it("varsayılan yapılandırma geçerli ve fiyatı doğru", () => {
    expect(isValidConfig(DEFAULT_CONFIG)).toBe(true);
    expect(computePrice({ ...DEFAULT_CONFIG })).toBe(BASE_PRICE + 38_000 + 180_000);
  });
  it("temel paket ek ücretsiz", () => {
    expect(computePrice({ color: "kutup", wheel: "20", battery: "std" })).toBe(BASE_PRICE);
  });
  it("geçersiz yapılandırmada hata fırlatır", () => {
    expect(() => computePrice({ color: "pembe", wheel: "20", battery: "std" })).toThrow(RangeError);
    expect(() => describe({ color: "kutup", wheel: "99", battery: "std" })).toThrow(RangeError);
  });
  it("21 inç jant menzili düşürür", () => {
    expect(rangeFor({ color: "kutup", wheel: "20", battery: "long" })).toBe(712);
    expect(rangeFor({ color: "kutup", wheel: "21", battery: "long" })).toBe(691);
  });
  it("URL gidiş-dönüş ve beyaz liste", () => {
    const c = { color: "kizil", wheel: "21", battery: "std" };
    expect(parseConfig("?" + serializeConfig(c))).toEqual(c);
    expect(parseConfig("?renk=<script>&jant=20&batarya=std")).toBeNull();
    expect(parseConfig("")).toBeNull();
  });
  it("saklanan veriyi güvenli okur", () => {
    expect(parseStoredConfig(null)).toBeNull();
    expect(parseStoredConfig("{bozuk")).toBeNull();
    expect(parseStoredConfig("42")).toBeNull();
    expect(parseStoredConfig(JSON.stringify({ color: "okyanus", wheel: "20", battery: "long" }))).toEqual({ color: "okyanus", wheel: "20", battery: "long" });
  });
  it("TL biçimi", () => {
    expect(formatTRY(2_450_000).replace(/\s/g, " ")).toMatch(/2\.450\.000/);
  });
});
