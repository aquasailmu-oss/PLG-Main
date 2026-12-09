import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// Needs `npm run db:start`. Builds the site and runs it with the mock payment provider.
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `${baseURL}/robots.txt`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      NEXT_PUBLIC_SITE_URL: baseURL,
      PAYMENT_PROVIDER: "mock",
      ADMIN_EMAILS: "admin@example.test",
      ADMIN_NOTIFY_EMAIL: "planner@example.test",
      EMAIL_OUTBOX_DIR: "test-results-outbox",
      RESEND_API_KEY: "",
      RATE_LIMIT_MULTIPLIER: "1000",
      // Priced journeys for tests only: the real data/transport.json is all TBC.
      // Only fixture activities and the South zone get prices.
      TRANSPORT_TEST_JSON: JSON.stringify({
        exchangeRates: { EUR: 50, GBP: null, USD: null },
        activities: { "fx-hike": { "toyota-voxy": { south: 2000 }, "toyota-hiace": { south: 3500 } } },
        airport: {
          fromAirport: { "toyota-voxy": { south: 1500 }, "toyota-hiace": { south: 2500 } },
          toAirport: { "toyota-voxy": { south: 1600 }, "toyota-hiace": { south: 2600 } },
        },
      }),
    },
  },
});
