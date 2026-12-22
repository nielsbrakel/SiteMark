import { type ReactNode, useState } from 'react';
import { t } from '@/lib/i18n/browser-source';
import { AutosaveField } from '@/ui/components/mark-form/AutosaveField';
import { isValidSelector } from './selector';

export type SelectorFieldProps = {
  /** The stored selector; empty for a page mark that is becoming an element mark. */
  readonly selector: string;
  /** Saves a valid, changed selector; returns the refusal text, if any. */
  readonly onSave: (selector: string) => Promise<string | undefined>;
};

/**
 * The element's CSS selector (REQ-OPT-003), saved on blur or Enter once its syntax checks out. An
 * invalid selector stays in the field with the reason below it (REQ-OPT-006).
 */
export function SelectorField({ selector, onSave }: SelectorFieldProps): ReactNode {
  const [value, setValue] = useState(selector);
  const [error, setError] = useState<string>();
  const save = async () => {
    if (!isValidSelector(value)) return setError(t('optionsSelectorInvalid'));
    setError(value === selector ? undefined : await onSave(value));
  };
  return (
    <AutosaveField
      label={t('optionsSelector')}
      description={t('optionsSelectorHelp')}
      spellCheck={false}
      value={value}
      error={error}
      onChange={setValue}
      onSave={() => void save()}
    />
  );
}
