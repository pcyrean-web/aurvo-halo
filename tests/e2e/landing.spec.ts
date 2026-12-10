import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const errorsOf = (page: Page): string[] => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return errors;
};

test.describe("AURVO açılış sayfası", () => {
  test("yüklenir, konsol hatası yok", async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto("/");
    await expect(page).toHaveTitle(/AURVO Halo/);
    await expect(page.getByRole("heading", { level: 1, name: "Sessizliğin yeni hızı." })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });

  test("tema düğmesi geçiş yapar ve kalıcıdır", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: "Açık temaya geç" }).click();
    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("button", { name: "Koyu temaya geç" })).toBeVisible();
    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "light");
  });

  test("menü bağlantısı bölüme kaydırır ve odağı taşır", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Ana menü" }).getByRole("link", { name: "Yapılandır" }).click();
    const section = page.locator("#yapilandir");
    await expect(section).toBeInViewport({ timeout: 5000 });
    await expect(section).toBeFocused({ timeout: 5000 });
    await expect(page).toHaveURL(/#yapilandir$/);
  });

  test("yapılandırıcı rengi, fiyatı ve menzili günceller; kayıt yenilemede kalır", async ({ page }) => {
    await page.goto("/");
    const price = page.locator("[data-price]");
    const range = page.locator("[data-range]");
    await expect(price).toContainText("2.668.000");
    await page.locator('label[for="color-kutup"]').click();
    await expect(page.locator("[data-color-name]")).toHaveText("Kutup Beyazı");
    await expect(price).toContainText("2.630.000");
    await page.getByText("Standart · 82 kWh").click();
    await expect(price).toContainText("2.450.000");
    await expect(range).toHaveText("612 km");
    await page.getByText('21" Bıçak').click();
    await expect(range).toHaveText("594 km");
    const body = await page.locator("[data-stage-svg]").evaluate((el) => getComputedStyle(el).getPropertyValue("--car-body").trim());
    expect(body).toBe("#e6e8e3");
    await page.getByRole("button", { name: "Yapılandırmayı kaydet" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Kaydedildi" })).toBeVisible();
    await expect(page).toHaveURL(/renk=kutup&jant=21&batarya=std/);
    await page.goto("/");
    await expect(page.locator("#color-kutup")).toBeChecked();
    await expect(price).toContainText("2.495.000");
  });

  test("bağlantıyı kopyala düğmesi geri bildirim verir", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Bağlantıyı kopyala" }).click();
    await expect(page.locator("[data-config-status]")).toHaveText(/Bağlantı panoya kopyalandı\.|Kopyalanamadı\. Bağlantı: http/);
  });

  test("yapılandırıcı klavyeyle kullanılabilir", async ({ page }) => {
    await page.goto("/");
    await page.locator("#color-iyon").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#color-kizil")).toBeChecked();
    await expect(page.locator("[data-color-name]")).toHaveText("Kızıl Kum");
  });

  test("geçersiz URL parametresi yok sayılır", async ({ page }) => {
    await page.goto("/?renk=%3Cimg%20src%3Dx%3E&jant=20&batarya=std");
    await expect(page.locator("#color-iyon")).toBeChecked();
  });

  test("test sürüşü penceresi doğrular, onay verir, Esc ile kapanır", async ({ page }) => {
    await page.goto("/");
    await page.locator(".hero-actions").getByRole("button", { name: "Test sürüşü ayarla" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Talebi oluştur" }).click();
    await expect(dialog.getByRole("alert")).toContainText("alanı kontrol et");
    await dialog.getByLabel("Ad soyad").fill("Deniz Yılmaz");
    await dialog.getByLabel("E-posta").fill("deniz@example.com");
    await dialog.getByLabel("Stüdyo").selectOption({ index: 1 });
    const d = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    await dialog.getByLabel("Tarih").fill(d);
    await dialog.getByRole("button", { name: "Talebi oluştur" }).click();
    await expect(dialog.getByText("hiçbir veri gönderilmedi")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("arka plan animasyonu duraklatılabilir (WCAG 2.2.2)", async ({ page }) => {
    await page.goto("/");
    const btn = page.locator("[data-gl-toggle]");
    await expect(btn).toBeVisible({ timeout: 5000 });
    await btn.click();
    await expect(btn).toHaveAttribute("aria-pressed", "true");
    await expect(btn).toContainText("başlat");
  });
});

test.describe("hareket azaltma", () => {
  test.use({ reducedMotion: "reduce" });
  test("reduced-motion: animasyon sınıfları ve yapışkan hikâye kapalı, içerik görünür", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(800);
    await expect(page.locator("html")).not.toHaveClass(/motion-ok/);
    await expect(page.locator("[data-story]")).not.toHaveClass(/is-scrolly/);
    const tf = await page.locator(".hero-title .w > span").first().evaluate((el) => getComputedStyle(el).transform);
    expect(tf).toBe("none");
    await expect(page.locator("[data-gl-toggle]")).toBeHidden();
    // Üç hikâye bölümü de görünür, sayaçlar son değerde
    for (const ch of await page.locator("[data-chapter]").all()) await expect(ch).toBeVisible();
    await expect(page.locator('[data-count="712"]')).toHaveText("712");
    const opacity = await page.locator("[data-reveal]").first().evaluate((el) => getComputedStyle(el).opacity);
    expect(opacity).toBe("1");
  });
});

test.describe("mobil", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("menü düğmesi açılır/kapanır, yatay taşma yok", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator("[data-menu-toggle]");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const link = page.getByRole("navigation", { name: "Ana menü" }).getByRole("link", { name: "Basın" });
    await expect(link).toBeVisible();
    await link.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#basin")).toBeInViewport({ timeout: 5000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("erişilebilirlik (axe)", () => {
  const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  for (const scheme of ["dark", "light"] as const) {
    for (const vp of [{ name: "masaüstü", width: 1440, height: 900 }, { name: "mobil", width: 375, height: 812 }]) {
      test(`axe ${scheme} ${vp.name}: ihlal yok`, async ({ page }, info) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.goto("/");
        await page.waitForTimeout(500);
        const r = await new AxeBuilder({ page }).withTags(tags).analyze();
        await info.attach("axe", { body: JSON.stringify(r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target) }))), contentType: "application/json" });
        expect(r.violations.map((v) => `${v.id}:${v.impact ?? "?"}:${String(v.nodes.length)}`)).toEqual([]);
      });
    }
  }
});
