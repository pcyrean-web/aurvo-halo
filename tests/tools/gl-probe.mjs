import { chromium, firefox, webkit } from "@playwright/test";
for (const [name, bt, opts] of [["chrome", chromium, { executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] }], ["chrome-swiftshader", chromium, { executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--use-angle=swiftshader-webgl"] }], ["firefox", firefox, {}], ["webkit", webkit, {}]]) {
  const b = await bt.launch(opts); const p = await b.newPage();
  await p.goto(process.argv[2]);
  await p.waitForFunction(() => /is-3d|no-3d/.test(document.documentElement.className), null, { timeout: 60000 });
  const r = await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"); const i = g && g.getExtension("WEBGL_debug_renderer_info"); return { cls: document.documentElement.className, renderer: g ? String(g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : "none" }; });
  console.log(name, JSON.stringify(r)); await b.close();
}
