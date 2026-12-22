import { browser } from 'wxt/browser';
import type { MessagingError, StateAnswer } from '../../app/protocol';
import type { Result } from '../../core/result';
import { sendToBackground } from '../../platform/send-message';

/** `stateInvalid`: a page that validates the answer itself (the options page) refused it. */
export type StateError = MessagingError | 'stateInvalid';

/** Where a page reads the state from; never writes (D-220). */
export type StateSource = {
  /** The background's validated, read-only view (`getState`). */
  getState(): Promise<Result<StateAnswer, StateError>>;
  /** The raw stored value, `undefined` when nothing is stored. */
  readStored(): Promise<unknown>;
  /** Calls `listener` after each newly stored state; returns an unsubscribe function. */
  watch(listener: () => void): () => void;
};

/** The storage key the background writes (src/platform/state-repo.ts). */
const STATE_KEY = 'sitemark:state';

/**
 * Extension pages are trusted contexts: they may read `storage.local` and observe its changes, but
 * only the background writes it. `storage.local.onChanged` for the state key says when to ask again.
 */
export const browserStateSource: StateSource = {
  getState: () => sendToBackground('getState'),
  readStored: async () => (await browser.storage.local.get(STATE_KEY))[STATE_KEY],
  watch(listener) {
    const onChanged = (changes: Record<string, { newValue?: unknown }>) => {
      const change = changes[STATE_KEY];
      // A removed key (newValue undefined) is not a state: the background never removes it.
      if (change?.newValue !== undefined && change.newValue !== null) listener();
    };
    browser.storage.local.onChanged.addListener(onChanged);
    return () => browser.storage.local.onChanged.removeListener(onChanged);
  },
};
