import { chromium } from "@playwright/test";
// node tests/tools/v4-shots.mjs <out> <base-url> <w>x<h> <dark|light> [sections,comma] [reduce]
const [out, base, size, theme, secs = "ust", reduce] = process.argv.slice(2);
const [w, h] = size.split("x").map(Number);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, reducedMotion: reduce ? "reduce" : "no-preference", deviceScaleFactor: 1, isMobile: w < 600, hasTouch: w < 600 });
const p = await ctx.newPage();
const errs = [];
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text().slice(0, 160)); });
p.on("pageerror", (e) => errs.push("pageerror " + e.message));
await p.goto(base + (base.includes("?") ? "&" : "?") + "gl=force", { waitUntil: "load" });
await p.waitForFunction(() => document.documentElement.classList.contains("is-3d") || document.documentElement.classList.contains("no-3d"), null, { timeout: 60000 });
await p.waitForTimeout(4300); // durum etiketi 4 sn sonra kaybolur
for (const s of secs.split(",")) {
  const [id, frac] = s.split("@");
  await p.evaluate(([id, frac]) => {
    const el = document.getElementById(id) ?? document.querySelector(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const y = frac ? top + Number(frac) * (el.offsetHeight - innerHeight) : top - (id === "ust" ? 0 : 0);
    document.documentElement.style.scrollBehavior = "auto";
    scrollTo(0, y);
  }, [id, frac]);
  await p.waitForTimeout(1800);
  const name = out + "/" + theme + "-" + w + "x" + h + "-" + s.replace(/[@.]/g, "_") + (reduce ? "-rm" : "") + ".png";
  await p.screenshot({ path: name });
}
console.log("errors:", JSON.stringify(errs));
await b.close();
