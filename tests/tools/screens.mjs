import { chromium } from "@playwright/test";
const out = process.argv[2] ?? "/tmp/shots";
const url = process.argv[3] ?? "http://127.0.0.1:4173/";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errors = [];
async function shot(name, opts, fn) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  p.on("console", (m) => { if (m.type() === "error") errors.push(name + ": " + m.text()); });
  p.on("pageerror", (e) => errors.push(name + ": " + e.message));
  await p.goto(url, { waitUntil: "networkidle" });
  await p.waitForTimeout(2600);
  if (fn) await fn(p);
  await p.screenshot({ path: out + "/" + name + ".png" });
  await ctx.close();
}
const desk = { viewport: { width: 1440, height: 900 }, colorScheme: "dark" };
await shot("desktop-hero-dark", desk);
async function scrollTo(p, sel, extra = 0) {
  await p.evaluate(([s, e]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + scrollY + e); }, [sel, extra]);
  await p.waitForTimeout(1800);
}
await shot("desktop-features-dark", desk, (p) => scrollTo(p, "#tasarim", 0));
await shot("desktop-stats-dark", desk, (p) => scrollTo(p, "#performans", -60));
await shot("desktop-story-dark", desk, async (p) => { await scrollTo(p, ".story-track", 0); await scrollTo(p, ".story-track", 1100); });
await shot("desktop-configurator-dark", desk, async (p) => { await p.click('label[for="color-kizil"]'); await p.waitForTimeout(600); await scrollTo(p, "#yapilandir", -40); });
await shot("desktop-press-cta-dark", desk, (p) => scrollTo(p, "#basin", 200));
await shot("desktop-hero-light", { ...desk, colorScheme: "light" });
await shot("desktop-configurator-light", { ...desk, colorScheme: "light" }, (p) => scrollTo(p, "#yapilandir", -40));
const mob = { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" };
await shot("mobile-hero-dark", mob);
await shot("mobile-configurator-dark", mob, (p) => scrollTo(p, "#yapilandir", -20));
await shot("mobile-hero-light", { ...mob, colorScheme: "light" });
await shot("tablet-hero-dark", { viewport: { width: 768, height: 1024 }, colorScheme: "dark" });
await shot("desktop-dialog", desk, async (p) => { await p.click(".hero-actions [data-open-dialog]"); await p.waitForTimeout(500); });
await shot("desktop-story-reduced-motion", { ...desk, reducedMotion: "reduce" }, (p) => scrollTo(p, "#hikaye", 0));
await b.close();
console.log("errors:", JSON.stringify(errors));
