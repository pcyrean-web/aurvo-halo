import { describe, expect, it } from "vitest";
import { BASE_SHOT, damp, fitScale, frameSlot, mixShots, sectionAnchors, shot, shotAt, shotDistance, smoothstep } from "../../src/lib/shots";
import { STORY, TECH_SHOTS, SHOTS } from "../../src/stage/shots-def";

describe("shots", () => {
  const a = shot({ az: 0, dist: 5, welcome: 0 }), b = shot({ az: 1, dist: 9, welcome: 1 });
  it("karıştırma uç değerleri ve orta nokta", () => {
    expect(mixShots(a, b, 0)).toEqual(a);
    expect(mixShots(a, b, 1)).toEqual(b);
    expect(mixShots(a, b, 0.5).dist).toBe(7);
  });
  it("smoothstep sınırlı ve monoton", () => {
    expect(smoothstep(-1)).toBe(0); expect(smoothstep(2)).toBe(1); expect(smoothstep(0.5)).toBe(0.5);
    expect(smoothstep(0.25)).toBeLessThan(smoothstep(0.3));
  });
  it("çapalar arasında konum", () => {
    const anchors = [{ y: 0, shot: a }, { y: 100, shot: b }];
    expect(shotAt(anchors, -50)).toBe(a);
    expect(shotAt(anchors, 500)).toBe(b);
    expect(shotAt(anchors, 50).az).toBeCloseTo(0.5);
    expect(shotAt([], 10)).toBe(BASE_SHOT);
    expect(shotAt([{ y: 10, shot: a }, { y: 10, shot: b }], 11)).toBe(b);
    expect(Number.isNaN(shotAt([{ y: 0, shot: a }, { y: 10, shot: a }, { y: 10, shot: b }], 10).az)).toBe(false);
  });
  it("sönümleme kare hızından bağımsız", () => {
    const one = damp(5, 1 / 30);
    const two = 1 - (1 - damp(5, 1 / 60)) ** 2;
    expect(one).toBeCloseTo(two, 10);
  });
  it("uzaklık ölçütü", () => { expect(shotDistance(a, a)).toBe(0); expect(shotDistance(a, b)).toBe(4); });
  it("yuva sığdırma: dar portre ekranda kamera uzaklaşır, referansta 1", () => {
    expect(fitScale(0.55, 0.62, 1.6, 30)).toBeCloseTo(1);
    expect(fitScale(1, 0.3, 390 / 844, 30)).toBeGreaterThan(1.5);
    const f = frameSlot(a, { left: 0, top: 100, width: 400, height: 200 }, 800, 400);
    expect(f.ox).toBeCloseTo(-0.25); expect(f.oy).toBeCloseTo(0);
    expect(frameSlot(a, null, 800, 400)).toBe(a);
  });
  it("bölüm çapası en az 1 px uzunlukta", () => {
    const [s, e] = sectionAnchors(1000, 100, 900, a);
    expect(s?.y).toBe(1000 - 315);
    expect((e?.y ?? 0) - (s?.y ?? 0)).toBeGreaterThanOrEqual(1);
  });
  it("hikâye çekimleri sıralı ve uçları kapsıyor; varışta karşılama ışığı yanıyor", () => {
    const fs = STORY.map(([f]) => f);
    expect(fs[0]).toBe(0); expect(fs[fs.length - 1]).toBe(1);
    expect([...fs].sort((x, y) => x - y)).toEqual(fs);
    expect(STORY[STORY.length - 1]?.[1].welcome).toBe(1);
    expect(Object.keys(TECH_SHOTS)).toEqual(["aero", "light", "chassis", "cabin"]);
    expect(SHOTS.hidden.vis).toBe(0);
  });
});
