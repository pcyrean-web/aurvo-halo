import { chromium } from "@playwright/test";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
// Kare kare kaydırma videosu: her adımda ekran görüntüsü alınır, ffmpeg ile 30 fps MP4'e birleştirilir.
// (GPU'suz VM'de gerçek zamanlı kayıt takılır; kare adımlı kayıt hareketi doğru gösterir.)
// node tests/tools/v4-video.mjs <url> <out.mp4>
const [url, out] = process.argv.slice(2);
const tmp = "/tmp/v4-frames"; rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, colorScheme: "dark", deviceScaleFactor: 1 });
const p = await ctx.newPage();
await p.goto(url + "?gl=force", { waitUntil: "load" });
await p.waitForFunction(() => document.documentElement.classList.contains("is-3d"), null, { timeout: 60000 });
await p.waitForTimeout(4500);
await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
let n = 0;
const snap = async (wait = 40) => { await p.waitForTimeout(wait); await p.screenshot({ path: tmp + "/f" + String(n++).padStart(5, "0") + ".jpg", type: "jpeg", quality: 88 }); };
const top = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return e.getBoundingClientRect().top + scrollY; }, sel);
const scrollTween = async (from, to, frames) => { for (let i = 1; i <= frames; i++) { const t = i / frames; const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; await p.evaluate((y) => scrollTo(0, y), from + (to - from) * e); await snap(); } };
// 1) Hero: aracı sürükleyerek döndür
for (let i = 0; i < 12; i++) await snap();
const orbit = p.locator("[data-orbit]").first(); const bb = await orbit.boundingBox();
await p.mouse.move(bb.x + bb.width * 0.3, bb.y + bb.height * 0.5); await p.mouse.down();
for (let i = 0; i < 24; i++) { await p.mouse.move(bb.x + bb.width * (0.3 + i * 0.018), bb.y + bb.height * 0.5); await snap(20); }
await p.mouse.up(); for (let i = 0; i < 14; i++) await snap();
// 2) Hikâye: araç gelir, gece olur, kapılar açılır
const sTop = await top("#hikaye"); const sH = await p.evaluate(() => document.getElementById("hikaye").offsetHeight - innerHeight);
await scrollTween(0, sTop, 20);
await scrollTween(sTop, sTop + sH, 170);
for (let i = 0; i < 10; i++) await snap();
// 3) Teknik sekmeler
await scrollTween(sTop + sH, await top("#teknik"), 24);
for (const id of ["tab-light", "tab-chassis", "tab-cabin"]) { await p.click("#" + id); for (let i = 0; i < 14; i++) await snap(); }
// 4) Yapılandırıcı: canlı boya ve jant
const t = await top("#yapilandir"); await scrollTween(await p.evaluate(() => scrollY), t, 30);
for (const c of ["kizil", "okyanus", "kutup", "iyon"]) { await p.locator('[data-config] input[name="paint"][value="' + c + '"]').check({ force: true }); for (let i = 0; i < 12; i++) await snap(); }
// 5) Sona: park
const end = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
await scrollTween(await p.evaluate(() => scrollY), end, 50);
for (let i = 0; i < 16; i++) await snap();
await b.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", tmp + "/f%05d.jpg", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-movflags", "+faststart", out]);
console.log("frames", n, "->", out);
