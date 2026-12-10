import { chromium } from "@playwright/test";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const [n, vp, scheme] of [["story-desktop",{width:1440,height:900},"dark"],["story-mobile",{width:390,height:844},"light"]]) {
 const c = await b.newContext({ viewport: vp, colorScheme: scheme }); const p = await c.newPage();
 await p.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
 await p.evaluate(() => window.scrollTo(0, document.querySelector(".story-track").getBoundingClientRect().top + scrollY + 900)); await p.waitForTimeout(2200);
 await p.screenshot({ path: process.argv[2] + "/x-" + n + ".png" }); await c.close(); }
await b.close();
