/** Test sürüşü formu doğrulaması (saf). Sunucuya veri gönderilmez. */
export interface Booking { name: string; email: string; city: string; date: string; slot: string; consent: boolean }
export type Errors = Partial<Record<keyof Booking, string>>;

export const BOOKING_CITIES = ["istanbul", "ankara", "izmir"] as const;
export const SLOTS = ["10:00", "12:30", "15:00", "17:30"] as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** today: yerel tarih "YYYY-MM-DD". En erken yarın, en geç 60 gün sonra. */
export function validateBooking(b: Booking, today: string): Errors {
  const e: Errors = {};
  if (b.name.trim().length < 2) e.name = "Adınızı en az 2 harfle yazın.";
  if (!EMAIL.test(b.email.trim())) e.email = "Geçerli bir e-posta adresi yazın (ör. ad@ornek.com).";
  if (!(BOOKING_CITIES as readonly string[]).includes(b.city)) e.city = "Bir showroom seçin.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date)) e.date = "Bir tarih seçin.";
  else {
    const d = Date.parse(b.date + "T00:00:00Z"), t = Date.parse(today + "T00:00:00Z");
    const days = Math.round((d - t) / 86_400_000);
    if (days < 1) e.date = "En erken yarın için randevu alabilirsiniz.";
    else if (days > 60) e.date = "En fazla 60 gün sonrasına randevu alabilirsiniz.";
  }
  if (!(SLOTS as readonly string[]).includes(b.slot)) e.slot = "Bir saat seçin.";
  if (!b.consent) e.consent = "Devam etmek için iletişim onayını işaretleyin.";
  return e;
}

export const addDays = (isoDate: string, n: number): string => new Date(Date.parse(isoDate + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);
