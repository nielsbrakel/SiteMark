import type { StateAnswer } from '../../app/protocol';
import type { SiteMarkState } from '../../core/model/schema';
import type { Result } from '../../core/result';
import type { StateError } from './state-source';

export type SiteMarkStateView =
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready';
      readonly state: SiteMarkState;
      /** The stored data can't be read, so `state` holds the defaults (REQ-DATA-001, D-264). */
      readonly isRecovered: boolean;
    }
  /** Written by a newer SiteMark: nothing can be shown or changed (REQ-DATA-007). */
  | { readonly status: 'readOnly'; readonly schemaVersion: number }
  | { readonly status: 'error'; readonly error: StateError };

/** The view of a `getState` reply. The background validated the state (D-305). */
export function viewOfReply(reply: Result<StateAnswer, StateError>): SiteMarkStateView {
  if (!reply.ok) return { status: 'error', error: reply.error };
  const answer = reply.value;
  return answer.mode === 'readOnly'
    ? { status: 'readOnly', schemaVersion: answer.schemaVersion }
    : { status: 'ready', state: answer.state, isRecovered: answer.mode === 'recovered' };
}

/** Keeps the newer of two states when both are ready, so a late, older answer can't win. */
export function newerView(current: SiteMarkStateView, next: SiteMarkStateView): SiteMarkStateView {
  const isOlder =
    current.status === 'ready' &&
    next.status === 'ready' &&
    // Recovered defaults start at revision 0 again.
    !next.isRecovered &&
    next.state.revision < current.state.revision;
  return isOlder ? current : next;
}
