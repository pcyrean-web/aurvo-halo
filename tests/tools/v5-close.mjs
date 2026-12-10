import { chromium } from "@playwright/test";
// Yakın çekim: hero aracını kırparak kaydeder. node tests/tools/v5-close.mjs <url> <out.png> [dark|light] [w] [h]
const [url, out, theme = "dark", w = "1440", h = "900"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, colorScheme: theme, deviceScaleFactor: 2 });
p.on("pageerror", (e) => console.log("pageerror", e.message));
await p.goto(url + (url.includes("?") ? "&" : "?") + "gl=force");
await p.waitForFunction(() => document.documentElement.classList.contains("is-3d"), null, { timeout: 90000 });
await p.waitForTimeout(5000);
const info = await p.evaluate(() => ({ hdr: performance.getEntriesByType("resource").filter((e) => e.name.includes("studio")).map((e) => Math.round(e.transferSize / 1024) + "KB"), slot: (() => { const r = document.querySelector("#ust [data-car-slot]").getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })() }));
console.log(JSON.stringify(info));
const [x, y, sw, sh] = info.slot;
await p.screenshot({ path: out, clip: { x, y, width: sw, height: sh } });
await b.close();
