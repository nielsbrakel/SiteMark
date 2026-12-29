import { EFFECT_TEXT_MAX } from '@/core/limits';
import type { ElementEffects, PageEffects, Ribbon } from '@/core/model/schema';
import { assertNever } from '@/core/result';
import type { MarkFormKey } from './mark-form-keys';

// The effects each target can have, in editor order, and what a newly turned-on effect starts as
// (REQ-MARK-014: page-only and element-only effects are kept apart by type).

export type EffectName = keyof PageEffects | keyof ElementEffects;

/** Effect names in the order the editor shows them. */
export const EFFECT_NAMES: Readonly<Record<EffectName, MarkFormKey>> = {
  ribbon: 'effectRibbon',
  banner: 'effectBanner',
  frame: 'effectFrame',
  outline: 'effectOutline',
  tint: 'effectTint',
  stripes: 'effectStripes',
  watermark: 'effectWatermark',
  titlePrefix: 'effectTitlePrefix',
  favicon: 'effectFavicon',
};

/** The effects a mark has, in that order. */
export function effectsOn(effects: PageEffects | ElementEffects): readonly EffectName[] {
  const on: Partial<Record<EffectName, unknown>> = effects;
  return (Object.keys(EFFECT_NAMES) as EffectName[]).filter((name) => on[name] !== undefined);
}

export type TargetKind = 'page' | 'element';

/** The effects a mark on this target can have. */
export type EffectsOf<T extends TargetKind> = { page: PageEffects; element: ElementEffects }[T];

export const EFFECTS_BY_TARGET: Readonly<Record<TargetKind, readonly EffectName[]>> = {
  page: ['ribbon', 'banner', 'frame', 'tint', 'stripes', 'watermark', 'titlePrefix', 'favicon'],
  element: ['ribbon', 'outline', 'tint', 'stripes'],
};

/** The site group's name cut to `max` characters (whole code points), for a default text. */
function nameText(groupName: string, max: number): string {
  return Array.from(groupName).slice(0, max).join('').trim();
}

/** A top-right ribbon showing the site group's name. */
export function nameRibbon(groupName: string): Ribbon {
  return { text: nameText(groupName, EFFECT_TEXT_MAX.ribbon), corner: 'top-right' };
}

/** What a mark on an element starts with. */
export const DEFAULT_OUTLINE: NonNullable<ElementEffects['outline']> = {
  widthPx: 2,
  style: 'solid',
  pulse: false,
};

/** An effect as it starts when turned on; texts start as the site group's name. */
export function defaultEffect(name: EffectName, target: TargetKind, groupName: string): unknown {
  switch (name) {
    case 'ribbon':
      return nameRibbon(groupName);
    case 'banner':
      return { text: nameText(groupName, EFFECT_TEXT_MAX.banner), edge: 'top', size: 'compact' };
    case 'frame':
      return { widthPx: 4 };
    case 'tint':
      return { opacityPct: target === 'page' ? 8 : 20 };
    case 'stripes':
      return target === 'page' ? { opacityPct: 20, area: 'edge' } : { opacityPct: 20 };
    case 'watermark':
      return { text: nameText(groupName, EFFECT_TEXT_MAX.watermark), opacityPct: 6 };
    case 'titlePrefix':
      return { text: nameText(groupName, EFFECT_TEXT_MAX.titlePrefix) };
    case 'favicon':
      return {};
    case 'outline':
      return DEFAULT_OUTLINE;
    default:
      return assertNever(name);
  }
}
