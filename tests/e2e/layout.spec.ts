import { expect, test } from "@playwright/test";

/** Hiyerarşi ve düzen denetimi: başlık altı ile ilk hero içeriği arasındaki dikey boşluk (4/8 ölçeğine göre bölüm boşluğu 64 px). */
const viewports = [
  { name: "kısa telefon 375×667", w: 375, h: 667, max: 64 },
  { name: "telefon 390×844", w: 390, h: 844, max: 64 },
  { name: "uzun telefon 430×932", w: 430, h: 932, max: 64 },
  { name: "uzun telefon 360×800", w: 360, h: 800, max: 64 },
  { name: "tablet 768×1024", w: 768, h: 1024, max: 64 },
  { name: "masaüstü 1440×900", w: 1440, h: 900, max: 96 },
  { name: "geniş masaüstü 1920×1080", w: 1920, h: 1080, max: 96 },
];

for (const vp of viewports) {
  test(`hero düzeni: ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const hb = (document.querySelector("[data-header]") as HTMLElement).getBoundingClientRect().bottom;
      const eyebrow = (document.querySelector(".hero-eyebrow") as HTMLElement).getBoundingClientRect();
      const hero = (document.querySelector(".hero") as HTMLElement).getBoundingClientRect();
      const actions = (document.querySelector(".hero-actions") as HTMLElement).getBoundingClientRect();
      return { topGap: eyebrow.top - hb, bottomGap: hero.bottom - actions.bottom, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, heroH: hero.height };
    });
    expect(m.topGap, "header altı → ilk içerik boşluğu").toBeGreaterThanOrEqual(8);
    expect(m.topGap, "header altı → ilk içerik boşluğu aşırı büyük").toBeLessThanOrEqual(vp.max);
    expect(m.bottomGap, "son içerik → hero alt kenarı boşluğu aşırı büyük").toBeLessThanOrEqual(160);
    expect(m.overflow).toBeLessThanOrEqual(0);
  });
}
