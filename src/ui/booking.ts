import { bus } from "../lib/bus";
import { addDays, validateBooking, type Booking } from "../lib/booking";
import { $, $$ } from "./dom";

const localToday = (): string => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };

export function initBooking(): void {
  const form = $<HTMLFormElement>("[data-booking]");
  if (!form) return;
  const status = $("[data-booking-status]");
  const date = $<HTMLInputElement>("[data-date]", form);
  const today = localToday();
  if (date) { date.min = addDays(today, 1); date.max = addDays(today, 60); }

  const read = (): Booking => {
    const fd = new FormData(form);
    const s = (k: string): string => { const v = fd.get(k); return typeof v === "string" ? v : ""; };
    return { name: s("name"), email: s("email"), city: s("city"), date: s("date"), slot: s("slot"), consent: fd.get("consent") === "on" };
  };
  const show = (errors: Partial<Record<keyof Booking, string>>): void => {
    for (const p of $$("[data-err]", form)) {
      const k = p.dataset.err as keyof Booking;
      p.textContent = errors[k] ?? "";
      const field = form.querySelector<HTMLElement>('[name="' + k + '"]');
      const holder = field?.closest("fieldset") ?? field;
      if (holder) { if (errors[k]) holder.setAttribute("aria-invalid", "true"); else holder.removeAttribute("aria-invalid"); }
      if (field && field.tagName === "INPUT" && (field as HTMLInputElement).type !== "radio") { if (errors[k]) field.setAttribute("aria-invalid", "true"); else field.removeAttribute("aria-invalid"); }
    }
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const b = read();
    const errors = validateBooking(b, today);
    show(errors);
    const keys = Object.keys(errors);
    if (keys.length) {
      if (status) status.textContent = keys.length + " alan düzeltilmeli.";
      const first = form.querySelector<HTMLElement>('[name="' + (keys[0] ?? "") + '"]');
      first?.focus();
      return;
    }
    const city = { istanbul: "İstanbul", ankara: "Ankara", izmir: "İzmir" }[b.city] ?? b.city;
    const when = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long" }).format(new Date(b.date + "T12:00:00"));
    if (status) status.textContent = "Teşekkürler " + b.name.trim().split(" ")[0] + "! " + city + " showroom, " + when + " saat " + b.slot + " için randevunuz alındı (örnek; veri gönderilmedi).";
    form.classList.add("is-done");
    bus.emit("flash", null);
  });
}
