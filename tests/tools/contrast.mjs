import { chromium } from "@playwright/test";
const url = process.argv[2] ?? "http://127.0.0.1:4173/";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const p = await b.newPage(); await p.goto(url, { waitUntil: "networkidle" });
const res = await p.evaluate(() => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 1; const g = cv.getContext("2d", { willReadFrequently: true });
  const rgb = (css) => { g.clearRect(0,0,1,1); g.fillStyle = "#000"; g.fillStyle = css; g.fillRect(0,0,1,1); const d = g.getImageData(0,0,1,1).data; return [d[0],d[1],d[2]]; };
  const lum = ([r,gg,bl]) => { const f = (v) => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(r)+0.7152*f(gg)+0.0722*f(bl); };
  const cr = (a,b) => { const x = lum(a), y = lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  const out = {};
  for (const t of ["dark","light"]) {
    document.documentElement.dataset.theme = t;
    const s = getComputedStyle(document.documentElement);
    const v = (n) => { const probe = document.createElement("i"); probe.style.color = s.getPropertyValue(n).trim(); document.body.append(probe); const c = getComputedStyle(probe).color; probe.remove(); return rgb(c); };
    const c = Object.fromEntries(["--bg","--bg-elev","--bg-elev-2","--fg","--fg-muted","--border","--border-ui","--accent","--accent-hover","--cta-bg","--cta-fg","--cta-btn-bg","--cta-btn-fg","--cta-outline","--accent-text","--on-accent","--danger-text"].map((n) => { try { return [n, v(n)]; } catch { return [n, null]; } }));
    const R = (a,b) => c[a] && c[b] ? +cr(c[a], c[b]).toFixed(2) : null;
    out[t] = {
      "fg/bg": R("--fg","--bg"), "fg/elev": R("--fg","--bg-elev"), "fg/elev2": R("--fg","--bg-elev-2"),
      "muted/bg": R("--fg-muted","--bg"), "muted/elev": R("--fg-muted","--bg-elev"), "muted/elev2": R("--fg-muted","--bg-elev-2"),
      "border/bg": R("--border","--bg"), "border/elev": R("--border","--bg-elev"), "borderUI/bg": R("--border-ui","--bg"), "borderUI/elev": R("--border-ui","--bg-elev"), "borderUI/elev2": R("--border-ui","--bg-elev-2"),
      "onAccent/accentHover": R("--on-accent","--accent-hover"), "cta fg/bg": R("--cta-fg","--cta-bg"), "cta btn fg/bg": R("--cta-btn-fg","--cta-btn-bg"), "cta btn/bg (edge)": R("--cta-btn-bg","--cta-bg"), "cta outline/bg": R("--cta-outline","--cta-bg"), "ctaBtn(lime)/bg": R("--accent","--bg"),
      "accentText/bg": R("--accent-text","--bg"), "accentText/elev": R("--accent-text","--bg-elev"), "accentText/elev2": R("--accent-text","--bg-elev-2"),
      "onAccent/accent": R("--on-accent","--accent"), "accent(btn)/bg": R("--accent","--bg"), "dangerText/elev": R("--danger-text","--bg-elev"),
      "surface bg→elev": R("--bg","--bg-elev"), "surface elev→elev2": R("--bg-elev","--bg-elev-2"), "surface bg→elev2": R("--bg","--bg-elev-2"),
      rgb: Object.fromEntries(Object.entries(c).map(([k,x]) => [k, x && "#" + x.map((n) => n.toString(16).padStart(2,"0")).join("")])),
    };
  }
  return out;
});
console.log(JSON.stringify(res, null, 1));
await b.close();