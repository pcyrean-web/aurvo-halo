import { defineConfig, devices } from "@playwright/test";

const chrome = { ...devices["Desktop Chrome"], launchOptions: { executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] } };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: 0,
  // Yazılımsal WebGL (SwiftShader) CPU'yu yorar; az sayıda işçi ve geniş zaman aşımı kararlı sonuç verir.
  workers: 3,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["json", { outputFile: "reports/e2e.json" }]],
  use: { baseURL: "http://127.0.0.1:4180", trace: "retain-on-failure" },
  webServer: { command: "npx vite preview --port 4180 --strictPort --bypass-lock", url: "http://127.0.0.1:4180", reuseExistingServer: false, timeout: 30_000 },
  projects: [
    { name: "chrome", use: chrome },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
});
