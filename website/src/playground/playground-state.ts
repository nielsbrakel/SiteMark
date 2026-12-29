import { presetColor } from '@/core/model/presets';
import type { ElementEffects, MarkBase, PageEffects } from '@/core/model/schema';
import { DEFAULT_OUTLINE, nameRibbon } from '@/ui/components/mark-form/effect-catalog';

// The playground's state (REQ-PLAY-001): what the options page's mark form edits, as the extension
// stores it. The form refuses invalid input itself (REQ-PLAY-006), so these marks are always valid.

/** The sample site group's name: the starting text of every effect. */
export const PLAYGROUND_NAME = 'PROD';

/** A mark's color, text color and effects. */
type MarkValues<Effects> = Pick<MarkBase, 'color' | 'textColor'> & { readonly effects: Effects };

export type PlaygroundState = {
  /** The SiteMark switch: with it off, the page has no marks at all. */
  readonly enabled: boolean;
  readonly page: MarkValues<PageEffects>;
  /** The mark on the sample page's "Delete customer" button; it has none while this is undefined. */
  readonly element: MarkValues<ElementEffects> | undefined;
};

const COLORS = { color: presetColor('red'), textColor: 'auto' } as const;

export function initialPlaygroundState(): PlaygroundState {
  return {
    enabled: true,
    page: { ...COLORS, effects: { ribbon: nameRibbon(PLAYGROUND_NAME) } },
    element: undefined,
  };
}

/** The button's mark as it starts. */
export const NEW_ELEMENT_MARK = { ...COLORS, effects: { outline: DEFAULT_OUTLINE } } as const;
