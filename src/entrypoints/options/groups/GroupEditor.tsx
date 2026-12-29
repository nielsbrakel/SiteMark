import { type ReactNode, useId, useRef } from 'react';
import type { Mark, SiteGroup } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { Button } from '@/ui/components/Button';
import { exportSiteGroup } from '../data/export-file';
import { MarkEditor } from '../marks/MarkEditor';
import { MarkList } from '../marks/MarkList';
import { NameField } from '../marks/NameField';
import type { Notify } from '../notify';
import styles from '../Pane.module.css';
import { PatternEditor } from '../patterns/PatternEditor';
import { useOfferRevoke } from '../patterns/revoke-prompt';
import { useCloseFocus } from '../use-close-focus';
import { DeleteGroupButton } from './DeleteGroupButton';
import { DuplicateGroupButton } from './DuplicateGroupButton';
import { EnabledSwitch } from './EnabledSwitch';

export type GroupEditorProps = {
  readonly group: SiteGroup;
  /** The group's place in the list (priority, REQ-GRP-004). */
  readonly index: number;
  readonly notify: Notify;
  /** Opens the group a command added at the bottom (a duplicate). */
  readonly onAdded: (revision: number) => void;
  /** The mark whose editor is open (`#/groups/:id/marks/:markId`). */
  readonly mark?: Mark | undefined;
};

/**
 * The editor pane for one site group (REQ-OPT-002). An open mark's editor takes its place (D-307);
 * the form stays mounted, so a pattern that is typed but not added is still there afterwards.
 */
export function GroupEditor({ group, index, notify, onAdded, mark }: GroupEditorProps): ReactNode {
  const id = useId();
  const offerRevoke = useOfferRevoke();
  const formRef = useRef<HTMLElement>(null);
  useCloseFocus(mark?.id, formRef);
  return (
    <>
      {mark && <MarkEditor key={mark.id} group={group} mark={mark} notify={notify} />}
      <section
        ref={formRef}
        className={styles.pane}
        aria-labelledby={id}
        hidden={mark !== undefined}
      >
        <h2 id={id} tabIndex={-1} translate="no">
          {group.name}
        </h2>
        <EnabledSwitch group={group} notify={notify} />
        <NameField group={group} />
        <MarkList group={group} notify={notify} />
        <PatternEditor group={group} notify={notify} />
        <div className={styles.actions}>
          <DuplicateGroupButton group={group} notify={notify} onAdded={onAdded} />
          <Button onClick={() => exportSiteGroup(group)}>{t('optionsExportGroup')}</Button>
          <DeleteGroupButton
            group={group}
            index={index}
            notify={notify}
            onUndoWindowPassed={offerRevoke}
          />
        </div>
      </section>
    </>
  );
}
