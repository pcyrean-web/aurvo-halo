import { chromium } from "@playwright/test";
// Kullanım: node tests/tools/lab-shot.mjs <çıktı-klasörü> '<json: [[ad, sorgu, w, h], ...]>'
const [out, list] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [name, q, w = 1200, h = 700] of JSON.parse(list)) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log(name, m.type(), m.text().slice(0, 200)); });
  p.on("pageerror", (e) => console.log(name, "pageerror", e.message));
  const t0 = Date.now();
  await p.goto("http://127.0.0.1:5199/lab.html?" + q);
  await p.waitForFunction(() => document.title === "ready", null, { timeout: 60000 });
  await p.waitForTimeout(200);
  await p.screenshot({ path: out + "/" + name + ".png", omitBackground: q.includes("transparent=1") });
  console.log(name, Date.now() - t0, "ms");
  await p.close();
}
await b.close();
