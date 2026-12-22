// The limits of the stored model, each number in one place: the schemas enforce them, the reducers and
// the URL engine refuse what goes over, and the editors offer only what fits.

/** Site groups in the state (REQ-SEC-004). */
export const MAX_SITE_GROUPS = 200;
/** Patterns, excludes and marks, each, in one site group (REQ-GRP-002). */
export const MAX_GROUP_ITEMS = 50;
/** Characters in a site group's name (REQ-GRP-001). */
export const NAME_MAX = 40;
/** Characters in an element mark's CSS selector. */
export const SELECTOR_MAX = 500;
/** Characters in a pattern or regex, and `*` wildcards in a pattern (REQ-URL-004, REQ-URL-010). */
export const PATTERN_MAX = 500;
export const MAX_WILDCARDS = 10;
/** Explicit origins of one regex pattern (REQ-URL-004). */
export const MAX_REGEX_ORIGINS = 20;

/** Characters in the text of each effect that has one (REQ-MARK-015). */
export const EFFECT_TEXT_MAX = { ribbon: 16, banner: 60, watermark: 24, titlePrefix: 16 } as const;

/** Opacity and width ranges, lowest and highest (spec §7); tint differs per target. */
export const RANGES = {
  frame: [2, 16],
  outline: [1, 8],
  tint: { page: [3, 15], element: [5, 40] },
  stripes: [5, 40],
  watermark: [4, 12],
} as const;
