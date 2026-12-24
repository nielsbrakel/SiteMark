import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Mark, MarkDraft, SiteGroup } from '@/core/model/schema';
import { PREVIEW_ADDRESS, previewPlan } from '@/core/options/preview-plan';
import { t } from '@/lib/i18n/browser-source';
import { MarkPreview } from '@/ui/components/MarkPreview';
import { ColorFields } from '@/ui/components/mark-form/ColorFields';
import { EffectsFieldset } from '@/ui/components/mark-form/EffectsFieldset';
import { TextColorField } from '@/ui/components/mark-form/TextColorField';
import type { Notify } from '../notify';
import { groupHref } from '../routes';
import styles from './MarkEditor.module.css';
import { draftOf } from './mark-drafts';
import { updateMark } from './mark-update';
import { TargetFields } from './TargetFields';

export type MarkEditorProps = {
  readonly group: SiteGroup;
  readonly mark: Mark;
  readonly notify: Notify;
};

/**
 * The mark editor (REQ-OPT-003): target and selector, colors, the effects of the target, and a
 * live preview (REQ-MARK-013). Every change is saved as an updateMark command. The command replaces the
 * whole mark, so a change is shown, and built on by the next one, before the background stored it.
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
  const plan = useMemo(() => previewPlan(group, mark), [group, mark]);
  const save = async (change: Partial<MarkDraft>) => {
    const next = { ...mark, ...change } as Mark;
    setUnsaved(next);
    const refused = await updateMark(group, mark, draftOf(next));
    setUnsaved((current) => (current === next ? undefined : current));
    return refused;
  };
  const saveEffects = async (effects: Mark['effects']) => {
    const refused = await save({ effects });
    if (refused) notify({ text: refused });
  };
  return (
    <section ref={sectionRef} className={styles.editor} aria-labelledby={headingId}>
      <div className={styles.header}>
        <h3 id={headingId} ref={headingRef} tabIndex={-1}>
          {t('optionsEditMark')}
        </h3>
        <a className="sm-link" href={groupHref(group.id)}>
          {t('optionsCloseMark')}
        </a>
      </div>
      <TargetFields groupName={group.name} mark={mark} onSave={save} notify={notify} />
      <ColorFields color={mark.color} onSave={(color) => save({ color })} />
      <TextColorField
        color={mark.color}
        textColor={mark.textColor}
        onSave={(textColor) => save({ textColor })}
      />
      <EffectsFieldset
        target={mark.target.kind}
        effects={mark.effects}
        groupName={group.name}
        onSave={(effects) => void saveEffects(effects)}
      />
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
    </section>
  );
}
