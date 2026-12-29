import { useEffect, useRef } from 'react';
import type { MarkId } from '@/core/ids';
import type { MarkDraft, SiteGroup } from '@/core/model/schema';
import { commandErrorText } from '../command-error';
import { navigate } from '../routes';
import { sendTracked } from '../save-status';

/**
 * Adds a mark and opens it once the group shows it (REQ-OPT-003). The command's reply carries no id,
 * so the new mark is the one that wasn't there before. The returned function resolves to the refusal
 * text, if any.
 */
export function useAddMark(group: SiteGroup): (draft: MarkDraft) => Promise<string | undefined> {
  const before = useRef<ReadonlySet<MarkId> | undefined>(undefined);
  useEffect(() => {
    const added = group.marks.find((mark) => !before.current?.has(mark.id));
    if (!before.current || !added) return;
    before.current = undefined;
    navigate({ page: 'mark', groupId: group.id, markId: added.id });
  }, [group]);
  return async (mark) => {
    before.current = new Set(group.marks.map(({ id }) => id));
    const result = await sendTracked({ type: 'addMark', groupId: group.id, mark });
    if (result.ok) return undefined;
    before.current = undefined;
    return commandErrorText(result.error);
  };
}
