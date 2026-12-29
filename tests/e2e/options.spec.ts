import type { BrowserContext, Page } from '@playwright/test';
import type { SiteGroup, SiteMarkState } from '../../src/core/model/schema';
import { sendFromPage } from './background';
import { expect, test } from './fixtures';
import { aRibbonMark, seedSiteGroup } from './state';

// The options page in the real extension: what component tests can't show (native drag and drop,
// a real file import and its permission request).

async function seedGroups(context: BrowserContext, extensionId: string, names: string[]) {
  let state: SiteMarkState | undefined;
  for (const name of names) {
    state = await seedSiteGroup(context, extensionId, {
      name,
      patterns: ['*://prod.sitemark.test/*'],
      marks: [aRibbonMark(name.toUpperCase())],
    });
  }
  if (!state) throw new Error('Nothing was seeded');
  return state;
}

/** The state as the background has it now. */
async function storedState(page: Page): Promise<SiteMarkState> {
  const reply = (await sendFromPage(page, { type: 'getState' })) as {
    value: { state: SiteMarkState };
  };
  return reply.value.state;
}

const siteGroupLinks = (page: Page) =>
  page.getByRole('complementary', { name: 'Site groups' }).getByRole('link');

test.describe('REQ-GRP-004 reorder site groups by drag and drop', () => {
  test('dropping a group on another moves it to that place, for good', {
    tag: '@REQ-GRP-004',
  }, async ({ context, extensionId }) => {
    await seedGroups(context, extensionId, ['Production', 'Staging', 'Local']);
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/options.html#/`);
    const rows = page.getByRole('complementary', { name: 'Site groups' }).getByRole('listitem');
    await expect(siteGroupLinks(page)).toHaveText(['Production', 'Staging', 'Local']);

    await rows.filter({ hasText: 'Local' }).dragTo(rows.filter({ hasText: 'Production' }));
    await expect(siteGroupLinks(page)).toHaveText(['Local', 'Production', 'Staging']);

    // The background stored the new priority order.
    const names = (await storedState(page)).siteGroups.map((group) => group.name);
    expect(names).toEqual(['Local', 'Production', 'Staging']);
    await page.reload();
    await expect(siteGroupLinks(page)).toHaveText(['Local', 'Production', 'Staging']);
  });
});

test.describe('REQ-A11Y-010 the Move buttons stay out of the way until a group needs them (D-308)', () => {
  test('they show for the open group, and for another one on hover or focus', {
    tag: '@REQ-A11Y-010',
  }, async ({ context, extensionId }) => {
    await seedGroups(context, extensionId, ['Production', 'Staging']);
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/options.html#/`);
    const staging = page.getByRole('button', { name: 'Move “Staging” up' });
    const production = page.getByRole('button', { name: 'Move “Production” down' });
    await expect(production).toHaveCSS('opacity', '1');
    await expect(staging).toHaveCSS('opacity', '0');
    await siteGroupLinks(page).filter({ hasText: 'Staging' }).hover();
    await expect(staging).toHaveCSS('opacity', '1');
    await page.mouse.move(0, 0);
    await expect(staging).toHaveCSS('opacity', '0');
    await siteGroupLinks(page).filter({ hasText: 'Staging' }).focus();
    await page.keyboard.press('Tab');
    await expect(staging).toHaveCSS('opacity', '1');
    await expect(staging).toBeFocused();
  });
});

