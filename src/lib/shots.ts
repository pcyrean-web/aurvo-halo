/**
 * Sinematik "çekim" (shot) matematiği: kaydırma konumunu kamera + araç durumuna çevirir.
 * Saf fonksiyonlar; Three.js'e bağımlı değildir, birim testlidir.
 */
export interface Shot {
  /** Kamera yörüngesi: yatay açı (rad), dikey açı (rad), uzaklık (m), görüş alanı (derece). */
  az: number; el: number; dist: number; fov: number;
  /** Kameranın baktığı nokta (m). */
  tx: number; ty: number; tz: number;
  /** Araç konumu/yönü (m, rad). */
  carX: number; carZ: number; carYaw: number;
  /** Kat edilen yol (m): tekerlek dönüşü ve yol dokusu kaydırması. */
  odo: number;
  /** 0..1 durumları: karşılama ışığı, farlar, yol, gece, sahne görünürlüğü. */
  welcome: number; head: number; road: number; night: number; vis: number;
  /** Ekran-uzayı kaydırma (görüntü genişliği/yüksekliği oranı): metin için yer açar. */
  ox: number; oy: number;
}

export const SHOT_KEYS = ["az", "el", "dist", "fov", "tx", "ty", "tz", "carX", "carZ", "carYaw", "odo", "welcome", "head", "road", "night", "vis", "ox", "oy"] as const satisfies readonly (keyof Shot)[];

export const BASE_SHOT: Shot = { az: 0.6, el: 0.12, dist: 7.2, fov: 30, tx: 0, ty: 0.55, tz: 0.2, carX: 0, carZ: 0, carYaw: 0, odo: 0, welcome: 0, head: 0, road: 0, night: 0, vis: 1, ox: 0, oy: 0 };

export const shot = (p: Partial<Shot>): Shot => ({ ...BASE_SHOT, ...p });

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const smoothstep = (t: number): number => { const x = clamp01(t); return x * x * (3 - 2 * x); };
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function mixShots(a: Shot, b: Shot, t: number): Shot {
  const out = { ...a };
  for (const k of SHOT_KEYS) out[k] = lerp(a[k], b[k], t);
  return out;
}

export interface Anchor { y: number; shot: Shot }

/** Kaydırma konumuna (y) göre iki komşu çapa arasında yumuşak geçiş. Çapalar y'ye göre sıralı olmalı. */
export function shotAt(anchors: readonly Anchor[], y: number): Shot {
  const first = anchors[0];
  if (!first) return BASE_SHOT;
  if (y <= first.y) return first.shot;
  for (let i = 1; i < anchors.length; i++) {
    const b = anchors[i];
    const a = anchors[i - 1];
    if (!a || !b) break;
    if (y <= b.y) {
      const span = b.y - a.y;
      return span <= 0 ? b.shot : mixShots(a.shot, b.shot, smoothstep((y - a.y) / span));
    }
  }
  return anchors[anchors.length - 1]?.shot ?? BASE_SHOT;
}

/** Çerçeve bağımsız sönümleme katsayısı (üstel yaklaşım). */
export const damp = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);

/** İki çekim arasındaki en büyük fark: sahne durduğunda render döngüsünü kapatmak için. */
export function shotDistance(a: Shot, b: Shot): number {
  let m = 0;
  for (const k of SHOT_KEYS) m = Math.max(m, Math.abs(a[k] - b[k]));
  return m;
}

/** Bölüm çapaları: bölüm görünür alana girerken başlar, okunurken sabit kalır. */
export function sectionAnchors(top: number, height: number, vh: number, s: Shot): Anchor[] {
  const start = top - vh * 0.35;
  const end = Math.max(start + 1, top + height - vh * 0.65);
  return [{ y: start, shot: s }, { y: end, shot: s }];
}

/** Araç uzunluğu/yüksekliği (m, payla) — yuvaya sığdırmak için. */
const CAR_W = 4.9, CAR_H = 2.1;
function fitDist(fw: number, fh: number, aspect: number, fovDeg: number): number {
  const tv = Math.tan((fovDeg * Math.PI) / 360);
  const th = tv * aspect;
  return Math.max(CAR_W / (2 * th * Math.max(0.05, fw)), CAR_H / (2 * tv * Math.max(0.05, fh)));
}
/** Referans masaüstü yuvasına (genişlik %55, yükseklik %62, en-boy 1.6) göre uzaklık çarpanı. */
export function fitScale(fw: number, fh: number, aspect: number, fovDeg: number): number {
  return fitDist(fw, fh, aspect, fovDeg) / fitDist(0.55, 0.62, 1.6, fovDeg);
}

/** Yuvanın ekrandaki konumundan görüş kaydırması ve uzaklık çarpanı. */
export interface SlotRect { left: number; top: number; width: number; height: number }
export function frameSlot(s: Shot, r: SlotRect | null, vw: number, vh: number): Shot {
  if (!r || vw <= 0 || vh <= 0) return s;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  return { ...s, ox: (cx - vw / 2) / vw, oy: (cy - vh / 2) / vh, dist: s.dist * fitScale(r.width / vw, r.height / vh, vw / vh, s.fov) };
}
