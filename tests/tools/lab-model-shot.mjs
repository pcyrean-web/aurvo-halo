import { chromium } from "@playwright/test";
// node tests/tools/lab-model-shot.mjs <outdir> '<json [[name, query, w, h]]>'
const [out, json] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [name, query, w = 1280, h = 720] of JSON.parse(json)) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  p.on("pageerror", (e) => console.log("pageerror", e.message));
  await p.goto("http://127.0.0.1:5199/lab-model.html?" + query);
  await p.waitForFunction(() => document.title.startsWith("ready"), null, { timeout: 120000 });
  console.log(name, await p.title());
  await p.screenshot({ path: out + "/" + name + ".png" });
  await p.close();
}
await b.close();
