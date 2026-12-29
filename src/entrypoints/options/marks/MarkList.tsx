import { type ReactNode, useEffect, useId, useRef } from 'react';
import type { Command } from '@/core/commands/command';
import type { MarkId } from '@/core/ids';
import type { SiteGroup } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { Button } from '@/ui/components/Button';
import { ColorChip } from '@/ui/components/ColorChip';
import { IconButton } from '@/ui/components/IconButton';
import { CloseIcon } from '@/ui/components/icons';
import { HelpTip } from '@/ui/HelpTip';
import { commandErrorText } from '../command-error';
import type { Notify } from '../notify';
import { hrefOf, navigate } from '../routes';
import { sendTracked } from '../save-status';
import { useRemovalFocus } from '../use-removal-focus';
import styles from './MarkEditor.module.css';
import { MarkSummary } from './MarkSummary';
import { newPageMark } from './mark-drafts';
import { markSummary } from './mark-summary';

export type MarkListProps = {
  readonly group: SiteGroup;
  readonly notify: Notify;
};

async function send(command: Command, notify: Notify, onDone?: () => void): Promise<void> {
  const result = await sendTracked(command);
  if (!result.ok) return notify({ text: commandErrorText(result.error) });
  onDone?.();
}

/** The site group's marks (REQ-OPT-003): a line each with its color, Edit and Remove, and Add page mark. */
export function MarkList({ group, notify }: MarkListProps): ReactNode {
  const headingId = useId();
  const focus = useRemovalFocus(
    group.marks.map((mark) => mark.id),
    headingId,
  );
  // The marks before Add page mark: the one that shows up after it opens its editor.
  const before = useRef<ReadonlySet<MarkId> | undefined>(undefined);
  useEffect(() => {
    const added = group.marks.find((mark) => !before.current?.has(mark.id));
    if (!before.current || !added) return;
    before.current = undefined;
    navigate({ page: 'mark', groupId: group.id, markId: added.id });
  }, [group]);
  const add = async () => {
    before.current = new Set(group.marks.map((mark) => mark.id));
    const result = await sendTracked({
      type: 'addMark',
      groupId: group.id,
      mark: newPageMark(group.name),
    });
    if (!result.ok) {
      before.current = undefined;
      notify({ text: commandErrorText(result.error) });
    }
  };
  return (
    <section className={styles.marks} aria-labelledby={headingId}>
      <h3 id={headingId} tabIndex={-1}>
        {t('optionsMarks')}
      </h3>
      <HelpTip topic="marks-and-effects" text="helpMarksLead" link="helpMarksLink" />
      <ul ref={focus.listRef} aria-labelledby={headingId} className={styles.list}>
        {group.marks.map((mark, index) => {
          const summary = markSummary(mark);
          const route = { page: 'mark', groupId: group.id, markId: mark.id } as const;
          const remove = { type: 'removeMark', groupId: group.id, markId: mark.id } as const;
          return (
            <li key={mark.id} className={styles.item}>
              <ColorChip color={mark.color} />
              <span data-summary className={styles.summary}>
                <MarkSummary mark={mark} />
              </span>
              <a
                href={hrefOf(route)}
                data-edit={mark.id}
                aria-label={t('optionsEditMarkLink', summary)}
              >
                {t('optionsEdit')}
              </a>
              <IconButton
                data-remove
                label={t('optionsRemoveMark', summary)}
                icon={<CloseIcon />}
                onClick={() =>
                  void send(remove, notify, () => focus.removed({ id: mark.id, index }))
                }
              />
            </li>
          );
        })}
      </ul>
      <Button onClick={() => void add()}>{t('optionsAddPageMark')}</Button>
    </section>
  );
}
