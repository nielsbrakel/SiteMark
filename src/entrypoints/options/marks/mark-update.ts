import type { Mark, SiteGroup } from '@/core/model/schema';
import { commandErrorText } from '../command-error';
import { sendTracked } from '../save-status';

/** Stores the mark as it is now (updateMark takes it without its id); resolves to the refusal text, if any. */
export async function updateMark(group: SiteGroup, mark: Mark): Promise<string | undefined> {
  const { id: markId, ...draft } = mark;
  const result = await sendTracked({
    type: 'updateMark',
    groupId: group.id,
    markId,
    mark: draft,
  });
  return result.ok ? undefined : commandErrorText(result.error);
}
