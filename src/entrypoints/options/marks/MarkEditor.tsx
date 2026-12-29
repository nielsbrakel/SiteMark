import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Mark, MarkDraft, SiteGroup } from '@/core/model/schema';
import { PREVIEW_ADDRESS, previewPlan } from '@/core/options/preview-plan';
import { t } from '@/lib/i18n/browser-source';
import { MarkPreview } from '@/ui/components/MarkPreview';
import { type MarkChange, MarkWorkbench } from '@/ui/components/mark-form/MarkWorkbench';
import type { Notify } from '../notify';
import pane from '../Pane.module.css';
import { groupHref } from '../routes';
import styles from './MarkEditor.module.css';
import { MarkSummary } from './MarkSummary';
import { draftOf } from './mark-drafts';
import { updateMark } from './mark-update';
import { TargetFields } from './TargetFields';

export type MarkEditorProps = {
  readonly group: SiteGroup;
  readonly mark: Mark;
  readonly notify: Notify;
};

/** The live preview (REQ-MARK-013). */
function EditorPreview({ group, mark }: Pick<MarkEditorProps, 'group' | 'mark'>): ReactNode {
  const plan = useMemo(() => previewPlan(group, mark), [group, mark]);
  return (
    <MarkPreview
      plan={plan}
      label={t('optionsPreview')}
      pageTitle={t('previewPageTitle')}
      address={PREVIEW_ADDRESS}
      labels={{
        collapseBanner: t('markerCollapseBanner'),
        expandBanner: t('markerExpandBanner'),
      }}
    />
  );
}

/**
 * The mark editor (REQ-OPT-003): the shared Workbench (D-307) with the live preview and the mark's
 * target and selector. Every change is saved as an updateMark command. The command replaces the whole
 * mark, so a change is shown, and built on by the next one, before the background stored it.
 */
export function MarkEditor({ group, mark: stored, notify }: MarkEditorProps): ReactNode {
  const headingId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Opening a mark (Edit, Add page mark, "More options…") brings its editor into view (WCAG 2.4.3).
  useEffect(() => {
    sectionRef.current?.scrollIntoView({ block: 'start' });
    headingRef.current?.focus({ preventScroll: true });
  }, []);
  const [unsaved, setUnsaved] = useState<Mark>();
  const mark = unsaved ?? stored;
  const save = async (change: Partial<MarkDraft>) => {
    const next = { ...mark, ...change } as Mark;
    setUnsaved(next);
    const refused = await updateMark(group, mark, draftOf(next));
    setUnsaved((current) => (current === next ? undefined : current));
    return refused;
  };
  // The color and text fields show a refusal themselves; the effects have no place for it.
  const saveChange = async (change: MarkChange) => {
    const refused = await save(change as Partial<MarkDraft>);
    if (refused && change.effects) notify({ text: refused });
    return refused;
  };
  return (
    <section ref={sectionRef} className={pane.pane} aria-labelledby={headingId}>
      <a
        className={`sm-link ${styles.back}`}
        href={groupHref(group.id)}
        aria-label={t('optionsBackToGroup', group.name)}
      >
        <span translate="no">{group.name}</span>
      </a>
      <h2 className={styles.heading} id={headingId} ref={headingRef} tabIndex={-1}>
        {t('optionsEditMark')}
      </h2>
      <p data-summary className={styles.which}>
        <MarkSummary mark={mark} />
      </p>
      <MarkWorkbench
        target={mark.target.kind}
        color={mark.color}
        textColor={mark.textColor}
        effects={mark.effects}
        groupName={group.name}
        onSave={saveChange}
        preview={<EditorPreview group={group} mark={mark} />}
      >
        <TargetFields groupName={group.name} mark={mark} onSave={save} notify={notify} />
      </MarkWorkbench>
    </section>
  );
}
