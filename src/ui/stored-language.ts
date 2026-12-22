import type { SiteMarkState } from '@/core/model/schema';
import { applyLanguage } from '@/lib/i18n/browser-source';
import { browserStateSource, type StateSource } from './hooks/state-source';

/**
 * Applies the stored language setting before a page renders (REQ-I18N-006). It reads the raw value,
 * so the first paint doesn't wait for the background; `applyLanguage` ignores an unknown language.
 */
export async function applyStoredLanguage(source: StateSource = browserStateSource): Promise<void> {
  const stored = (await source.readStored()) as Partial<SiteMarkState> | null | undefined;
  await applyLanguage(stored?.settings?.language);
}
