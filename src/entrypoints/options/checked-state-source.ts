import { parseState } from '@/core/model/schema';
import { err, ok } from '@/core/result';
import { browserStateSource, type StateSource } from '@/ui/hooks/state-source';

/**
 * The options page validates every state it gets once more: it edits all of it. Only the popup
 * trusts the background's answer as it is (D-305).
 */
export const checkedStateSource: StateSource = {
  ...browserStateSource,
  async getState() {
    const reply = await browserStateSource.getState();
    if (!reply.ok || reply.value.mode === 'readOnly') return reply;
    const parsed = parseState(reply.value.state);
    return parsed.ok ? ok({ ...reply.value, state: parsed.value }) : err('stateInvalid');
  },
};
