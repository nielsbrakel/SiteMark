import { type ReactNode, useId } from 'react';
import type { SiteGroup } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { Fold } from '@/ui/components/Fold';
import type { Notify } from '../notify';
import styles from '../Pane.module.css';
import { AddPatternForm } from './AddPatternForm';
import { PatternList } from './PatternList';
import { LIST_TEXT } from './pattern-lists';
import type { AddPattern } from './use-add-pattern';

export type PatternSectionProps = {
  readonly group: SiteGroup;
  /** The Add form's state; its `list` says which list this section edits. */
  readonly form: AddPattern;
  readonly notify: Notify;
  /** The Add form is open from the start. */
  readonly startsOpen?: boolean;
  /** Shown with the heading, e.g. what excludes do. */
  readonly intro?: ReactNode;
  /** Shown next to the Add form, e.g. the URL tester. */
  readonly children?: ReactNode;
};

/** One of a site group's pattern lists with its Add form (REQ-OPT-002, REQ-URL-008). */
export function PatternSection({
  group,
  form,
  notify,
  startsOpen = false,
  intro,
  children,
}: PatternSectionProps): ReactNode {
  const headingId = useId();
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      <div className={styles.heading}>
        <h3 id={headingId} tabIndex={-1}>
          {t(LIST_TEXT[form.list].heading)}
        </h3>
        {intro}
      </div>
      <PatternList group={group} list={form.list} labelledBy={headingId} notify={notify} />
      <div className={styles.actions}>
        <Fold label={t(LIST_TEXT[form.list].add)} startsOpen={startsOpen}>
          <AddPatternForm form={form} />
        </Fold>
        {children}
      </div>
    </section>
  );
}
