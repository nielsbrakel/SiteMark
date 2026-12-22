import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';
import { E2E_PORT } from './tests/e2e/hosts';

const ci = Boolean(process.env.CI);
// Visual baselines are made in, and only compared in, the pinned Playwright image (it has /ms-playwright).
const inPlaywrightImage = existsSync('/ms-playwright');

// Extensions only load in a persistent Chromium context, see tests/e2e/fixtures.ts.
// `pnpm test:e2e` builds the e2e variant first (`wxt build --mode e2e` → .output/chrome-mv3-e2e).
export default defineConfig({
  testDir: 'tests/e2e',
  // Every test starts its own browser with an empty profile, so tests can share the machine.
  fullyParallel: true,
  workers: 2,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // A test that only passes on retry is a bug, not a pass (TEST-09).
  failOnFlakyTests: ci,
  timeout: 30_000,
  // Performance probes depend on the machine: the nightly workflow runs them with PERF=1. Visual
  // baselines only run inside the Playwright image.
  ...(process.env.PERF
    ? { grep: /@perf/ }
    : { grepInvert: inPlaywrightImage ? /@perf/ : /@perf|@visual/ }),
  // playwright.json feeds requirement coverage (`pnpm progress --coverage`).
  reporter: [
    ci ? ['github'] : ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/playwright.json' }],
  ],
  webServer: {
    command: 'node tests/e2e/serve.mjs',
    url: `http://127.0.0.1:${E2E_PORT}/`,
    env: { E2E_PORT: String(E2E_PORT) },
    reuseExistingServer: !ci,
    timeout: 10_000,
  },
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
