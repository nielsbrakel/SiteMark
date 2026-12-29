import { type ReactNode, useId } from 'react';
import type { Mark, SiteGroup } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { Button } from '@/ui/components/Button';
import { exportSiteGroup } from '../data/export-file';
import { MarkSection } from '../marks/MarkSection';
import { NameField } from '../marks/NameField';
import type { Notify } from '../notify';
import styles from '../Pane.module.css';
import { PatternEditor } from '../patterns/PatternEditor';
import { useOfferRevoke } from '../patterns/revoke-prompt';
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
  /** The mark a link names (`#/groups/:id/marks/:markId`). */
  readonly mark?: Mark | undefined;
};

/** The editor pane for one site group, all on one page (REQ-OPT-002, D-308). */
export function GroupEditor({ group, index, notify, onAdded, mark }: GroupEditorProps): ReactNode {
  const id = useId();
  const offerRevoke = useOfferRevoke();
  return (
    <section className={`${styles.pane} ${styles.group}`} aria-labelledby={id}>
      {/* The name field shows the name as large as a title, so the heading itself isn't seen twice. */}
      <h2 id={id} tabIndex={-1} translate="no" className="sm-visually-hidden">
        {group.name}
      </h2>
      <div className={styles.identity}>
        <NameField group={group} />
        <EnabledSwitch group={group} notify={notify} />
      </div>
      <MarkSection group={group} linked={mark} notify={notify} />
      <PatternEditor group={group} notify={notify} />
      <hr className="sm-wave" />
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
  );
}
