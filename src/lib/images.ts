/** Araç görselleri için srcset üretimi (public/img altındaki, scripts/build-images.mjs çıktısı). */
export const CAR_WIDTHS = [480, 800, 948] as const;
export const CAR_SIZE = { width: 948, height: 286 } as const;

export function carSrcset(id: string, ext: "avif" | "webp", base = "/"): string {
  return CAR_WIDTHS.map((w) => `${base}img/car-${id}-${String(w)}.${ext} ${String(w)}w`).join(", ");
}

export const carFallback = (id: string, base = "/"): string => `${base}img/car-${id}-800.webp`;
