import { type ReactNode, useId, useState } from 'react';
import type { ElementEffects, PageEffects } from '@/core/model/schema';
import { CheckIcon } from '../icons';
import { useTabs } from '../roving';
import { Switch } from '../Switch';
import { EffectSettings } from './EffectSettings';
import {
  defaultEffect,
  EFFECT_NAMES,
  EFFECTS_BY_TARGET,
  type EffectName,
  type EffectsOf,
  type TargetKind,
} from './effect-catalog';
import styles from './MarkWorkbench.module.css';
import { useT } from './translate';

export type EffectTabsProps<T extends TargetKind> = {
  readonly target: T;
  readonly effects: EffectsOf<T>;
  readonly groupName: string;
  /** Saves the mark's new effects. */
  readonly onSave: (effects: EffectsOf<T>) => void;
  /** Shown with the effects that draw text in the text color (REQ-MARK-011). */
  readonly textColorField: ReactNode;
};

/**
 * A chip per effect of the mark's target (REQ-MARK-014) and the chosen one's switch and settings
 * (D-307). The last effect can't be turned off (REQ-MARK-001), with a hint that says why.
 */
export function EffectTabs<T extends TargetKind>({
  target,
  effects,
  groupName,
  onSave,
  textColorField,
}: EffectTabsProps<T>): ReactNode {
  const t = useT();
  const labelId = useId();
  const names = EFFECTS_BY_TARGET[target];
  const current: Partial<Record<EffectName, unknown>> = effects;
  const isOn = (name: EffectName) => current[name] !== undefined;
  const [chosen, setChosen] = useState(() => Math.max(names.findIndex(isOn), 0));
  const tabs = useTabs(names.length, chosen, setChosen);
  const name = names[chosen] as EffectName;
  const isLast = isOn(name) && names.filter(isOn).length === 1;
  const set = (value: unknown) => {
    const { [name]: _old, ...rest } = current;
    onSave((value === undefined ? rest : { ...rest, [name]: value }) as EffectsOf<T>);
  };
  return (
    <div className={styles.effects}>
      <span id={labelId} className={styles.label}>
        {t('optionsEffects')}
      </span>
      <div role="tablist" aria-labelledby={labelId} className={styles.chips}>
        {names.map((effect, index) => (
          <button key={effect} {...tabs.tab(index)} className={styles.chip} data-on={isOn(effect)}>
            {isOn(effect) && <CheckIcon />}
            {t(EFFECT_NAMES[effect])}
            {isOn(effect) && <span className="sm-visually-hidden"> {t('optionsGroupOn')}</span>}
          </button>
        ))}
      </div>
      <hr className="sm-wave" />
      {/* Keyed: another effect's fields start fresh, and a change still waiting is saved (REQ-OPT-006). */}
      <div key={name} {...tabs.panel} className={styles.settings}>
        <Switch
          spread
          label={<span className={styles.effectName}>{t(EFFECT_NAMES[name])}</span>}
          onText={t('optionsGroupOn')}
          offText={t('optionsGroupOff')}
          checked={isOn(name)}
          disabled={isLast}
          {...(isLast && { description: t('optionsLastEffectHint') })}
          onChange={(on) => set(on ? defaultEffect(name, target, groupName) : undefined)}
        />
        {isOn(name) && (
          <div className={styles.fields}>
            <EffectSettings
              name={name}
              effects={effects as PageEffects & ElementEffects}
              target={target}
              set={set}
            />
            {(name === 'ribbon' || name === 'banner') && textColorField}
          </div>
        )}
      </div>
    </div>
  );
}
