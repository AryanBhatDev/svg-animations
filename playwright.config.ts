import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3100);
const devPort = Number(process.env.E2E_DEV_PORT ?? port + 1);

// End-to-end smoke tests against the production build (`next start`), so the
// DialKit panel runs with `productionEnabled` exactly as deployed. Tests tagged
// @dev also run against `next dev` (the "dev" project): React logs some
// warnings (flushSync inside a lifecycle, for one) only in development, so a
// no-console-error check there is the one that catches them.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    trace: "retain-on-failure",
  },
  // With no saved theme the site follows the system, so the browsers run on a
  // dark system (the theme the suite was written against); tests that need
  // light save it or emulate it.
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], colorScheme: "dark", baseURL: `http://localhost:${port}` },
    },
    {
      name: "dev",
      grep: /@dev/,
      // The dev server compiles each route on its first request.
      timeout: 120_000,
      use: { ...devices["Desktop Chrome"], colorScheme: "dark", baseURL: `http://localhost:${devPort}` },
    },
  ],
  webServer: [
    {
      command: `npm run build && npx next start -p ${port}`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
    {
      // `next dev` writes to its own .next/dev, so it runs beside the build.
      command: `npx next dev -p ${devPort}`,
      url: `http://localhost:${devPort}`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
  ],
});
