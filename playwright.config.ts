import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { channel: process.env.XLABS_TEST_CHROME === "1" ? "chrome" : undefined, baseURL: "http://127.0.0.1:3000", trace: "retain-on-failure" },
  webServer: { command: "node scripts/test-server.mjs", url: "http://127.0.0.1:3000", reuseExistingServer: false, timeout: 120000 },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testMatch: /ui\.spec\.ts/, use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" } },
  ],
});
