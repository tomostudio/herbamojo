import { defineConfig, devices } from "@playwright/test"

/**
 * Smoke + accessibility tests against a running site:
 *   E2E_BASE_URL=https://<preview-domain> npm run test:e2e
 * (default http://localhost:3000 — start `npm run dev` first). First run on a
 * machine: `npx playwright install chromium`. In CI the production build is
 * started here with `npm run start`.
 */
const baseURL = process.env.E2E_BASE_URL || "http://localhost:3000"

export default defineConfig({
  testDir: "./e2e",
  reporter: "list",
  use: { baseURL },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer:
    process.env.CI && !process.env.E2E_BASE_URL
      ? {
          command: "npm run start",
          url: baseURL,
          reuseExistingServer: false,
          timeout: 120_000,
        }
      : undefined,
})
