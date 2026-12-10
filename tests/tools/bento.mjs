import { chromium } from "@playwright/test";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const [n, vp] of [["bento-desktop",{width:1440,height:1500}],["bento-tablet",{width:768,height:1600}]]) {
 const c = await b.newContext({ viewport: vp, colorScheme: "light", reducedMotion: "reduce" }); const p = await c.newPage();
 await p.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
 await p.evaluate(() => window.scrollTo(0, document.querySelector(".bento").getBoundingClientRect().top + scrollY - 90)); await p.waitForTimeout(1000);
 await p.screenshot({ path: process.argv[2] + "/x-" + n + ".png" }); await c.close(); }
await b.close();
