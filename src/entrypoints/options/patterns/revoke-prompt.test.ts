import { describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { ok } from '@/core/result';
import { aState } from '@/core/testing/builders';
import { fakes } from '../../../../tests/fakes/install';
import { createOfferRevoke } from './revoke-prompt';

/** Makes the offer while the background answers with `state`; returns the page's notify spy. */
async function offerWith(state: unknown) {
  fakes().permissions.grant('https://prod.example.com/*');
  const answered = vi.fn();
  fakeBrowser.runtime.onMessage.addListener((_message, _sender, sendResponse) => {
    sendResponse(ok({ mode: 'normal', state }));
    answered();
    return true;
  });
  const notify = vi.fn();
  createOfferRevoke(notify)();
  await vi.waitFor(() => expect(answered).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 20));
  return notify;
}

describe('REQ-PRIV-004 the revoke offer only trusts a valid state', () => {
  it('offers the origins a valid state no longer uses', async () => {
    expect(await offerWith(aState({ siteGroups: [] }))).toHaveBeenCalledOnce();
  });

  it('offers nothing when the answer is not a valid state', async () => {
    expect(await offerWith({ schemaVersion: 1, siteGroups: [] })).not.toHaveBeenCalled();
  });
});
