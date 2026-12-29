import { type ReactNode, useEffect, useId, useRef } from 'react';
import type { Mark, SiteGroup } from '@/core/model/schema';
import { t } from '@/lib/i18n/browser-source';
import { Button } from '@/ui/components/Button';
import { Fold } from '@/ui/components/Fold';
import { PlusIcon } from '@/ui/components/icons';
import { type MarkCard, MarkCards } from '@/ui/components/mark-form/MarkCards';
import { HelpTip } from '@/ui/HelpTip';
import type { Notify } from '../notify';
import styles from '../Pane.module.css';
import { showMark } from '../routes';
import { AddElementForm } from './AddElementForm';
import { MarkEditor } from './MarkEditor';
import { MarkName } from './MarkSummary';
import { newElementMark, newPageMark } from './mark-drafts';
import { useAddMark } from './use-add-mark';

export type MarkSectionProps = {
  readonly group: SiteGroup;
  /** The mark a link names (`#/groups/:id/marks/:markId`); without one, the first mark is open. */
  readonly linked: Mark | undefined;
  readonly notify: Notify;
};

const cardOf = (mark: Mark, index: number): MarkCard => ({
  id: mark.id,
  name: <MarkName mark={mark} nth={index + 1} />,
  target: mark.target.kind,
  color: mark.color,
  effects: mark.effects,
});

/**
 * The site group's marks (REQ-OPT-003, D-308): a card each, the mark for the whole page first, and
 * the open one's editor. One page mark can hold every page effect, so a second one can't be added;
 * the ones older versions made stay cards like any other.
 */
export function MarkSection({ group, linked, notify }: MarkSectionProps): ReactNode {
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const isLinked = useRef(linked !== undefined);
  // A link to one mark ("More options…" in the picker) brings the marks into view; focus stays.
  useEffect(() => {
    if (isLinked.current) sectionRef.current?.scrollIntoView({ block: 'start' });
  }, []);
  const { addMark, addedId } = useAddMark(group);
  const pageMarks = group.marks.filter((mark) => mark.target.kind === 'page');
  // Page marks first, so a card's place is also its number among them.
  const marks = [...pageMarks, ...group.marks.filter((mark) => mark.target.kind === 'element')];
  const open = linked ?? marks[0];
  const markPage = async () => {
    const refused = await addMark(newPageMark(group.name));
    if (refused) notify({ text: refused });
  };
  return (
    <section ref={sectionRef} className={styles.section} aria-labelledby={headingId}>
      <div className={styles.heading}>
        <h3 id={headingId} tabIndex={-1}>
          {t('optionsMarks')}
        </h3>
        <HelpTip topic="marks-and-effects" text="helpMarksLead" link="helpMarksLink" />
      </div>
      <MarkCards
        labelledBy={headingId}
        cards={marks.map(cardOf)}
        selectedId={open?.id}
        onSelect={(id) => {
          const mark = marks.find((candidate) => candidate.id === id);
          if (mark) showMark(group.id, mark.id);
        }}
        actions={
          <>
            {pageMarks.length === 0 && (
              <Button icon={<PlusIcon />} onClick={() => void markPage()}>
                {t('optionsAddWholePage')}
              </Button>
            )}
            {/* Keyed: a new mark folds and empties the form. */}
            <Fold key={addedId} label={t('optionsAddElement')}>
              <AddElementForm onAdd={(selector) => addMark(newElementMark(selector))} />
            </Fold>
          </>
        }
      >
        {open && <MarkEditor key={open.id} group={group} mark={open} notify={notify} />}
      </MarkCards>
    </section>
  );
}
