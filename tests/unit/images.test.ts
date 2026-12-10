import { describe, expect, it } from "vitest";
import { carFallback, carSrcset } from "../../src/lib/images";

describe("images", () => {
  it("srcset üç genişlik ve taban yol içerir", () => {
    expect(carSrcset("kizil", "avif", "/aurvo-halo/")).toBe(
      "/aurvo-halo/img/car-kizil-480.avif 480w, /aurvo-halo/img/car-kizil-800.avif 800w, /aurvo-halo/img/car-kizil-948.avif 948w",
    );
    expect(carFallback("iyon")).toBe("/img/car-iyon-800.webp");
  });
});
