import { type ReactNode, useId } from 'react';
import type { SiteGroupId } from '@/core/ids';
import type { SiteGroup } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { AddGroupForm } from './groups/AddGroupForm';
import { GroupList } from './groups/GroupList';
import styles from './Layout.module.css';
import type { Notify } from './notify';

export type SidebarProps = {
  readonly groups: readonly SiteGroup[];
  readonly selectedId: SiteGroupId | undefined;
  readonly onAdded: (revision: number) => void;
  readonly notify: Notify;
  /** An open mark takes the whole sheet (D-307); the list stays mounted, with what is typed in it. */
  readonly hidden: boolean;
};

/** The site group list with its Add form (design.md §5.2). */
export function Sidebar({ groups, selectedId, onAdded, notify, hidden }: SidebarProps): ReactNode {
  const headingId = useId();
  return (
    <aside aria-labelledby={headingId} className={styles.sidebar} hidden={hidden}>
      <h2 id={headingId}>{t('optionsSiteGroups')}</h2>
      <GroupList groups={groups} selectedId={selectedId} notify={notify} />
      <AddGroupForm onAdded={onAdded} />
    </aside>
  );
}
