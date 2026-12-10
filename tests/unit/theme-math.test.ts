import { describe, expect, it } from "vitest";
import { chapterFor, clamp, easeOutCubic, formatStat } from "../../src/lib/math";
import { nextTheme, resolveTheme } from "../../src/lib/theme";

describe("theme", () => {
  it("kayıtlı tercih sistem tercihini ezer", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
  it("geçersiz kayıt sistem tercihine düşer", () => {
    expect(resolveTheme("mor", true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });
  it("geçiş", () => {
    expect(nextTheme("dark")).toBe("light");
    expect(nextTheme("light")).toBe("dark");
  });
});

describe("math", () => {
  it("clamp/ease", () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
  });
  it("bölüm seçimi", () => {
    expect(chapterFor(0, 3)).toBe(0);
    expect(chapterFor(0.34, 3)).toBe(1);
    expect(chapterFor(1, 3)).toBe(2);
    expect(chapterFor(-1, 3)).toBe(0);
    expect(chapterFor(0.5, 0)).toBe(0);
  });
  it("tr-TR sayı biçimi", () => {
    expect(formatStat(3.1, 1)).toBe("3,1");
    expect(formatStat(1200, 0)).toBe("1.200");
  });
});
