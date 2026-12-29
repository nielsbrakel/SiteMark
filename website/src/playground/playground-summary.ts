// biome-ignore-all lint/security/noSecrets: i18n message keys, not secrets
import { colorPresets } from '@/core/model/presets';
import { EFFECT_NAMES, effectsOn } from '@/ui/components/mark-form/effect-catalog';
import { PRESET_NAMES } from '@/ui/components/mark-form/preset-options';
import type { WebsiteTranslator } from '../i18n/website-t';
import type { PlaygroundState } from './playground-state';

type T = WebsiteTranslator['t'];

/** A mark's effects and its color, in lowercase for the middle of a sentence. */
function parts(t: T, { effects, color }: PlaygroundState['page' | 'element'] & object): string[] {
  const names = effectsOn(effects).map((effect) => t(EFFECT_NAMES[effect]));
  const preset = colorPresets().find((candidate) => candidate.color === color);
  const colorName = preset ? t(PRESET_NAMES[preset.name]) : color;
  return [names.join(', '), colorName].map((part) => part.toLocaleLowerCase());
}

/**
 * What the preview shows, in words (REQ-PLAY-005): the marks are drawn in a shadow root and are
 * decorative, so a status line tells assistive technology what changed.
 */
export function playgroundSummary({ enabled, page, element }: PlaygroundState, t: T) {
  if (!enabled) return t('websitePlaygroundSummaryOff');
  const onPage = t('websitePlaygroundSummaryPage', parts(t, page));
  if (!element) return onPage;
  return `${onPage} ${t('websitePlaygroundSummaryElement', parts(t, element))}`;
}
