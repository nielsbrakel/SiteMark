// biome-ignore-all lint/security/noSecrets: i18n message keys, not secrets
import type { TargetKind } from '@/ui/components/mark-form/effect-catalog';
import { Segmented } from '@/ui/components/Segmented';
import { Switch } from '@/ui/components/Switch';
import type { IslandProps } from '../islands/island-props';

type Props = IslandProps & {
  readonly isButtonMarked: boolean;
  /** The mark being edited. */
  readonly target: TargetKind;
  readonly onMarkButton: (on: boolean) => void;
  readonly onTarget: (target: TargetKind) => void;
};

/** Marks the sample button too, and then chooses which of the two marks is edited (REQ-PLAY-001). */
export function PlaygroundTarget({ t, isButtonMarked, target, onMarkButton, onTarget }: Props) {
  const targets = [
    { value: 'page', label: t('optionsTargetPage') },
    { value: 'element', label: t('optionsTargetElement') },
  ] as const;
  return (
    <>
      <Switch
        label={t('websitePlaygroundElementMark')}
        onText={t('optionsGroupOn')}
        offText={t('optionsGroupOff')}
        description={t('websitePlaygroundElementHint')}
        checked={isButtonMarked}
        onChange={onMarkButton}
      />
      {isButtonMarked && (
        <Segmented
          label={t('optionsTarget')}
          options={targets}
          value={target}
          onChange={onTarget}
        />
      )}
    </>
  );
}
