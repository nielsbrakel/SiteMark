import { EFFECT_TEXT_MAX, RANGES } from '../limits';
import { atLeastOneEffect, intRange, userText } from './fields';
import { z } from './zod';

// Page effects (REQ-MARK-002…010, REQ-MARK-015). An absent key means the effect is off (D-223).

/** Shared by page and element marks (REQ-MARK-002). Its text is the non-color cue (REQ-MARK-015). */
export const ribbonSchema = z.strictObject({
  text: userText(1, EFFECT_TEXT_MAX.ribbon),
  corner: z.enum(['top-left', 'top-right', 'bottom-left', 'bottom-right']),
});

export const pageEffectsSchema = z
  .strictObject({
    ribbon: ribbonSchema.exactOptional(),
    banner: z
      .strictObject({
        text: userText(1, EFFECT_TEXT_MAX.banner),
        edge: z.enum(['top', 'bottom']),
        size: z.enum(['compact', 'regular']),
      })
      .exactOptional(),
    frame: z.strictObject({ widthPx: intRange(...RANGES.frame) }).exactOptional(),
    tint: z.strictObject({ opacityPct: intRange(...RANGES.tint.page) }).exactOptional(),
    stripes: z
      .strictObject({ opacityPct: intRange(...RANGES.stripes), area: z.enum(['edge', 'full']) })
      .exactOptional(),
    watermark: z
      .strictObject({
        text: userText(1, EFFECT_TEXT_MAX.watermark),
        opacityPct: intRange(...RANGES.watermark),
      })
      .exactOptional(),
    titlePrefix: z.strictObject({ text: userText(1, EFFECT_TEXT_MAX.titlePrefix) }).exactOptional(),
    favicon: z.strictObject({}).exactOptional(),
  })
  .refine(...atLeastOneEffect);