test.describe('REQ-OPT-003 the mark editor is easy to find and use (D-307)', () => {
  const marks = (page: Page) => page.getByRole('region', { name: 'Marks' });
  const card = (page: Page, name: RegExp) =>
    marks(page).getByRole('tablist', { name: 'Marks' }).getByRole('tab', { name });
  const chip = (page: Page, name: string) => marks(page).getByRole('tab', { name, exact: true });

  async function openGroup(context: BrowserContext, extensionId: string) {
    const state = await seedGroups(context, extensionId, ['Production']);
    const page = await context.newPage();
    await page.goto(
      `chrome-extension://${extensionId}/options.html#/groups/${state.siteGroups[0]?.id}`,
    );
    return page;
  }

  test('the first mark is open with its preview, colors and effects in view, and saves what changes', {
    tag: '@REQ-OPT-003',
  }, async ({ context, extensionId }) => {
    const page = await openGroup(context, extensionId);
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const part of [
      card(page, /^Whole page/),
      page.getByRole('figure', { name: 'Preview' }),
      page.getByRole('radiogroup', { name: 'Color', exact: true }),
      page.getByRole('tablist', { name: 'Effects' }),
      page.getByRole('textbox', { name: 'Ribbon text' }),
    ]) {
      await expect(part).toBeInViewport({ ratio: 1 });
    }
    await chip(page, 'Frame').click();
    await page.getByRole('switch', { name: 'Frame' }).click();
    await expect
      .poll(async () => (await storedState(page)).siteGroups[0]?.marks[0]?.effects)
      .toEqual({ ribbon: { text: 'PRODUCTION', corner: 'top-right' }, frame: { widthPx: 4 } });
    await expect(card(page, /^Whole page/)).toContainText('2 effects');
  });

  test('adds a mark on an element and removes it again, all from the keyboard (D-308)', {
    tag: ['@REQ-OPT-003', '@REQ-A11Y-002'],
  }, async ({ context, extensionId }) => {
    const page = await openGroup(context, extensionId);
    await expect(card(page, /^Whole page/)).toBeVisible();
    await card(page, /^Whole page/).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: 'CSS selector' })).toBeFocused();
    await page.keyboard.type('#delete');
    await page.keyboard.press('Enter');
    await expect(card(page, /^#delete/)).toBeFocused();
    await expect(card(page, /^#delete/)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('textbox', { name: 'CSS selector' })).toHaveValue('#delete');
    await page.keyboard.press('ArrowLeft');
    await expect(card(page, /^Whole page/)).toBeFocused();
    await expect(page.getByRole('textbox', { name: 'Ribbon text' })).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'Remove mark' }).focus();
    await page.keyboard.press('Enter');
    await expect(card(page, /^#delete/)).toHaveCount(0);
    await expect(card(page, /^Whole page/)).toBeFocused();
  });

  test('Back leaves the site group instead of walking through its cards (D-308)', {
    tag: '@REQ-OPT-003',
  }, async ({ context, extensionId }) => {
    const element = {
      ...aRibbonMark('SAVE'),
      target: { kind: 'element', selector: '#save' },
    } as const;
    const { siteGroups } = await seedSiteGroup(context, extensionId, {
      name: 'Production',
      patterns: ['*://prod.sitemark.test/*'],
      marks: [aRibbonMark('PROD'), element],
    });
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/options.html#/settings`);
    await page.goto(`chrome-extension://${extensionId}/options.html#/groups/${siteGroups[0]?.id}`);
    await card(page, /^#save/).click();
    await expect(page).toHaveURL(/\/marks\//);
    await card(page, /^Whole page/).click();
    await expect(card(page, /^Whole page/)).toHaveAttribute('aria-selected', 'true');
    await page.goBack();
    await expect(page.getByRole('heading', { level: 2, name: 'Settings' })).toBeVisible();
  });

  test('keeps the preview in view on a phone without covering the focused control', {
    tag: ['@REQ-OPT-003', '@REQ-A11Y-012'],
  }, async ({ context, extensionId }) => {
    const page = await openGroup(context, extensionId);
    await page.setViewportSize({ width: 360, height: 740 });
    const custom = page.getByRole('radio', { name: 'Custom' });
    await expect(custom).toBeVisible();
    await custom.scrollIntoViewIfNeeded();
    const preview = page.getByRole('figure', { name: 'Preview' });
    await expect(preview).toBeInViewport({ ratio: 1 });
    // Tab back up through every control: none may stop under the preview (WCAG 2.4.11).
    await custom.focus();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Shift+Tab');
      const covered = await page.evaluate(() => {
        const focused = document.activeElement as HTMLElement;
        const figure = document.querySelector('figure') as HTMLElement;
        if (!focused.closest('[role="tabpanel"]') || figure.contains(focused)) return false;
        const { top, bottom } = focused.getBoundingClientRect();
        const cover = figure.getBoundingClientRect();
        return bottom > cover.top && top < cover.bottom;
      });
      expect(covered, `stop ${i + 1}`).toBe(false);
    }
  });
});

// ── Import (T-139) ────────────────────────────────────────────────────────────────────────────

/** A site group that only the file has, on two sites the e2e build doesn't pre-grant. */
const NEW_SITES: SiteGroup = {
  id: 'importGroup1',
  name: 'New sites',
  enabled: true,
  patterns: [
    { id: 'importPatt01', kind: 'wildcard', value: '*://new.sitemark.test/*' },
    {
      id: 'importPatt02',
      kind: 'regex',
      value: '^https?://other\\.sitemark\\.test/admin/',
      origins: ['*://other.sitemark.test/*'],
    },
  ],
  excludes: [],
  marks: [
    {
      id: 'importMark01',
      enabled: true,
      color: '#1f6feb',
      textColor: 'auto',
      target: { kind: 'page' },
      effects: { ribbon: { text: 'NEW', corner: 'top-right' } },
    },
  ],
} as unknown as SiteGroup;

/** An export file holding these site groups and the dark theme. */
function exportFile(siteGroups: readonly SiteGroup[]) {
  const envelope = {
    format: 'sitemark-export',
    schemaVersion: 1,
    appVersion: '1.0.0',
    exportedAt: new Date(0).toISOString(),
    siteGroups,
    settings: { theme: 'dark' },
  };
  return {
    name: 'sitemark-export.json',
    mimeType: 'application/json',
    buffer: Buffer.from(`${JSON.stringify(envelope, null, 2)}\n`),
  };
}

/**
 * Records every `permissions.request` of the extension's pages and answers it as if the user
 * denied: a real prompt can't be answered from Playwright. Imported groups arrive either way.
 */
async function recordPermissionRequests(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    type Request = (permissions: { origins?: string[] }) => Promise<boolean>;
    const api = (globalThis as unknown as { chrome?: { permissions?: { request: Request } } })
      .chrome?.permissions;
    if (!api) return;
    const requests: string[][] = [];
    Object.assign(globalThis, { sitemarkRequests: requests });
    api.request = async ({ origins = [] }) => {
      requests.push(origins);
      return false;
    };
  });
}

