import { useEffect, useRef, useState } from 'react';
import type { MarkId } from '@/core/ids';
import type { MarkDraft, SiteGroup } from '@/core/model/schema';
import { commandErrorText } from '../command-error';
import { showMark } from '../routes';
import { sendTracked } from '../save-status';

export type AddMark = {
  /** Adds the mark and opens it; resolves to the refusal text, if any. */
  readonly addMark: (draft: MarkDraft) => Promise<string | undefined>;
  /** The mark added last: a form keyed by it starts afresh after an add. */
  readonly addedId: MarkId | undefined;
};

/**
 * Adds a mark and opens it once the group shows it (REQ-OPT-003). The command's reply carries no id,
 * so the new mark is the one that wasn't there before.
 */
export function useAddMark(group: SiteGroup): AddMark {
  const before = useRef<ReadonlySet<MarkId> | undefined>(undefined);
  const [addedId, setAddedId] = useState<MarkId>();
  useEffect(() => {
    const added = group.marks.find((mark) => !before.current?.has(mark.id));
    if (!before.current || !added) return;
    before.current = undefined;
    setAddedId(added.id);
    showMark(group.id, added.id);
  }, [group]);
  const addMark = async (mark: MarkDraft) => {
    before.current = new Set(group.marks.map(({ id }) => id));
    const result = await sendTracked({ type: 'addMark', groupId: group.id, mark });
    if (result.ok) return undefined;
    before.current = undefined;
    return commandErrorText(result.error);
  };
  return { addMark, addedId };
}
