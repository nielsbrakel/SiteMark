import { describe, expect, it } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { err, ok } from '@/core/result';
import { aState } from '@/core/testing/builders';
import { checkedStateSource } from './checked-state-source';

function background(reply: unknown): void {
  fakeBrowser.runtime.onMessage.addListener((_message, _sender, sendResponse) => {
    sendResponse(reply);
    return true;
  });
}

describe('REQ-DATA-001 the options page validates the state it gets', () => {
  it.each([
    ['a valid state', ok({ mode: 'normal', state: aState() })],
    ['recovered defaults', ok({ mode: 'recovered', state: aState({ siteGroups: [] }) })],
    ['read-only data', ok({ mode: 'readOnly', schemaVersion: 2 })],
    ['a refusal', err('messageRefused')],
  ])('passes %s on', async (_name, reply) => {
    background(reply);
    expect(await checkedStateSource.getState()).toEqual(reply);
  });

  it('rejects an answer that is not a state', async () => {
    background(ok({ mode: 'normal', state: { schemaVersion: 1, siteGroups: 'nope' } }));
    expect(await checkedStateSource.getState()).toEqual(err('stateInvalid'));
  });
});
