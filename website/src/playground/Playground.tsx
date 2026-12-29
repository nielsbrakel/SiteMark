// biome-ignore-all lint/security/noSecrets: i18n message keys, not secrets
import { useState } from 'react';
import type { TargetKind } from '@/ui/components/mark-form/effect-catalog';
import { type MarkChange, MarkWorkbench } from '@/ui/components/mark-form/MarkWorkbench';
import { TranslateContext } from '@/ui/components/mark-form/translate';
import { Switch } from '@/ui/components/Switch';
import type { IslandProps } from '../islands/island-props';
import styles from './Playground.module.css';
import { PlaygroundPreview } from './PlaygroundPreview';
import { PlaygroundTarget } from './PlaygroundTarget';
import {
  DEFAULT_ELEMENT_EFFECTS,
  initialPlaygroundState,
  PLAYGROUND_NAME,
  type PlaygroundState,
} from './playground-state';

/**
 * The playground (REQ-PLAY-001): the options page's own mark editor (D-307) around the mock browser
 * where the extension's own code draws the marks. It edits a page mark, and a mark on the sample
 * button once asked for, to keep the page calm. Nothing is stored (REQ-PLAY-002).
 */
export function Playground({ t }: IslandProps) {
  const [state, setState] = useState<PlaygroundState>(initialPlaygroundState);
  const [target, setTarget] = useState<TargetKind>('page');
  const change = (next: Partial<PlaygroundState>) =>
    setState((current) => ({ ...current, ...next }));
  const save = async ({ effects, ...rest }: MarkChange): Promise<undefined> => {
    const key = target === 'page' ? 'pageEffects' : 'elementEffects';
    change(effects ? { ...rest, [key]: effects } : rest);
  };
  const markButton = (on: boolean) => {
    change({ elementEffects: on ? DEFAULT_ELEMENT_EFFECTS : undefined });
    setTarget(on ? 'element' : 'page');
  };
  return (
    <TranslateContext value={t}>
      <div className={styles.playground}>
        <Switch
          label={t('websitePlaygroundSwitch')}
          onText={t('optionsGroupOn')}
          offText={t('optionsGroupOff')}
          checked={state.enabled}
          onChange={(enabled) => change({ enabled })}
        />
        <MarkWorkbench
          target={target}
          color={state.color}
          textColor={state.textColor}
          effects={(target === 'element' && state.elementEffects) || state.pageEffects}
          groupName={PLAYGROUND_NAME}
          onSave={save}
          preview={<PlaygroundPreview t={t} state={state} />}
        >
          <PlaygroundTarget
            t={t}
            isButtonMarked={state.elementEffects !== undefined}
            target={target}
            onMarkButton={markButton}
            onTarget={setTarget}
          />
        </MarkWorkbench>
      </div>
    </TranslateContext>
  );
}
