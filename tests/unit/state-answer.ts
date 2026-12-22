import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { StateAnswer } from '../../src/app/protocol';
import { migrate } from '../../src/core/data/migrate';
import { emptyState } from '../../src/core/model/defaults';
import type { SiteMarkState } from '../../src/core/model/schema';

/**
 * What the real background answers to `getState`: `state`, unless a test stored data that is
 * unreadable or written by a newer SiteMark.
 */
export async function stateAnswer(state: SiteMarkState): Promise<StateAnswer> {
  const raw = (await fakeBrowser.storage.local.get('sitemark:state'))['sitemark:state'];
  const stored = raw === undefined ? undefined : migrate(raw);
  if (!stored || stored.ok) return { mode: 'normal', state };
  return stored.error.code === 'stateReadOnly'
    ? { mode: 'readOnly', schemaVersion: stored.error.schemaVersion }
    : { mode: 'recovered', state: emptyState() };
}
