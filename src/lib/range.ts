/**
 * Menzil hesaplayıcı (örnek model; gerçek ölçüm değildir): hız, dış sıcaklık ve klima etkisi.
 * WLTP menzili 712 km kabul edilir; katsayılar kamuya açık EV testlerindeki eğilimlerle uyumlu, basitleştirilmiş değerlerdir.
 */
export interface RangeInput { wltpKm: number; speedKmh: number; tempC: number; climate: boolean }

export function estimateRange({ wltpKm, speedKmh, tempC, climate }: RangeInput): number {
  const speed = Math.min(160, Math.max(50, speedKmh));
  const temp = Math.min(40, Math.max(-20, tempC));
  // Hava direnci hızın karesiyle artar: 90 km/sa referans.
  const speedFactor = speed <= 90 ? 1 + (90 - speed) * 0.004 : 1 / (1 + ((speed / 90) ** 2 - 1) * 0.42);
  // 20 °C ideal; soğukta batarya kimyası ve ısıtma daha çok tüketir.
  const tempFactor = temp >= 20 ? 1 - (temp - 20) * 0.004 : 1 - (20 - temp) * 0.0085;
  const climateFactor = climate ? (temp < 10 || temp > 28 ? 0.92 : 0.97) : 1;
  return Math.round(wltpKm * speedFactor * tempFactor * climateFactor);
}

export interface City { id: string; name: string; km: number; angle: number }
/** İstanbul'dan yaklaşık karayolu mesafeleri (km) ve haritadaki yön (derece, kuzey = 0). */
export const CITIES: readonly City[] = [
  { id: "bursa", name: "Bursa", km: 155, angle: 200 },
  { id: "ankara", name: "Ankara", km: 450, angle: 110 },
  { id: "izmir", name: "İzmir", km: 480, angle: 215 },
  { id: "eskisehir", name: "Eskişehir", km: 330, angle: 140 },
  { id: "kapadokya", name: "Kapadokya", km: 730, angle: 118 },
  { id: "antalya", name: "Antalya", km: 700, angle: 170 },
  { id: "trabzon", name: "Trabzon", km: 1070, angle: 82 },
];

export const reachable = (range: number): City[] => CITIES.filter((c) => c.km <= range);
