import { chromium } from "@playwright/test";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const [n, scheme, vp, sel, off] of [["light-cta","light",{width:1440,height:900},".cta",-100],["light-press","light",{width:1440,height:900},"#basin",0],["mobile-light-config","light",{width:390,height:844},"#yapilandir",-20],["dark-cta-mobile","dark",{width:390,height:844},".cta",-60]]) {
  const c = await b.newContext({ viewport: vp, colorScheme: scheme, reducedMotion: "reduce" }); const p = await c.newPage();
  await p.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await p.evaluate(([s,o]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY + o), [sel, off]); await p.waitForTimeout(500);
  await p.screenshot({ path: "/workspace/projects/ev-landing-shots/after/x-" + n + ".png" }); await c.close();
}
await b.close();