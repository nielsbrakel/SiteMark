import type { MarkId, PatternId, SiteGroupId } from '@/core/ids';
import type { Mark, SiteGroup } from '@/core/model/schema';
import type { PlaygroundState } from './playground-state';

// The playground's site group (REQ-PLAY-002): what the form says, as the extension stores it. It is
// never stored anywhere, only composed into a render plan.

/** The address the mock browser shows, which the playground's site group matches. */
export const PLAYGROUND_ADDRESS = 'https://shop.example.com/';
/** The selector of the sample page's button (the preview has one element target). */
const BUTTON_SELECTOR = '#delete-customer';

/** The playground's own site group (REQ-PLAY-002): never stored, only composed. */
export function playgroundGroup({ page, element }: PlaygroundState): SiteGroup {
  const marks: Mark[] = [
    { ...page, enabled: true, id: 'playPage0001' as MarkId, target: { kind: 'page' } },
  ];
  if (element) {
    const target = { kind: 'element', selector: BUTTON_SELECTOR } as const;
    marks.push({ ...element, enabled: true, id: 'playElem0001' as MarkId, target });
  }
  return {
    id: 'playground01' as SiteGroupId,
    name: 'Playground',
    enabled: true,
    patterns: [
      { id: 'playPatt0001' as PatternId, kind: 'wildcard', value: '*://shop.example.com/*' },
    ],
    excludes: [],
    marks,
  };
}
