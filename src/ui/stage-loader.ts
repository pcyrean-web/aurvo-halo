import { bus } from "../lib/bus";
import { $, motionOK } from "./dom";

type GLSupport = "hw" | "software" | "none";
/** WebGL2 desteğini ölçer. failIfMajorPerformanceCaveat, yazılımsal (GPU'suz) çizimi ayırt eder. */
function glSupport(): GLSupport {
  try {
    const ctx = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (ctx) {
      // Bazı tarayıcılar yazılımsal çizicide performans uyarısı vermez; çizici adına da bakılır.
      const info = ctx.getExtension("WEBGL_debug_renderer_info");
      const name = String(ctx.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : ctx.RENDERER));
      ctx.getExtension("WEBGL_lose_context")?.loseContext();
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) ? "software" : "hw";
    }
    const soft = document.createElement("canvas").getContext("webgl2");
    soft?.getExtension("WEBGL_lose_context")?.loseContext();
    return soft ? "software" : "none";
  } catch { return "none"; }
}

/** 3B sahneyi ilk boyamadan sonra boşta yükler; WebGL yoksa veya Save-Data açıksa poster görsellerde kalır. */
export function initStageLoader(): void {
  const root = document.documentElement;
  const canvas = $<HTMLCanvasElement>("[data-canvas]");
  const status = $("[data-stage-status]");
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const fallback = (msg: string): void => { root.classList.add("no-3d"); if (status) status.textContent = msg; setTimeout(() => { if (status) status.textContent = ""; }, 6000); bus.emit("stage", "fallback"); };
  // ?gl=force: test ve ekran görüntüsü araçları için yazılımsal WebGL'de de 3B sahneyi açar.
  const force = new URLSearchParams(location.search).get("gl") === "force";
  const gl = glSupport();
  if (!canvas || gl === "none") { fallback("3B görünüm bu tarayıcıda kullanılamıyor; görseller gösteriliyor."); return; }
  if (gl === "software" && !force) { fallback("Donanım hızlandırma kapalı: pil ve akıcılık için görseller gösteriliyor."); return; }
  if (nav.connection?.saveData) { fallback("Veri tasarrufu açık: 3B model yüklenmedi."); return; }

  const start = (): void => {
    root.classList.add("is-3d-loading");
    bus.emit("stage", "loading");
    import("../stage/director")
      .then((m) => m.startDirector({
        canvas, motion: motionOK(),
        modelUrl: import.meta.env.BASE_URL + "model/aurvo-halo.glb",
        envUrl: import.meta.env.BASE_URL + "env/studio.hdr",
        onProgress: (f) => { if (status) status.textContent = "3B model yükleniyor %" + Math.round(f * 100); },
      }))
      .then(() => {
        root.classList.remove("is-3d-loading");
        root.classList.add("is-3d");
        if (status) status.textContent = "3B model hazır · sürükleyip döndürün";
        setTimeout(() => { if (status) status.textContent = ""; }, 4000);
      })
      .catch((e: unknown) => { console.warn("3B sahne başlatılamadı", e); root.classList.remove("is-3d-loading"); fallback("3B model yüklenemedi; görseller gösteriliyor."); });
  };
  const idle = (cb: () => void): void => {
    if ("requestIdleCallback" in window) requestIdleCallback(cb, { timeout: 1500 }); else setTimeout(cb, 300);
  };
  if (document.readyState === "complete") idle(start); else addEventListener("load", () => { idle(start); }, { once: true });
}
