import { type ReactNode, useMemo, useState } from 'react';
import type { Mark, MarkDraft, SiteGroup } from '@/core/model/schema';
import { PREVIEW_ADDRESS, previewPlan } from '@/core/options/preview-plan';
import { t } from '@/lib/i18n/browser-source';
import { MarkPreview } from '@/ui/components/MarkPreview';
import { type MarkChange, MarkWorkbench } from '@/ui/components/mark-form/MarkWorkbench';
import { commandErrorText } from '../command-error';
import type { Notify } from '../notify';
import { sendTracked } from '../save-status';
import { MarkSummary } from './MarkSummary';
import { updateMark } from './mark-update';
import { SelectorField } from './SelectorField';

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
 * The open mark's editor (REQ-OPT-003): the shared Workbench (D-307) with the live preview, and the
 * selector of a mark on an element. Every change is saved as an updateMark command. The command
 * replaces the whole mark, so a change is shown, and built on by the next one, before the background
 * stored it.
 */
export function MarkEditor({ group, mark: stored, notify }: MarkEditorProps): ReactNode {
  const [unsaved, setUnsaved] = useState<Mark>();
  const mark = unsaved ?? stored;
  const save = async (change: Partial<MarkDraft>) => {
    const next = { ...mark, ...change } as Mark;
    setUnsaved(next);
    const refused = await updateMark(group, next);
    setUnsaved((current) => (current === next ? undefined : current));
    return refused;
  };
  // The color and text fields show a refusal themselves; the effects have no place for it.
  const saveChange = async (change: MarkChange) => {
    const refused = await save(change as Partial<MarkDraft>);
    if (refused && change.effects) notify({ text: refused });
    return refused;
  };
  const remove = async () => {
    const command = { type: 'removeMark', groupId: group.id, markId: mark.id } as const;
    const result = await sendTracked(command);
    if (!result.ok) notify({ text: commandErrorText(result.error) });
  };
  const { target } = mark;
  return (
    <MarkWorkbench
      target={target.kind}
      color={mark.color}
      textColor={mark.textColor}
      effects={mark.effects}
      groupName={group.name}
      onSave={saveChange}
      preview={<EditorPreview group={group} mark={mark} />}
      caption={<MarkSummary mark={mark} />}
      onRemove={() => void remove()}
    >
      {target.kind === 'element' && (
        <SelectorField
          selector={target.selector}
          onSave={(selector) => save({ target: { kind: 'element', selector } })}
        />
      )}
    </MarkWorkbench>
  );
}
