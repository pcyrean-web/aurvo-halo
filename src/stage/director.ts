import { DEFAULT_CONFIG, FINISHES, INTERIORS, PAINTS, RIMS, byId, type Config } from "../lib/config";
import { bus } from "../lib/bus";
import { BASE_SHOT, damp, frameSlot, mixShots, shotDistance, smoothstep, type Shot } from "../lib/shots";
import { loadCar } from "./car";
import { SHOTS, STORY, TECH_SHOTS } from "./shots-def";
import { Stage } from "./stage";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";

interface Section { el: HTMLElement; slot: HTMLElement | null; kind: string; orbit: boolean }
interface Anchor { y: number; section: Section; shot: () => Shot; story?: true }

export interface DirectorOptions { canvas: HTMLCanvasElement; motion: boolean; modelUrl: string; envUrl: string; onProgress: (f: number) => void }

/** Kaydırmayı sahne çekimlerine çeviren yönetmen. Render yalnızca bir şey değiştiğinde çalışır. */
export async function startDirector(o: DirectorOptions): Promise<void> {
  // DPR üst sınırı 2 (telefonlar dahil); yavaş karelerde aşağıda kademeli düşürülür.
  const stage = new Stage(o.canvas, 2);
  // Model ve stüdyo HDRI'si paralel yüklenir; HDRI gelmezse RoomEnvironment ile devam edilir.
  const envP = new HDRLoader().loadAsync(o.envUrl).catch(() => null);
  const car = await loadCar(o.modelUrl, o.onProgress);
  const env = await envP;
  if (env) stage.setEnvironment(env);
  stage.setCar(car);
  // Shader'ları önceden derle: ilk kaydırmada takılma olmasın.
  await stage.renderer.compileAsync(stage.scene, stage.camera);

  const root = document.documentElement;
  const readTheme = (): void => {
    const cs = getComputedStyle(root);
    stage.setTheme({ dark: root.dataset.theme !== "light", bg: cs.getPropertyValue("--stage-fog").trim() || "#101513" });
    invalidate();
  };
  new MutationObserver(readTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // --- Durum ---
  let lastNight = "";
  let raf = 0, last = performance.now(), slowFrames = 0, frames = 0, dpr = stage.renderer.getPixelRatio();
  let tech = "aero";
  let view: "ext" | "cabin" | "wheel" = "ext";
  let flashT = -1;
  let yaw = 0, yawVel = 0, idleYaw = 0, dragging = false, lastInput = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let cur: Shot = { ...BASE_SHOT, vis: 0 };

  bus.on("config", (c: Config) => {
    const p = byId(PAINTS, c.paint) ?? PAINTS[0], f = byId(FINISHES, c.finish) ?? FINISHES[0];
    if (p && f) car.setPaint(p, f);
    const r = byId(RIMS, c.rim); if (r) car.setRim(r);
    const i = byId(INTERIORS, c.interior); if (i) car.setInterior(i);
    invalidate();
  });
  if (!bus.last("config")) bus.emit("config", { ...DEFAULT_CONFIG });
  bus.on("tech", (t) => { tech = t; invalidate(); });
  bus.on("view", (v) => { view = v; invalidate(); });
  bus.on("flash", () => { flashT = performance.now(); invalidate(); }, false);

  // --- Bölümler ve çapalar ---
  const sections: Section[] = [...document.querySelectorAll<HTMLElement>("[data-shot]")].map((el) => ({
    el, slot: el.querySelector<HTMLElement>("[data-car-slot]"), kind: el.dataset.shot ?? "hidden", orbit: el.querySelector("[data-orbit]") !== null,
  }));
  const shotFor = (k: string): Shot => {
    if (k === "tech") return TECH_SHOTS[tech] ?? SHOTS.hero;
    if (k === "config") return view === "cabin" ? SHOTS.configCabin : view === "wheel" ? SHOTS.configWheel : SHOTS.config;
    if (k === "story" && !o.motion) return SHOTS.hidden;
    return (SHOTS as Record<string, Shot>)[k] ?? SHOTS.hidden;
  };
  let anchors: Anchor[] = [];
  const build = (): void => {
    const vh = innerHeight, sy = scrollY;
    anchors = [];
    for (const s of sections) {
      const r = s.el.getBoundingClientRect();
      const top = r.top + sy, h = r.height;
      if (s.kind === "story" && o.motion) {
        const len = Math.max(1, h - vh);
        for (const [f, sh] of STORY) anchors.push({ y: top + f * len, section: s, shot: () => sh, story: true });
      } else {
        const start = top - vh * 0.35, end = Math.max(start + 1, top + h - vh * 0.65);
        anchors.push({ y: start, section: s, shot: () => shotFor(s.kind) }, { y: end, section: s, shot: () => shotFor(s.kind) });
      }
    }
    anchors.sort((a, b) => a.y - b.y);
  };

  const slotRect = (s: Section): DOMRect | null => s.slot?.getBoundingClientRect() ?? null;
  const framed = (a: Anchor): Shot => frameSlot(a.shot(), slotRect(a.section), innerWidth, innerHeight);

  let activeOrbit = false, heroWeight = 0;
  const targetShot = (): Shot => {
    const y = scrollY;
    const first = anchors[0];
    if (!first) return BASE_SHOT;
    let a: Anchor = first, b: Anchor = first, t = 0;
    if (y > first.y) {
      for (let i = 1; i < anchors.length; i++) {
        const n = anchors[i], p = anchors[i - 1];
        if (!n || !p) break;
        a = p; b = n;
        if (y <= n.y) { t = smoothstep((y - p.y) / Math.max(1, n.y - p.y)); break; }
        a = n; t = 0;
      }
    }
    const main = t < 0.5 ? a : b;
    activeOrbit = main.section.orbit;
    heroWeight = (a.section.kind === "hero" ? 1 - t : 0) + (b.section.kind === "hero" ? t : 0);
    if (!o.motion) return framed(main);
    return a === b ? framed(a) : mixShots(framed(a), framed(b), t);
  };

  // --- Döndürme (sürükleme + klavye) ---
  const orbitEls = [...document.querySelectorAll<HTMLElement>("[data-orbit]")];
  const deg = (): number => Math.round((((-(yaw + idleYaw) * 180) / Math.PI) % 360 + 360) % 360);
  const syncAria = (): void => { const d = deg(); for (const el of orbitEls) { el.setAttribute("aria-valuenow", String(d)); el.setAttribute("aria-valuetext", d + " derece"); } };
  for (const el of orbitEls) {
    let lastX = 0, lastT = 0;
    el.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastT = e.timeStamp; yawVel = 0; el.setPointerCapture(e.pointerId); el.classList.add("is-dragging"); invalidate(); });
    el.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dt = Math.max(1, e.timeStamp - lastT);
      yaw += dx * 0.0085; yawVel = (dx * 0.0085) / (dt / 1000);
      lastX = e.clientX; lastT = e.timeStamp; lastInput = performance.now(); invalidate();
    });
    const end = (): void => { dragging = false; el.classList.remove("is-dragging"); lastInput = performance.now(); invalidate(); };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
    el.addEventListener("keydown", (e) => {
      const step = Math.PI / 12;
      if (e.key === "ArrowLeft") yaw += step; else if (e.key === "ArrowRight") yaw -= step;
      else if (e.key === "Home") { yaw = -idleYaw; } else if (e.key === "End") { yaw = Math.PI - idleYaw; }
      else return;
      e.preventDefault(); lastInput = performance.now(); syncAria(); invalidate();
    });
  }

  const drive = document.querySelector<HTMLElement>("[data-pointer-light]");
  drive?.addEventListener("pointermove", (e) => {
    const r = drive.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1; pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1; invalidate();
  });
  drive?.addEventListener("pointerleave", () => { pointer.tx = 0; pointer.ty = 0; invalidate(); });

  // --- Döngü ---
  function invalidate(): void { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now: number): void {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const target = targetShot();
    let busy = false;
    if (o.motion) {
      const k = damp(5, dt);
      const next = mixShots(cur, target, k);
      // görüş kaydırması kaydırmayla birebir gitmeli (araç yuvasına yapışık kalsın)
      next.ox = target.ox; next.oy = target.oy;
      cur = next;
      busy = shotDistance(cur, target) > 0.002;
    } else cur = target;

    if (!dragging && Math.abs(yawVel) > 0.01) { yaw += yawVel * dt; yawVel *= Math.exp(-3.2 * dt); busy = true; }
    if (!activeOrbit && !dragging) {
      const home = Math.round((yaw + idleYaw) / (Math.PI * 2)) * Math.PI * 2 - idleYaw;
      if (Math.abs(yaw - home) > 0.002) { yaw += (home - yaw) * (o.motion ? damp(3, dt) : 1); busy = true; }
    }
    if (o.motion && heroWeight > 0.5 && !dragging && now - lastInput > 2500 && now - lastInput < 22_000 && !document.hidden) { idleYaw -= dt * 0.16; busy = true; }
    pointer.x += (pointer.tx - pointer.x) * damp(6, dt); pointer.y += (pointer.ty - pointer.y) * damp(6, dt);
    if (Math.abs(pointer.tx - pointer.x) > 0.002) busy = true;
    let flash = 0;
    if (flashT > 0) {
      const t = (now - flashT) / 1000;
      flash = t < 1.3 ? (Math.sin(t * Math.PI * 3.1) > 0 ? 1 : 0) : 0;
      if (t >= 1.3) flashT = -1; else busy = true;
    }

    o.canvas.style.opacity = cur.vis.toFixed(3);
    const n = (cur.night * cur.vis).toFixed(2);
    if (n !== lastNight) { lastNight = n; root.style.setProperty("--nightness", n); }
    if (cur.vis > 0.01) {
      stage.apply(cur, yaw + idleYaw, pointer, flash);
      stage.render();
      frames++;
      if (busy && dt > 0.024) slowFrames++;
      if (frames % 40 === 0) {
        if (slowFrames > 24 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); stage.setDpr(dpr); }
        slowFrames = 0;
      }
    }
    bus.emit("odo", cur.odo);
    syncAria();
    if (busy || dragging) raf = requestAnimationFrame(frame);
  }

  const onResize = (): void => { stage.resize(innerWidth, innerHeight); build(); invalidate(); };
  addEventListener("resize", onResize);
  // Kaydırma da "etkileşim" sayılır: hero'ya dönünce otomatik dönüş kısa bir süre yeniden başlar.
  addEventListener("scroll", () => { lastInput = performance.now(); invalidate(); }, { passive: true });
  document.addEventListener("visibilitychange", invalidate);
  new ResizeObserver(() => { build(); invalidate(); }).observe(document.body);
  readTheme();
  onResize();
  o.canvas.dataset.ready = "true";
  bus.emit("stage", "ready");
}
