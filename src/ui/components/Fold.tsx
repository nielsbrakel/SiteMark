import type { ReactNode } from 'react';
import { notImplemented } from '@/core/not-implemented';

export type FoldProps = {
  /** What it opens, e.g. "Add pattern". */
  readonly label: string;
  /** Open from the start; after that it is the user's. */
  readonly startsOpen?: boolean;
  readonly children: ReactNode;
};

/** A form that is folded behind a button until it is needed (D-308). */
export function Fold(_props: FoldProps): ReactNode {
  return notImplemented();
}
