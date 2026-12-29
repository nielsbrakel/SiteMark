import { type ReactNode, useState } from 'react';
import styles from './Fold.module.css';
import { PlusIcon } from './icons';

export type FoldProps = {
  /** What it opens, e.g. "Add pattern". */
  readonly label: string;
  /** Open from the start; after that it is the user's. */
  readonly startsOpen?: boolean;
  readonly children: ReactNode;
};

/** A form that is folded behind a button until it is needed (D-308); what is typed in it stays. */
export function Fold({ label, startsOpen = false, children }: FoldProps): ReactNode {
  const [initial] = useState(startsOpen);
  return (
    <details className={styles.fold} open={initial}>
      <summary className={styles.summary}>
        <PlusIcon />
        {label}
      </summary>
      <div className={styles.content}>{children}</div>
    </details>
  );
}
