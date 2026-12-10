import { CITIES, estimateRange, reachable } from "../lib/range";
import { $, motionOK } from "./dom";

const SCALE = 200 / 1000; // 1000 km = 200 birim
const NS = "http://www.w3.org/2000/svg";

export function initRange(): void {
  const form = $<HTMLFormElement>("[data-range-form]");
  const fill = $("[data-ring-fill]"), edge = $("[data-ring-edge]");
  const num = $("[data-range-num]"), sub = $("[data-range-sub]"), desc = $("[data-ring-desc]");
  const rows = $("[data-range-rows]"), cities = $("[data-cities]");
  if (!form || !fill || !edge || !num || !cities) return;
  const dots = CITIES.map((c) => {
    const a = (c.angle * Math.PI) / 180, r = c.km * SCALE;
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "city");
    g.setAttribute("transform", "translate(" + (Math.sin(a) * r).toFixed(1) + " " + (-Math.cos(a) * r).toFixed(1) + ")");
    const dot = document.createElementNS(NS, "circle"); dot.setAttribute("r", "5");
    const t = document.createElementNS(NS, "text"); t.textContent = c.name;
    // Sağ kenara yakın etiketler noktanın soluna yazılır (kırpılmasın).
    const right = Math.sin(a) * r > 115;
    t.setAttribute("x", right ? "-9" : "9"); t.setAttribute("y", right ? "-8" : "4");
    if (right) t.setAttribute("text-anchor", "end");
    if (c.id === "kapadokya") { t.setAttribute("x", "0"); t.setAttribute("y", "19"); t.setAttribute("text-anchor", "middle"); }
    g.append(dot, t); cities.append(g);
    return { c, g };
  });
  let shown = Number(num.textContent) || 0, anim = 0;
  const render = (): void => {
    const fd = new FormData(form);
    const speed = Number(fd.get("speed")), temp = Number(fd.get("temp"));
    const wltp = fd.get("battery") === "std" ? 612 : 712;
    const km = estimateRange({ wltpKm: wltp, speedKmh: speed, tempC: temp, climate: fd.get("climate") === "on" });
    const outS = $("[data-out=speed]", form), outT = $("[data-out=temp]", form);
    if (outS) outS.textContent = speed + " km/sa";
    if (outT) outT.textContent = temp + " °C";
    const s = (km * SCALE) / 140;
    fill.style.transform = edge.style.transform = "scale(" + s.toFixed(4) + ")";
    const ok = reachable(km);
    for (const d of dots) d.g.classList.toggle("is-reachable", d.c.km <= km);
    if (sub) sub.textContent = ok.length + " şehre şarjsız ulaşırsınız" + (ok.length ? " (en uzak: " + (ok.sort((a, b) => b.km - a.km)[0]?.name ?? "") + ")." : ".");
    if (desc) desc.textContent = "Tahmini menzil " + km + " km. Ulaşılabilen şehirler: " + (reachable(km).map((c) => c.name).join(", ") || "yok") + ".";
    if (rows) rows.innerHTML = CITIES.map((c) => "<tr><td>" + c.name + "</td><td>" + c.km + " km</td><td>" + (c.km <= km ? "Şarjsız" : "1 şarj molası") + "</td></tr>").join("");
    // Sayıyı canlandır (hareket izinliyse)
    cancelAnimationFrame(anim);
    const from = shown, t0 = performance.now(), dur = motionOK() ? 420 : 0;
    const step = (now: number): void => {
      const t = dur ? Math.min(1, (now - t0) / dur) : 1;
      shown = Math.round(from + (km - from) * (1 - (1 - t) ** 3));
      num.textContent = String(shown);
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };
  form.addEventListener("input", render);
  form.addEventListener("submit", (e) => { e.preventDefault(); });
  render();
}
