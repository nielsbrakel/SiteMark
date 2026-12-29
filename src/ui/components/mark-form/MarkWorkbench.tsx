import type { ReactNode } from 'react';
import type { Hex, MarkBase } from '@/core/model/schema';
import { Button } from '../Button';
import { CloseIcon } from '../icons';
import { ColorFields } from './ColorFields';
import { EffectTabs } from './EffectTabs';
import type { EffectsOf, TargetKind } from './effect-catalog';
import styles from './MarkWorkbench.module.css';
import { TextColorField } from './TextColorField';
import { useT } from './translate';

/** What one edit changes; the rest of the mark stays as it is. */
export type MarkChange<T extends TargetKind = TargetKind> = {
  readonly color?: Hex;
  readonly textColor?: MarkBase['textColor'];
  readonly effects?: EffectsOf<T>;
};

export type MarkWorkbenchProps<T extends TargetKind> = {
  readonly target: T;
  readonly color: Hex;
  readonly textColor: MarkBase['textColor'];
  readonly effects: EffectsOf<T>;
  /** The starting text of a newly turned-on effect. */
  readonly groupName: string;
  /** Saves a change; returns the refusal text, if any. */
  readonly onSave: (change: MarkChange<T>) => Promise<string | undefined>;
  /** The host's mock browser window, which stays in view. */
  readonly preview: ReactNode;
  /** One line under the preview: what the mark marks and how. */
  readonly caption?: ReactNode;
  /** Removes the mark; a mark that has to stay has no Remove button. */
  readonly onRemove?: () => void;
  /** The host's controls for what the mark marks, next to the color. */
  readonly children?: ReactNode;
};

/**
 * The mark editor of the options page and the website's playground (REQ-OPT-003, REQ-PLAY-001,
 * D-307): the preview stays in view next to the color and one effect at a time. Presentational:
 * the host keeps the mark, draws the preview and saves each change.
 */
export function MarkWorkbench<T extends TargetKind>({
  target,
  color,
  textColor,
  effects,
  groupName,
  onSave,
  preview,
  caption,
  onRemove,
  children,
}: MarkWorkbenchProps<T>): ReactNode {
  const t = useT();
  return (
    <div className={styles.workbench}>
      <div className={styles.columns}>
        <div className={styles.preview}>
          {preview}
          {(caption || onRemove) && (
            <div className={styles.caption}>
              <p>{caption}</p>
              {onRemove && (
                <Button variant="quiet" icon={<CloseIcon />} onClick={onRemove}>
                  {t('optionsRemove')}
                </Button>
              )}
            </div>
          )}
        </div>
        <div className={styles.controls}>
          <div className={styles.basics}>
            <ColorFields color={color} onSave={(next) => onSave({ color: next })} />
            {children}
          </div>
          <EffectTabs
            key={target}
            target={target}
            effects={effects}
            groupName={groupName}
            onSave={(next) => void onSave({ effects: next })}
            textColorField={
              <TextColorField
                color={color}
                textColor={textColor}
                onSave={(next) => onSave({ textColor: next })}
              />
            }
          />
        </div>
      </div>
    </div>
  );
}
