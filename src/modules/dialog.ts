/** Test sürüşü penceresi: yerel doğrulama, ağ isteği yok. */
export function initDialog(): void {
  const dialog = document.querySelector<HTMLDialogElement>("[data-dialog]");
  const form = document.querySelector<HTMLFormElement>("[data-td-form]");
  const body = document.querySelector<HTMLElement>("[data-dialog-body]");
  const success = document.querySelector<HTMLElement>("[data-dialog-success]");
  const err = document.querySelector<HTMLElement>("[data-form-error]");
  if (!dialog || !form || !body || !success || !err) return;

  const dateInput = form.querySelector<HTMLInputElement>("[data-min-today]");
  if (dateInput) dateInput.min = new Date().toISOString().slice(0, 10);

  const reset = (): void => {
    form.reset();
    err.textContent = "";
    form.querySelectorAll("[aria-invalid]").forEach((el) => { el.removeAttribute("aria-invalid"); });
    body.hidden = false;
    success.hidden = true;
  };

  document.querySelectorAll<HTMLButtonElement>("[data-open-dialog]").forEach((b) => {
    b.setAttribute("aria-haspopup", "dialog");
    b.addEventListener("click", () => { reset(); dialog.showModal(); });
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close("backdrop"); });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fields = Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select"));
    const invalid = fields.filter((f) => !f.checkValidity());
    fields.forEach((f) => { f.setAttribute("aria-invalid", String(!f.checkValidity())); });
    if (invalid.length > 0) {
      err.textContent = invalid.length === 1 ? "Bir alanı kontrol et: " + labelOf(invalid[0]) : String(invalid.length) + " alanı kontrol et.";
      invalid[0]?.focus();
      return;
    }
    const data = new FormData(form);
    const name = str(data.get("name")).trim().split(" ")[0] ?? "";
    const studio = str(data.get("studio"));
    const date = new Date(str(data.get("date")) + "T12:00:00");
    const when = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long" }).format(date);
    const text = success.querySelector("[data-success-text]");
    if (text) text.textContent = name + ", " + studio + " stüdyosunda " + when + " için örnek talebin oluşturuldu. Bu bir demo: hiçbir veri gönderilmedi.";
    body.hidden = true;
    success.hidden = false;
    success.focus();
  });
}

const str = (v: FormDataEntryValue | null): string => (typeof v === "string" ? v : "");

function labelOf(el: Element | undefined): string {
  const l = el?.closest("label");
  return l?.firstChild?.textContent?.trim() ?? "alan";
}