const permissionRequests = (page: Page) =>
  page.evaluate(() => (globalThis as unknown as { sitemarkRequests: string[][] }).sitemarkRequests);

async function openImport(page: Page, extensionId: string, file: ReturnType<typeof exportFile>) {
  await page.goto(`chrome-extension://${extensionId}/options.html#/data`);
  const section = page.getByRole('region', { name: 'Import' });
  await section.getByLabel('Choose an export file').setInputFiles(file);
  return section;
}

test.describe('REQ-OPT-005 REQ-DATA-004 REQ-DATA-005 import: preview, merge or replace, one prompt', () => {
  test('previews the file, then merges it after one request for every new site', {
    tag: ['@REQ-OPT-005', '@REQ-DATA-004', '@REQ-DATA-005'],
  }, async ({ context, extensionId }) => {
    const state = await seedGroups(context, extensionId, ['Production', 'Staging']);
    const [production] = state.siteGroups as [SiteGroup];
    await recordPermissionRequests(context);
    const page = await context.newPage();
    const file = exportFile([{ ...production, name: 'Production (file)' }, NEW_SITES]);
    const section = await openImport(page, extensionId, file);

    await expect(section).toContainText('1 site group updated, 1 new site group');
    await expect(section).toContainText('2 new sites to allow');
    await expect(section).toContainText('^https?://other\\.sitemark\\.test/admin/');
    expect((await storedState(page)).siteGroups).toEqual(state.siteGroups);

    await section.getByRole('button', { name: 'Import' }).click();
    await expect(section).toContainText('Imported.');
    await expect(siteGroupLinks(page)).toHaveText(['Production (file)', 'Staging', 'New sites']);
    expect(await permissionRequests(page)).toEqual([
      ['*://new.sitemark.test/*', '*://other.sitemark.test/*'],
    ]);
    // Merge keeps the local settings (D-218).
    expect((await storedState(page)).settings.theme).toBe('system');
  });

  test('replaces every site group and the settings once confirmed', {
    tag: ['@REQ-OPT-005', '@REQ-DATA-004', '@REQ-DATA-005'],
  }, async ({ context, extensionId }) => {
    await seedGroups(context, extensionId, ['Local only']);
    await recordPermissionRequests(context);
    const page = await context.newPage();
    const section = await openImport(page, extensionId, exportFile([NEW_SITES]));

    await section.getByRole('radiogroup', { name: 'Import mode' }).getByText('Replace').click();
    await section.getByRole('button', { name: 'Import' }).click();
    const dialog = page.getByRole('dialog', { name: 'Replace all site groups and settings?' });
    await expect(dialog).toBeVisible();
    expect(await permissionRequests(page)).toEqual([]);
    await dialog.getByRole('button', { name: 'Replace' }).click();

    await expect(siteGroupLinks(page)).toHaveText(['New sites']);
    expect(await permissionRequests(page)).toEqual([
      ['*://new.sitemark.test/*', '*://other.sitemark.test/*'],
    ]);
    expect((await storedState(page)).settings.theme).toBe('dark');
  });
});
