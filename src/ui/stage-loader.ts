import { bus } from "../lib/bus";
import { $, motionOK } from "./dom";

function webglOK(): boolean {
  try { const c = document.createElement("canvas"); return c.getContext("webgl2") !== null; } catch { return false; }
}

/** 3B sahneyi ilk boyamadan sonra boşta yükler; WebGL yoksa veya Save-Data açıksa poster görsellerde kalır. */
export function initStageLoader(): void {
  const root = document.documentElement;
  const canvas = $<HTMLCanvasElement>("[data-canvas]");
  const status = $("[data-stage-status]");
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  const fallback = (msg: string): void => { root.classList.add("no-3d"); if (status) status.textContent = msg; setTimeout(() => { if (status) status.textContent = ""; }, 6000); bus.emit("stage", "fallback"); };
  if (!canvas || !webglOK()) { fallback("3B görünüm bu tarayıcıda kullanılamıyor; görseller gösteriliyor."); return; }
  if (nav.connection?.saveData) { fallback("Veri tasarrufu açık: 3B model yüklenmedi."); return; }

  const start = (): void => {
    root.classList.add("is-3d-loading");
    bus.emit("stage", "loading");
    import("../stage/director")
      .then((m) => m.startDirector({
        canvas, motion: motionOK(),
        modelUrl: import.meta.env.BASE_URL + "model/aurvo-halo.glb",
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
