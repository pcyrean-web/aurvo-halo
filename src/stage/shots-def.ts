import { shot, type Shot } from "../lib/shots";

/** Bölüm çekimleri. Açılar: az=0 önden, π/2 sağ yandan, π arkadan. Uzaklıklar referans masaüstü yuvası içindir. */
export const SHOTS = {
  hero: shot({ az: 0.78, el: 0.1, dist: 13.0, fov: 28, ty: 0.58, head: 1 }),
  config: shot({ az: 0.85, el: 0.16, dist: 11.4, fov: 28, ty: 0.55, head: 0.4 }),
  configCabin: shot({ az: 1.25, el: 0.78, dist: 7.6, fov: 30, ty: 0.55, tz: -0.1, welcome: 1, head: 0.4 }),
  configWheel: shot({ az: 1.32, el: 0.06, dist: 5.9, fov: 30, ty: 0.42, tz: 1.1, head: 0.4 }),
  hidden: shot({ az: 0.85, el: 0.16, dist: 12.7, fov: 28, ty: 0.55, vis: 0 }),
  drive: shot({ az: -0.62, el: 0.07, dist: 12.4, fov: 28, ty: 0.55, head: 1, night: 0.25 }),
  park: shot({ az: 0.0001, el: 1.4, dist: 18.9, fov: 28, ty: 0, tz: 0, carYaw: Math.PI / 2, head: 0.3 }),
} satisfies Record<string, Shot>;

export const TECH_SHOTS: Record<string, Shot> = {
  aero: shot({ az: Math.PI / 2, el: 0.02, dist: 13.2, fov: 24, ty: 0.55 }),
  light: shot({ az: 0.32, el: 0.06, dist: 7.0, fov: 28, ty: 0.5, tz: 1.3, head: 1, night: 0.45 }),
  chassis: shot({ az: 0.95, el: 0.015, dist: 8.9, fov: 30, ty: 0.32 }),
  cabin: shot({ az: 1.05, el: 0.62, dist: 8.4, fov: 30, ty: 0.6, welcome: 1 }),
};

/** Hikâye: ilerleme oranına (0..1) bağlı çekimler. Araç uzaktan gelir, kamera döner, gece olur, varışta ışık imzası karşılama animasyonu yapar. */
export const STORY: readonly [number, Shot][] = [
  [0, shot({ az: 0.16, el: 0.07, dist: 11.6, fov: 30, ty: 0.55, carZ: -10, odo: 0, road: 1, night: 0.35, head: 1 })],
  [0.2, shot({ az: 1.32, el: 0.05, dist: 11.6, fov: 30, ty: 0.55, carZ: 0, odo: 15, road: 1, night: 0.35, head: 1 })],
  [0.44, shot({ az: 0.42, el: 0.06, dist: 11.6, fov: 30, ty: 0.5, odo: 120, road: 1, night: 0.55, head: 1 })],
  [0.68, shot({ az: 2.55, el: 0.12, dist: 11.3, fov: 30, ty: 0.55, odo: 230, road: 1, night: 1, head: 1 })],
  [0.88, shot({ az: 1.15, el: 0.5, dist: 15.5, fov: 30, ty: 0.5, odo: 262, road: 0.85, night: 0.75, head: 0.6, welcome: 1 })],
  [1, shot({ az: 1.15, el: 0.5, dist: 15.5, fov: 30, ty: 0.5, odo: 262, road: 0.85, night: 0.75, head: 0.6, welcome: 1 })],
];
/** Hikâyedeki toplam yol (m) → anlatıdaki km (712 km'lik yolculuk). */
export const STORY_ODO_MAX = 262;
