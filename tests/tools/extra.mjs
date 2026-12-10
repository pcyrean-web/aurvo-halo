import { chromium } from "@playwright/test";
const out = process.argv[2];
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const shots = [
 ["features-dark","dark",{width:1440,height:900},"#tasarim",260],
 ["features2-light","light",{width:1440,height:900},".card-wide",-160],
 ["config-dark","dark",{width:1440,height:900},"#yapilandir",-20],
 ["config-light","light",{width:1440,height:900},"#yapilandir",-20],
 ["config-mobile-dark","dark",{width:390,height:844},"#yapilandir",-20],
 ["features-mobile-light","light",{width:390,height:844},".bento",0],
 ["story-dark","dark",{width:1440,height:900},".story-track",1000],
];
for (const [n, scheme, vp, sel, off] of shots) {
  const c = await b.newContext({ viewport: vp, colorScheme: scheme, reducedMotion: "reduce" }); const p = await c.newPage();
  await p.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await p.evaluate(([s,o]) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY + o), [sel, off]);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: out + "/x-" + n + ".png" }); await c.close();
}
await b.close();
