import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Sayfayı açar; konsol hatalarını toplar. 3B sahne (is-3d) ya da yedek görünüm (no-3d) hazır olana kadar bekler. */
async function open(page: Page, url = "/?gl=force"): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  await page.goto(url);
  await page.waitForFunction(() => {
    const c = document.documentElement.classList;
    return c.contains("is-3d") || c.contains("no-3d");
  }, null, { timeout: 45_000 });
  return errors;
}

/** Tembel yüklenen görseller ve görünürlük animasyonları için sayfayı baştan sona kaydırır. */
async function scrollThrough(page: Page): Promise<void> {
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = "auto";
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
  });
}

test("sayfa hatasız yüklenir, 3B ya da yedek görünüm devreye girer, görseller yüklenir", async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sessizliğin");
  await scrollThrough(page);
  await page.waitForLoadState("networkidle");
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc !== "").map((i) => i.currentSrc));
  expect(broken).toEqual([]);
  expect(errors).toEqual([]);
});

test("tema düğmesi temayı değiştirir ve tercih kalıcıdır", async ({ page }) => {
  await open(page);
  const html = page.locator("html");
  const before = await html.getAttribute("data-theme");
  await page.locator("[data-theme-toggle]").click();
  const after = before === "dark" ? "light" : "dark";
  await expect(html).toHaveAttribute("data-theme", after);
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", after);
});

test("menü iletişim kutusu açılır, Escape ile kapanır (telefon)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const btn = page.locator("[data-menu-open]");
  await btn.click();
  await expect(page.locator("#menu")).toBeVisible();
  await expect(btn).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu")).toBeHidden();
  await expect(btn).toHaveAttribute("aria-expanded", "false");
});

test("teknik sekmeler klavyeyle gezilir", async ({ page }) => {
  await open(page);
  const first = page.locator("#tab-aero");
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#tab-light")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#tab-light")).toBeFocused();
  await expect(page.locator("#panel-light")).toBeVisible();
  await expect(page.locator("#panel-aero")).toBeHidden();
  await page.keyboard.press("End");
  await expect(page.locator("#tab-cabin")).toHaveAttribute("aria-selected", "true");
});

test("menzil hesaplayıcı hız ve sıcaklığa göre güncellenir", async ({ page }) => {
  await open(page);
  const num = page.locator("[data-range-num]");
  await page.locator("#menzil").scrollIntoViewIfNeeded();
  await expect(num).not.toHaveText("0");
  const a = Number(await num.textContent());
  await page.locator("#r-speed").fill("140");
  await page.locator("#r-temp").fill("-5");
  await expect.poll(async () => Number(await num.textContent())).toBeLessThan(a);
  await expect(page.locator("[data-ring-desc]")).toContainText("Tahmini menzil");
});

test("yapılandırıcı fiyatı, adresi ve kaydı günceller", async ({ page }) => {
  await open(page);
  const price = page.locator("[data-price]");
  await page.locator("#yapilandir").scrollIntoViewIfNeeded();
  const p0 = await price.textContent();
  await page.locator('[data-config] input[name="paint"][value="kizil"]').check({ force: true });
  await page.locator('[data-config] [role="tab"][data-tab="rim"]').click();
  await page.locator('[data-config] input[name="rim"][value="bronz"]').check({ force: true });
  await expect(price).not.toHaveText(p0 ?? "");
  await expect(page).toHaveURL(/renk=kizil/);
  await expect(page).toHaveURL(/jant=bronz/);
  const stored = await page.evaluate(() => localStorage.getItem("aurvo-config-v4"));
  expect(stored).toContain("kizil");
  await page.goto("/?renk=okyanus&yuzey=mat&gl=force");
  await expect(page.locator('[data-config] input[name="paint"][value="okyanus"]')).toBeChecked();
  await expect(page.locator('[data-config] input[name="finish"][value="mat"]')).toBeChecked();
});

test("yapılandırıcı tek sekme satırı: tıklama ve ok tuşlarıyla gezilir, yalnızca bir panel görünür", async ({ page }) => {
  await open(page);
  const tabs = page.locator('[data-config] [role="tab"]');
  await expect(tabs).toHaveCount(5);
  await expect(page.locator('[data-config] [role="tab"]', { hasText: "Jant" })).toHaveCount(1);
  const rim = page.locator('[data-config] [role="tab"][data-tab="rim"]');
  await rim.scrollIntoViewIfNeeded();
  await rim.click();
  await expect(rim).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#cp-rim")).toBeVisible();
  await expect(page.locator("#cp-paint")).toBeHidden();
  await page.keyboard.press("ArrowRight");
  const cabin = page.locator('[data-config] [role="tab"][data-tab="interior"]');
  await expect(cabin).toHaveAttribute("aria-selected", "true");
  await expect(cabin).toBeFocused();
  await expect(page.locator("#cp-interior")).toBeVisible();
  await page.keyboard.press("Home");
  await expect(page.locator('[data-config] [role="tab"][data-tab="paint"]')).toBeFocused();
  // Sekme etiketleri kırpılmaz.
  const clipped = await tabs.evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
  expect(clipped).toBe(0);
});

