import type { FormEvent, ReactNode } from 'react';
import { Field, type FieldProps } from '../Field';
import { useDebounced } from './use-debounced';

export type AutosaveFieldProps = Pick<FieldProps, 'label' | 'description'> & {
  readonly value: string;
  /** Why the last save was refused, already translated. */
  readonly error: string | undefined;
  readonly maxLength?: number;
  readonly spellCheck?: boolean;
  readonly onChange: (value: string) => void;
  /** Checks and saves the text: after a pause in typing, on blur and on Enter. */
  readonly onSave: () => void;
};

/** A text field that saves itself (REQ-OPT-006); a refused text stays with the reason below it. */
export function AutosaveField(props: AutosaveFieldProps): ReactNode {
  const { label, description, error, onChange, onSave, ...input } = props;
  const autosave = useDebounced(onSave);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    autosave.flush();
  };
  return (
    <form onSubmit={submit}>
      <Field label={label} {...(description && { description })} {...(error && { error })}>
        {(control) => (
          <input
            {...control}
            {...input}
            onChange={(event) => {
              onChange(event.target.value);
              autosave.schedule();
            }}
            onBlur={autosave.flush}
          />
        )}
      </Field>
    </form>
  );
}
