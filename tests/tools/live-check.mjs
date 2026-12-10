import { chromium } from "@playwright/test";
const url = "https://pcyrean-web.github.io/aurvo-halo/";
const out = "/workspace/projects/ev-landing-shots/";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errors = [], bad = [];
for (const [scheme, w, h, name] of [["dark",390,844,"v3-mobile-dark-390x844"],["light",390,844,"v3-mobile-light-390x844"],["dark",1440,900,"v3-desktop-dark-1440x900"],["light",1440,900,"v3-desktop-light-1440x900"]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, isMobile: w < 500, hasTouch: w < 500, deviceScaleFactor: w < 500 ? 2 : 1 });
  const p = await ctx.newPage();
  p.on("console", (m) => { if (m.type() === "error") errors.push(name + ": " + m.text()); });
  p.on("pageerror", (e) => errors.push(name + ": " + e.message));
  p.on("response", (r) => { if (r.status() >= 400) bad.push(r.status() + " " + r.url()); });
  await p.goto(url, { waitUntil: "networkidle" }); await p.waitForTimeout(2800);
  const m = await p.evaluate(() => ({ theme: document.documentElement.dataset.theme, h1: document.querySelector("h1")?.getAttribute("aria-label"), gap: Math.round(document.querySelector(".hero-eyebrow").getBoundingClientRect().top - document.querySelector("[data-header]").getBoundingClientRect().bottom), imgs: [...document.images].map((i) => i.complete && i.naturalWidth > 0 ? i.currentSrc.split(".").pop() : "BROKEN").join(","), lucide: document.querySelectorAll("svg.lucide").length, scripts: [...document.scripts].map((s) => s.src.split("/").pop()).join(",") }));
  console.log(name, JSON.stringify(m));
  if (name === "v3-desktop-dark-1440x900") { await p.locator('label[for="color-kizil"]').click(); await p.getByRole("button", { name: "Açık temaya geç" }).click(); console.log("interaction ok", await p.evaluate(() => document.documentElement.dataset.theme)); await p.evaluate(() => scrollTo(0,0)); await p.getByRole("button", { name: "Koyu temaya geç" }).click(); await p.waitForTimeout(400); }
  await p.screenshot({ path: out + name + ".png" });
  await ctx.close();
}
console.log("console errors:", JSON.stringify(errors), "http>=400:", JSON.stringify(bad));
await b.close();