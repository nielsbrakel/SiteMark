import { type ReactNode, useId } from 'react';
import type { SiteGroupId } from '@/core/ids';
import type { SiteGroup } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { Fold } from '@/ui/components/Fold';
import { AddGroupForm } from './groups/AddGroupForm';
import { GroupList } from './groups/GroupList';
import styles from './Layout.module.css';
import type { Notify } from './notify';

export type SidebarProps = {
  readonly groups: readonly SiteGroup[];
  readonly selectedId: SiteGroupId | undefined;
  readonly onAdded: (revision: number) => void;
  readonly notify: Notify;
};

/** The site group list with its Add form (design.md §5.2). */
export function Sidebar({ groups, selectedId, onAdded, notify }: SidebarProps): ReactNode {
  const headingId = useId();
  return (
    <aside aria-labelledby={headingId} className={styles.sidebar}>
      <h2 id={headingId}>{t('optionsSiteGroups')}</h2>
      <GroupList groups={groups} selectedId={selectedId} notify={notify} />
      <Fold label={t('optionsAddGroup')} startsOpen={groups.length === 0}>
        <AddGroupForm onAdded={onAdded} />
      </Fold>
    </aside>
  );
}
