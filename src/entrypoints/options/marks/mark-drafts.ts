import { presetColor } from '@/core/model/presets';
import type { MarkDraft } from '@/core/model/schema';
import { DEFAULT_OUTLINE, nameRibbon } from '@/ui/components/mark-form/effect-catalog';

// The marks the options page adds (REQ-OPT-003, D-308): one for the whole page, and one per element.

const NEW_MARK = { enabled: true, color: presetColor('red'), textColor: 'auto' } as const;

/** "Mark the whole page": a red ribbon with the site group's name. */
export function newPageMark(groupName: string): MarkDraft {
  return { ...NEW_MARK, target: { kind: 'page' }, effects: { ribbon: nameRibbon(groupName) } };
}

/** "Add element": a red outline. */
export function newElementMark(selector: string): MarkDraft {
  return {
    ...NEW_MARK,
    target: { kind: 'element', selector },
    effects: { outline: DEFAULT_OUTLINE },
  };
}
