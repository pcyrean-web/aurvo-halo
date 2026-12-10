import { chromium } from "@playwright/test";
const out = process.argv[2]; const url = process.argv[3] ?? "http://127.0.0.1:4173/"; const tag = process.argv[4] ?? "";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const vps = [[375,667],[390,844],[430,932],[768,1024],[1440,900],[1920,1080]];
for (const scheme of ["dark","light"]) for (const [w,h] of vps) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, isMobile: w < 500, hasTouch: w < 500 });
  const p = await ctx.newPage(); await p.goto(url, { waitUntil: "networkidle" }); await p.waitForTimeout(2800);
  const m = await p.evaluate(() => { const hb = document.querySelector("[data-header]").getBoundingClientRect().bottom; const e = document.querySelector(".hero-eyebrow").getBoundingClientRect().top; const hero = document.querySelector(".hero").getBoundingClientRect(); const last = document.querySelector(".hero-actions").getBoundingClientRect().bottom; return { gap: Math.round(e - hb), heroH: Math.round(hero.height), ctaBottom: Math.round(last) }; });
  console.log(scheme, w+"x"+h, JSON.stringify(m));
  await p.screenshot({ path: out + "/" + tag + scheme + "-" + w + "x" + h + ".png" });
  await ctx.close();
}
await b.close();