import type { ZodType } from 'zod';
import type { PatternId } from '../ids';
import { MAX_REGEX_ORIGINS, MAX_WILDCARDS, PATTERN_MAX } from '../limits';
import { isOriginPattern, type OriginPattern } from '../url/origin';
import { idSchema } from './fields';
import type { UrlPattern } from './schema';
import { z } from './zod';

// Shape and limits only (REQ-SEC-004, REQ-URL-004, REQ-URL-010), plus canonical regex origins.
// Whether a pattern parses, is safe and isn't too broad is the URL engine's job (src/core/url),
// run by reducers and import.

/** The canonical form the URL engine produces (REQ-URL-005): no port, never broad. */
const originSchema = z.custom<OriginPattern>(isOriginPattern, {
  error: 'Expected an origin pattern like *://*.example.com/*',
});

const lengthMessage = `Expected 1-${PATTERN_MAX} characters`;
const patternValue = z.string().min(1, lengthMessage).max(PATTERN_MAX, lengthMessage);

const wildcardSchema = z.strictObject({
  id: idSchema<PatternId>(),
  kind: z.literal('wildcard'),
  value: patternValue.refine(
    (value) => value.split('*').length - 1 <= MAX_WILDCARDS,
    `Expected at most ${MAX_WILDCARDS} * wildcards`,
  ),
});

const regexSchema = z.strictObject({
  id: idSchema<PatternId>(),
  kind: z.literal('regex'),
  value: patternValue,
  origins: z
    .array(originSchema)
    .min(1, 'A regex needs at least one origin')
    .max(MAX_REGEX_ORIGINS, `Expected at most ${MAX_REGEX_ORIGINS} origins`),
});

export const urlPatternSchema: ZodType<UrlPattern> = z.discriminatedUnion('kind', [
  wildcardSchema,
  regexSchema,
]);
