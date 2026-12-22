import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from '@playwright/test';

const ci = Boolean(process.env.CI);
const chromium = process.env.PW_CHROMIUM_EXECUTABLE;
// `WEBSITE_E2E_PORT` lets parallel runs (e.g. several worktrees) each preview on their own port.
const PORT = Number(process.env.WEBSITE_E2E_PORT ?? 4174);
const repository = path.resolve(import.meta.dirname, '..');
// Visual baselines are made in, and only compared in, the pinned Playwright image (it has /ms-playwright).
const inPlaywrightImage = existsSync('/ms-playwright');

// Website e2e (docs/website/plan.md §7): Playwright against `vite preview` of the built website,
// under the real base path /SiteMark/. `pnpm web:test:e2e` builds the website first.
export default defineConfig({
  testDir: 'tests/e2e',
  // Tests only read a static site, each in its own browser context. CI runners have four cores, and
  // Playwright would use half of them.
  fullyParallel: true,
  ...(ci && { workers: 4 }),
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  // A test that only passes on retry is a bug, not a pass (TEST-09).
  failOnFlakyTests: ci,
  timeout: 30_000,
  ...(!inPlaywrightImage && { grepInvert: /@visual/ }),
  // playwright-website.json feeds requirement coverage (`pnpm progress --coverage`).
  reporter: [
    ci ? ['github'] : ['list'],
    ['html', { open: 'never', outputFolder: path.join(repository, 'playwright-report/website') }],
    ['json', { outputFile: path.join(repository, 'test-results/playwright-website.json') }],
  ],
  outputDir: path.join(repository, 'test-results/website-e2e'),
  webServer: {
    command: `pnpm exec vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    cwd: import.meta.dirname,
    url: `http://127.0.0.1:${PORT}/SiteMark/`,
    reuseExistingServer: !ci,
    timeout: 20_000,
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    browserName: 'chromium',
    ...(chromium && { launchOptions: { executablePath: chromium } }),
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
