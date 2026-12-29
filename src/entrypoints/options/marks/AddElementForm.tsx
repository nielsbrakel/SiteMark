import { type FormEvent, type ReactNode, useRef, useState } from 'react';
import { t } from '@/lib/i18n/browser-source';
import { Button } from '@/ui/components/Button';
import { Field } from '@/ui/components/Field';
import form from '../Form.module.css';
import { isValidSelector } from './selector';

export type AddElementFormProps = {
  /** Adds a mark on the element; returns the refusal text, if any. */
  readonly onAdd: (selector: string) => Promise<string | undefined>;
};

/**
 * Adds a mark on one element (REQ-OPT-003, D-308). A refused selector moves focus to the field, which
 * reads the reason (WCAG 4.1.3).
 */
export function AddElementForm({ onAdd }: AddElementFormProps): ReactNode {
  const [selector, setSelector] = useState('');
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const add = async (event: FormEvent) => {
    event.preventDefault();
    const refused = isValidSelector(selector) ? await onAdd(selector) : t('optionsSelectorInvalid');
    setError(refused);
    if (refused) input.current?.focus();
  };
  return (
    <form
      className={form.form}
      aria-label={t('optionsAddElement')}
      onSubmit={(event) => void add(event)}
    >
      <Field
        label={t('optionsSelector')}
        description={t('optionsSelectorHelp')}
        {...(error && { error })}
      >
        {(control) => (
          <input
            {...control}
            ref={input}
            value={selector}
            spellCheck={false}
            onChange={(event) => setSelector(event.target.value)}
          />
        )}
      </Field>
      <Button type="submit">{t('optionsAddElement')}</Button>
    </form>
  );
}
