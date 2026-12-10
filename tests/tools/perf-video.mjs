import { chromium } from "@playwright/test";
import { renameSync, mkdirSync } from "node:fs";
const url = "http://127.0.0.1:4173/";
const out = "/workspace/projects/ev-landing-shots";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const sampler = () => new Promise((res) => { const t = []; let last = performance.now(); const end = last + 2000;
  const f = (now) => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(t); }; requestAnimationFrame(f); });
const stats = (t) => { t = t.slice(1); const s = [...t].sort((a, b) => a - b); const sum = t.reduce((a, b) => a + b, 0);
  return { frames: t.length, avgFps: +(1000 * t.length / sum).toFixed(1), p95ms: +s[Math.floor(s.length * 0.95)].toFixed(1), worstMs: +s[s.length - 1].toFixed(1), over33: t.filter((x) => x > 33.4).length }; };
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: "networkidle" }); await p.waitForTimeout(3000);
  const idle = stats(await p.evaluate(sampler));
  const glw = await p.evaluate(() => document.querySelector("[data-hero-gl]").width);
  // Hikâye bölümüne gel ve kaydırırken ölç
  await p.evaluate(() => window.scrollTo(0, document.querySelector(".story-track").offsetTop));
  await p.waitForTimeout(1200);
  const sp = p.evaluate(sampler);
  for (let i = 0; i < 110; i++) { await p.mouse.wheel(0, 40); await p.waitForTimeout(16); }
  const scroll = stats(await sp);
  console.log(JSON.stringify({ env: "headless Chrome 157, GPU'suz VM (SwiftShader)", heroIdleWebGL: idle, heroCanvasWidth: glw, storyScroll: scroll }));
  // Klavye turu
  await p.goto(url, { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  const tour = [];
  for (let i = 0; i < 12; i++) { await p.keyboard.press("Tab"); tour.push(await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return (e.getAttribute("aria-label") || e.textContent.trim().slice(0, 28) || e.tagName) + " [outline " + cs.outlineStyle + " " + cs.outlineWidth + "]"; })); }
  console.log("TAB:", tour.join(" | "));
  await ctx.close();
}
{
  mkdirSync(out + "/video-tmp", { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, colorScheme: "dark", recordVideo: { dir: out + "/video-tmp", size: { width: 1280, height: 720 } } });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: "networkidle" }); await p.waitForTimeout(3200);
  const total = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.mouse.move(640, 400);
  let y = 0;
  while (y < total) { await p.mouse.wheel(0, 60); y += 60; await p.waitForTimeout(28); }
  await p.waitForTimeout(800);
  await p.locator('label[for="color-kizil"]').scrollIntoViewIfNeeded();
  await p.waitForTimeout(600);
  for (const c of ["kizil", "okyanus", "kutup", "iyon"]) { await p.locator('label[for="color-' + c + '"]').click(); await p.waitForTimeout(900); }
  await p.getByRole("button", { name: "Açık temaya geç" }).click(); await p.waitForTimeout(1200);
  const v = p.video();
  await ctx.close();
  const path = await v.path();
  renameSync(path, out + "/ev-landing-scroll.webm");
  console.log("video:", out + "/ev-landing-scroll.webm");
}
await b.close();