import { chromium } from "@playwright/test";
// Başsız (headless) GPU'suz ortamda rAF kare ölçümü. Gerçek cihaz değeri DEĞİLDİR.
const url = process.argv[2];
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const sampler = () => new Promise((res) => { const t = []; let last = performance.now(); const end = last + 3000;
  const f = (now) => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(t); }; requestAnimationFrame(f); });
const stats = (t) => { t = t.slice(1); const s = [...t].sort((a, b) => a - b); const sum = t.reduce((a, b) => a + b, 0);
  return { frames: t.length, avgFps: +(1000 * t.length / sum).toFixed(1), p95ms: +s[Math.floor(s.length * 0.95)].toFixed(1) }; };
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: "dark", isMobile: w < 600 });
  const p = await ctx.newPage();
  await p.goto(url + "?gl=force", { waitUntil: "load" });
  await p.waitForFunction(() => document.documentElement.classList.contains("is-3d"), null, { timeout: 60000 });
  await p.waitForTimeout(4000);
  const idle = stats(await p.evaluate(sampler));
  await p.evaluate(() => scrollTo(0, document.getElementById("hikaye").offsetTop));
  await p.waitForTimeout(800);
  const sp = p.evaluate(sampler);
  for (let i = 0; i < 120; i++) { await p.mouse.wheel(0, 30); await p.waitForTimeout(16); }
  const scroll = stats(await sp);
  const dpr = await p.evaluate(() => { const c = document.querySelector("[data-canvas]"); return +(c.width / c.clientWidth).toFixed(2); });
  console.log(JSON.stringify({ viewport: w + "x" + h, heroIdle: idle, storyScroll: scroll, canvasDpr: dpr }));
  await ctx.close();
}
await b.close();
