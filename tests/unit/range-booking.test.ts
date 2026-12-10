import { describe, expect, it } from "vitest";
import { estimateRange, reachable } from "../../src/lib/range";
import { addDays, validateBooking } from "../../src/lib/booking";
import { createBus } from "../../src/lib/bus";

describe("menzil", () => {
  const base = { wltpKm: 712, speedKmh: 90, tempC: 20, climate: false };
  it("ideal koşulda WLTP", () => { expect(estimateRange(base)).toBe(712); });
  it("hız ve soğuk menzili azaltır, düşük hız artırır", () => {
    expect(estimateRange({ ...base, speedKmh: 130 })).toBeLessThan(712);
    expect(estimateRange({ ...base, tempC: -10 })).toBeLessThan(estimateRange({ ...base, tempC: 10 }));
    expect(estimateRange({ ...base, speedKmh: 60 })).toBeGreaterThan(712);
    expect(estimateRange({ ...base, climate: true, tempC: 0 })).toBeLessThan(estimateRange({ ...base, tempC: 0 }));
  });
  it("sınır dışı girdiler kırpılır", () => {
    expect(estimateRange({ ...base, speedKmh: 999 })).toBe(estimateRange({ ...base, speedKmh: 160 }));
    expect(estimateRange({ ...base, tempC: -80 })).toBe(estimateRange({ ...base, tempC: -20 }));
  });
  it("ulaşılabilir şehirler", () => {
    expect(reachable(500).map((c) => c.id)).toEqual(["bursa", "ankara", "izmir", "eskisehir"]);
    expect(reachable(100)).toEqual([]);
  });
});

describe("test sürüşü formu", () => {
  const ok = { name: "Furkan K", email: "f@ornek.com", city: "istanbul", date: "2026-12-12", slot: "10:00", consent: true };
  it("geçerli form", () => { expect(validateBooking(ok, "2026-12-10")).toEqual({}); });
  it("tüm hatalar", () => {
    const e = validateBooking({ name: " ", email: "x@", city: "paris", date: "", slot: "09:00", consent: false }, "2026-12-10");
    expect(Object.keys(e).sort()).toEqual(["city", "consent", "date", "email", "name", "slot"]);
  });
  it("tarih aralığı", () => {
    expect(validateBooking({ ...ok, date: "2026-12-10" }, "2026-12-10").date).toMatch(/yarın/);
    expect(validateBooking({ ...ok, date: addDays("2026-12-10", 61) }, "2026-12-10").date).toMatch(/60/);
    expect(validateBooking({ ...ok, date: addDays("2026-12-10", 60) }, "2026-12-10").date).toBeUndefined();
  });
});

describe("olay yolu", () => {
  it("yayın, son değeri tekrar oynatma ve abonelikten çıkma", () => {
    const b = createBus<{ x: number }>();
    const got: number[] = [];
    b.emit("x", 1);
    const off = b.on("x", (v) => got.push(v));
    b.emit("x", 2);
    off();
    b.emit("x", 3);
    expect(got).toEqual([1, 2]);
    expect(b.last("x")).toBe(3);
    const late: number[] = [];
    b.on("x", (v) => late.push(v), false);
    expect(late).toEqual([]);
  });
});
