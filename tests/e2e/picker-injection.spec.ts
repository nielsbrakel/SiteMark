import { dispatchCommand, sendFromPage } from './background';
import { expect, test } from './fixtures';
import { fixtureUrl } from './hosts';
import { startPicking, waitForPicker } from './picker';
import { tabIdOf } from './popup-page';

// How the picker gets into a page (REQ-PICK-001, REQ-CMD-001): the popup's "Pick element" sends
// startPicker for its tab, the start-picker shortcut runs on the active tab. Both inject the
// picker on demand; invoking it again while it runs cancels it.

test('startPicker from the popup injects the picker into its tab @REQ-PICK-001', async ({
  context,
  page,
  serviceWorker,
  extensionId,
}) => {
  const url = fixtureUrl('prod', 'picker.html');
  await page.goto(url);
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const tabId = await tabIdOf(serviceWorker, url);
  const reply = await sendFromPage(popup, { type: 'startPicker', data: { tabId } });
  expect(reply).toEqual({ ok: true, value: { ok: true, value: undefined } });
  await waitForPicker(page);
});

test('the start-picker shortcut toggles the picker @REQ-PICK-001 @REQ-CMD-001', async ({
  context,
  page,
  serviceWorker,
}) => {
  await page.goto(fixtureUrl('prod', 'picker.html'));
  await startPicking(context, page, serviceWorker);
  expect(await dispatchCommand(serviceWorker, 'start-picker')).toBe(true);
  await expect(page.locator('sitemark-picker')).toHaveCount(0);
  expect(await dispatchCommand(serviceWorker, 'start-picker')).toBe(true);
  await waitForPicker(page);
});