test("3B araç kaydırıcısı ok tuşlarıyla döner", async ({ page }) => {
  await open(page);
  const is3d = await page.evaluate(() => document.documentElement.classList.contains("is-3d"));
  test.skip(!is3d, "Bu tarayıcıda WebGL2 yok; yedek görünüm kullanılıyor.");
  const orbit = page.locator("[data-orbit]").first();
  const v0 = await orbit.getAttribute("aria-valuenow");
  await orbit.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => orbit.getAttribute("aria-valuenow")).not.toBe(v0);
});

test("galeri büyük görüntüsü açılır ve Escape ile kapanır", async ({ page }) => {
  await open(page);
  const first = page.locator("[data-full]").first();
  await first.scrollIntoViewIfNeeded();
  await first.click();
  const box = page.locator("[data-lightbox]");
  await expect(box).toBeVisible();
  await expect(page.locator("[data-lightbox-img]")).toHaveAttribute("src", /g-sahil/);
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
});

test("basın destesi ileri ve geri çevrilir", async ({ page }) => {
  await open(page);
  const next = page.locator("[data-deck-next]");
  await next.scrollIntoViewIfNeeded();
  await next.click();
  await expect(page.locator("[data-deck-count]")).toHaveText("2 / 4");
  await page.locator("[data-deck-prev]").click();
  await page.locator("[data-deck-prev]").click();
  await expect(page.locator("[data-deck-count]")).toHaveText("4 / 4");
});

test("randevu formu hataları gösterir, geçerli girişte onaylar", async ({ page }) => {
  await open(page);
  const form = page.locator("[data-booking]");
  await form.scrollIntoViewIfNeeded();
  await form.getByRole("button", { name: "Randevuyu onayla" }).click();
  await expect(page.locator("#b-name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("[data-booking-status]")).toContainText("düzeltilmeli");
  await page.locator("#b-name").fill("Deniz Yılmaz");
  await page.locator("#b-email").fill("deniz@example.com");
  await form.locator('input[name="city"][value="izmir"]').check({ force: true });
  const date = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); return d.toISOString().slice(0, 10); });
  await page.locator("#b-date").fill(date);
  await form.locator('input[name="slot"][value="15:00"]').check({ force: true });
  await form.locator('input[name="consent"]').check({ force: true });
  await form.getByRole("button", { name: "Randevuyu onayla" }).click();
  await expect(page.locator("[data-booking-status]")).toContainText("Teşekkürler Deniz");
  await expect(page.locator("#b-name")).not.toHaveAttribute("aria-invalid", "true");
});

test("azaltılmış hareket: hikâye bölümleri durağan ve görünür", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await expect(page.locator("html")).toHaveClass(/reduced/);
  await page.locator("#hikaye").scrollIntoViewIfNeeded();
  for (let i = 0; i < 4; i++) {
    const ch = page.locator(`[data-chapter="${String(i)}"]`);
    await ch.scrollIntoViewIfNeeded();
    await expect(ch).toBeVisible();
    await expect(ch.locator("img")).toBeVisible();
  }
});

test("model yüklenemezse yedek görünüm ve fotoğraflar gösterilir", async ({ page }) => {
  await page.route("**/aurvo-halo.glb", (r) => r.abort());
  const errors = await open(page);
  await expect(page.locator("html")).toHaveClass(/no-3d/);
  await expect(page.locator(".hero img").first()).toBeVisible();
  expect(errors.filter((e) => !e.includes("aurvo-halo.glb") && !e.includes("net::ERR_FAILED") && !e.includes("Failed to load resource"))).toEqual([]);
});

test("varsayılan adres: GPU'suz tarayıcıda yedek görünüm, donanımlı tarayıcıda 3B", async ({ page }) => {
  const errors = await open(page, "/");
  const cls = await page.locator("html").getAttribute("class");
  expect(cls).toMatch(/is-3d|no-3d/);
  expect(errors).toEqual([]);
});

for (const theme of ["dark", "light"] as const) {
  test(`erişilebilirlik (axe, WCAG 2.2 AA): ${theme} tema`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await open(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await scrollThrough(page);
    const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(res.violations.map((v) => v.id + ": " + v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | "))).toEqual([]);
  });
}
