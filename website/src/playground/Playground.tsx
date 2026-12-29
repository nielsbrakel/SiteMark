// biome-ignore-all lint/security/noSecrets: i18n message keys, not secrets
import { useId, useState } from 'react';
import { Button } from '@/ui/components/Button';
import { PlusIcon } from '@/ui/components/icons';
import type { TargetKind } from '@/ui/components/mark-form/effect-catalog';
import { type MarkCard, MarkCards } from '@/ui/components/mark-form/MarkCards';
import { type MarkChange, MarkWorkbench } from '@/ui/components/mark-form/MarkWorkbench';
import { TranslateContext } from '@/ui/components/mark-form/translate';
import { Switch } from '@/ui/components/Switch';
import type { IslandProps } from '../islands/island-props';
import styles from './Playground.module.css';
import { PlaygroundPreview } from './PlaygroundPreview';
import {
  initialPlaygroundState,
  NEW_ELEMENT_MARK,
  PLAYGROUND_NAME,
  type PlaygroundState,
} from './playground-state';

/** The two marks as cards; the button's only once it has one. */
function cardsOf({ page, element }: PlaygroundState, t: IslandProps['t']): readonly MarkCard[] {
  const pageCard = { ...page, id: 'page', target: 'page', name: t('optionsWholePage') } as const;
  if (!element) return [pageCard];
  const name = t('websitePlaygroundDeleteButton');
  return [pageCard, { ...element, id: 'element', target: 'element', name }];
}

/**
 * The playground (REQ-PLAY-001): the options page's own mark cards and editor (D-307, D-308) around
 * the mock browser where the extension's own code draws the marks. It has a page mark, and a mark on
 * the sample button once asked for, to keep the page calm. Nothing is stored (REQ-PLAY-002).
 */
export function Playground({ t }: IslandProps) {
  const headingId = useId();
  const [state, setState] = useState<PlaygroundState>(initialPlaygroundState);
  const [open, setOpen] = useState<TargetKind>('page');
  const change = (next: Partial<PlaygroundState>) =>
    setState((current) => ({ ...current, ...next }));
  const save = async (next: MarkChange): Promise<undefined> => {
    setState((current) => ({ ...current, [open]: { ...current[open], ...next } }));
  };
  const markButton = (element: PlaygroundState['element']) => {
    change({ element });
    setOpen(element ? 'element' : 'page');
  };
  const mark = state[open] ?? state.page;
  return (
    <TranslateContext value={t}>
      <section className={styles.playground} aria-labelledby={headingId}>
        <div className={styles.head}>
          <h2 id={headingId} tabIndex={-1}>
            {t('optionsMarks')}
          </h2>
          <Switch
            label={t('websitePlaygroundSwitch')}
            onText={t('optionsGroupOn')}
            offText={t('optionsGroupOff')}
            checked={state.enabled}
            onChange={(enabled) => change({ enabled })}
          />
        </div>
        <MarkCards
          labelledBy={headingId}
          cards={cardsOf(state, t)}
          selectedId={open}
          onSelect={(id) => setOpen(id as TargetKind)}
          actions={
            !state.element && (
              <Button icon={<PlusIcon />} onClick={() => markButton(NEW_ELEMENT_MARK)}>
                {t('websitePlaygroundElementMark')}
              </Button>
            )
          }
        >
          <MarkWorkbench
            key={open}
            target={open}
            color={mark.color}
            textColor={mark.textColor}
            effects={mark.effects}
            groupName={PLAYGROUND_NAME}
            onSave={save}
            preview={<PlaygroundPreview t={t} state={state} />}
            {...(open === 'element' && { onRemove: () => markButton(undefined) })}
          />
        </MarkCards>
      </section>
    </TranslateContext>
  );
}
