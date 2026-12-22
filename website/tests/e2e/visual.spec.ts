import type { Page } from '@playwright/test';
import { expect, routeCases, test } from './fixtures';

// Visual baselines (T-240): every route in light and dark, English and Dutch. Pixels depend on fonts
// and rendering, so these run only inside the pinned Playwright image (tagged @visual, see
// playwright.config.ts), and the baselines are generated there too:
//   pnpm web:build && docker run --rm --network host -v "$PWD":/work -w /work <image from ci.yml> \
//     node node_modules/@playwright/test/cli.js test --config website/playwright.config.ts \
//     --grep @visual --update-snapshots

const snapshot = { animations: 'disabled', caret: 'hide', fullPage: true } as const;
const fileName = (name: string) => name.replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '');

/**
 * Leaves only the two oldest releases of the changelog, whose text never changes: a new entry must not
 * need new baselines. ChangelogPage.test.tsx checks that every release is on the page.
 */
async function keepOldestReleases(page: Page): Promise<void> {
  const left = await page.locator('main').evaluate((main) => {
    const headings = [...main.querySelectorAll('h2')];
    const firstKept = headings.at(-2);
    while (firstKept && headings[0] !== firstKept && firstKept.previousElementSibling)
      firstKept.previousElementSibling.remove();
    return main.querySelectorAll('h2').length;
  });
  expect(left).toBe(2);
}

test.describe('REQ-WEBUX-006 every route looks as its baseline in light and dark', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const { name, path } of routeCases()) {
      test(`${name} in ${colorScheme}`, { tag: ['@visual', '@REQ-WEBUX-006'] }, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        if (name.startsWith('changelog')) await keepOldestReleases(page);
        await expect(page).toHaveScreenshot(`${fileName(name)}-${colorScheme}.png`, snapshot);
      });
    }
  }
});
