import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Static HTML mock — open the file directly, no HTTP server needed.
const BASE_URL =
  process.env.BASE_URL ?? `file://${path.resolve(__dirname, "src")}/`;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: "./tests/ui",
  timeout: 30000,
  expect: {
    timeout: 10000,
  },
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: 2,
  /* Opt out of parallel tests on CI. */
  workers: 1,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ["list"],
    ["html", { outputFolder: "./playwright-report/reports/", open: "never" }],
    ["junit", { outputFile: "./playwright-report/reports/report.xml" }],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL: BASE_URL,

    testIdAttribute: "id",
    screenshot: "only-on-failure",
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    // trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      testDir: "./tests/ui/tests",
      use: { ...devices["Desktop Chrome"], headless: true },
    },

    {
      name: "firefox",
      testDir: "./tests/ui/tests",
      use: { ...devices["Desktop Firefox"], headless: true },
    },

    // {
    //   name: "webkit",
    //   testDir: "./tests/ui/tests",
    //   use: { ...devices["Desktop Safari"], headless: true },
    // },
  ],
});
